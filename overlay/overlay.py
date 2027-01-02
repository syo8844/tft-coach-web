#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
TFT Coach Overlay (무료 파이썬 투명 오버레이 · 19.2b)

- Python 3 표준 라이브러리(tkinter, urllib.request, ssl, json, threading, re)만 사용
- Riot 공식 로컬 Live Client Data API(https://127.0.0.1:2999/liveclientdata/allgamedata)를
  2초마다 읽어 게임 상태를 표시 (self-signed 인증서 무시, 읽기 전용, 외부 전송 없음)
  * TFT에서는 2999 API가 404/미지원인 경우가 많아, 실패 원인을 한 줄로 표시하고
    LeagueClientUx lockfile 기반 LCU(gameflow-phase/session) 보조 감지로 게임 진행 여부를 확인
- 4개 탭: 실시간/스미치 계산기 · 메타 19.2b(50덱 · tftguides 43덱 · 레벨별 6/7/8/9렙 배치도) · 초반템 계산기 · 삼신기/경고
- F8(전역 단축키, Windows) 또는 'F8 숨김' 버튼으로 표시/숨김
- 크기 조절: 헤더 2줄의 소/중/대 프리셋 · −/+ · Ctrl+휠 · 테두리/◢ 그립 드래그 · 마지막 크기·위치 기억
- 듀얼 모니터: 가상 화면 + 모니터별 작업 영역(rcWork) 기준 복원·클램프, 2대 이상이면 헤더에 'M1→2' 모니터 이동 버튼
- 자동 업데이트: 실행 1.5초 뒤 GitHub 공개 releases/latest 1회 조회(읽기 전용) → 새 버전이면 ⬆ 자동 업데이트 배너
  * 배포 EXE(frozen): 원클릭 인앱 자동 업데이터 — 새 EXE 스트리밍 다운로드(진행률) → SHA256 검증
    → %TEMP%\tft_coach_update_<pid>.bat 으로 기존 EXE 교체 후 자동 재실행
  * 소스(python overlay.py): 브라우저에서 다운로드 URL 열기(폴백)
- 데이터: 같은 폴더의 tft_data.json
"""
import base64
import difflib
import hashlib
import json
import math
import ntpath
import os
import re
import ssl
import stat as stat_mod
import subprocess
import sys
import tempfile
import threading
import time
import urllib.error
import urllib.parse
import urllib.request

import tkinter as tk
from tkinter import font as tkfont
from tkinter import ttk

APP_NAME = "TFT Coach Overlay"
APP_VERSION = "1.0.6"
PATCH = "19.2b"
LIVE_URL = "https://127.0.0.1:2999/liveclientdata/allgamedata"
POLL_INTERVAL = 2.0
UPDATE_API_URL = "https://api.github.com/repos/syo8844/tft-coach-web/releases/latest"
UPDATE_TIMEOUT = 5.0
UPDATE_CHECK_DELAY = 1.5

# 자동 업데이터: GitHub 공식 HTTPS 릴리스 다운로드 호스트만 허용(임의 URL 실행 차단)
UPDATE_GITHUB_REPO = "syo8844/tft-coach-web"
UPDATE_ALLOWED_HOSTS = ("github.com", "objects.githubusercontent.com", "release-assets.githubusercontent.com")
UPDATE_GITHUB_PATH_PREFIX = "/syo8844/tft-coach-web/releases/"
UPDATE_DOWNLOAD_TIMEOUT = 30.0
UPDATE_CHUNK_SIZE = 64 * 1024
UPDATE_MAX_BYTES = 256 * 1024 * 1024
UPDATE_PROGRESS_INTERVAL = 0.1
UPDATE_BAT_PREFIX = "tft_coach_update_"
UPDATE_BAT_MAX_WAIT = 15
UPDATE_BAT_MAX_MOVE_TRIES = 20
UPDATE_BUTTON_LABEL = "⬆ 자동 업데이트"
UPDATE_FALLBACK_LABEL = "⬆ 브라우저로 다운로드"

DISCLAIMER = (
    "TFT Coach Overlay isn't endorsed by Riot Games and doesn't reflect the views or opinions of "
    "Riot Games or anyone officially involved in producing or managing Riot Games properties. "
    "Riot Games and all associated properties are trademarks or registered trademarks of Riot Games, Inc."
)

# ----------------------------------------------------------------------------
# Palette / theme (dark, modern)
# ----------------------------------------------------------------------------
BG = "#0f1115"
PANEL = "#141820"
CARD = "#1a1e27"
CARD2 = "#242a36"
CARD_HOVER = "#2d3444"
BORDER = "#2a303c"
TEXT = "#e9edf4"
MUTED = "#98a2b3"
DIM = "#6a7383"
ACCENT = "#4da3ff"
GOOD = "#3ddc84"
BAD = "#ff6b6b"
GOLD = "#ffc857"
CHIP_ON_BG = "#1e4269"
CHIP_ON_HOVER = "#275586"
CHIP_ON_FG = "#d8ebff"


# ----------------------------------------------------------------------------
# Resource path (script run / PyInstaller --onefile bundle)
# ----------------------------------------------------------------------------
def _resource_base():
    """번들 실행(PyInstaller --onefile)이면 sys._MEIPASS, 소스 실행이면 이 파일의 폴더."""
    if getattr(sys, "frozen", False) and hasattr(sys, "_MEIPASS"):
        return sys._MEIPASS
    return os.path.dirname(os.path.abspath(__file__))


def resource_path(filename):
    """tft_data.json 같은 리소스 파일의 실제 경로를 찾는다.

    - PyInstaller --onefile: exe 안에 번들된 파일(sys._MEIPASS)을 먼저 찾는다.
    - exe 옆에 같은 이름의 파일을 따로 두면 그 파일을 대신 사용한다(데이터 교체용).
    - 소스/ZIP 실행: overlay.py와 같은 폴더의 파일을 사용한다.
    """
    candidate = os.path.join(_resource_base(), filename)
    if os.path.exists(candidate):
        return candidate
    if getattr(sys, "frozen", False):
        beside_exe = os.path.join(os.path.dirname(os.path.abspath(sys.executable)), filename)
        if os.path.exists(beside_exe):
            return beside_exe
    return candidate


# ----------------------------------------------------------------------------
# Window size presets / geometry helpers (testable without a display)
# ----------------------------------------------------------------------------
SETTINGS_FILE = ".tft_coach_overlay_settings.json"

# (key, 버튼 라벨, 기본 폭, 기본 높이) — 논리 픽셀(100% DPI 기준, 실제 크기는 배율 곱)
SIZE_PRESETS = (
    ("S", "소", 340, 500),
    ("M", "중", 420, 660),
    ("L", "대", 540, 820),
)
DEFAULT_PRESET = "M"
MIN_WINDOW_W = 300
MIN_WINDOW_H = 360
MAX_SCREEN_RATIO = 0.95   # 최대 크기 = 화면의 95%
ZOOM_STEP = 1.06          # −/+ 버튼 · Ctrl+휠 1회 확대/축소 비율
RESIZE_EDGE = 6           # 좌/우/아래 테두리 드래그 감지 두께(px)
RESIZE_GRIP = 22          # 우하단 ◢ 그립 크기(px, 최소 20)


def settings_path():
    """마지막 창 크기·위치 설정 파일 경로(~/.tft_coach_overlay_settings.json)."""
    try:
        return os.path.join(os.path.expanduser("~"), SETTINGS_FILE)
    except Exception:
        return SETTINGS_FILE


def load_settings(path=None):
    """저장해 둔 창 크기·위치·즐겨찾기 덱을 읽는다. 파일이 없거나 깨졌으면 조용히 {}."""
    p = path or settings_path()
    try:
        with open(p, "r", encoding="utf-8") as f:
            raw = json.load(f)
    except Exception:
        return {}
    if not isinstance(raw, dict):
        return {}
    out = {}
    for key in ("width", "height", "x", "y"):
        v = raw.get(key)
        if isinstance(v, (int, float)) and not isinstance(v, bool):
            out[key] = int(v)
    fav = raw.get("fav_decks")
    if isinstance(fav, list):
        clean = [s for s in fav if isinstance(s, str) and s.strip()][:40]
        if clean:
            out["fav_decks"] = clean
    st = raw.get("starter")
    if isinstance(st, dict):
        out["starter"] = st
    return out


def save_settings(settings, path=None):
    """창 크기·위치만 저장한다. 쓰기 실패는 조용히 무시하고 False를 돌려준다."""
    p = path or settings_path()
    tmp = p + ".tmp"
    try:
        with open(tmp, "w", encoding="utf-8") as f:
            json.dump(settings, f)
        os.replace(tmp, p)
        return True
    except Exception:
        try:
            if os.path.exists(tmp):
                os.remove(tmp)
        except Exception:
            pass
        return False


def clamp_window_size(w, h, min_w, min_h, max_w, max_h):
    """창 크기를 최소 크기 ~ 최대 크기(화면 95%) 범위로 자른다."""
    min_w, max_w = int(min_w), int(max(min_w, max_w))
    min_h, max_h = int(min_h), int(max(min_h, max_h))
    w = int(max(min_w, min(max_w, int(w))))
    h = int(max(min_h, min(max_h, int(h))))
    return w, h


def preset_sizes(scale=1.0, min_w=MIN_WINDOW_W, min_h=MIN_WINDOW_H,
                 max_w=10 ** 6, max_h=10 ** 6):
    """소/중/대 프리셋의 실제 픽셀 크기(DPI 배율 반영 + 최소/최대 클램프)."""
    out = {}
    for key, _label, bw, bh in SIZE_PRESETS:
        out[key] = clamp_window_size(int(bw * scale), int(bh * scale), min_w, min_h, max_w, max_h)
    return out


def match_preset(w, h, dims):
    """현재 창 크기와 정확히 같은 프리셋 키('S'/'M'/'L'), 없으면 None."""
    for key, _label, _bw, _bh in SIZE_PRESETS:
        d = dims.get(key)
        if d and (int(w), int(h)) == (int(d[0]), int(d[1])):
            return key
    return None


def zoom_window_size(w, h, steps, min_w, min_h, max_w, max_h, step=ZOOM_STEP):
    """steps>0 확대, steps<0 축소 (가로세로 비율 유지 + 최소/최대 클램프)."""
    try:
        factor = float(step) ** int(steps)
    except Exception:
        factor = 1.0
    nw = int(round(int(w) * factor))
    nh = int(round(int(h) * factor))
    return clamp_window_size(nw, nh, min_w, min_h, max_w, max_h)


def sanitize_position(x, y, w, h, screen_w, screen_h):
    """화면 밖으로 나간 창을 최소 가시 영역(가로 80px · 상단 헤더)이 남게 당긴다."""
    x = max(-(int(w) - 80), min(int(screen_w) - 80, int(x)))
    y = max(0, min(int(screen_h) - 60, int(y)))
    return x, y


# ----------------------------------------------------------------------------
# Dual monitor helpers (virtual screen + per-monitor work areas)
# ----------------------------------------------------------------------------
def _rect_intersection(ax, ay, aw, ah, bx, by, bw, bh):
    x0 = max(ax, bx)
    y0 = max(ay, by)
    x1 = min(ax + aw, bx + bw)
    y1 = min(ay + ah, by + bh)
    if x1 <= x0 or y1 <= y0:
        return 0
    return (x1 - x0) * (y1 - y0)


def _fallback_monitor(screen_w=1920, screen_h=1080):
    return {"x": 0, "y": 0, "w": int(screen_w), "h": int(screen_h),
            "work": (0, 0, int(screen_w), int(screen_h)), "primary": True, "name": "DISPLAY"}


def work_area_of(monitor):
    """모니터 dict -> 작업 영역 (wx, wy, ww, wh). rcWork(작업 표시줄 제외) 우선."""
    w = monitor.get("work")
    if isinstance(w, (list, tuple)) and len(w) == 4:
        return int(w[0]), int(w[1]), int(w[2]), int(w[3])
    return (int(monitor.get("x", 0)), int(monitor.get("y", 0)),
            int(monitor.get("w", 0)), int(monitor.get("h", 0)))


def monitors_bounds(monitors):
    """모니터 전체 영역 합집합 (vx, vy, vw, vh) — 음수 top/left도 그대로 포함."""
    if not monitors:
        return 0, 0, 1920, 1080
    try:
        x0 = min(int(m["x"]) for m in monitors)
        y0 = min(int(m["y"]) for m in monitors)
        x1 = max(int(m["x"]) + int(m["w"]) for m in monitors)
        y1 = max(int(m["y"]) + int(m["h"]) for m in monitors)
    except Exception:
        return 0, 0, 1920, 1080
    return x0, y0, max(0, x1 - x0), max(0, y1 - y0)


def _union_bounds(a, b):
    """두 (x, y, w, h) 영역의 합집합. 한쪽이 비정상이면 다른 쪽."""
    def _ok(r):
        try:
            return r is not None and len(r) == 4 and int(r[2]) > 0 and int(r[3]) > 0
        except Exception:
            return False

    if not _ok(a):
        return tuple(int(v) for v in b) if _ok(b) else (0, 0, 1920, 1080)
    if not _ok(b):
        return tuple(int(v) for v in a)
    ax, ay, aw, ah = (int(v) for v in a)
    bx, by, bw, bh = (int(v) for v in b)
    x0, y0 = min(ax, bx), min(ay, by)
    x1, y1 = max(ax + aw, bx + bw), max(ay + ah, by + bh)
    return x0, y0, x1 - x0, y1 - y0


def get_virtual_screen_bounds(fallback=None):
    """전체 가상 화면 (x, y, w, h). Windows는 멀티 모니터 합집합, 실패/비Windows는 단일 화면."""
    if os.name == "nt":
        try:
            import ctypes
            user32 = ctypes.windll.user32
            vx = int(user32.GetSystemMetrics(76))  # SM_XVIRTUALSCREEN
            vy = int(user32.GetSystemMetrics(77))  # SM_YVIRTUALSCREEN
            vw = int(user32.GetSystemMetrics(78))  # SM_CXVIRTUALSCREEN
            vh = int(user32.GetSystemMetrics(79))  # SM_CYVIRTUALSCREEN
            if vw > 0 and vh > 0:
                return vx, vy, vw, vh
        except Exception:
            pass
    if fallback:
        return 0, 0, int(fallback[0]), int(fallback[1])
    return 0, 0, 1920, 1080


def get_monitors(fallback=None):
    """연결된 모니터 목록(각 모니터의 rcWork 포함). 실패/비Windows는 단일 모니터 폴백."""
    if os.name == "nt":
        try:
            import ctypes
            from ctypes import wintypes

            class MONITORINFOEXW(ctypes.Structure):
                _fields_ = [("cbSize", wintypes.DWORD), ("rcMonitor", wintypes.RECT),
                            ("rcWork", wintypes.RECT), ("dwFlags", wintypes.DWORD),
                            ("szDevice", wintypes.WCHAR * 32)]

            user32 = ctypes.windll.user32
            found = []
            proc_type = ctypes.WINFUNCTYPE(ctypes.c_int, ctypes.c_void_p, ctypes.c_void_p,
                                           ctypes.c_void_p, ctypes.c_void_p)

            def _cb(hmon, hdc, lprect, lparam):
                try:
                    info = MONITORINFOEXW()
                    info.cbSize = ctypes.sizeof(MONITORINFOEXW)
                    if user32.GetMonitorInfoW(ctypes.c_void_p(hmon), ctypes.byref(info)):
                        found.append({
                            "x": int(info.rcMonitor.left), "y": int(info.rcMonitor.top),
                            "w": int(info.rcMonitor.right - info.rcMonitor.left),
                            "h": int(info.rcMonitor.bottom - info.rcMonitor.top),
                            "work": (int(info.rcWork.left), int(info.rcWork.top),
                                     int(info.rcWork.right - info.rcWork.left),
                                     int(info.rcWork.bottom - info.rcWork.top)),
                            "primary": bool(int(info.dwFlags) & 1),
                            "name": str(info.szDevice),
                        })
                except Exception:
                    pass
                return 1

            cb = proc_type(_cb)
            user32.EnumDisplayMonitors(None, None, cb, 0)
            if found:
                found.sort(key=lambda m: (m["x"], m["y"]))
                return found
        except Exception:
            pass
    if fallback:
        return [_fallback_monitor(fallback[0], fallback[1])]
    return [_fallback_monitor()]


def _primary_monitor(monitors):
    for m in monitors:
        if m.get("primary"):
            return m
    return monitors[0]


def pick_monitor(x, y, w, h, monitors):
    """사각형(창)과 가장 많이 겹치는 모니터. 겹침이 없으면 중심에서 가장 가까운 모니터."""
    if not monitors:
        return _fallback_monitor()
    best, best_area = None, 0
    for m in monitors:
        area = _rect_intersection(int(x), int(y), int(w), int(h), m["x"], m["y"], m["w"], m["h"])
        if area > best_area:
            best, best_area = m, area
    if best is not None:
        return best
    cx, cy = x + w / 2.0, y + h / 2.0

    def _dist(m):
        dx = max(m["x"] - cx, 0, cx - (m["x"] + m["w"]))
        dy = max(m["y"] - cy, 0, cy - (m["y"] + m["h"]))
        return (dx * dx + dy * dy, 0 if m.get("primary") else 1)

    return min(monitors, key=_dist)


def monitor_for_point(px, py, monitors):
    """점이 속한 모니터(작업 영역 → 전체 영역 순). 없으면 가장 가까운 모니터."""
    if not monitors:
        return _fallback_monitor()
    for m in monitors:
        wx, wy, ww, wh = work_area_of(m)
        if wx <= px < wx + ww and wy <= py < wy + wh:
            return m
    for m in monitors:
        if m["x"] <= px < m["x"] + m["w"] and m["y"] <= py < m["y"] + m["h"]:
            return m
    return pick_monitor(px, py, 1, 1, monitors)


def get_monitor_work_area(x, y, w, h, monitors=None):
    """(x, y, w, h) 창이 속한 모니터의 작업 영역 (wx, wy, ww, wh)."""
    ms = monitors if monitors is not None else get_monitors()
    m = pick_monitor(x, y, w, h, ms)
    return work_area_of(m)


def clamp_into_work(x, y, w, h, work):
    """창을 작업 영역 안으로 (창이 작업 영역보다 크면 시작점을 작업 영역 시작점에 맞춤)."""
    wx, wy, ww, wh = work
    if w >= ww:
        nx = wx
    else:
        nx = min(max(int(x), wx), wx + ww - int(w))
    if h >= wh:
        ny = wy
    else:
        ny = min(max(int(y), wy), wy + wh - int(h))
    return int(nx), int(ny)


def restore_window_position(x, y, w, h, monitors, scale=1.0, margin=24, top=60):
    """저장된 위치 복원: 모니터와 겹치면 그 모니터 rcWork 안에서 그대로(음수 좌표 보존),
    겹치는 모니터가 없으면(연결 해제된 모니터) 주 모니터 우상단으로 안전 복귀."""
    hit, best_area = None, 0
    for m in monitors:
        area = _rect_intersection(int(x), int(y), int(w), int(h), m["x"], m["y"], m["w"], m["h"])
        if area > best_area:
            hit, best_area = m, area
    if hit is None:
        hit = _primary_monitor(monitors)
        wx, wy, ww, wh = work_area_of(hit)
        nx = wx + ww - int(w) - int(round(margin * scale))
        ny = wy + int(round(top * scale))
        return clamp_into_work(nx, ny, w, h, (wx, wy, ww, wh))
    return clamp_into_work(x, y, w, h, work_area_of(hit))


def fit_window_to_monitor(w, h, x, y, monitors, min_w, min_h, scale=1.0, max_ratio=MAX_SCREEN_RATIO):
    """창 중심이 속한 모니터의 rcWork 95% 기준으로 크기 제한 + 그 작업 영역 안으로 위치 보정."""
    cx, cy = x + w / 2.0, y + h / 2.0
    m = monitor_for_point(cx, cy, monitors) if monitors else _fallback_monitor()
    wx, wy, ww, wh = work_area_of(m)
    max_w = max(int(min_w), int(ww * max_ratio))
    max_h = max(int(min_h), int(wh * max_ratio))
    nw, nh = clamp_window_size(w, h, min_w, min_h, max_w, max_h)
    nx, ny = clamp_into_work(x, y, nw, nh, (wx, wy, ww, wh))
    return nw, nh, nx, ny


def format_geometry(w, h, x, y):
    """Tk Windows 다중 모니터 절대 좌표 geometry 문자열을 만든다.

    Tk의 wm geometry에서 '-420'은 '화면 오른쪽/아래에서 420px'라는 다른 뜻이 된다.
    음수 절대 좌표(왼쪽 모니터 x<0, 세로형 모니터 y<0)는 '+' rootflag 뒤에 부호 있는
    값을 붙여 '+-420' 형태로 써야 한다(Tk가 wm geometry로 돌려주는 형식과 동일).
    - (420, 660, 100, 40)   -> '420x660+100+40'
    - (420, 660, -420, 40)  -> '420x660+-420+40'
    - (420, 660, 100, -400) -> '420x660+100+-400'
    """
    return "%dx%d%s" % (int(w), int(h), format_position(x, y))


def format_position(x, y):
    """Tk 절대 위치 문자열: '+x+y', 음수는 '+-x' / '+-y' (예: '+-420+-400')."""
    def _axis(v):
        v = int(v)
        return ("+%d" % v) if v >= 0 else ("+-%d" % (-v))

    return _axis(x) + _axis(y)


# ----------------------------------------------------------------------------
# Tier level helpers (6 / 7 / 8 / 9렙 배치도)
# ----------------------------------------------------------------------------
def tier_level_keys(r):
    lv = r.get("levels") if isinstance(r, dict) else None
    if not isinstance(lv, dict):
        return []
    keys = [k for k, v in lv.items()
            if isinstance(v, dict) and isinstance(v.get("board"), list) and v.get("board")]
    return sorted(keys, key=lambda k: int(k) if str(k).isdigit() else 999)


def tier_default_level(r):
    """기본 선택 레벨: defaultLevel(리롤/패스트 덱 지정) → 없으면 최종 보드 기물 수와 같은 레벨."""
    keys = tier_level_keys(r)
    if not keys:
        return None
    dl = r.get("defaultLevel") if isinstance(r, dict) else None
    if dl is not None and str(dl) in keys:
        return str(dl)
    n = len(r.get("board") or [])
    if str(n) in keys:
        return str(n)
    return keys[-1]


def tier_level_data(r, level=None):
    """(board, empty, tip, level_key) — 레벨 데이터가 있으면 그 레벨, 없으면 기존 최종 보드."""
    keys = tier_level_keys(r)
    lv_key = str(level) if level is not None and str(level) in keys else tier_default_level(r)
    entry = (r.get("levels") or {}).get(lv_key) if lv_key else None
    if isinstance(entry, dict):
        return (entry.get("board") or [], entry.get("empty") or r.get("empty") or [],
                entry.get("tip") or r.get("posTip") or "", lv_key)
    return r.get("board") or [], r.get("empty") or [], r.get("posTip") or "", lv_key


def meta_deck_haystack(r):
    """메타 덱 검색용 문자열: 덱 이름·설명·시너지 키워드·등장 챔피언 전체."""
    if not isinstance(r, dict):
        return ""
    parts = [str(r.get(k, "") or "") for k in ("name", "desc", "style", "tier", "source",
                                                 "tgName", "tgNameKo", "tgPlay", "tgPlayKo", "tgDiff", "tgDiffKo")]
    keys = r.get("keys") or []
    if isinstance(keys, (list, tuple)):
        parts.append(" ".join(str(k) for k in keys))
    seen = set()
    boards = [r.get("board") or []]
    lv = r.get("levels") or {}
    if isinstance(lv, dict):
        for v in lv.values():
            if isinstance(v, dict):
                boards.append(v.get("board") or [])
    for b in boards:
        for u in b:
            nm = u.get("name") if isinstance(u, dict) else None
            if nm and nm not in seen:
                seen.add(nm)
                parts.append(str(nm))
    return " ".join(parts).lower()


def meta_matches(r, query):
    """검색어가 덱 이름·챔피언·시너지 어디든 포함되면 True (공백 무시)."""
    q = str(query or "").strip().lower()
    if not q:
        return True
    hay = meta_deck_haystack(r)
    if q in hay:
        return True
    qc = "".join(q.split())
    return bool(qc) and qc in "".join(hay.split())


def meta_metric_text(r):
    """카드 한 줄 지표: 스타일·레벨 · 평균등수 · 순방% · 승률% · 픽률 · 판수."""
    if not isinstance(r, dict):
        return ""
    parts = []
    style = r.get("style")
    if style:
        dl = r.get("defaultLevel")
        parts.append((str(style) + (" " + str(dl) + "렙" if dl else "")))
    if isinstance(r.get("avg"), (int, float)):
        parts.append("%.2f등" % float(r["avg"]))
    if isinstance(r.get("top4"), (int, float)):
        parts.append("순방 %s%%" % (r["top4"],))
    if isinstance(r.get("win"), (int, float)):
        parts.append("승률 %s%%" % (r["win"],))
    if r.get("play") is not None:
        parts.append("픽률 %s/8" % (r["play"],))
    games = r.get("games")
    if isinstance(games, (int, float)) and games > 0:
        parts.append("%.1f만판" % (games / 10000.0) if games >= 10000 else "%d판" % games)
    if r.get("tgTier"):
        tg = "tftguides #%s %s" % (r.get("tgRank", ""), r.get("tgTier"))
        if r.get("tgPlayKo") or r.get("tgPlay"):
            tg += " · " + str(r.get("tgPlayKo") or r.get("tgPlay"))
        if r.get("tgDiffKo") or r.get("tgDiff"):
            tg += " · " + str(r.get("tgDiffKo") or r.get("tgDiff"))
        parts.append(tg)
    return " · ".join(parts)


# ----------------------------------------------------------------------------
# 초반템(Slam) calculator helpers (2~6 재료 조합 ₙC₂ · 순열 ₙP₂)
# ----------------------------------------------------------------------------
SLAM_TIER_ORDER = {"S": 0, "A": 1, "B": 2, "C": 3}
SUB_DIGITS = {"0": "₀", "1": "₁", "2": "₂", "3": "₃", "4": "₄",
              "5": "₅", "6": "₆", "7": "₇", "8": "₈", "9": "₉"}


def slam_to_sub(n):
    return "".join(SUB_DIGITS.get(ch, ch) for ch in str(n))


def slam_pair_key(a, b):
    return "+".join(sorted([str(a), str(b)]))


def slam_component_map(data):
    return {c.get("id"): c for c in (data.get("slam_components") or []) if c.get("id")}


def slam_item_lookup(data):
    out = {}
    for it in (data.get("slam_items") or []):
        out[slam_pair_key(it.get("a"), it.get("b"))] = it
    return out


def slam_combos(picked, data):
    """선택 재료(중복 가능)에서 서로 다른 2개 조합 → 티어 S→A→B→C, 순방률 내림차순 + 남는 재료."""
    lookup = slam_item_lookup(data)
    out = []
    seen = set()
    n = len(picked or [])
    for i in range(n):
        for j in range(i + 1, n):
            key = slam_pair_key(picked[i], picked[j])
            if key in seen:
                continue
            seen.add(key)
            it = lookup.get(key)
            if not it:
                continue
            left = [picked[k] for k in range(n) if k != i and k != j]
            out.append({"item": it, "left": left})
    out.sort(key=lambda x: (SLAM_TIER_ORDER.get(x["item"].get("tier"), 9),
                            -float(x["item"].get("top4") or 0)))
    return out


def slam_math(picked, data, max_slots=3):
    """조합 ₙC₂ · 순열 ₙP₂ 수치와 실제 가능 조합 목록."""
    n = len(picked or [])
    display_n = max(n, int(max_slots or 0))
    combos = slam_combos(picked, data)
    return {
        "picked": n,
        "display_n": display_n,
        "comb": display_n * (display_n - 1) // 2,
        "perm": display_n * (display_n - 1),
        "theoretical_comb": n * (n - 1) // 2,
        "actual_comb": len(combos),
        "combos": combos,
    }


# ---------------------------------------------------------------------------
# 초반 기물 + 템 → 시너지·덱 추천기 (public/tft-coach/starter.js 와 동일 규칙)
# ---------------------------------------------------------------------------
STARTER_BOARD_ALIAS = {
    "그브": "그레이브즈", "미포": "미스 포츈", "문도": "문도 박사",
    "트페": "트위스티드 페이트", "트리": "트리스타나", "아칼리": "아칼리 (K/DA)",
}
STARTER_ITEM_ALIAS = {
    "크라켄": "크라켄의 분노", "거결": "거인의 결의", "쇼진": "쇼진의 창", "피바": "피바라기",
    "무대": "무한의 대검", "라위": "최후의 속삭임", "정손": "정의의 손길", "블루": "푸른 파수꾼",
    "밤끝": "밤의 끝자락", "모렐로": "모렐로노미콘", "공허": "공허의 지팡이", "철퇴": "타격대의 철퇴",
    "스테락": "스테락의 도전", "굳심": "굳건한 심장", "수맹": "수호자의 맹세", "여명": "은빛 여명",
    "도리깨": "스트라이커의 도리깨", "가고일": "가고일 돌갑옷", "내셔": "내셔의 이빨",
    "구인수": "구인수의 격노검", "덤불": "덤불 조끼",
}
STARTER_SPECIAL_ITEMS = ["학살자 상징", "스타 제조기 상징", "경호대 상징", "신속타격대 상징", "은빛 여명"]
STARTER_QUICK_ITEMS = [
    "무한의 대검", "최후의 속삭임", "구인수의 격노검", "크라켄의 분노", "쇼진의 창", "거인의 결의",
    "피바라기", "학살자 상징", "정령의 형상", "크라운가드", "워모그의 갑옷", "굳건한 심장",
]
STARTER_TIER_SCORE = {"OP": 6.0, "S": 4.5, "A": 3.0, "B": 1.5, "C": -4.5, "X": -6.0}
STARTER_TIER_ORDER = {"OP": 0, "S": 1, "A": 2, "B": 3, "C": 4, "X": 5}
STARTER_TIER_LABEL = {"OP": "OP", "S": "S", "A": "A", "B": "B", "C": "C", "X": "주의"}
STARTER_ROLE_KO = {"carry": "메인캐리", "tank": "탱커", "sub": "서브", "sup": "서포터"}
STARTER_MAX_CHAMPS = 5
STARTER_MAX_COPIES = 9       # 같은 기물 최대 장수 (5종 제한과 별개 — 페어가 다른 기물 자리를 막지 않는다)
STARTER_MAX_ITEM_QTY = 4     # 완성템 한 종당 최대 장수 (기본 재료와 같은 0~4)
STARTER_MAX_COMPS = 4
# 리롤 덱 한정 중복(페어·성급) 가산표 — starter.js REROLL_BONUS 와 동일
STARTER_REROLL_BONUS = {
    "carry": {"star": 1.2, "pair": 2.5, "step": 0.5, "cap": 4.0},
    "tank": {"star": 0.6, "pair": 1.5, "step": 0.3, "cap": 2.4},
    "sub": {"star": 0.3, "pair": 0.8, "step": 0.2, "cap": 1.4},
}
STARTER_AD_ITEMS = set([
    "무한의 대검", "최후의 속삭임", "거인 학살자", "죽음의 검", "쇼진의 창", "피바라기",
    "스테락의 도전", "밤의 끝자락", "크라켄의 분노", "구인수의 격노검", "타격대의 철퇴",
    "마법공학 총검", "학살자 상징", "은빛 여명", "황금 징수기", "거대한 히드라",
    "도박꾼의 칼날", "스트라이커의 도리깨",
])
STARTER_AP_ITEMS = set([
    "라바돈의 죽음모자", "대천사의 지팡이", "공허의 지팡이", "모렐로노미콘", "보석 건틀릿",
    "내셔의 이빨", "이온 충격기", "붉은 덩굴정령", "크라운가드", "스타 제조기 상징",
    "새벽의 핵", "구인수의 격노검",
])
STARTER_TANK_ITEMS = set([
    "가고일 돌갑옷", "워모그의 갑옷", "정령의 형상", "수호자의 맹세", "굳건한 심장",
    "저녁갑주", "덤불 조끼", "적응형 투구", "태양불꽃 망토", "용의 발톱",
    "크라운가드", "수은", "구원", "경호대 상징", "신속타격대 상징",
])


def _js_round(v, digits=0):
    """JS Math.round 와 같은 반올림(0.5는 올림)."""
    import math
    m = 10 ** digits
    x = float(v) * m
    r = int(math.floor(x + 0.5)) if x >= 0 else -int(math.floor(-x + 0.5))
    return r / m if digits else r


def starter_parse_traits(text):
    if not text:
        return []
    return [t.strip() for t in re.split(r"[·,/]", str(text)) if t.strip()]


def starter_board_champs(comp):
    out = []
    for b in (comp.get("board") or []):
        name = STARTER_BOARD_ALIAS.get(b.get("name", ""), b.get("name", ""))
        out.append({"name": name, "role": b.get("role", "sub")})
    return out


def starter_profile(comp, by_name, tips, item_names):
    prof = {}
    for b in starter_board_champs(comp):
        ch = by_name.get(b["name"])
        if not ch:
            continue
        role = b["role"]
        rw = 1.0 if role == "carry" else (0.55 if role == "tank" else 0.3)
        for it in (ch.get("items") or []):
            it = STARTER_ITEM_ALIAS.get(it, it)
            if it in item_names:
                prof[it] = max(prof.get(it, 0.0), rw)
        tip = tips.get(b["name"]) or {}
        bis = tip.get("bis") or ""
        if bis:
            for tok in re.split(r"[·+/(),>\s]+", str(bis)):
                tok = tok.strip()
                if not tok:
                    continue
                tok = STARTER_ITEM_ALIAS.get(tok, tok)
                if tok in item_names:
                    prof[tok] = max(prof.get(tok, 0.0), rw * 0.9)
    return prof


def starter_demand(comp, by_name, tips, item_names):
    """덱이 그 완성템을 몇 장까지 원하는지 (기물 1명 기준 최대 요구 장수 · items 목록과 bis 문구의 반복 횟수)."""
    dem = {}
    for b in starter_board_champs(comp):
        ch = by_name.get(b["name"])
        if not ch:
            continue
        counts, bcnt = {}, {}
        for it in (ch.get("items") or []):
            it = STARTER_ITEM_ALIAS.get(it, it)
            if it in item_names:
                counts[it] = counts.get(it, 0) + 1
        tip = tips.get(b["name"]) or {}
        bis = tip.get("bis") or ""
        if bis:
            for tok in re.split(r"[·+/(),>\s]+", str(bis)):
                tok = tok.strip()
                if not tok:
                    continue
                num = 1
                mm = re.match(r"^(\d+)(.+)$", tok)
                if mm:
                    num = int(mm.group(1)) or 1
                    tok = mm.group(2)
                tok = STARTER_ITEM_ALIAS.get(tok, tok)
                if tok in item_names:
                    bcnt[tok] = bcnt.get(tok, 0) + num
        for name in list(counts.keys()) + [k for k in bcnt.keys() if k not in counts]:
            n = max(counts.get(name, 0), bcnt.get(name, 0))
            if n > dem.get(name, 0):
                dem[name] = n
    for name in list(dem.keys()):
        dem[name] = max(1, min(STARTER_MAX_ITEM_QTY, dem[name]))
    return dem


def starter_ctx(data):
    champs = data.get("CHAMPIONS") or []
    by_name = {c.get("name"): c for c in champs}
    comps = data.get("META_TIERS") or []
    tips = data.get("CHAMP_TIPS") or {}
    slam_items = data.get("slam_items") or []
    recipes = {}
    for it in slam_items:
        if it.get("name"):
            recipes[it["name"]] = (it.get("a"), it.get("b"))
    item_names = set(recipes.keys()) | set(STARTER_SPECIAL_ITEMS)
    order = {"S": 0, "A": 1, "B": 2, "C": 3}
    all_items = [it.get("name") for it in sorted(
        slam_items, key=lambda it: (order.get(it.get("tier"), 9), -float(it.get("top4") or 0)))]
    for sp in STARTER_SPECIAL_ITEMS:
        if sp not in all_items:
            all_items.append(sp)
    return {
        "champs": champs,
        "by_name": by_name,
        "comps": comps,
        "trait_min": data.get("TRAIT_MIN") or {},
        "unique_traits": set(data.get("UNIQUE_TRAITS") or []),
        "tips": tips,
        "components": data.get("slam_components") or [],
        "slam_items": slam_items,
        "recipes": recipes,
        "item_names": item_names,
        "all_items": all_items,
        "profiles": [starter_profile(c, by_name, tips, item_names) for c in comps],
        "demands": [starter_demand(c, by_name, tips, item_names) for c in comps],
    }


def _starter_norm_star(v):
    try:
        n = int(float(v))
    except Exception:
        n = 1
    return 3 if n >= 3 else (2 if n == 2 else 1)


def _starter_norm_qty(v, cap=STARTER_MAX_COPIES):
    try:
        n = int(float(v))
    except Exception:
        n = 1
    if n <= 0:
        n = 1
    return min(cap, n)


def starter_normalize_selected(sel):
    """[{name, star:1~3, qty:1~9}] — 같은 이름은 qty 를 합치고 별 등급은 큰 쪽 유지 (starter.js 와 동일)."""
    out, idx = [], {}
    for s in (sel or []):
        if isinstance(s, dict):
            name = s.get("name") or ""
            star = _starter_norm_star(s.get("star", 1))
            qty = _starter_norm_qty(s.get("qty", 1))
        else:
            name = str(s or "")
            star = 1
            qty = 1
        if not name:
            continue
        if name in idx:
            cur = out[idx[name]]
            cur["qty"] = min(STARTER_MAX_COPIES, cur["qty"] + qty)
            if star > cur["star"]:
                cur["star"] = star
            continue
        if len(out) >= STARTER_MAX_CHAMPS:
            continue
        idx[name] = len(out)
        out.append({"name": name, "star": star, "qty": qty})
    return out


def starter_normalize_picked(picked):
    """완성템 {name: qty 1~4} — 옛 배열(["무한의 대검", ...]) 과 중복 배열 모두 읽는다."""
    out = {}

    def put(name, q):
        if not name:
            return
        try:
            n = int(float(q))
        except Exception:
            n = 0
        n = max(0, min(STARTER_MAX_ITEM_QTY, n))
        if n <= 0:
            return
        out[name] = min(STARTER_MAX_ITEM_QTY, out.get(name, 0) + n)

    if isinstance(picked, (list, tuple)):
        for x in picked:
            if isinstance(x, str):
                put(x, 1)
            elif isinstance(x, dict) and x.get("name"):
                put(x.get("name"), 1 if x.get("qty") is None else x.get("qty"))
    elif isinstance(picked, dict):
        for k, v in picked.items():
            put(k, v)
    return out


def starter_normalize_comps(cc):
    out = {}
    for k, v in (cc or {}).items():
        try:
            n = int(v)
        except Exception:
            n = 0
        n = max(0, min(STARTER_MAX_COMPS, n))
        if n > 0:
            out[k] = n
    return out


def starter_calc_traits(selected, data, ctx=None):
    """시너지는 '이름당 1회'만 센다 — 잭스 1★ ×2 이어도 경호대·EDM·신속타격대는 각각 1 (실제 TFT 규칙)."""
    c = ctx or starter_ctx(data)
    sel = starter_normalize_selected(selected)
    counts, src = {}, {}
    for s in sel:
        ch = c["by_name"].get(s["name"])
        if not ch:
            continue
        for t in starter_parse_traits(ch.get("traits", "")):
            if t in c["unique_traits"] or t not in c["trait_min"]:
                continue
            counts[t] = counts.get(t, 0) + 1
            src.setdefault(t, []).append(s["name"])
    rows = []
    for t, cnt in counts.items():
        need = int(c["trait_min"].get(t, 2) or 2)
        status = "active" if cnt >= need else ("close" if cnt == need - 1 else "far")
        rows.append({
            "t": t, "cnt": cnt, "need": need, "status": status, "src": src[t],
            "next": [] if status == "active" else starter_next_units(t, sel, data, ctx=c),
        })
    order = {"active": 0, "close": 1, "far": 2}
    rows.sort(key=lambda r: (order[r["status"]], -(r["cnt"] / float(r["need"])), r["t"]))
    return rows


def starter_next_units(trait, selected, data, limit=4, ctx=None):
    c = ctx or starter_ctx(data)
    cur = {s["name"] for s in starter_normalize_selected(selected)}
    out = []
    for ch in c["champs"]:
        if ch.get("name") in cur:
            continue
        cost = int(ch.get("cost") or 0)
        if cost > 5:
            continue
        if trait not in starter_parse_traits(ch.get("traits", "")):
            continue
        note = str(ch.get("note") or "")
        out.append({"name": ch.get("name"), "cost": cost, "unlock": "해금" in note,
                    "traits": starter_parse_traits(ch.get("traits", ""))})
    out.sort(key=lambda u: (u["cost"], u["name"]))
    return out[:limit]


def starter_find_linkers(selected, traits, data, ctx=None):
    c = ctx or starter_ctx(data)
    close = {r["t"] for r in (traits or []) if r.get("status") == "close"}
    if len(close) < 2:
        return []
    cur = {s["name"] for s in starter_normalize_selected(selected)}
    out = []
    for ch in c["champs"]:
        if ch.get("name") in cur or int(ch.get("cost") or 0) > 5:
            continue
        tr = [t for t in starter_parse_traits(ch.get("traits", "")) if t in close]
        if len(tr) >= 2:
            note = str(ch.get("note") or "")
            out.append({"name": ch.get("name"), "cost": int(ch.get("cost") or 0), "traits": tr, "unlock": "해금" in note})
    out.sort(key=lambda u: (-len(u["traits"]), u["cost"], u["name"]))
    return out[:4]


def starter_craftable_names(comp_counts, data, ctx=None):
    c = ctx or starter_ctx(data)
    cc = starter_normalize_comps(comp_counts)
    out = set()
    for it in c["slam_items"]:
        a, b = it.get("a"), it.get("b")
        ok = (cc.get(a, 0) >= 2) if a == b else (cc.get(a, 0) >= 1 and cc.get(b, 0) >= 1)
        if ok:
            out.add(it.get("name"))
    return out


def starter_best_holders(item_name, selected, data, ctx=None):
    c = ctx or starter_ctx(data)
    sel = starter_normalize_selected(selected)
    is_ad = item_name in STARTER_AD_ITEMS
    is_ap = item_name in STARTER_AP_ITEMS
    is_tank = item_name in STARTER_TANK_ITEMS
    out = []
    for s in sel:
        ch = c["by_name"].get(s["name"])
        if not ch:
            continue
        bis = False
        for it in (ch.get("items") or []):
            if STARTER_ITEM_ALIAS.get(it, it) == item_name:
                bis = True
        tip = c["tips"].get(s["name"]) or {}
        bis_txt = str(tip.get("bis") or "")
        if not bis and bis_txt and item_name in bis_txt:
            bis = True
        if not bis and bis_txt:
            for tok in re.split(r"[·+/(),>\s]+", bis_txt):
                tok = STARTER_ITEM_ALIAS.get(tok.strip(), tok.strip())
                if tok == item_name:
                    bis = True
        role = str(ch.get("role") or "")
        role_fit = (is_tank and "탱커" in role) or (is_ad and "공격력" in role) or (is_ap and "주문력" in role)
        score = (6.0 if bis else 0.0) + (2.0 if role_fit else 0.0) + (1.2 * (s["star"] - 1) if s["star"] > 1 else 0.0)
        if not bis and not role_fit:
            score += 0.3
        out.append({"name": s["name"], "star": s["star"], "qty": s.get("qty", 1),
                    "why": "BiS" if bis else ("역할 적합" if role_fit else "홀더"), "score": score})
    out.sort(key=lambda h: (-h["score"], h["name"]))
    return out[:2]


def starter_craftable_slams(comp_counts, selected, data, ctx=None):
    c = ctx or starter_ctx(data)
    cc = starter_normalize_comps(comp_counts)
    can = starter_craftable_names(cc, data, c)
    comp_name = {x.get("id"): x.get("name") for x in c["components"]}
    tier_ord = {"S": 0, "A": 1, "B": 2, "C": 3}
    out = []
    for it in c["slam_items"]:
        if it.get("name") not in can:
            continue
        out.append({
            "name": it.get("name"), "tier": it.get("tier", ""),
            "top4": float(it.get("top4") or 0), "avg": float(it.get("avg") or 0),
            "tag": it.get("tag", ""), "note": it.get("note", ""), "act": it.get("act", ""),
            "need": [it.get("a"), it.get("b")],
            "need_names": [comp_name.get(it.get("a"), it.get("a")), comp_name.get(it.get("b"), it.get("b"))],
            "holders": starter_best_holders(it.get("name"), selected, data, c),
        })
    out.sort(key=lambda s: (tier_ord.get(s["tier"], 9), -s["top4"], s["name"]))
    return out


def _starter_reroll_bucket(role):
    return "carry" if role == "carry" else ("tank" if role == "tank" else "sub")


def _starter_copy_weight(qty):
    """중복 장수의 완만한 가중 (1장 1.0 · 2장 1.35 · 3장 1.70 · ··· 최대 5장분 2.4)."""
    try:
        q = int(qty)
    except Exception:
        q = 1
    return 1.0 + 0.35 * min(max(0, q - 1), 4)


def _starter_star_weight(star):
    return 1.0 if star >= 2 else 0.8


def starter_score_comp(comp, idx, sel, cc, picked, c):
    prof = c["profiles"][idx]
    demands = c.get("demands") or []
    demand = demands[idx] if idx < len(demands) else {}
    sel_map = {s["name"]: s for s in sel}
    bc = starter_board_champs(comp)
    is_reroll = comp.get("style") == "리롤"

    # 1) 기물 일치: 캐리 12 · 탱커 8 · 서브/서포터 6 (1★ ×1.0 · 2★ ×1.2 · 3★ ×1.4)
    #    + 리롤 덱 한정 중복 가산: 성급(2★·3★) + 같은 기물 2장 이상(페어 보유·중복 ×N)
    champ_score = 0.0
    dup_bonus = 0.0
    hits = []
    pairs = []
    for b in bc:
        s = sel_map.get(b["name"])
        if not s:
            continue
        qty = int(s.get("qty") or 1)
        base = 12.0 if b["role"] == "carry" else (8.0 if b["role"] == "tank" else 6.0)
        champ_score += base * (1.0 + 0.2 * (s["star"] - 1))
        hits.append({"name": b["name"], "role": b["role"], "star": s["star"], "qty": qty,
                     "cost": int((c["by_name"].get(b["name"]) or {}).get("cost") or 0)})
        if is_reroll:
            rb = STARTER_REROLL_BONUS[_starter_reroll_bucket(b["role"])]
            star_bonus = rb["star"] * (s["star"] - 1) if s["star"] > 1 else 0.0
            pair_bonus = min(rb["cap"], rb["pair"] + rb["step"] * max(0, qty - 2)) if qty >= 2 else 0.0
            dup_bonus += star_bonus + pair_bonus
            if qty >= 2:
                pairs.append({
                    "name": b["name"], "qty": qty, "star": s["star"], "role": b["role"],
                    "bonus": _js_round(star_bonus + pair_bonus, 2),
                    "label": "페어 보유" if qty == 2 else "중복 ×%d" % qty,
                })

    comp_traits = {}
    for b in bc:
        ch = c["by_name"].get(b["name"])
        if not ch:
            continue
        for t in starter_parse_traits(ch.get("traits", "")):
            if t in c["unique_traits"] or t not in c["trait_min"]:
                continue
            comp_traits[t] = comp_traits.get(t, 0) + 1
    # 선택 기물의 시너지 (이름당 1회 — 중복 장수는 시너지에 반영하지 않는다. 2 잭스도 경호대 1)
    sel_traits = {}
    for s in sel:
        ch = c["by_name"].get(s["name"])
        if not ch:
            continue
        for t in starter_parse_traits(ch.get("traits", "")):
            if t in c["unique_traits"] or t not in c["trait_min"]:
                continue
            sel_traits[t] = sel_traits.get(t, 0) + 1
    # 2) 시너지: 덱에서 실제로 켜지는 공유 시너지 +8 (선택 2명↑ +2) · 안 켜지는 공유 시너지 +1.5
    trait_score = 0.0
    shared_active, shared_inc = [], []
    for t, cnt in sel_traits.items():
        if t not in comp_traits:
            continue
        need = int(c["trait_min"].get(t, 2) or 2)
        if comp_traits[t] >= need:
            trait_score += 8.0 + (2.0 if cnt >= 2 else 0.0)
            shared_active.append(t)
        else:
            trait_score += 1.5
            shared_inc.append(t)

    # 3) 템 궁합 — 보유 완성템은 장수(qty)까지 반영
    #    첫 장 w×20 · 중복 장은 덱이 그 장수만큼 요구하면 w×20×0.8, 요구하지 않으면 w×20×0.3
    pk = starter_normalize_picked(picked)
    owned = {n: q for n, q in pk.items() if n in c["item_names"]}
    craft = starter_craftable_names(cc, None, c)
    item_score = 0.0
    matched = []
    matched_qty = {}
    for it, w in prof.items():
        q = owned.get(it, 0)
        if q > 0:
            item_score += w * 20.0
            matched.append(it)
            matched_qty[it] = q
            dm = int(demand.get(it) or 1)
            for k in range(2, q + 1):
                item_score += w * 20.0 * (0.8 if dm >= k else 0.3)
        elif it in craft:
            item_score += w * 17.0
            matched.append(it)
            matched_qty[it] = 1
        elif it in c["recipes"]:
            a, b = c["recipes"][it]
            have = (1 if cc.get(a, 0) > 0 else 0) + (1 if (cc.get(a, 0) > 1 if a == b else cc.get(b, 0) > 0) else 0)
            if have:
                item_score += w * 20.0 * 0.35 * (have / 2.0)
    # 궁합 %: 보유 완성템 1.0(장수만큼 토큰 · 덱 요구 장수를 넘는 장은 0.5) · 재료 0.6 토큰이 덱 프로필에 걸리는 비율 → 항상 0~1
    tokens = []
    for n, q in owned.items():
        for k in range(1, q + 1):
            tokens.append(("item", n, k))
    for cid, cnt in cc.items():
        for _ in range(cnt):
            tokens.append(("comp", cid, 1))
    match_tok = 0.0
    total_tok = 0.0
    for kind, key, kk in tokens:
        wt = 1.0 if kind == "item" else 0.6
        total_tok += wt
        if kind == "item":
            if key not in prof:
                continue
            if kk <= 1:
                match_tok += wt
            else:
                dm2 = int(demand.get(key) or 1)
                match_tok += wt * (1.0 if dm2 >= kk else 0.5)
        else:
            hit = False
            for it in prof:
                r = c["recipes"].get(it)
                if r and (r[0] == key or r[1] == key):
                    hit = True
            if hit:
                match_tok += wt
    item_ratio = (match_tok / total_tok) if total_tok else 0.0

    # 기물 궁합 비율: 중복 장수는 완만한 가중(copyWeight)으로만 반영 → hit_w/denom 은 항상 0~1
    denom = sum(_starter_star_weight(s["star"]) * _starter_copy_weight(s.get("qty", 1)) for s in sel)
    hit_w = sum(_starter_star_weight(h["star"]) * _starter_copy_weight(h.get("qty", 1)) for h in hits)
    champ_ratio = (hit_w / denom) if sel else 0.0
    tr_sum = 0.0
    for t in sel_traits:
        if t in shared_active:
            tr_sum += 1.0
        elif t in shared_inc:
            tr_sum += 0.4
    trait_ratio = (tr_sum / len(sel_traits)) if sel_traits else 0.0
    has_items = len(tokens) > 0
    if sel and has_items:
        match_pct = 100.0 * (0.30 * champ_ratio + 0.30 * trait_ratio + 0.40 * item_ratio)
    elif sel:
        match_pct = 100.0 * (0.50 * champ_ratio + 0.50 * trait_ratio)
    elif has_items:
        match_pct = 100.0 * item_ratio
    else:
        match_pct = 0.0

    # 4) 티어 · 평균 등수 보정
    tier = comp.get("tier", "")
    tier_score = float(STARTER_TIER_SCORE.get(tier, 0.0))
    avg = comp.get("avg") if isinstance(comp.get("avg"), (int, float)) else None
    if avg is not None:
        tier_score += (4.5 - avg) * 3.0
    total = champ_score + dup_bonus + trait_score + item_score + tier_score

    matched.sort(key=lambda it: (-prof.get(it, 0), it))
    missing = [it for it in prof if prof[it] >= 0.9 and it not in owned and it not in craft]
    missing.sort(key=lambda it: (-prof[it], it))
    carry_items = [it for it in prof if prof[it] >= 0.9]
    carry_items.sort(key=lambda it: -prof[it])

    return {
        "idx": idx, "name": comp.get("name", ""), "tier": tier,
        "tier_label": STARTER_TIER_LABEL.get(tier, tier),
        "total": _js_round(total, 2), "match_pct": _js_round(match_pct, 0),
        "champ_score": _js_round(champ_score, 1), "dup_bonus": _js_round(dup_bonus, 1),
        "trait_score": _js_round(trait_score, 1),
        "item_score": _js_round(item_score, 1), "tier_score": _js_round(tier_score, 1),
        "avg": avg, "top4": comp.get("top4") if isinstance(comp.get("top4"), (int, float)) else None,
        "style": comp.get("style", ""), "default_level": str(comp.get("defaultLevel", "") or ""),
        "tg_rank": comp.get("tgRank"), "tg_diff_ko": comp.get("tgDiffKo", ""),
        "source": comp.get("source", ""), "desc": comp.get("desc", ""), "pos_tip": comp.get("posTip", ""),
        "hits": hits, "pairs": pairs, "shared_active": shared_active, "shared_inc": shared_inc,
        "matched": matched, "matched_qty": matched_qty, "missing": missing, "carry_items": carry_items,
        "has_items": has_items, "board": bc,
    }


def _starter_josa(name, with_jong, no_jong):
    s = str(name or "")
    if not s:
        return no_jong
    code = ord(s[-1]) - 0xAC00
    if 0 <= code < 11172:
        return with_jong if code % 28 > 0 else no_jong
    return no_jong


def starter_tip(deck, selected, data, ctx=None):
    """추천 덱 카드의 1줄 다음 단계 전환 팁 (starter.js buildTip 과 동일)."""
    c = ctx or starter_ctx(data)
    sel = starter_normalize_selected(selected)
    carry_hit, other_hit = None, None
    for h in deck.get("hits") or []:
        if h["role"] == "carry" and not carry_hit:
            carry_hit = h
        elif not other_hit and h["role"] != "carry":
            other_hit = h
    carry_name = carry_hit["name"] if carry_hit else ""
    if not carry_name:
        for b in deck.get("board") or []:
            if b["role"] == "carry":
                carry_name = b["name"]
                break
    next_buys = []
    for b in deck.get("board") or []:
        if len(next_buys) >= 2:
            break
        if b["name"] == carry_name:
            continue
        if any(s["name"] == b["name"] for s in sel):
            continue
        ch = c["by_name"].get(b["name"]) or {}
        cost = int(ch.get("cost") or 0)
        if cost > 5:
            continue
        next_buys.append(b["name"] + ((" %d코" % cost) if cost else ""))
    first_item = deck["matched"][0] if deck.get("matched") else (deck["carry_items"][0] if deck.get("carry_items") else "핵심템")
    level_txt = (deck.get("default_level", "") + "렙") if deck.get("default_level") else ""
    nxt = "·".join(next_buys) if next_buys else "보드 채우기"
    if carry_hit and carry_hit["star"] >= 2:
        head = "%s %d★가 이미 메인 캐리 — %s 주고 %s까지 %s" % (carry_hit["name"], carry_hit["star"], first_item, nxt, level_txt or "운영")
    elif carry_hit:
        pair_head = " 페어 보유 —" if int(carry_hit.get("qty") or 1) >= 2 else ""
        head = "%s%s 2성 먼저 뽑고 %s 장착 → %s 추가" % (carry_hit["name"], pair_head, first_item, nxt)
    elif other_hit:
        head = "%s %d★은 %s·아이템 홀더로 두고 %s에게 %s 넘기는 전환" % (
            other_hit["name"], other_hit["star"], STARTER_ROLE_KO.get(other_hit["role"], "서브"), carry_name, first_item)
    elif sel:
        head = "%s%s 아이템 홀더로 쓰고 %s 캐리로 전환 — %s 필요" % (
            sel[0]["name"], _starter_josa(sel[0]["name"], "은", "는"), carry_name, first_item)
    else:
        head = "%s 캐리 덱 — %s부터" % (carry_name, first_item)
    if next_buys and next_buys[0].split(" ")[0] not in head and level_txt:
        head += " (%s)" % level_txt
    return "→ " + head


def starter_recommend(selected, comp_counts, picked_items, data, top_n=5, ctx=None):
    """초반 기물·재료·완성템 → 시너지 · 조합템 · 추천 최종 덱 Top N."""
    c = ctx or starter_ctx(data)
    sel = starter_normalize_selected(selected)
    cc = starter_normalize_comps(comp_counts)
    pk = starter_normalize_picked(picked_items)
    picked = {n: q for n, q in pk.items() if n in c["item_names"]}
    rows = [starter_score_comp(comp, i, sel, cc, picked, c) for i, comp in enumerate(c["comps"])]
    rows.sort(key=lambda r: (
        -r["total"],
        r["avg"] if r["avg"] is not None else 9.0,
        -(r["top4"] if r["top4"] is not None else -1.0),
        r["idx"],
    ))
    traits = starter_calc_traits(sel, data, c)
    decks = rows[:top_n]
    for d in decks:
        d["tip"] = starter_tip(d, sel, data, c)
    return {
        "selected": sel,
        "comps": cc,
        "picked": picked,
        "traits": traits,
        "linkers": starter_find_linkers(sel, traits, data, c),
        "slams": starter_craftable_slams(cc, sel, data, c),
        "decks": decks,
        "deck_count": len(rows),
    }


def starter_pretty_recommend(res):
    """디버그/테스트용 한 줄 요약 목록."""
    return [d["name"] for d in res.get("decks") or []]


# ---------------------------------------------------------------------------
# v1.0.6 — 해금 조건 · 데드라인 경고 (웹·미니앱 starter.js 와 동일 규칙)
# stage = 이 스테이지 안에 해금을 마쳐야 하는 마감 스테이지 (5 = 5스테이지+)
# cond  = tft_data.json CHAMPIONS note("해금: …") 원문 · deadline/alert = 운영 가이드
# ---------------------------------------------------------------------------
UNLOCK_STAGE_CHIPS = [("auto", "자동"), ("2", "2스테이지"), ("3", "3스테이지"), ("4", "4스테이지"), ("5", "5스테이지+")]
UNLOCK_INFO = {
    "세라핀": {"stage": 2, "deadline": "2-7 전", "alert": "2-7 전 리롤 4회 필수! 놓치면 6렙 리롤 타이밍 붕괴"},
    "나서스": {"stage": 2, "deadline": "2-5 전", "alert": "2-5 전 클래식 챔피언에게 아이템 1개 장착! 놓치면 나서스 리롤 시작 불가"},
    "코부코": {"stage": 2, "deadline": "2-7 전", "alert": "2-7 전 아이템 1개 장착한 2성 직스! 초반 직스 2성 확보"},
    "레나타 글라스크": {"stage": 3, "deadline": "3-2 전", "alert": "3-2 전 클래식·안무가 기물에 아이템 장착! 늦으면 프론트맨 보드가 흔들림"},
    "룰루": {"stage": 3, "deadline": "3-5 전", "alert": "3-5 전 하이퍼팝 활성 상태로 스킬 10회! 하이퍼팝 보드 먼저 깔기"},
    "사미라": {"stage": 3, "deadline": "3-5 전", "alert": "3-5 전 클래식·무법자·재주꾼 기물에 아이템 2개! 놓치면 캐리 전환"},
    "애니": {"stage": 3, "deadline": "3-5 전", "alert": "3-5 전 애니 2성 + 템 1개! 티버 해금과 전쟁기계 앞라인 완성"},
    "애쉬": {"stage": 3, "deadline": "3-5 전", "alert": "3-5 전 비치 팝 챔피언에게 아이템 2개 장착! 놓치면 애쉬 리롤 불가"},
    "트리스타나": {"stage": 3, "deadline": "3-5 전", "alert": "3-5 전 하이퍼팝 활성 상태로 5킬! 트리스타나 2성으로 킬 적립"},
    "티버": {"stage": 3, "deadline": "3-5 전", "alert": "3-5 전 아이템 1개 장착한 2성 애니! 애니 2성 못 만들면 티버 합류 불가"},
    "갈리오": {"stage": 4, "deadline": "3-5~4-2 전", "alert": "7렙(3-5~4-2) 전 경호대/전쟁기계/프론트맨 활성!"},
    "신드라": {"stage": 4, "deadline": "3-5~4-2 전", "alert": "7렙(3-5~4-2) 전 비치 팝·안무가 별 레벨 합 달성!"},
    "이블린": {"stage": 4, "deadline": "3-5~4-2 전", "alert": "7렙(3-5~4-2) 전 서로 다른 K/DA·무법자 3명 배치!"},
    "베인": {"stage": 4, "deadline": "3-5~4-2 전", "alert": "7렙(3-5~4-2) 전 락·재주꾼 별 레벨 합 5!"},
    "알룬": {"stage": 4, "deadline": "3-5~4-2 전", "alert": "7렙(3-5~4-2) 전 서로 다른 HEARTSTEEL·신동 4명 배치!"},
    "알리스타": {"stage": 4, "deadline": "3-5~4-2 전", "alert": "7렙(3-5~4-2) 전 마법사/원딜에게 쇠사슬 조끼 장착!"},
    "야스오": {"stage": 4, "deadline": "3-5~4-2 전", "alert": "7렙(3-5~4-2) 전 True Damage·학살자 별 레벨 합 6!"},
    "자크": {"stage": 4, "deadline": "3-5~4-2 전", "alert": "7렙(3-5~4-2) 전 서로 다른 비치 팝/전쟁기계 5명 배치!"},
    "징크스": {"stage": 4, "deadline": "3-5~4-2 전", "alert": "7렙(3-5~4-2) 전 Ionic Spark·스타 제조기 기물에 템 3개 장착!"},
    "케일": {"stage": 4, "deadline": "3-5~4-2 전", "alert": "7렙(3-5~4-2) 전 서로 다른 펜타킬·신속타격대 4명 배치!"},
    "파이크": {"stage": 4, "deadline": "4-2 전", "alert": "7렙에서 85G 이상 모은 채 전투 종료! 4-2 전 골드 비축 필수"},
    "그웬": {"stage": 5, "deadline": "5-1 전", "alert": "5-1 전 Ionic Spark 팬 250회 응원 누적! 응원 놓치면 그웬 합류 불가"},
    "리 신": {"stage": 5, "deadline": "5-1 전", "alert": "자야를 보드에 둔 채 플레이어 피해 40 누적! 5-1 전 리 신 해금 필요"},
    "모데카이저": {"stage": 5, "deadline": "5-1 전", "alert": "5-1 전 서로 다른 펜타킬 별 레벨 합 9! 펜타킬 3성·2성으로 달성"},
    "블라디미르": {"stage": 5, "deadline": "5-1 전", "alert": "8렙에서 전방 2열에 챔피언 1명만 배치! 5-1 전 해금 필요"},
    "아칼리 (K/DA)": {"stage": 5, "deadline": "5-1 전", "alert": "5-1 전 서로 다른 K/DA 별 레벨 합 12! (True Damage 미해금 상태)"},
    "아칼리 (True Damage)": {"stage": 5, "deadline": "5-1 전", "alert": "5-1 전 True Damage 블링 320 누적! (K/DA 미해금 상태)"},
    "아펠리오스": {"stage": 5, "deadline": "5-1 전", "alert": "5-1 전 2성 알룬 또는 요네 확보! 하트스틸 7 완성의 전제 조건"},
    "잔나": {"stage": 5, "deadline": "5-1 전", "alert": "자야를 보드에 두고 이자 25G 획득! 50G 이자 운영하며 5-1 전 달성"},
    "탈리야": {"stage": 5, "deadline": "5-1 전", "alert": "5-1 전 각 단계 챔피언이 비치 팝 칸에서 시작! 비치 팝 보드 유지 필수"},
    "티모": {"stage": 5, "deadline": "5-1 전", "alert": "5-1 전 하이퍼팝 열광 900개 수집! 하이퍼팝 보드로 누적 필요"},
    "쓰레쉬": {"stage": 5, "deadline": "5-1 전", "alert": "5-1 전 클래식 보드로 적 275초 매료 누적!"},
    "오공": {"stage": 5, "deadline": "5-1 전", "alert": "자야를 보드에 두고 아군 피해 25000 누적! 5-1 전 오공 해금"},
    "내셔 남작": {"stage": 5, "deadline": "5-1 전", "alert": "5-1 전 앙상블 5명 + 말자하 피해 60000 누적! 놓치면 7코 내셔 남작 합류 불가"},
    "라칸": {"stage": 5, "deadline": "5-1 전", "alert": "8렙 도달 후 4연승 또는 3연패로 라칸 해금! 놓치면 9렙 타이밍 지연"},
    "소나": {"stage": 5, "deadline": "6-1 전 (10렙)", "alert": "10렙 + 콜라보 챔피언 20회 영감! 9렙 이후 경험치 운영 필수"},
    "스미치": {"stage": 5, "deadline": "5-1 전", "alert": "9렙에서 비고유 특성 9개 이상 활성! 루시안·갈리오·크산테·에코로 9시너지"},
    "말자하": {"stage": 5, "deadline": "5-1 전", "alert": "악기 5개 수집 + 말자하 피해 60000! 5-1 전 내셔 남작 해금 필요"},
}


def normalize_unlock_stage(v):
    if v is None:
        return None
    s = str(v).strip().lower()
    if s in ("", "auto", "none"):
        return None
    try:
        n = int(float(s))
    except Exception:
        return None
    if n < 2:
        return None
    return min(5, n)


def unlock_stage_key(v):
    n = normalize_unlock_stage(v)
    return "auto" if n is None else str(n)


def unlock_list():
    return list(UNLOCK_INFO.keys())


def unlock_info(name, data=None):
    meta = UNLOCK_INFO.get(name)
    if not meta:
        return None
    ch = None
    for c in (data or {}).get("CHAMPIONS") or []:
        if c.get("name") == name:
            ch = c
            break
    ch = ch or {}
    note = str(ch.get("note") or "").strip()
    cond = re.sub(r"^해금\s*:\s*", "", note)
    cond = re.sub(r"^해금\s+", "", cond)
    if not cond:
        cond = meta.get("cond", "")
    return {
        "name": name, "cost": int(ch.get("cost") or 0), "traits": ch.get("traits", ""),
        "cond": cond, "deadline": meta["deadline"], "stage": meta["stage"], "alert": meta["alert"],
    }


def unlock_level(stage, current_stage):
    st = normalize_unlock_stage(current_stage)
    if st is None:
        return "critical" if stage <= 2 else ("warn" if stage <= 4 else "info")
    if st < stage:
        return "warn" if st + 1 == stage else "info"
    return "critical"


def unlock_alert_line(info, level, overdue, st):
    if overdue:
        return "마감(%s) 지남 — 이미 해금 놓침 · 덱 전환 고려" % info["deadline"]
    if st is None:
        if level == "critical":
            return info["alert"]
        if level == "warn":
            return "지금 준비 — %s 마감" % info["deadline"]
        return ""
    if level == "critical":
        return info["alert"]
    if level == "warn":
        return "다음 스테이지 마감 — %s (%s)" % (info["cond"], info["deadline"])
    return ""


def unlock_alerts_for_comp(comp, current_stage="auto", data=None):
    """덱(메타 comp 또는 recommend 덱)에 등장하는 해금 기물·연관 해금(keys)의 조건·데드라인·경고."""
    st = normalize_unlock_stage(current_stage)
    out = {"comp_idx": None, "comp_name": "", "stage": st, "auto": st is None, "unlocks": [],
           "total": 0, "critical_count": 0, "warn_count": 0, "info_count": 0, "overdue_count": 0,
           "summary": "", "level": "info"}
    if not comp:
        return out
    comps = (data or {}).get("META_TIERS") or []
    raw = comp
    if raw.get("levels") is None and raw.get("keys") is None and isinstance(raw.get("idx"), int) and 0 <= raw["idx"] < len(comps):
        raw = comps[raw["idx"]]
    out["comp_idx"] = comp.get("idx") if comp.get("idx") is not None else raw.get("idx")
    out["comp_name"] = comp.get("name") or raw.get("name") or ""
    rel = {}

    def add(name, relation):
        if not name:
            return
        n = STARTER_BOARD_ALIAS.get(name, name)
        if n not in UNLOCK_INFO:
            return
        if n not in rel or relation == "board":
            rel[n] = relation

    for u in raw.get("board") or []:
        add(u.get("name"), "board")
    for lv in (raw.get("levels") or {}).values():
        for u in (lv or {}).get("board") or []:
            add(u.get("name"), "board")
    for k in raw.get("keys") or []:
        if k in UNLOCK_INFO and k not in rel:
            add(k, "related")
    unlocks = []
    for name, relation in rel.items():
        info = unlock_info(name, data)
        if not info:
            continue
        level = unlock_level(info["stage"], st)
        overdue = bool(st is not None and st > info["stage"])
        unlocks.append({
            "name": name, "cost": info["cost"], "cond": info["cond"], "deadline": info["deadline"],
            "stage": info["stage"], "alert": info["alert"], "level": level, "overdue": overdue,
            "relation": relation, "line": unlock_alert_line(info, level, overdue, st),
        })
    ord_map = {"critical": 0, "warn": 1, "info": 2}
    unlocks.sort(key=lambda u: (0 if u["overdue"] else 1, ord_map.get(u["level"], 3), u["stage"],
                                0 if u["relation"] == "board" else 1, u["name"]))
    out["unlocks"] = unlocks
    for u in unlocks:
        if u["overdue"]:
            out["overdue_count"] += 1
        elif u["level"] == "critical":
            out["critical_count"] += 1
        elif u["level"] == "warn":
            out["warn_count"] += 1
        else:
            out["info_count"] += 1
    out["total"] = len(unlocks)
    if out["overdue_count"] or out["critical_count"]:
        out["level"] = "critical"
    elif out["warn_count"]:
        out["level"] = "warn"
    crit = [u for u in unlocks if u["overdue"] or u["level"] == "critical"]
    warn = [u for u in unlocks if not u["overdue"] and u["level"] == "warn"]
    if out["overdue_count"]:
        out["summary"] = "🚨 해금 마감 %d건 · %s" % (out["overdue_count"], " / ".join("%s %s" % (u["name"], u["deadline"]) for u in crit[:3]))
    elif out["critical_count"]:
        out["summary"] = "⚠️ 해금 주의 %d건 · %s" % (out["critical_count"], " / ".join("%s %s" % (u["name"], u["deadline"]) for u in crit[:3]))
    elif out["warn_count"]:
        out["summary"] = "⚠️ 해금 준비 %d건 · %s" % (out["warn_count"], " / ".join("%s %s" % (u["name"], u["deadline"]) for u in warn[:3]))
    elif out["total"]:
        out["summary"] = "해금 %d기물 · %s" % (out["total"], " / ".join("%s %s" % (u["name"], u["deadline"]) for u in unlocks[:4]))
    return out


# ---------------------------------------------------------------------------
# v1.0.6 — 스카우팅 (상대 덱 추정 · 겹침 경고 · 카운터/배치 · Riot ID 링크)
# 라이엇 공식 API는 실시간 상대 보드를 제공하지 않아 로컬 입력·OCR·공개 페이지 기반
# ---------------------------------------------------------------------------
SCOUT_MAX_UNITS = 5
SCOUT_ROLE_RANK = {"carry": 0, "tank": 1, "sub": 2, "sup": 3}
SCOUT_COUNTERS = [
    {"trait": "경호대", "min": 4, "counter": "치감(모렐로노미콘)으로 회복 차단 + 집중 포커스로 앞라인 캐리(잭스·나서스) 먼저 끊기", "pos": "탱커를 1열 중앙에 두고 원딜은 양 끝칸에 분산"},
    {"trait": "전쟁기계", "min": 4, "counter": "치감 + 방깎(최후의 속삭임)으로 전쟁기계 앞라인부터 녹이기", "pos": "진형을 넓게 분산해 광역 스킬을 한 명에게만 맞히기"},
    {"trait": "펜타킬", "min": 4, "counter": "치감(모렐로노미콘)으로 아군 회복·리젠 차단 + 광역기로 뭉친 진영 노리기", "pos": "딜러를 2열 안쪽에 두고 탱커를 앞에 세워 진입로 막기"},
    {"trait": "학살자", "min": 4, "counter": "암살자 진입 주의 — 캐리를 진영 안쪽에 숨기고 군중제어로 진입 끊기", "pos": "캐리를 끝칸 대신 안쪽에 두고 탱커 2명을 1열에 배치"},
    {"trait": "Ionic Spark", "min": 4, "counter": "마법 광역 딜 — 마법 방어(드래곤 크로우)와 분산 배치로 버티기", "pos": "진형을 2줄로 분산하고 캐리를 양 끝칸에 배치"},
    {"trait": "하이퍼팝", "min": 4, "counter": "하이퍼팝 리롤 — 초반에 압박해 3성 타이밍을 늦추고 치감으로 회복 차단", "pos": "탱커를 1열에 깔고 상대 캐리 앞에 붙이기"},
    {"trait": "비치 팝", "min": 4, "counter": "비치 팝 광역 딜 — 진형을 넓게 분산하고 앞라인 탱커로 버티기", "pos": "딜러를 끝칸에 분산해 광역 스킬 피격 인원 줄이기"},
    {"trait": "True Damage", "min": 4, "counter": "True Damage 진입 — 캐리를 안쪽에 숨기고 군중제어로 진입 끊기", "pos": "탱커를 양옆에 세워 캐리로 가는 길 막기"},
    {"trait": "무법자", "min": 4, "counter": "무법자 측면 암살자 주의 — 끝칸에 캐리 숨기고 탱커로 중앙 방어", "pos": "캐리를 중앙 안쪽에 두고 탱커를 양 끝칸에 배치"},
    {"trait": "고풍", "min": 4, "counter": "고풍 원거리 캐리(자야·리 신) — 측면 진입으로 먼저 끊기", "pos": "탱커 1열 중앙 · 캐리는 4열 양 끝칸에 분산"},
    {"trait": "HEARTSTEEL", "min": 5, "counter": "하트스틸 탱커 벽 — 치감 + 방깎으로 앞라인부터 녹이고 아펠리오스 집중 포커스", "pos": "탱커·암살자로 4열 아펠리오스를 먼저 노리기"},
    {"trait": "신동", "min": 3, "counter": "신동 스케일링 — 캐리(말자하·알룬)를 먼저 끊어 성장을 늦추기", "pos": "측면 진입으로 4열 캐리 집중 공격"},
    {"trait": "재주꾼", "min": 3, "counter": "재주꾼 원거리 딜 — 측면 진입으로 캐리 먼저 끊기", "pos": "탱커를 1열에 두고 캐리를 양 끝칸에 분산"},
    {"trait": "신속타격대", "min": 3, "counter": "신속타격대 공속 캐리 — 치감 + 군중제어로 공격 속도 늦추기", "pos": "탱커를 상대 캐리 앞에 붙여 딜 시간 벌기"},
    {"trait": "클래식", "min": 4, "counter": "클래식 진 — 진의 사거리 밖에서 측면 진입으로 먼저 끊기", "pos": "탱커를 1열 중앙에 두고 암살자로 4열 진을 노리기"},
    {"trait": "락", "min": 3, "counter": "락(베인·파이크) — 치감 + 집중 포커스로 캐리 먼저 끊기", "pos": "탱커를 1열에 깔고 캐리를 진영 안쪽에 두기"},
    {"trait": "앙코르", "min": 2, "counter": "앙코르 캐리(루시안·이즈리얼) — 마법 방어와 치감으로 스킬 딜 버티기", "pos": "진형을 분산해 광역 스킬을 한 명에게만 맞히기"},
    {"trait": "비전 마법사", "min": 2, "counter": "비전 마법사 광역 딜 — 마법 방어와 분산 배치로 버티기", "pos": "진형을 넓게 분산해 광역 스킬 피격 인원 줄이기"},
    {"trait": "프론트맨", "min": 2, "counter": "프론트맨 탱커 라인 — 치감 + 방깎으로 앞라인부터 녹이기", "pos": "탱커로 앞줄 받치고 원딜은 3~4열에 배치"},
    {"trait": "안무가", "min": 2, "counter": "안무가 지원형 — 캐리 먼저 끊으면 보드 화력이 급감", "pos": "측면 진입으로 4열 캐리 집중 공격"},
    {"trait": "일류 비트", "min": 2, "counter": "일류 비트 캐리 — 치감 + 집중 포커스로 먼저 끊기", "pos": "탱커를 1열에 두고 딜러를 분산"},
    {"trait": "스타 제조기", "min": 2, "counter": "스타 제조기 캐리 — 아이템 각을 끊고 집중 포커스", "pos": "탱커를 1열에 두고 캐리를 양 끝칸에 분산"},
    {"trait": "매니저", "min": 2, "counter": "매니저 버프 — 버퍼를 먼저 끊으면 캐리 딜이 약해짐", "pos": "4열 버퍼·캐리 쪽으로 측면 진입"},
]
SCOUT_ROWS_CACHE = {}


def scout_rows(data, c=None):
    c = c or starter_ctx(data)
    key = (id(data), len(c["comps"]))
    cached = SCOUT_ROWS_CACHE.get(key)
    if cached is not None:
        return cached
    rows = []
    for i, comp in enumerate(c["comps"]):
        units, final_units = {}, {}

        def add_line(b, is_final, _units=units, _final=final_units):
            for u in b:
                n = STARTER_BOARD_ALIAS.get(u.get("name", ""), u.get("name", ""))
                role = u.get("role") or "sub"
                if n not in _units or SCOUT_ROLE_RANK.get(role, 9) < SCOUT_ROLE_RANK.get(_units[n], 9):
                    _units[n] = role
                if is_final:
                    _final[n] = _units[n]

        add_line(comp.get("board") or [], True)
        for lv in (comp.get("levels") or {}).values():
            add_line((lv or {}).get("board") or [], False)
        trait_counts = {}
        for n in units:
            ch = c["by_name"].get(n)
            if not ch:
                continue
            for t in starter_parse_traits(ch.get("traits")):
                if t in c["unique_traits"] or t not in c["trait_min"]:
                    continue
                trait_counts[t] = trait_counts.get(t, 0) + 1
        active = [t for t, n in trait_counts.items() if n >= int(c["trait_min"].get(t) or 2)]
        carries = [n for n in final_units if final_units[n] == "carry"]
        if not carries:
            carries = [n for n in units if units[n] == "carry"]
        avg = comp.get("avg")
        rows.append({
            "idx": i, "name": comp.get("name", ""), "tier": comp.get("tier", ""),
            "style": comp.get("style", ""), "level": str(comp.get("defaultLevel", "")),
            "avg": float(avg) if isinstance(avg, (int, float)) and not isinstance(avg, bool) else None,
            "units": units, "final_units": final_units, "trait_counts": trait_counts,
            "active_traits": active, "carries": carries, "comp": comp,
        })
    SCOUT_ROWS_CACHE[key] = rows
    return rows


def scout_top_trait(row):
    tc = row["trait_counts"]
    best, bc = None, 0
    for t in sorted(tc):
        n = tc[t]
        if t in row["active_traits"] and (n > bc or (n == bc and best and t < best)):
            best, bc = t, n
    if not best:
        for t in sorted(tc):
            if tc[t] > bc:
                best, bc = t, tc[t]
    return ("%s %d" % (best, bc)) if best else ""


def scout_counter_tip(row):
    tc = row["trait_counts"]
    for r in SCOUT_COUNTERS:
        if tc.get(r["trait"], 0) >= r["min"]:
            return {"counter": r["counter"], "position": r["pos"], "rule": r["trait"]}
    carry = (row["carries"][0] if row["carries"] else "상대 캐리")
    return {"counter": carry + " 집중 포커스 — 치감·방깎 조합으로 앞라인부터 녹이기",
            "position": "탱커 1열 중앙 · 캐리 3~4열 분산 배치", "rule": "default"}


def scout_detect_text(text, data):
    """OCR 텍스트에서 챔피언·시너지 이름 감지 (오버레이 화면 캡처 분석)."""
    c = starter_ctx(data)
    flat = re.sub(r"\s+", "", str(text or "").lower())
    units, traits = [], []
    if not flat:
        return {"units": units, "traits": traits}
    seen = {}
    base_map = {}
    for ch in c["champs"]:
        n = ch.get("name", "")
        base = re.sub(r"\s*\(.*\)\s*$", "", n)
        if base and base != n:
            base_map.setdefault(base, []).append(n)
    for n in sorted([ch.get("name", "") for ch in c["champs"]], key=len, reverse=True):
        key = re.sub(r"\s+", "", n.lower())
        if key and key in flat and n not in seen:
            seen[n] = 1
            units.append(n)
    for base, names in base_map.items():
        bk = re.sub(r"\s+", "", base.lower())
        if not any(n in seen for n in names) and bk and bk in flat:
            for n in names:
                if n not in seen:
                    seen[n] = 1
                    units.append(n)
    for a, full in STARTER_BOARD_ALIAS.items():
        if len(a) < 2:
            continue
        if a.lower() in flat and full not in seen:
            seen[full] = 1
            units.append(full)
    tseen = {}
    for t in c["trait_min"]:
        if t in c["unique_traits"]:
            continue
        tk = re.sub(r"\s+", "", t.lower())
        if tk and tk in flat and t not in tseen:
            tseen[t] = 1
            traits.append(t)
    return {"units": units, "traits": traits}


def scout_match(units=None, traits=None, data=None, my_champs=None, my_deck_idx=None,
                limit=3, infer_my_deck=False, text=None):
    """상대 기물/시너지 → 50덱 메타에서 상대 덱 Top N + 카운터/배치 + 내 덱과 겹침 경고."""
    if text is not None:
        det = scout_detect_text(text, data)
        units = det["units"]
        traits = det["traits"]
    rows = scout_rows(data or {})
    u_list, u_seen = [], {}
    for n in (units or []):
        if not n:
            continue
        name = STARTER_BOARD_ALIAS.get(str(n).strip(), str(n).strip())
        if name not in u_seen:
            u_seen[name] = 1
            u_list.append(name)
    t_list, t_seen = [], {}
    for t in (traits or []):
        t = str(t or "").strip()
        if t and t not in t_seen:
            t_seen[t] = 1
            t_list.append(t)
    my_list = []
    for n in (my_champs or []):
        name = STARTER_BOARD_ALIAS.get(n, n)
        if name not in my_list:
            my_list.append(name)
    my_row = None
    if isinstance(my_deck_idx, int) and 0 <= my_deck_idx < len(rows):
        my_row = rows[my_deck_idx]
    elif my_deck_idx is None and infer_my_deck and my_list:
        best, best_hit = None, 0
        for row in rows:
            hit = 0
            for m in my_list:
                if m in row["units"]:
                    hit += 2
                if m in row["name"]:
                    hit += 1
            tro = STARTER_TIER_ORDER.get(row["tier"], 9)
            tbo = STARTER_TIER_ORDER.get(best["tier"], 9) if best else 9
            if hit > best_hit or (hit == best_hit and hit > 0 and best and tro < tbo):
                best, best_hit = row, hit
        my_row = best
    my_deck_units = my_row["units"] if my_row else {}
    my_champ_set = set(my_list)
    has_units, has_traits = bool(u_list), bool(t_list)
    matches = []
    for row in rows:
        u_score = 0.0
        matched_units, missed_units = [], []
        for n in u_list:
            role = row["units"].get(n)
            if not role:
                missed_units.append(n)
                continue
            w = 3.0 if role == "carry" else (2.2 if role == "tank" else 1.6)
            if n not in row["final_units"]:
                w *= 0.75
            u_score += w
            matched_units.append({"name": n, "role": role, "final": n in row["final_units"]})
        t_score = 0.0
        matched_traits = []
        for t in t_list:
            if t in row["active_traits"]:
                t_score += 2.5
                matched_traits.append({"trait": t, "active": True, "count": row["trait_counts"].get(t, 0)})
            elif row["trait_counts"].get(t, 0) > 0:
                t_score += 1.2
                matched_traits.append({"trait": t, "active": False, "count": row["trait_counts"].get(t, 0)})
        if not matched_units and not matched_traits:
            continue
        ev_u = 0.6 if len(u_list) <= 1 else (0.8 if len(u_list) == 2 else 1.0)
        raw_u = ((0.65 * min(1.0, u_score / (3.0 * len(u_list))) + 0.35 * (len(matched_units) / len(u_list))) * ev_u) if has_units else 0.0
        ev_t = 0.5 if len(t_list) <= 1 else (0.7 if len(t_list) == 2 else (0.85 if len(t_list) == 3 else 1.0))
        raw_t = ((0.65 * min(1.0, t_score / (2.5 * len(t_list))) + 0.35 * (len(matched_traits) / len(t_list))) * ev_t) if has_traits else 0.0
        conf = (0.75 * raw_u + 0.25 * raw_t) if (has_units and has_traits) else (raw_u if has_units else raw_t)
        overlap = []
        for m in matched_units:
            mine_champ = m["name"] in my_champ_set
            mine_deck = m["name"] in my_deck_units
            if mine_champ or mine_deck:
                overlap.append({"name": m["name"], "role": m["role"], "mine_champ": mine_champ, "mine_deck": mine_deck})
        ct = scout_counter_tip(row)
        name_bonus = 0.0
        for n in u_list:
            base = re.sub(r"\s*\(.*\)\s*$", "", n)
            if n in row["name"] or (base and base in row["name"]):
                name_bonus += 1.5
        matches.append({
            "idx": row["idx"], "name": row["name"], "tier": row["tier"],
            "tier_label": STARTER_TIER_LABEL.get(row["tier"], row["tier"]),
            "style": row["style"], "level": row["level"], "avg": row["avg"],
            "score": round(u_score + t_score + name_bonus, 2), "confidence": int(round(conf * 100)),
            "matched_units": matched_units, "missed_units": missed_units, "matched_traits": matched_traits,
            "carries": row["carries"][:3], "top_trait": scout_top_trait(row),
            "overlap": overlap, "overlap_warning": bool(overlap),
            "overlap_names": [x["name"] for x in overlap],
            "counter": ct["counter"], "position": ct["position"], "rule": ct["rule"],
            "tip": "카운터: %s · 배치: %s" % (ct["counter"], ct["position"]),
        })
    matches.sort(key=lambda m: (-m["confidence"], -m["score"], STARTER_TIER_ORDER.get(m["tier"], 9),
                                m["avg"] if m["avg"] is not None else 9.0, m["idx"]))
    top = matches[:limit]
    return {
        "detected": {"units": u_list, "traits": t_list}, "text": text or "",
        "my_deck": ({"idx": my_row["idx"], "name": my_row["name"], "tier": my_row["tier"],
                     "units": list(my_row["final_units"].keys())} if my_row else None),
        "my_champs": list(my_list), "matches": top, "total": len(matches),
        "overlap_warning": any(m["overlap_warning"] for m in top),
    }


def parse_riot_ids(text):
    """Riot ID("닉네임#KR1") 목록 파싱 — 줄바꿈·쉼표·세미콜론 구분 · #태그 없으면 KR1 자동 · 최대 7명."""
    raw = re.split(r"[\n,;]+", str(text or "").replace("＃", "#"))
    entries, seen, extra = [], {}, 0
    for part in raw:
        s = part.strip()
        if not s:
            continue
        idx = s.rfind("#")
        assumed = False
        if idx > 0:
            name = s[:idx].strip()
            tag = s[idx + 1:].strip()
        else:
            name, tag, assumed = s, "", True
        if not name:
            continue
        name = name[:16]
        tag = re.sub(r"[^0-9A-Za-z]", "", tag).upper()[:5]
        if not tag:
            tag, assumed = "KR1", True
        key = (name + "#" + tag).lower()
        if key in seen:
            continue
        seen[key] = 1
        if len(entries) >= 7:
            extra += 1
            continue
        entries.append({"gameName": name, "tagLine": tag, "riotId": name + "#" + tag, "assumedTag": assumed})
    return {"entries": entries, "count": len(entries), "extra": extra}


def riot_links(entry, region="kr"):
    """상대 프로필 1탭 링크 (OP.GG TFT · tactics.tools · lolchess) — 전부 공개 페이지."""
    if isinstance(entry, str):
        p = parse_riot_ids(entry)["entries"]
        entry = p[0] if p else None
    if not entry or not entry.get("gameName"):
        return None
    reg = re.sub(r"[^a-z0-9]", "", str(region or "kr").lower()) or "kr"
    if len(reg) < 2 or len(reg) > 4:
        reg = "kr"
    g = urllib.parse.quote(str(entry["gameName"]), safe="")
    t = urllib.parse.quote(str(entry.get("tagLine") or "KR1"), safe="")
    return {
        "opgg": "https://op.gg/tft/summoners/%s/%s-%s" % (reg, g, t),
        "tactics": "https://tactics.tools/player/%s/%s/%s" % (reg, g, t),
        "lolchess": "https://lolchess.gg/profile/%s/%s-%s" % (reg, g, t),
    }


def board_cell_metrics(width):
    """4×7 육각형 배치도 캔버스 폭 -> (셀 폭, 셀 높이, 캔버스 높이, 기본 글자 크기)."""
    w = max(120.0, float(width) - 2.0)
    cw = w / 7.5
    ch = cw / 1.2
    height = 4 * ch + 4
    fs = max(7, min(16, int(round(cw * 0.18))))
    return cw, ch, height, fs


# ----------------------------------------------------------------------------
# Pure logic (testable without a display)
# ----------------------------------------------------------------------------
def load_data(path=None):
    if path is None:
        path = resource_path("tft_data.json")
    with open(path, "r", encoding="utf-8") as f:
        data = json.load(f)
    data.setdefault("CHAMP_TIPS", {})
    data.setdefault("META_TIERS", [])
    data.setdefault("META_TIPS", [])
    data.setdefault("UNIQUE_TRAITS", [])
    data.setdefault("TRAIT_MIN", {})
    data.setdefault("CHAMPIONS", [])
    data.setdefault("slam_components", [])
    data.setdefault("slam_items", [])
    data.setdefault("slam_tier_meta", {})
    return data


def fmt_clock(seconds):
    try:
        s = int(max(0, seconds))
    except Exception:
        s = 0
    return "%02d:%02d" % (s // 60, s % 60)


def parse_traits(text):
    if not text:
        return []
    return [t.strip() for t in re.split(r"[·,/]", text) if t.strip()]


def calc_traits(names, data):
    """고유(1명 전용) 특성을 제외한 활성/거의 활성 시너지를 계산한다."""
    by_name = {c["name"]: c for c in data.get("CHAMPIONS", [])}
    unique = set(data.get("UNIQUE_TRAITS", []))
    tmin = data.get("TRAIT_MIN", {})
    counts = {}
    for n in names:
        c = by_name.get(n)
        if not c:
            continue
        for t in parse_traits(c.get("traits", "")):
            if t not in tmin or t in unique:
                continue
            counts[t] = counts.get(t, 0) + 1
    active, almost = [], []
    for t, cnt in counts.items():
        need = int(tmin.get(t, 2))
        item = {"t": t, "cnt": cnt, "need": need}
        if cnt >= need:
            active.append(item)
        else:
            almost.append(item)
    return active, almost, counts


def recommend_champs(names, data, limit=8):
    """보드에 추가했을 때 시너지가 오르는 저코스트 기물 추천 (5코 이하, 해금 전용 제외)."""
    active, almost, _ = calc_traits(names, data)
    almost_now = sum(1 for a in almost if a["cnt"] == a["need"] - 1)
    cur = set(names)
    out = []
    for c in data.get("CHAMPIONS", []):
        if c.get("name") in cur:
            continue
        if "해금" in (c.get("note") or ""):
            continue
        if int(c.get("cost", 99)) > 5:
            continue
        a2, al2, _ = calc_traits(list(names) + [c["name"]], data)
        gain = len(a2) - len(active)
        almost_gain = sum(1 for a in al2 if a["cnt"] == a["need"] - 1) - almost_now
        if gain > 0 or almost_gain > 0:
            out.append({"champ": c, "gain": gain, "almost": almost_gain})
    out.sort(key=lambda r: (-r["gain"], int(r["champ"].get("cost", 99)), -r["almost"]))
    return out[:limit]


def board_candidates(data, query="", limit=48):
    q = (query or "").strip().lower()
    champs = []
    for c in data.get("CHAMPIONS", []):
        if int(c.get("cost", 99)) > 5:
            continue
        if "해금" in (c.get("note") or ""):
            continue
        hay = (str(c.get("name", "")) + " " + str(c.get("traits", ""))).lower()
        if q and q not in hay:
            continue
        champs.append(c)
    champs.sort(key=lambda c: (int(c.get("cost", 99)), c.get("name", "")))
    return champs[:limit]


def filter_tips(champ_tips, query=""):
    q = (query or "").strip().lower()
    rows = []
    for name, t in champ_tips.items():
        hay = " ".join([name, str(t.get("bis", "")), str(t.get("warn", "")), str(t.get("tip", ""))]).lower()
        if q and q not in hay:
            continue
        rows.append((name, t))
    return rows


def parse_version(tag):
    """'overlay-v1.0.1' / 'v1.0.1' / '1.0.1' -> (1, 0, 1). 알 수 없는 값은 ()."""
    if not isinstance(tag, str):
        return ()
    s = tag.strip()
    m = re.search(r"(\d+(?:\.\d+)*)", s)
    if not m:
        return ()
    prefix = s[:m.start()].strip().lower()
    if prefix not in ("", "v", "overlay-v", "overlay-", "release-v", "release-"):
        return ()
    try:
        parts = tuple(int(p) for p in m.group(1).split("."))
    except Exception:
        return ()
    return parts


def is_newer_version(latest_tag, current=APP_VERSION):
    """latest_tag가 current(예: '1.0.0')보다 높은 semver면 True. 잘못된 값은 False."""
    latest = parse_version(latest_tag)
    cur = parse_version(current)
    if not latest or not cur:
        return False
    n = max(len(latest), len(cur))
    latest = latest + (0,) * (n - len(latest))
    cur = cur + (0,) * (n - len(cur))
    return latest > cur


def parse_update_info(release, current=APP_VERSION):
    """GitHub releases/latest JSON -> 새 버전 정보 dict, 최신이면 None.

    - exe_url: TFTCoachOverlay.exe 자산의 browser_download_url
    - sha256_url: TFTCoachOverlay.exe.sha256 자산의 browser_download_url
    - sha256: GitHub API 자산 digest("sha256:<hex>")가 있으면 소문자 hex
    """
    if not isinstance(release, dict):
        return None
    tag = str(release.get("tag_name") or "").strip()
    if not is_newer_version(tag, current):
        return None
    html_url = str(release.get("html_url") or "")
    exe_url = ""
    sha_url = ""
    digest = ""
    for a in release.get("assets") or []:
        if not isinstance(a, dict):
            continue
        name = str(a.get("name", "")).strip().lower()
        if name == "tftcoachoverlay.exe" and not exe_url:
            exe_url = str(a.get("browser_download_url") or "").strip()
            digest = normalize_sha256_digest(a.get("digest"))
        elif name == "tftcoachoverlay.exe.sha256" and not sha_url:
            sha_url = str(a.get("browser_download_url") or "").strip()
    return {"tag": tag, "url": exe_url or html_url, "exe_url": exe_url, "html_url": html_url,
            "sha256_url": sha_url, "sha256": digest}


# ----------------------------------------------------------------------------
# In-app auto updater (v1.0.2)
#   다운로드 → SHA256 검증 → 임시 .bat 으로 기존 EXE 교체 → 자동 재실행
#   - 모든 네트워크 경로는 GitHub 공식 HTTPS 호스트만 허용
#   - 실패 시 임시 파일을 즉시 정리하고 브라우저 다운로드로 폴백
# ----------------------------------------------------------------------------
class AutoUpdateError(Exception):
    """자동 업데이트 실패. 메시지를 그대로 배너에 보여 줄 수 있다."""


class UpdateUrlNotAllowed(AutoUpdateError):
    """GitHub 공식 릴리스 호스트가 아닌 URL."""


class UpdateHashUnavailable(AutoUpdateError):
    """SHA256 해시 정보(자산 .sha256 · API digest)가 없어 검증할 수 없음."""


class UpdateHashMismatch(AutoUpdateError):
    """다운로드한 파일의 SHA256이 기대값과 다름."""


class UpdateTooLarge(AutoUpdateError):
    """업데이트 파일이 상한 크기를 넘음."""


def _short_error(exc):
    """배너에 보여 줄 짧은 오류 string."""
    try:
        msg = str(exc).strip() or exc.__class__.__name__
    except Exception:
        msg = "알 수 없는 오류"
    return msg if len(msg) <= 80 else msg[:77] + "..."


_SHA256_HEX_RE = re.compile(r"(?<![0-9a-fA-F])([0-9a-fA-F]{64})(?![0-9a-fA-F])")


def parse_sha256_text(text):
    """'.sha256' 자산 내용('<hex>  TFTCoachOverlay.exe' 또는 그냥 hex)에서 64자리 해시 추출."""
    if isinstance(text, (bytes, bytearray)):
        try:
            text = bytes(text).decode("utf-8", "replace")
        except Exception:
            return ""
    if not isinstance(text, str):
        return ""
    m = _SHA256_HEX_RE.search(text)
    return m.group(1).lower() if m else ""


def normalize_sha256_digest(value):
    """GitHub API digest('sha256:<hex>') 또는 64자리 hex → 소문자 hex. 아니면 ''."""
    if not isinstance(value, str):
        return ""
    s = value.strip().lower()
    if s.startswith("sha256:") or s.startswith("sha256="):
        s = s[7:].strip()
    return s if re.fullmatch(r"[0-9a-f]{64}", s) else ""


def is_allowed_update_url(url):
    """다운로드 URL 허용 검사: GitHub 공식 HTTPS 릴리스 호스트만 True.

    - https://github.com/syo8844/tft-coach-web/releases/...
    - https://objects.githubusercontent.com/... · https://release-assets.githubusercontent.com/...
    - http · 사용자정보(user@host) · 비표준 포트 · 공백/제어문자 포함 URL은 차단
    """
    if not isinstance(url, str):
        return False
    u = url.strip()
    if not u or any(ch in u for ch in (" ", "\t", "\r", "\n", "\x00")):
        return False
    try:
        parts = urllib.parse.urlsplit(u)
    except Exception:
        return False
    if parts.scheme.lower() != "https":
        return False
    if parts.username is not None or parts.password is not None:
        return False
    try:
        port = parts.port
    except Exception:
        return False
    if port not in (None, 443):
        return False
    host = (parts.hostname or "").lower()
    if host not in UPDATE_ALLOWED_HOSTS:
        return False
    path = parts.path or ""
    if host == "github.com":
        return path.startswith(UPDATE_GITHUB_PATH_PREFIX)
    return bool(path and path != "/")


class _AllowedRedirectHandler(urllib.request.HTTPRedirectHandler):
    """리다이렉트도 매번 GitHub 공식 호스트인지 검사한다."""

    def redirect_request(self, req, fp, code, msg, headers, newurl):
        if not is_allowed_update_url(newurl):
            raise UpdateUrlNotAllowed("허용되지 않은 리다이렉트 주소입니다: %s" % str(newurl)[:120])
        return super().redirect_request(req, fp, code, msg, headers, newurl)


def build_https_opener():
    """인증서 검증을 유지한 채 허용 호스트 리다이렉트 검사기를 붙인 opener."""
    handler = _AllowedRedirectHandler()
    https = urllib.request.HTTPSHandler(context=ssl.create_default_context())
    return urllib.request.build_opener(handler, https)


def _open_update_url(url, opener=None, timeout=UPDATE_DOWNLOAD_TIMEOUT):
    """허용된 GitHub HTTPS 릴리스 URL만 연다."""
    if not is_allowed_update_url(url):
        raise UpdateUrlNotAllowed("허용되지 않은 다운로드 주소입니다: %s" % str(url)[:120])
    if opener is None:
        opener = build_https_opener()
    req = urllib.request.Request(url, headers={
        "Accept": "application/octet-stream",
        "User-Agent": "TFTCoachOverlay/%s" % APP_VERSION,
    })
    return opener.open(req, timeout=timeout)


def cleanup_temp_file(path):
    """임시 파일을 조용히 삭제한다. 없거나 이미 지워졌으면 True."""
    try:
        if path and os.path.exists(path):
            os.remove(path)
        return True
    except Exception:
        return False


def fetch_sha256(url, opener=None, timeout=UPDATE_DOWNLOAD_TIMEOUT):
    """릴리스의 '.sha256' 자산을 읽어 64자리 해시를 돌려준다."""
    if not is_allowed_update_url(url):
        raise UpdateUrlNotAllowed("허용되지 않은 해시 주소입니다")
    with _open_update_url(url, opener=opener, timeout=timeout) as resp:
        raw = resp.read(4096)
    digest = parse_sha256_text(raw)
    if not digest:
        raise UpdateHashUnavailable("SHA256 파일에서 해시를 찾지 못했습니다")
    return digest


def verify_sha256_file(path, expected_hex):
    """파일 SHA256이 expected_hex(64자리 hex)와 같은지."""
    expected = normalize_sha256_digest(expected_hex)
    if not expected or not path or not os.path.isfile(path):
        return False
    h = hashlib.sha256()
    try:
        with open(path, "rb") as fh:
            for chunk in iter(lambda: fh.read(1024 * 1024), b""):
                h.update(chunk)
    except Exception:
        return False
    return h.hexdigest() == expected


def download_update(url, dest_path, progress_cb=None, expected_sha256=None, opener=None,
                    timeout=UPDATE_DOWNLOAD_TIMEOUT, max_bytes=UPDATE_MAX_BYTES,
                    chunk_size=UPDATE_CHUNK_SIZE):
    """새 EXE를 dest_path로 스트리밍 다운로드한다(진행률 콜백 · SHA256 검증).

    - URL은 GitHub 공식 HTTPS 릴리스 호스트만 허용
    - progress_cb(pct, downloaded, total): pct는 0~100, 전체 크기를 모르면 -1
    - expected_sha256이 있으면 완료 후 비교하고 불일치 시 dest_path를 즉시 삭제 후 UpdateHashMismatch
    - 다운로드 실패(오프라인·권한 오류 등) 시 부분 파일을 삭제하고 예외를 그대로 올린다
    """
    if not is_allowed_update_url(url):
        raise UpdateUrlNotAllowed("허용되지 않은 다운로드 주소입니다")
    expected = ""
    if expected_sha256:
        expected = normalize_sha256_digest(expected_sha256)
        if not expected:
            raise UpdateHashUnavailable("SHA256 해시 형식이 올바르지 않습니다")
    cleanup_temp_file(dest_path)
    hasher = hashlib.sha256()
    downloaded = 0
    total = 0
    shown_pct = None
    last_emit = 0.0
    try:
        with _open_update_url(url, opener=opener, timeout=timeout) as resp:
            headers = getattr(resp, "headers", None)
            clen = None
            try:
                clen = headers.get("Content-Length") if headers is not None else None
            except Exception:
                clen = None
            try:
                total = int(clen) if clen is not None else 0
            except Exception:
                total = 0
            if total < 0:
                total = 0
            if total > max_bytes:
                raise UpdateTooLarge("업데이트 파일이 너무 큽니다 (%d bytes)" % total)
            with open(dest_path, "wb") as fh:
                while True:
                    chunk = resp.read(chunk_size)
                    if not chunk:
                        break
                    if isinstance(chunk, str):
                        chunk = chunk.encode("utf-8")
                    downloaded += len(chunk)
                    if downloaded > max_bytes:
                        raise UpdateTooLarge("업데이트 파일이 너무 큽니다")
                    fh.write(chunk)
                    hasher.update(chunk)
                    if progress_cb is not None:
                        pct = int(downloaded * 100 / total) if total > 0 else -1
                        if pct > 100:
                            pct = 100
                        now = time.monotonic()
                        if pct != shown_pct or (now - last_emit) >= UPDATE_PROGRESS_INTERVAL:
                            shown_pct = pct
                            last_emit = now
                            try:
                                progress_cb(pct, downloaded, total)
                            except Exception:
                                pass
            if progress_cb is not None and total > 0 and shown_pct != 100:
                try:
                    progress_cb(100, downloaded, total)
                except Exception:
                    pass
    except Exception:
        cleanup_temp_file(dest_path)
        raise
    if downloaded <= 0:
        cleanup_temp_file(dest_path)
        raise AutoUpdateError("다운로드한 업데이트 파일이 비어 있습니다")
    actual = hasher.hexdigest()
    if expected and actual != expected:
        cleanup_temp_file(dest_path)
        raise UpdateHashMismatch("SHA256 불일치: 예상 %s… · 실제 %s…" % (expected[:12], actual[:12]))
    return {"path": dest_path, "size": downloaded, "sha256": actual, "verified": bool(expected)}


def _bat_escape(value):
    """배치 큰따옴표 안에 넣을 경로: '%'는 '%%'로, 따옴표·줄바꿈은 거부."""
    s = str(value)
    if any(ch in s for ch in ('"', "\r", "\n", "\x00")):
        raise ValueError("경로에 배치 파일에서 쓸 수 없는 문자가 있습니다")
    return s.replace("%", "%%")


def update_bat_path(pid=None, temp_dir=None):
    """%TEMP%\tft_coach_update_<pid>.bat 경로."""
    try:
        pid_i = int(pid) if pid is not None else os.getpid()
    except Exception:
        pid_i = os.getpid()
    base = temp_dir or tempfile.gettempdir()
    return os.path.join(base, "%s%d.bat" % (UPDATE_BAT_PREFIX, pid_i))


def build_update_bat(current_exe, new_exe, pid=None, max_wait_sec=UPDATE_BAT_MAX_WAIT,
                     max_move_tries=UPDATE_BAT_MAX_MOVE_TRIES):
    """실행 중인 EXE를 교체하고 새 버전을 다시 실행하는 Windows 배치 스크립트 내용.

    1) 현재 PID가 끝날 때까지 ping 대기(최대 max_wait_sec초)
    2) move /y 로 새 EXE를 기존 자리에 덮어쓰기(실패 시 재시도)
    3) start 로 새 EXE 자동 재실행
    4) 스크립트 자기 자신 삭제(del "%~f0")
    """
    cur = _bat_escape(current_exe)
    new = _bat_escape(new_exe)
    try:
        pid_i = int(pid) if pid is not None else 0
    except Exception:
        pid_i = 0
    if pid_i < 0:
        pid_i = 0
    wait_tries = max(1, int(max_wait_sec))
    move_tries = max(1, int(max_move_tries))
    lines = [
        "@echo off",
        "setlocal EnableExtensions DisableDelayedExpansion",
        "rem TFT Coach Overlay auto updater",
        'set "TFT_NEW=%s"' % new,
        'set "TFT_CUR=%s"' % cur,
        'set "TFT_PID=%d"' % pid_i,
        "set /a TFT_WAIT=0",
        ":wait_pid",
        'if "%TFT_PID%"=="0" goto do_replace',
        'tasklist /FI "PID eq %TFT_PID%" /NH 2>nul | findstr /I /C:" %TFT_PID% " >nul',
        "if errorlevel 1 goto do_replace",
        "set /a TFT_WAIT+=1",
        "if %%TFT_WAIT%% GEQ %d goto do_replace" % wait_tries,
        "ping -n 2 127.0.0.1 >nul",
        "goto wait_pid",
        ":do_replace",
        "set /a TFT_TRY=0",
        ":replace",
        'move /y "%TFT_NEW%" "%TFT_CUR%" >nul 2>&1',
        "if not errorlevel 1 goto launch",
        "set /a TFT_TRY+=1",
        "if %%TFT_TRY%% GEQ %d goto cleanup" % move_tries,
        "ping -n 1 127.0.0.1 >nul",
        "goto replace",
        ":launch",
        'start "" "%TFT_CUR%"',
        ":cleanup",
        'if exist "%TFT_NEW%" del /f /q "%TFT_NEW%" >nul 2>&1',
        'del /f /q "%~f0" >nul 2>&1',
    ]
    return "\r\n".join(lines) + "\r\n"


def _bat_encoding():
    """Windows cmd의 OEM 코드페이지(한국어 cp949 등)로 배치 파일을 저장하기 위한 인코딩."""
    if sys.platform == "win32":
        try:
            import ctypes

            cp = int(ctypes.windll.kernel32.GetOEMCP())
            if cp:
                return "cp%d" % cp
        except Exception:
            pass
        return "mbcs"
    return "utf-8"


def encode_update_bat(script):
    """배치 내용을 OEM 인코딩으로. 한글 등 인코딩 불가 문자가 있으면 chcp 65001 + UTF-8로 저장."""
    enc = _bat_encoding()
    try:
        return script.encode(enc)
    except Exception:
        lines = script.split("\r\n")
        if lines and lines[0].strip().lower() == "@echo off":
            lines.insert(1, "chcp 65001 >nul")
        else:
            lines[0:0] = ["@echo off", "chcp 65001 >nul"]
        return "\r\n".join(lines).encode("utf-8")


def write_update_script(current_exe, new_exe, pid=None, temp_dir=None):
    """%TEMP%\tft_coach_update_<pid>.bat 파일을 만들고 경로를 돌려준다."""
    pid_i = pid if pid is not None else os.getpid()
    script = build_update_bat(current_exe, new_exe, pid=pid_i)
    path = update_bat_path(pid=pid_i, temp_dir=temp_dir)
    data = encode_update_bat(script)
    try:
        with open(path, "wb") as fh:
            fh.write(data)
    except Exception:
        cleanup_temp_file(path)
        raise
    return path


def launch_update_script(bat_path, popen=None):
    """현재 창 없이 분리 실행: cmd /c <bat>. CREATE_NO_WINDOW | DETACHED_PROCESS."""
    if not bat_path or not os.path.isfile(bat_path):
        raise AutoUpdateError("업데이트 스크립트를 찾을 수 없습니다")
    flags = getattr(subprocess, "CREATE_NO_WINDOW", 0) | getattr(subprocess, "DETACHED_PROCESS", 0)
    runner = popen or subprocess.Popen
    return runner(["cmd", "/c", bat_path], creationflags=flags)


def perform_auto_update(info, current_exe, pid=None, temp_dir=None, progress_cb=None,
                        stage_cb=None, opener=None, popen=None, timeout=UPDATE_DOWNLOAD_TIMEOUT):
    """자동 업데이트 전 과정: 다운로드 → SHA256 검증 → 교체 .bat 생성 → 분리 실행 준비.

    실패 시 임시 파일(new_exe/.bat)을 정리하고 예외를 올린다.
    반환: {"new_exe", "bat", "sha256", "size", "tag"}
    """
    info = info if isinstance(info, dict) else {}
    try:
        current_exe = os.path.abspath(str(current_exe or ""))
    except Exception:
        current_exe = ""
    if not current_exe:
        raise AutoUpdateError("현재 실행 파일 경로를 알 수 없습니다")
    exe_url = str(info.get("exe_url") or "").strip()
    if not exe_url:
        raise AutoUpdateError("새 버전 EXE 다운로드 주소가 없습니다")
    if not is_allowed_update_url(exe_url):
        raise UpdateUrlNotAllowed("허용되지 않은 다운로드 주소입니다")
    new_exe = current_exe + ".update"

    expected = normalize_sha256_digest(info.get("sha256") or "")
    sha_url = str(info.get("sha256_url") or "").strip()
    if sha_url and is_allowed_update_url(sha_url):
        try:
            file_hash = fetch_sha256(sha_url, opener=opener, timeout=timeout)
        except UpdateUrlNotAllowed:
            file_hash = ""
        except Exception:
            file_hash = ""
        if file_hash and expected and file_hash != expected:
            raise UpdateHashMismatch("릴리스 해시 정보가 서로 일치하지 않습니다")
        expected = expected or file_hash
    if not expected:
        raise UpdateHashUnavailable("SHA256 해시 정보가 없어 자동 업데이트를 검증할 수 없습니다")

    dl = download_update(exe_url, new_exe, progress_cb=progress_cb, opener=opener, timeout=timeout)
    if stage_cb is not None:
        try:
            stage_cb("verifying")
        except Exception:
            pass
    actual = normalize_sha256_digest(dl.get("sha256") or "")
    if actual != expected:
        cleanup_temp_file(new_exe)
        raise UpdateHashMismatch("SHA256 불일치: 예상 %s… · 실제 %s…" % (expected[:12], actual[:12]))

    bat_path = ""
    try:
        bat_path = write_update_script(current_exe, new_exe, pid=pid if pid is not None else os.getpid(),
                                       temp_dir=temp_dir)
        launch_update_script(bat_path, popen=popen)
    except Exception:
        cleanup_temp_file(new_exe)
        cleanup_temp_file(bat_path)
        raise
    return {"new_exe": new_exe, "bat": bat_path, "sha256": actual, "size": dl.get("size", 0),
            "tag": str(info.get("tag") or "")}


class AutoUpdater(threading.Thread):
    """새 EXE 다운로드·SHA256 검증·교체 .bat 준비를 백그라운드에서 수행한다.

    Tk 위젯은 직접 건드리지 않고 state()로 읽을 수 있는 상태만 갱신한다.
    메인 스레드의 OverlayApp._poll_auto_update()가 주기적으로 읽어 배너에 반영한다.
    """

    def __init__(self, info, current_exe, pid=None, temp_dir=None, opener=None, popen=None,
                 timeout=UPDATE_DOWNLOAD_TIMEOUT):
        super().__init__(daemon=True, name="auto-update")
        self.info = dict(info or {})
        self.current_exe = current_exe
        self.pid = pid if pid is not None else os.getpid()
        self.temp_dir = temp_dir
        self.opener = opener
        self.popen = popen
        self.timeout = timeout
        self._lock = threading.Lock()
        self._progress = 0
        self._downloaded = 0
        self._total = 0
        self._stage = "downloading"
        self._done = False
        self._result = None
        self._error = None

    def _on_progress(self, pct, downloaded, total):
        with self._lock:
            self._progress = pct
            self._downloaded = downloaded
            self._total = total

    def _on_stage(self, stage):
        with self._lock:
            self._stage = str(stage or "")

    def run(self):
        result = None
        error = None
        try:
            result = perform_auto_update(
                self.info, self.current_exe, pid=self.pid, temp_dir=self.temp_dir,
                progress_cb=self._on_progress, stage_cb=self._on_stage,
                opener=self.opener, popen=self.popen, timeout=self.timeout,
            )
        except Exception as exc:
            error = exc
        with self._lock:
            self._result = result
            self._error = error
            self._done = True

    def state(self):
        """스레드 안전 스냅샷: done · stage · progress · downloaded · total · result · error."""
        with self._lock:
            return {"done": self._done, "stage": self._stage, "progress": self._progress,
                    "downloaded": self._downloaded, "total": self._total,
                    "result": self._result, "error": self._error}


def parse_live_payload(data):
    """allgamedata JSON -> 화면 표시용 요약 dict."""
    if not isinstance(data, dict):
        return {"connected": False}
    gd = data.get("gameData") or {}
    try:
        game_time = float(gd.get("gameTime") or 0)
    except Exception:
        game_time = 0.0
    ap = data.get("activePlayer") or {}
    try:
        level = int(ap.get("level") or 0)
    except Exception:
        level = 0
    try:
        gold = int(round(float(ap.get("currentGold") or 0)))
    except Exception:
        gold = 0
    champ = str(ap.get("championName") or "")
    if not champ:
        who = ap.get("riotIdGameName") or ap.get("summonerName") or ""
        for p in data.get("allPlayers") or []:
            if not isinstance(p, dict):
                continue
            if (p.get("riotIdGameName") or p.get("summonerName")) == who:
                champ = str(p.get("championName") or "")
                break
    mode = str(gd.get("gameMode") or "")
    return {
        "connected": True,
        "demo": False,
        "game_time": game_time,
        "level": level,
        "gold": gold,
        "champion": champ,
        "game_mode": mode,
    }


# ----------------------------------------------------------------------------
# Auto-detection helpers: 2999 (Live Client Data) + LCU lockfile (보조)
# ----------------------------------------------------------------------------
LCU_PHASE_KO = {
    "None": "클라이언트만 실행 중",
    "Lobby": "로비",
    "Matchmaking": "매칭 중",
    "ReadyCheck": "준비 확인",
    "ChampSelect": "챔피언 선택",
    "GameStart": "게임 시작 중",
    "InProgress": "게임 진행 중",
    "WaitingForStats": "전적 대기",
    "PreEndOfGame": "게임 종료 직전",
    "EndOfGame": "게임 종료",
    "TerminatedInError": "오류로 종료됨",
}
TFT_QUEUE_IDS = {1090, 1100, 1111, 1130, 1160, 1210}
TFT_QUEUE_NAMES = {
    1090: "TFT 일반",
    1100: "TFT 랭크",
    1111: "TFT 튜토리얼",
    1130: "TFT 하이퍼롤",
    1160: "TFT 더블 업",
    1210: "TFT",
}


ALL_DRIVES = "CDEFGHIJKLMNOPQRSTUVWXYZ"
LOCKFILE_SUBDIRS = (
    r"Riot Games\League of Legends\lockfile",
    r"Program Files\Riot Games\League of Legends\lockfile",
    r"Program Files (x86)\Riot Games\League of Legends\lockfile",
)
RIOT_INSTALLS_REL = r"ProgramData\Riot Games\RiotClientInstalls.json"
PROCESS_QUERY_PS = (
    "Get-CimInstance Win32_Process -Filter \"Name='LeagueClientUx.exe' OR Name='LeagueClient.exe'\" "
    "| Select-Object ExecutablePath,CommandLine | ConvertTo-Json -Compress"
)


def riot_client_installs_candidates(platform=None):
    """RiotClientInstalls.json 후보 경로. Windows는 ProgramData + C~Z 드라이브 전부 확인."""
    plat = platform or sys.platform
    out = []
    env = os.environ.get("TFT_COACH_RIOT_INSTALLS")
    if env:
        out.append(env)
    if plat == "win32":
        pd = os.environ.get("ProgramData")
        if pd:
            out.append(os.path.join(pd, "Riot Games", "RiotClientInstalls.json"))
        for drive in ALL_DRIVES:
            out.append("%s:\\%s" % (drive, RIOT_INSTALLS_REL))
    else:
        out.append(os.path.expanduser("~/Library/Application Support/Riot Games/RiotClientInstalls.json"))
    seen = set()
    uniq = []
    for p in out:
        k = p.lower() if os.name == "nt" or plat == "win32" else p
        if p and k not in seen:
            seen.add(k)
            uniq.append(p)
    return uniq


def lcu_lockfile_candidates(drives=None, platform=None):
    """LeagueClientUx lockfile 후보 경로 (Windows 대표 설치 경로 + C~Z 드라이브 + 환경변수 override)."""
    plat = platform or sys.platform
    out = []
    env = os.environ.get("TFT_COACH_LCU_LOCKFILE")
    if env:
        out.append(env)
    if plat == "win32":
        for drive in (drives or ALL_DRIVES):
            for sub in LOCKFILE_SUBDIRS:
                out.append("%s:\\%s" % (drive, sub))
    else:
        out.append("/Applications/League of Legends.app/Contents/LoL/lockfile")
    return out


def _is_win_path(p):
    return isinstance(p, str) and (bool(re.match(r"^[A-Za-z]:[\\/]", p)) or "\\" in p)


def _path_dirname(p):
    return ntpath.dirname(p) if _is_win_path(p) else os.path.dirname(p)


def _path_join(base, *parts):
    if _is_win_path(base) or (isinstance(base, str) and re.match(r"^[A-Za-z]:$", base)):
        return ntpath.join(base, *parts)
    return os.path.join(base, *parts)


def _normalize_dir(p):
    if not isinstance(p, str):
        return ""
    s = p.strip().strip('"').strip("'")
    if not s:
        return ""
    if re.match(r"^[A-Za-z]:", s) or "\\" in s:
        return s.replace("/", "\\")
    return s


def lockfile_paths_for_dir(directory):
    """설치 폴더 경로 → lockfile 후보 경로 목록 (League of Legends / Game / Riot Games 루트 대응)."""
    d = _normalize_dir(directory)
    if not d:
        return []
    low = d.lower()
    if low.endswith("lockfile"):
        return [d]
    trimmed = d.rstrip("\\/")
    if re.match(r"^[A-Za-z]:$", trimmed):
        return []
    out = [_path_join(trimmed, "lockfile")]
    base = ntpath.basename(trimmed) if _is_win_path(trimmed) else os.path.basename(trimmed)
    if base.lower() == "game":
        parent = _path_dirname(trimmed)
        if parent:
            out.append(_path_join(parent, "lockfile"))
    out.append(_path_join(trimmed, "League of Legends", "lockfile"))
    seen = set()
    uniq = []
    for p in out:
        k = p.lower()
        if k not in seen:
            seen.add(k)
            uniq.append(p)
    return uniq


def parse_riotclient_installs(text):
    """RiotClientInstalls.json 내용 → League of Legends 설치 폴더 후보 목록.

    Riot Client가 기록하는 rc_default_install_dir / install_dir / 경로 문자열 중
    League of Legends 설치와 관련된 폴더만 추린다. JSON이 깨졌으면 ValueError.
    """
    if isinstance(text, (bytes, bytearray)):
        text = text.decode("utf-8", "replace")
    obj = json.loads(text) if isinstance(text, str) else text
    found = []

    def add(val):
        if not isinstance(val, str):
            return
        s = val.strip().strip('"')
        if not s or len(s) < 3:
            return
        if not re.search(r"[\\/]", s):
            return
        low = s.lower()
        if "league of legends" in low or "riot games" in low or ":/" in s.replace("\\", "/"):
            if s not in found:
                found.append(s)

    def walk(node, key=""):
        if isinstance(node, dict):
            for k, v in node.items():
                walk(v, str(k))
        elif isinstance(node, list):
            for v in node:
                walk(v, key)
        elif isinstance(node, str):
            k = key.lower()
            if "install" in k or "path" in k or "dir" in k or "league of legends" in node.lower():
                add(node)

    walk(obj)
    dirs = []
    for s in found:
        norm = _normalize_dir(s)
        low = norm.lower()
        if "lockfile" in low:
            d = _path_dirname(norm)
        elif "league of legends" in low:
            d = norm
        else:
            d = _path_join(norm, "League of Legends")
        if d and d not in dirs:
            dirs.append(d)
    return dirs


def parse_process_install_info(text):
    """PowerShell Get-CimInstance 출력(JSON 문자열/리스트) → lockfile 후보 경로 목록."""
    if isinstance(text, (bytes, bytearray)):
        text = text.decode("utf-8", "replace")
    if isinstance(text, str):
        s = text.strip()
        if not s:
            return []
        try:
            obj = json.loads(s)
        except Exception:
            objs = []
            for line in s.splitlines():
                line = line.strip()
                if not line.startswith("{"):
                    continue
                try:
                    objs.append(json.loads(line))
                except Exception:
                    continue
            if not objs:
                return []
            obj = objs
    else:
        obj = text
    if isinstance(obj, dict):
        items = [obj]
    elif isinstance(obj, list):
        items = obj
    else:
        return []
    paths = []
    for it in items:
        if not isinstance(it, dict):
            continue
        cmd = str(it.get("CommandLine") or "")
        exe = str(it.get("ExecutablePath") or "")
        dirs = []
        m = re.search(r"--install-directory(?:=|\s+)(?:\"([^\"]+)\"|'([^']+)'|(.+?)(?=\s+--|$))", cmd, re.I)
        if m:
            dirs.append(m.group(1) or m.group(2) or m.group(3) or "")
        if exe:
            dirs.append(_path_dirname(exe))
            dirs.append(_path_dirname(_path_dirname(exe)))
        for d in dirs:
            for p in lockfile_paths_for_dir(d):
                if p not in paths:
                    paths.append(p)
    return paths


def run_process_query(runner=None, timeout=8, platform=None):
    """Windows 실행 프로세스에서 LeagueClientUx/LeagueClient 경로를 조회한다: (stdout, error)."""
    plat = platform or sys.platform
    if plat != "win32":
        return "", "프로세스 조회는 Windows 전용"
    try:
        if runner is not None:
            code, out, err = runner(PROCESS_QUERY_PS, timeout)
        else:
            proc = subprocess.run(
                ["powershell", "-NoProfile", "-NonInteractive", "-Command", PROCESS_QUERY_PS],
                capture_output=True, text=True, timeout=timeout,
            )
            code, out, err = proc.returncode, proc.stdout, proc.stderr
        if code != 0:
            lines = (err or out or "").strip().splitlines()
            return "", "프로세스 조회 실패(%s)" % (lines[0][:120] if lines else "exit %s" % code)
        return out or "", ""
    except FileNotFoundError:
        return "", "powershell.exe 를 찾지 못했습니다"
    except subprocess.TimeoutExpired:
        return "", "프로세스 조회 시간 초과"
    except Exception as exc:
        return "", "프로세스 조회 오류 (%s)" % exc.__class__.__name__


def read_riotclient_installs(paths=None, opener=None):
    """RiotClientInstalls.json 들을 읽어 (lockfile 후보들, 진단 메시지들) 반환.

    권한 거부(PermissionError) 등 읽기 오류는 삼키지 않고 진단 목록에 남긴다.
    """
    candidates = paths if paths is not None else riot_client_installs_candidates()
    lockfiles = []
    diags = []
    for p in candidates:
        try:
            exists = os.path.isfile(p)
        except PermissionError:
            diags.append("권한 거부: %s (PermissionError)" % p)
            continue
        except OSError:
            continue
        if not exists:
            continue
        try:
            if opener is not None:
                raw = opener(p)
            else:
                with open(p, "r", encoding="utf-8", errors="replace") as f:
                    raw = f.read(512_000)
            for d in parse_riotclient_installs(raw):
                for lp in lockfile_paths_for_dir(d):
                    if lp not in lockfiles:
                        lockfiles.append(lp)
        except PermissionError:
            diags.append("권한 거부: %s (PermissionError)" % p)
        except ValueError as exc:
            diags.append("RiotClientInstalls.json 해석 실패: %s (%s)" % (p, exc))
        except Exception as exc:
            diags.append("%s 읽기 실패: %s (%s)" % (p, exc.__class__.__name__, str(exc)[:80]))
    return lockfiles, diags


def discover_lockfile_candidates(extra_dirs=None, include_install_json=True,
                                 include_process=True, runner=None,
                                 install_json_paths=None, static_drives=None,
                                 platform=None):
    """lockfile 후보 경로와 탐색 진단 목록: (paths, diagnostics).

    - 고정 경로(C~Z 드라이브 3패턴) + 환경변수 override
    - RiotClientInstalls.json (ProgramData + C~Z 드라이브)
    - 실행 중인 LeagueClientUx.exe / LeagueClient.exe 의 ExecutablePath·CommandLine(--install-directory)
    - extra_dirs 인자
    읽기 권한 오류(PermissionError 등)는 diagnostics 문자열로 남겨 UI에 그대로 표시한다.
    """
    plat = platform or sys.platform
    paths = []
    diags = []

    def add(p):
        if p and p not in paths:
            paths.append(p)

    for p in lcu_lockfile_candidates(drives=static_drives, platform=plat):
        add(p)
    for d in (extra_dirs or []):
        for lp in lockfile_paths_for_dir(d):
            add(lp)
    if include_install_json:
        try:
            from_json, json_diags = read_riotclient_installs(paths=install_json_paths)
            for p in from_json:
                add(p)
            diags.extend(json_diags)
        except Exception as exc:
            diags.append("RiotClientInstalls.json 탐색 오류 (%s)" % exc.__class__.__name__)
    if include_process:
        out, err = run_process_query(runner=runner, platform=plat)
        if err:
            if plat == "win32":
                diags.append(err)
        else:
            try:
                for p in parse_process_install_info(out):
                    add(p)
            except Exception as exc:
                diags.append("프로세스 경로 해석 오류 (%s)" % exc.__class__.__name__)
    return paths, diags


def probe_lockfile(path):
    """lockfile 접근 가능 여부와 오류: (exists_file, error_text). 권한 오류는 정직하게 반환."""
    try:
        st = os.stat(path)
    except FileNotFoundError:
        return False, ""
    except PermissionError:
        return False, "권한 거부: %s (PermissionError)" % path
    except OSError:
        return False, ""
    try:
        if not stat_mod.S_ISREG(st.st_mode):
            return False, ""
    except Exception:
        return False, ""
    return True, ""


def parse_lockfile(text):
    """lockfile 내용(ProcessName:PID:Port:Password:Protocol) -> dict 또는 None.

    비밀번호는 반환 dict의 'password'에만 담아 메모리 안 HTTP Basic 헤더에만 쓴다.
    출력·저장·전송하지 않는다.
    """
    if not isinstance(text, str):
        return None
    s = text.strip()
    if not s:
        return None
    parts = s.split(":")
    if len(parts) < 5:
        return None
    process = parts[0].strip()
    try:
        pid = int(parts[1])
        port = int(parts[2])
    except Exception:
        return None
    if not (0 < port < 65536):
        return None
    password = ":".join(parts[3:-1])
    protocol = parts[-1].strip() or "https"
    if not password:
        return None
    return {"process": process, "pid": pid, "port": port, "password": password, "protocol": protocol}


def parse_lcu_phase(raw):
    """gameflow-phase 응답 본문('"InProgress"') -> 'InProgress'."""
    try:
        if isinstance(raw, (bytes, bytearray)):
            s = raw.decode("utf-8", "replace").strip()
        else:
            s = str(raw or "").strip()
        if s.startswith('"') and s.endswith('"'):
            try:
                s = str(json.loads(s))
            except Exception:
                s = s.strip('"')
        return s
    except Exception:
        return ""


def is_tft_queue(queue_id, queue_type):
    """TFT(롤토체스) 큐인지 판별."""
    qt = str(queue_type or "").upper()
    if "TFT" in qt:
        return True
    try:
        return int(queue_id) in TFT_QUEUE_IDS
    except Exception:
        return False


def tft_queue_name(queue_id, queue_type=""):
    """큐 ID/타입 -> 표시용 한국어 이름 (모르면 빈 문자열/원문)."""
    try:
        qid = int(queue_id) if queue_id is not None else None
    except Exception:
        qid = None
    if qid in TFT_QUEUE_NAMES:
        return TFT_QUEUE_NAMES[qid]
    qt = str(queue_type or "").strip()
    if qt:
        up = qt.upper()
        if up == "RANKED_TFT":
            return "TFT 랭크"
        if up == "RANKED_TFT_TURBO":
            return "TFT 하이퍼롤"
        if up == "RANKED_TFT_PAIRS":
            return "TFT 더블 업"
        if up == "TFT":
            return "TFT 일반"
        return qt
    return ""


def parse_lcu_session(obj):
    """gameflow session JSON -> {'queue_type','queue_id','queue_name','is_tft'} 안전 추출."""
    out = {"queue_type": "", "queue_id": None, "queue_name": "", "is_tft": False}
    if not isinstance(obj, dict):
        return out
    gd = obj.get("gameData")
    if not isinstance(gd, dict):
        gd = {}
    q = gd.get("queue")
    if not isinstance(q, dict):
        q = obj.get("queue") if isinstance(obj.get("queue"), dict) else {}
    qtype = str(q.get("type") or "")
    qid = q.get("id")
    try:
        qid = int(qid) if qid is not None else None
    except Exception:
        qid = None
    out["queue_type"] = qtype
    out["queue_id"] = qid
    out["is_tft"] = is_tft_queue(qid, qtype)
    if out["is_tft"]:
        out["queue_name"] = tft_queue_name(qid, qtype)
    elif qtype:
        out["queue_name"] = str(q.get("name") or qtype)
    return out


def classify_live_error(exc):
    """2999 Live Client Data 요청 실패 원인 -> (code, 사용자 표시용 한 줄 설명)."""
    code = getattr(exc, "code", None)
    if isinstance(exc, urllib.error.HTTPError) or isinstance(code, int):
        c = int(code) if isinstance(code, int) else 0
        if c == 404:
            return "http_404", "HTTP 404 — TFT는 Live Client API 미지원"
        if c in (401, 403):
            return "http_%d" % c, "HTTP %d — 접근 거부" % c
        if c:
            return "http_%d" % c, "HTTP %d 응답" % c
    reason = getattr(exc, "reason", None)
    nums = set()
    for obj in (exc, reason):
        for attr in ("winerror", "errno"):
            v = getattr(obj, attr, None)
            if isinstance(v, int):
                nums.add(v)
    text = (str(exc) + " " + str(reason or "")).lower()
    if isinstance(exc, (TimeoutError,)) or isinstance(reason, (TimeoutError,)) or \
            nums & {10060} or "timed out" in text or "timeout" in text:
        return "timeout", "2999 응답 시간 초과"
    if isinstance(exc, ssl.SSLError) or isinstance(reason, ssl.SSLError) or \
            "ssl" in text or "certificate" in text or "handshake" in text:
        return "ssl", "SSL/연결 오류"
    if nums & {10061, 10054, 111, 104, 61} or "refused" in text or "reset" in text:
        return "refused", "2999 응답 없음 (게임 미실행·포트 닫힘)"
    if isinstance(exc, json.JSONDecodeError) or "expecting value" in text or "json" in text:
        return "parse", "응답 해석 오류"
    if "connection" in text or "urlopen" in text:
        return "refused", "2999 응답 없음 (게임 미실행·포트 닫힘)"
    return "other", "2999 연결 오류 (%s)" % (exc.__class__.__name__,)


# ----------------------------------------------------------------------------
# 증강체 화면 OCR (Windows 내장 Windows.Media.Ocr PowerShell 브리지 · 추가 pip 패키지 없음)
# ----------------------------------------------------------------------------
OCR_UNSUPPORTED_MSG = (
    "화면 OCR은 Windows 10/11 내장 Windows.Media.Ocr만 지원합니다 (현재 OS: %s). "
    "macOS/Linux에서는 지원되지 않아요."
)
OCR_PS_SCRIPT = r"""
$ErrorActionPreference = 'Stop'
$tmp = $null
try {
  Add-Type -AssemblyName System.Drawing
  Add-Type -AssemblyName System.Windows.Forms
  Add-Type -AssemblyName System.Runtime.WindowsRuntime
  $bounds = [System.Windows.Forms.Screen]::PrimaryScreen.Bounds
  $bmp = New-Object System.Drawing.Bitmap $bounds.Width, $bounds.Height
  $gfx = [System.Drawing.Graphics]::FromImage($bmp)
  $gfx.CopyFromScreen($bounds.Location, [System.Drawing.Point]::Empty, $bounds.Size)
  $tmp = Join-Path $env:TEMP ("tft_aug_ocr_" + [guid]::NewGuid().ToString("N") + ".png")
  $bmp.Save($tmp, [System.Drawing.Imaging.ImageFormat]::Png)
  $gfx.Dispose(); $bmp.Dispose()
  $null = [Windows.Storage.StorageFile, Windows.Storage, ContentType = WindowsRuntime]
  $null = [Windows.Graphics.Imaging.BitmapDecoder, Windows.Graphics.Imaging, ContentType = WindowsRuntime]
  $null = [Windows.Media.Ocr.OcrEngine, Windows.Foundation, ContentType = WindowsRuntime]
  $asTaskGeneric = ([System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object { $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`1' })[0]
  function Await-WinRt($op, $type) {
    $asTask = $asTaskGeneric.MakeGenericMethod($type)
    $task = $asTask.Invoke($null, @($op))
    $task.Wait(-1) | Out-Null
    return $task.Result
  }
  $file = Await-WinRt ([Windows.Storage.StorageFile]::GetFileFromPathAsync($tmp)) ([Windows.Storage.StorageFile])
  $stream = Await-WinRt ($file.OpenAsync([Windows.Storage.FileAccessMode]::Read)) ([Windows.Storage.Streams.IRandomAccessStream])
  $decoder = Await-WinRt ([Windows.Graphics.Imaging.BitmapDecoder]::CreateAsync($stream)) ([Windows.Graphics.Imaging.BitmapDecoder])
  $softwareBitmap = Await-WinRt ($decoder.GetSoftwareBitmapAsync()) ([Windows.Graphics.Imaging.SoftwareBitmap])
  $engine = [Windows.Media.Ocr.OcrEngine]::TryCreateFromUserProfileLanguages()
  if ($null -eq $engine) {
    Write-Output '{"ok": false, "error": "Windows OCR 한국어 언어팩이 없습니다. 설정 > 시간 및 언어 > 언어에서 한국어를 추가하세요."}'
    exit 0
  }
  $result = Await-WinRt ($engine.RecognizeAsync($softwareBitmap)) ([Windows.Media.Ocr.OcrResult])
  $lines = @($result.Lines | ForEach-Object { $_.Text })
  Remove-Item $tmp -Force -ErrorAction SilentlyContinue
  @{ ok = $true; text = ($lines -join "`n"); lang = $engine.RecognizerLanguage.DisplayName } | ConvertTo-Json -Compress
} catch {
  if ($tmp -and (Test-Path $tmp)) { Remove-Item $tmp -Force -ErrorAction SilentlyContinue }
  @{ ok = $false; error = ("Windows OCR 오류: " + $_.Exception.Message) } | ConvertTo-Json -Compress
}
"""


def encode_powershell_command(script, encoding="utf-16-le"):
    """PowerShell -EncodedCommand용 UTF-16LE Base64 문자열."""
    return base64.b64encode(str(script).encode(encoding)).decode("ascii")


def run_screen_ocr(platform=None, runner=None, script=None, timeout=25):
    """화면을 캡처해 Windows 내장 OCR(Windows.Media.Ocr)로 텍스트를 추출한다.

    - 추가 pip 패키지 없이 PowerShell 브리지로 WinRT OCR 호출
    - 非Windows: 안내 문구와 함께 ok=False 반환 (크래시 없음)
    - 반환: {"ok": bool, "text": str, "error": str, "engine": "Windows.Media.Ocr"}
    """
    plat = platform or sys.platform
    if plat != "win32":
        return {"ok": False, "text": "", "error": OCR_UNSUPPORTED_MSG % plat, "engine": "Windows.Media.Ocr"}
    cmd = ["powershell", "-NoProfile", "-NonInteractive", "-ExecutionPolicy", "Bypass",
           "-EncodedCommand", encode_powershell_command(script or OCR_PS_SCRIPT)]
    try:
        if runner is not None:
            code, out, err = runner(cmd, timeout)
        else:
            proc = subprocess.run(cmd, capture_output=True, text=True, timeout=timeout)
            code, out, err = proc.returncode, proc.stdout, proc.stderr
    except FileNotFoundError:
        return {"ok": False, "text": "", "error": "powershell.exe를 찾지 못했습니다", "engine": "Windows.Media.Ocr"}
    except subprocess.TimeoutExpired:
        return {"ok": False, "text": "", "error": "화면 OCR 시간 초과 (%d초)" % int(timeout), "engine": "Windows.Media.Ocr"}
    except Exception as exc:
        return {"ok": False, "text": "", "error": "화면 OCR 실행 오류 (%s)" % exc.__class__.__name__, "engine": "Windows.Media.Ocr"}
    payload = None
    for line in reversed(str(out or "").splitlines()):
        line = line.strip()
        if line.startswith("{") and line.endswith("}"):
            try:
                payload = json.loads(line)
                break
            except Exception:
                continue
    if payload is None:
        msg = (str(err or out or "").strip().splitlines() or [""])[0][:160]
        return {"ok": False, "text": "", "error": "OCR 응답 해석 실패" + ((" — " + msg) if msg else ""), "engine": "Windows.Media.Ocr"}
    ok = bool(payload.get("ok"))
    return {
        "ok": ok,
        "text": str(payload.get("text") or ""),
        "error": "" if ok else str(payload.get("error") or "OCR 실패 (exit %s)" % code),
        "engine": "Windows.Media.Ocr",
        "lang": str(payload.get("lang") or ""),
    }


def normalize_augment_text(text):
    """비교용 정규화: 소문자 + 공백·문장부호 제거 (한글·영문·숫자만 유지)."""
    s = str(text or "").lower()
    return re.sub(r"[\s\W_]+", "", s, flags=re.UNICODE)


def _best_window_ratio(needle, hay):
    """hay 안에서 needle 길이의 창을 밀어 최대 유사도(0~1). 글자 겹침이 낮으면 생략."""
    if not needle or not hay:
        return 0.0
    if needle in hay:
        return 1.0
    n, h = len(needle), len(hay)
    if h <= n:
        return difflib.SequenceMatcher(None, needle, hay).ratio()
    a = set(needle)
    if not a:
        return 0.0
    overlap = len(a & set(hay)) / float(len(a))
    if overlap < 0.55:
        return 0.0
    best = 0.0
    step = 1 if h <= 300 else 2
    for i in range(0, h - n + 1, step):
        r = difflib.SequenceMatcher(None, needle, hay[i:i + n]).ratio()
        if r > best:
            best = r
            if best >= 0.999:
                break
    return best


def fuzzy_match_augments(text, augments, limit=5, min_score=0.62):
    """OCR 텍스트에서 증강체 이름(한글·영문 혼용)을 퍼지 매칭한다.

    - 반환: [{"name","tier","rarity","effect","fit","score","match"}] 점수 내림차순
    - OCR 안에 이름이 그대로 있으면 0.95~1.0, 근사 매칭은 difflib 창 유사도
    """
    raw = str(text or "")
    if not raw.strip() or not augments:
        return []
    norm_all = normalize_augment_text(raw)
    lines = []
    for ln in raw.splitlines():
        n = normalize_augment_text(ln)
        if len(n) >= 2:
            lines.append(n)
    if not lines and norm_all:
        lines = [norm_all]
    lines = lines[:80]
    joined = "".join(lines) if lines else norm_all
    results = []
    for a in augments:
        if not isinstance(a, dict):
            continue
        name = str(a.get("name") or "")
        nname = normalize_augment_text(name)
        if len(nname) < 2:
            continue
        score = 0.0
        how = ""
        if nname in joined or (norm_all and nname in norm_all):
            score = 0.95 + min(0.05, len(nname) / 100.0)
            how = "exact"
        else:
            best = 0.0
            for ln in lines:
                if abs(len(ln) - len(nname)) <= 1:
                    r = difflib.SequenceMatcher(None, nname, ln).ratio()
                else:
                    r = _best_window_ratio(nname, ln)
                if r > best:
                    best = r
                    if best >= 0.999:
                        break
            if len(nname) <= 3:
                best *= 0.9
            score = best
            how = "fuzzy"
        if score >= min_score:
            results.append({
                "name": name,
                "tier": a.get("tier", ""),
                "rarity": a.get("rarity", ""),
                "effect": a.get("effect", ""),
                "fit": a.get("fit", ""),
                "score": round(score, 4),
                "match": how,
            })
    results.sort(key=lambda m: (-m["score"], -len(m["name"])))
    return results[:max(1, int(limit))]


# ----------------------------------------------------------------------------
# 경제 트래커 (라운드별 이자 / 레벨업 / 리롤 가이드)
# ----------------------------------------------------------------------------
ECONOMY_ROWS = (
    ("이자", "10G마다 +1G · 50G에서 최대 +5G (라운드 종료 시 보유 골드 기준)"),
    ("연승/연패", "2·3연승(연패) +1G · 4연승 이상 +2G · 5연승 이상 +3G (최대 +3G)"),
    ("레벨업 비용", "4→5렙 10G · 5→6렙 20G · 6→7렙 36G · 7→8렙 48G · 8→9렙 76G · 9→10렙 84G"),
    ("리롤 타이밍", "6렙 리롤 3-2 이후 · 7렙 3-5~4-1 · 8렙 4-2~4-5 · 9렙 5-1 이후 (50G 이자 유지)"),
)
ECONOMY_ROUNDS = (
    ("2-1~2-3", "4렙 · 골드 모으기", "리롤 최소 · 10G 이자부터 챙기기"),
    ("2-4~2-7", "5렙", "20~30G 이자 목표 · 6렙 레벨업 준비"),
    ("3-1~3-4", "6렙", "6렙 진입 후 리롤 여유 · 30~40G"),
    ("3-5~4-1", "7렙", "40~50G 확보 후 4코 리롤 시작"),
    ("4-2~4-7", "8렙", "50G 이자 유지 · 캐리 2성 리롤"),
    ("5-1~", "9렙", "여유 생기면 9렙 · 최상위 기물·시너지"),
)


def interest_for_gold(gold):
    """보유 골드 기준 이자 골드 (10G마다 +1G, 최대 +5G)."""
    try:
        g = int(gold)
    except Exception:
        return 0
    if g <= 0:
        return 0
    return min(5, g // 10)


def economy_level_hint(gold, level=None):
    """현재 골드·레벨 기준 한 줄 운영 힌트."""
    try:
        g = int(gold)
    except Exception:
        g = 0
    try:
        lv = int(level) if level is not None else None
    except Exception:
        lv = None
    if g < 10:
        tip = "이자 0G 구간 — 10G부터 이자가 붙어요"
    elif g < 50:
        tip = "50G까지 %dG 남음 (%dG 이자 유지)" % (50 - g, min(5, g // 10))
    else:
        tip = "50G 이상 — 이자 +5G 최대 유지"
    if lv is not None:
        if lv <= 5:
            tip += " · 5렙 이하: 레벨업으로 6렙 먼저"
        elif lv == 6:
            tip += " · 6렙: 3-2 이후 리롤 구간"
        elif lv == 7:
            tip += " · 7렙: 4-1 전후 리롤 구간"
        elif lv == 8:
            tip += " · 8렙: 4-2~4-5 리롤 구간"
        else:
            tip += " · 9렙+: 최상위 기물·시너지 보강"
    return tip


def economy_cheatsheet_lines():
    """경제 치트시트 텍스트 라인 목록 (테스트·표시용)."""
    lines = []
    for k, v in ECONOMY_ROWS:
        lines.append("%s: %s" % (k, v))
    for stage, lv, tip in ECONOMY_ROUNDS:
        lines.append("%s (%s): %s" % (stage, lv, tip))
    return lines


class LiveClient:
    """Riot Live Client Data를 백그라운드에서 2초마다 폴링한다. 실패는 조용히 무시."""

    def __init__(self, url=LIVE_URL, interval=POLL_INTERVAL, timeout=1.5):
        self.url = url
        self.interval = interval
        self.timeout = timeout
        self.ctx = ssl.create_default_context()
        self.ctx.check_hostname = False
        self.ctx.verify_mode = ssl.CERT_NONE
        self._lock = threading.Lock()
        self._state = {"connected": False}
        self._stop = threading.Event()
        self._thread = None

    def start(self):
        if self._thread is not None:
            return
        self._thread = threading.Thread(target=self._loop, name="live-client-poll", daemon=True)
        self._thread.start()

    def stop(self):
        self._stop.set()

    def _loop(self):
        while not self._stop.is_set():
            self.poll_once()
            if self._stop.wait(self.interval):
                break

    def poll_once(self):
        try:
            req = urllib.request.Request(self.url, headers={"Accept": "application/json"})
            with urllib.request.urlopen(req, timeout=self.timeout, context=self.ctx) as resp:
                raw = resp.read(3_000_000)
            data = json.loads(raw.decode("utf-8", "replace"))
            snap = parse_live_payload(data)
            if not snap.get("connected"):
                snap = {"connected": False, "error_code": "empty", "error_text": "2999 응답 비어 있음"}
        except Exception as exc:
            ec, et = classify_live_error(exc)
            snap = {"connected": False, "error_code": ec, "error_text": et}
        with self._lock:
            self._state = snap

    def snapshot(self):
        with self._lock:
            return dict(self._state)


def classify_lcu_error(exc):
    """LCU 보조 감지 실패 -> 짧은 원인 (비밀번호 등 민감정보 포함 금지)."""
    code = getattr(exc, "code", None)
    if isinstance(code, int):
        if code in (401, 403):
            return "LCU 인증 오류 (클라이언트 재시작 대기)"
        if code == 404:
            return "LCU API 응답 없음"
        return "LCU HTTP %d" % code
    nums = set()
    for attr in ("winerror", "errno"):
        v = getattr(exc, attr, None)
        if isinstance(v, int):
            nums.add(v)
    if nums & {10061, 111, 61} or "refused" in str(exc).lower():
        return "LCU 연결 거부됨 (lockfile 갱신 대기)"
    if isinstance(exc, ssl.SSLError) or "ssl" in str(exc).lower():
        return "LCU SSL/연결 오류"
    return "LCU 연결 오류 (%s)" % (exc.__class__.__name__,)


class LcuClient(threading.Thread):
    """LeagueClientUx lockfile 기반 읽기 전용 보조 감지 (2초마다, 실패는 조용히 무시).

    - 127.0.0.1:<port> 의 /lol-gameflow/v1/gameflow-phase · /lol-gameflow/v1/session 만 GET.
    - lockfile 비밀번호는 메모리 안 HTTP Basic 헤더에만 사용하고 밖으로 내보내지 않는다.
    - 외부 서버 통신 없음.
    """

    def __init__(self, lockfile_paths=None, interval=POLL_INTERVAL, timeout=1.2,
                 discovery_interval=30.0):
        super().__init__(daemon=True, name="lcu-poll")
        self.lockfile_paths = lockfile_paths
        self.interval = interval
        self.timeout = timeout
        self.discovery_interval = discovery_interval
        self.ctx = ssl.create_default_context()
        self.ctx.check_hostname = False
        self.ctx.verify_mode = ssl.CERT_NONE
        self._lock = threading.Lock()
        self._state = {"connected": False}
        self._stop = threading.Event()
        self._discovery_lock = threading.Lock()
        self.discovered_paths = None
        self.diagnostics = []
        self._discovery_ts = 0.0

    def refresh_discovery(self, force=False):
        """lockfile 후보 경로·진단을 다시 수집한다(기본 30초 캐시)."""
        now = time.time()
        with self._discovery_lock:
            if (not force and self.discovered_paths is not None
                    and (now - self._discovery_ts) < self.discovery_interval):
                return list(self.discovered_paths), list(self.diagnostics)
        try:
            paths, diags = discover_lockfile_candidates()
        except Exception as exc:
            paths, diags = [], ["lockfile 탐색 오류 (%s)" % exc.__class__.__name__]
        with self._discovery_lock:
            self.discovered_paths = list(paths)
            self.diagnostics = list(diags)
            self._discovery_ts = time.time()
        return list(paths), list(diags)

    def _candidates(self):
        if self.lockfile_paths is not None:
            return list(self.lockfile_paths)
        paths, _diags = self.refresh_discovery()
        return paths

    def find_lockfile(self):
        for p in self._candidates():
            try:
                ok, _err = probe_lockfile(p)
            except Exception:
                continue
            if ok:
                return p
        return None

    def _get(self, port, password, path):
        token = base64.b64encode(("riot:%s" % password).encode("utf-8")).decode("ascii")
        req = urllib.request.Request("https://127.0.0.1:%d%s" % (int(port), path), headers={
            "Authorization": "Basic " + token,
            "Accept": "application/json",
        })
        with urllib.request.urlopen(req, timeout=self.timeout, context=self.ctx) as resp:
            return resp.read(512_000)

    def poll_once(self):
        snap = {"connected": False, "lcu_error": ""}
        diags = []
        if self.lockfile_paths is not None:
            candidates = list(self.lockfile_paths)
        else:
            candidates, diags = self.refresh_discovery()
        path = None
        for p in candidates:
            try:
                ok, err = probe_lockfile(p)
            except Exception as exc:
                ok, err = False, "%s 접근 오류 (%s)" % (p, exc.__class__.__name__)
            if err:
                diags.append(err)
            if ok:
                path = p
                break
        if diags:
            snap["diagnostics"] = list(diags)
        if path:
            info = None
            try:
                with open(path, "r", encoding="utf-8", errors="replace") as f:
                    info = parse_lockfile(f.read(512))
            except PermissionError:
                msg = "lockfile 읽기 권한 거부 (PermissionError): %s" % path
                snap = {"connected": False, "lcu_error": msg, "diagnostics": list(diags) + [msg]}
                with self._lock:
                    self._state = snap
                return
            except Exception:
                info = None
            if info:
                try:
                    phase = parse_lcu_phase(self._get(info["port"], info["password"],
                                                      "/lol-gameflow/v1/gameflow-phase"))
                    session = {}
                    try:
                        raw_session = self._get(info["port"], info["password"],
                                                "/lol-gameflow/v1/session")
                        session = json.loads(raw_session.decode("utf-8", "replace"))
                    except Exception:
                        session = {}
                    q = parse_lcu_session(session)
                    snap = {
                        "connected": True,
                        "phase": phase,
                        "phase_ko": LCU_PHASE_KO.get(phase, phase or "상태 확인됨"),
                        "queue_type": q["queue_type"],
                        "queue_id": q["queue_id"],
                        "queue_name": q["queue_name"],
                        "is_tft": q["is_tft"],
                    }
                except Exception as exc:
                    snap = {"connected": False, "lcu_error": classify_lcu_error(exc)}
                    if diags:
                        snap["diagnostics"] = list(diags)
        with self._lock:
            self._state = snap

    def run(self):
        while not self._stop.is_set():
            self.poll_once()
            if self._stop.wait(self.interval):
                break

    def stop(self):
        self._stop.set()

    def snapshot(self):
        with self._lock:
            return dict(self._state)


class UpdateChecker(threading.Thread):
    """실행 1.5초 뒤 GitHub 공개 최신 릴리스를 1회 조용히 조회한다 (읽기 전용).

    - 공개 API GET 한 번뿐이며 계정·개인정보·API 키를 보내지 않는다.
    - 네트워크 오류·레이트리밋·응답 이상은 모두 삼키고 아무 것도 표시하지 않는다.
    """

    def __init__(self, url=UPDATE_API_URL, current=APP_VERSION, delay=UPDATE_CHECK_DELAY,
                 timeout=UPDATE_TIMEOUT):
        super().__init__(daemon=True, name="update-check")
        self.url = url
        self.current = current
        self.delay = delay
        self.timeout = timeout
        self._lock = threading.Lock()
        self._result = None
        self._done = False

    def run(self):
        info = None
        try:
            if self.delay:
                time.sleep(self.delay)
            req = urllib.request.Request(self.url, headers={
                "Accept": "application/vnd.github+json",
                "User-Agent": "TFTCoachOverlay/%s" % self.current,
            })
            with urllib.request.urlopen(req, timeout=self.timeout) as resp:
                raw = resp.read(512_000)
            release = json.loads(raw.decode("utf-8", "replace"))
            info = parse_update_info(release, self.current)
        except Exception:
            info = None
        with self._lock:
            self._result = info
            self._done = True

    def result(self):
        """조회가 끝났으면 (True, info 또는 None), 아직이면 (False, None)."""
        with self._lock:
            return self._done, self._result


class GlobalHotkey(threading.Thread):
    """Windows 전역 핫키 (ctypes / user32만 사용). 실패해도 조용히 넘어간다.
    기본 F8(표시/숨김) · vk/hotkey_id 로 F9(스카우팅 캡처) 등 추가 등록 가능."""

    HOTKEY_ID = 0xA11
    VK_F8 = 0x77
    VK_F9 = 0x78
    MOD_NOREPEAT = 0x4000
    WM_HOTKEY = 0x0312
    WM_QUIT = 0x0012

    def __init__(self, callback=None, vk=None, hotkey_id=None):
        super().__init__(daemon=True, name="global-hotkey")
        self.callback = callback
        self.vk = int(vk) if vk is not None else self.VK_F8
        self.hotkey_id = int(hotkey_id) if hotkey_id is not None else self.HOTKEY_ID
        self._tid = 0
        self.active = False

    def run(self):
        try:
            import ctypes
            from ctypes import wintypes

            user32 = ctypes.windll.user32
            self._tid = int(ctypes.windll.kernel32.GetCurrentThreadId())
            if not user32.RegisterHotKey(None, self.hotkey_id, self.MOD_NOREPEAT, self.vk):
                return
            self.active = True
            msg = wintypes.MSG()
            while user32.GetMessageW(ctypes.byref(msg), None, 0, 0) > 0:
                if msg.message == self.WM_HOTKEY and int(msg.wParam) == self.hotkey_id:
                    if self.callback is not None:
                        try:
                            self.callback()
                        except Exception:
                            pass
        except Exception:
            return
        finally:
            if self.active:
                try:
                    import ctypes

                    ctypes.windll.user32.UnregisterHotKey(None, self.hotkey_id)
                except Exception:
                    pass

    def stop(self):
        if not self._tid:
            return
        try:
            import ctypes

            ctypes.windll.user32.PostThreadMessageW(self._tid, self.WM_QUIT, 0, 0)
        except Exception:
            pass


# ----------------------------------------------------------------------------
# Small Tk widgets
# ----------------------------------------------------------------------------
class FlatButton(tk.Label):
    def __init__(self, parent, text, command=None, bg=CARD2, fg=TEXT, hover=CARD_HOVER,
                 padx=10, pady=4, font=None, **kw):
        if font is None:
            font = ("", 9)
        super().__init__(parent, text=text, bg=bg, fg=fg, padx=padx, pady=pady,
                         cursor="hand2", font=font, **kw)
        self._bg = bg
        self._hover = hover
        self._fg = fg
        self._cmd = command
        self.bind("<Enter>", self._on_enter)
        self.bind("<Leave>", self._on_leave)
        self.bind("<Button-1>", self._on_click)

    def _on_enter(self, _e):
        self.configure(bg=self._hover)

    def _on_leave(self, _e):
        self.configure(bg=self._bg)

    def _on_click(self, _e):
        if self._cmd is not None:
            self._cmd()

    def set_style(self, bg=None, fg=None, hover=None, text=None):
        if bg is not None:
            self._bg = bg
            self.configure(bg=bg)
        if hover is not None:
            self._hover = hover
        if fg is not None:
            self._fg = fg
            self.configure(fg=fg)
        if text is not None:
            self.configure(text=text)


class AlphaSlider(tk.Canvas):
    """가로 알파 슬라이더 (0.20 ~ 1.00)."""

    MINV = 0.20
    MAXV = 1.00

    def __init__(self, parent, value=0.92, on_change=None, bg=PANEL, width=72, height=22):
        super().__init__(parent, width=width, height=height, bg=bg, highlightthickness=0, bd=0, cursor="hand2")
        self.value = max(self.MINV, min(self.MAXV, value))
        self.on_change = on_change
        self.bind("<Button-1>", self._set_from_event)
        self.bind("<B1-Motion>", self._set_from_event)
        self.bind("<Configure>", lambda e: self._draw())
        self._draw()

    def _set_from_event(self, e):
        w = self.winfo_width() or int(self.cget("width"))
        pad = 8
        x = max(pad, min(w - pad, e.x))
        v = self.MINV + (self.MAXV - self.MINV) * ((x - pad) / max(1.0, (w - 2 * pad)))
        self.value = round(v * 20) / 20.0
        self._draw()
        if self.on_change:
            self.on_change(self.value)

    def _draw(self):
        self.delete("all")
        w = self.winfo_width() or int(self.cget("width"))
        h = self.winfo_height() or int(self.cget("height"))
        cy = h // 2
        pad = 8
        self.create_line(pad, cy, w - pad, cy, fill=BORDER, width=4, capstyle="round")
        t = (self.value - self.MINV) / (self.MAXV - self.MINV)
        kx = pad + (w - 2 * pad) * t
        if kx > pad + 1:
            self.create_line(pad, cy, kx, cy, fill=ACCENT, width=4, capstyle="round")
        self.create_oval(kx - 6, cy - 6, kx + 6, cy + 6, fill=TEXT, outline=ACCENT, width=2)


class FlowFrame(tk.Frame):
    """자식 위젯을 폭에 맞춰 줄바꿈 배치(place)하는 컨테이너."""

    def __init__(self, parent, hgap=6, vgap=6, **kw):
        super().__init__(parent, height=1, **kw)
        self.hgap = hgap
        self.vgap = vgap
        self._widgets = []
        self._last_width = 0
        self.bind("<Configure>", self._on_configure)

    def clear(self):
        for w in self._widgets:
            w.destroy()
        self._widgets = []
        self.configure(height=1)

    def add(self, widget):
        widget.place(x=0, y=0)
        self._widgets.append(widget)

    def relayout(self, width=None):
        w = width if width else self.winfo_width()
        if w <= 1:
            return
        x = 0
        y = 0
        row_h = 0
        for widget in self._widgets:
            ww = widget.winfo_reqwidth()
            hh = widget.winfo_reqheight()
            if x > 0 and x + ww > w:
                x = 0
                y += row_h + self.vgap
                row_h = 0
            widget.place(x=x, y=y)
            x += ww + self.hgap
            if hh > row_h:
                row_h = hh
        self.configure(height=(y + row_h) if self._widgets else 1)

    def _on_configure(self, e):
        if e.width != self._last_width:
            self._last_width = e.width
            self.relayout(e.width)


class ScrollFrame(tk.Frame):
    def __init__(self, parent, bg=BG):
        super().__init__(parent, bg=bg)
        self.canvas = tk.Canvas(self, bg=bg, highlightthickness=0, bd=0)
        self.vsb = ttk.Scrollbar(self, orient="vertical", command=self.canvas.yview,
                                 style="Tft.Vertical.TScrollbar")
        self.inner = tk.Frame(self.canvas, bg=bg)
        self._win = self.canvas.create_window((0, 0), window=self.inner, anchor="nw")
        self.canvas.configure(yscrollcommand=self.vsb.set)
        self.canvas.pack(side="left", fill="both", expand=True)
        self.vsb.pack(side="right", fill="y")
        self.inner.bind("<Configure>", self._on_inner)
        self.canvas.bind("<Configure>", self._on_canvas)

    def _on_inner(self, _e):
        self.canvas.configure(scrollregion=self.canvas.bbox("all"))

    def _on_canvas(self, e):
        self.canvas.itemconfigure(self._win, width=e.width)


class TabButton(tk.Frame):
    def __init__(self, parent, text, command, font):
        super().__init__(parent, bg=BG, cursor="hand2")
        self.command = command
        self.label = tk.Label(self, text=text, bg=BG, fg=MUTED, font=font, pady=7)
        self.label.pack(fill="x")
        self.bar = tk.Frame(self, bg=BG, height=2)
        self.bar.pack(fill="x")
        for w in (self, self.label, self.bar):
            w.bind("<Button-1>", self._click)

    def _click(self, _e):
        self.command()

    def set_active(self, on):
        self.label.configure(fg=TEXT if on else MUTED)
        self.bar.configure(bg=ACCENT if on else BG)


# ----------------------------------------------------------------------------
# Main application
# ----------------------------------------------------------------------------
class OverlayApp:
    def __init__(self, root, data, data_path=""):
        self.root = root
        self.data = data
        self.data_path = data_path
        self.demo = False
        self.demo_start = 0.0
        self.board = []
        self.meta_filter = "ALL"
        self.meta_query = ""
        self.open_tier_key = None
        self.tier_card_states = []
        self.tip_query = ""
        self.smeech_query = ""
        self.slam_max = 3
        self.slam_picked = ["vest", "cloak", "belt"]
        self.slam_count_btns = {}
        self.hidden = False
        self.pill = None
        self.tab_key = "live"
        self.alpha = 0.92
        self._last_live_key = None
        self._hotkey_event = threading.Event()
        self.hotkey = None
        self._drag = None
        self._resize = None
        self._wrap_labels = []

        # 초반추천 상태 (기물 · 재료 · 완성템) + 해금 경고 기준 스테이지 (v1.0.6)
        self.starter_selected = None
        self.starter_comps = {}
        self.starter_picked = []
        self.starter_query = ""
        self.starter_cost = "all"
        self.starter_show_all = False
        self.starter_stage = "auto"
        self._starter_saved = None

        # 스카우팅 상태 (v1.0.6 — 상대 덱 추정 · 겹침 · 카운터 · Riot ID 링크 · F9 OCR)
        self.scout_units = []
        self.scout_traits = []
        self.scout_query = ""
        self.scout_riot_text = ""
        self.scout_last_result = None
        self._scout_loaded = False
        self._scout_saved = None
        self._scout_busy = False
        self._scout_hotkey_event = threading.Event()
        self.scout_hotkey = None
        self.scout_box = None
        self.scout_status = None
        self.scout_my_lbl = None
        self.scout_btn = None
        self.scout_sel_flow = None
        self.scout_pick_flow = None
        self.scout_search_var = None
        self.scout_riot_box = None
        self.scout_riot_widget = None

        # 창 크기·위치 상태
        self.settings_file = None
        self.screen_w = 1920
        self.screen_h = 1080
        self.min_w = MIN_WINDOW_W
        self.min_h = MIN_WINDOW_H
        self.max_w = 1824
        self.max_h = 1026
        self.monitors = []
        self.virtual_bounds = (0, 0, 1920, 1080)
        self.monitor_btn = None
        self._w = 420
        self._h = 660
        self._x = 0
        self._y = 0
        self.size_preset = None
        self.preset_dims = {}
        self.preset_btns = {}
        self._settle_job = None
        self._save_job = None

        # 업데이트 확인 · 자동 업데이터 상태
        self.update_checker = None
        self.update_info = None
        self.update_bar = None
        self.update_lbl = None
        self.btn_update = None
        self.update_job = None
        self.update_stage = "idle"
        self.update_fallback = False
        self.update_progress = 0
        self._update_shown_pct = -1
        self._update_shown_stage = ""
        self.lcu = None

        # 레퍼런스 통합 상태: ★ 즐겨찾기 덱 핀 고정 · 증강체 OCR · 경제 트래커
        self.fav_decks = []
        self.meta_fav_only = False
        self.fav_box = None
        self.meta_fav_btn = None
        self.ocr_box = None
        self.ocr_status = None
        self.ocr_btn = None
        self.ocr_matches = []
        self.ocr_last_result = None
        self._ocr_busy = False
        self.econ_now_lbl = None

        self._setup_fonts()
        self._setup_window()
        self._setup_styles()
        self._build()
        self._bind_events()
        self._sync_preset_buttons()

        self.live = LiveClient()
        self.live.start()
        self.lcu = LcuClient()
        self.lcu.start()
        self._setup_hotkey()
        self._start_update_check()

        self.tabs = {"live": self.tab_live, "meta": self.tab_meta,
                     "starter": self.tab_starter, "scout": self.tab_scout,
                     "slam": self.tab_slam, "tips": self.tab_tips}
        self.show_tab("live")
        self._render_smeech()
        self._render_meta()
        self._render_slam()
        self._render_tips()
        self._ensure_starter_state()
        self._render_starter()
        self._ensure_scout_state()
        self._render_scout()
        self._tick()

    # ------------------------------------------------------------------ setup
    def _setup_fonts(self):
        try:
            fams = set(tkfont.families(self.root))
        except Exception:
            fams = set()
        fam = None
        for cand in ("Malgun Gothic", "맑은 고딕", "Apple SD Gothic Neo", "Noto Sans CJK KR", "NanumGothic"):
            if cand in fams:
                fam = cand
                break
        if not fam and sys.platform == "win32":
            # Windows 한글 기본 선명 폰트(맑은 고딕) — 고DPI에서도 글자가 뭉개지지 않게
            fam = "Malgun Gothic"
        if not fam:
            try:
                fam = tkfont.nametofont("TkDefaultFont").actual("family")
            except Exception:
                fam = ""
        self.family = fam
        self.f_title = (fam, 12, "bold")
        self.f_h2 = (fam, 10, "bold")
        self.f_bold = (fam, 9, "bold")
        self.f_body = (fam, 9)
        self.f_small = (fam, 8)
        self.f_tiny = (fam, 7)

    def _setup_window(self):
        r = self.root
        r.withdraw()
        r.overrideredirect(True)
        r.title(APP_NAME)
        r.configure(bg=BG, highlightthickness=1, highlightbackground=BORDER)
        try:
            r.attributes("-topmost", True)
        except Exception:
            pass
        try:
            r.attributes("-alpha", self.alpha)
        except Exception:
            pass
        sw = r.winfo_screenwidth()
        sh = r.winfo_screenheight()
        try:
            self.scale = max(1.0, float(r.winfo_fpixels("1i")) / 96.0)
        except Exception:
            self.scale = 1.0
        self.screen_w = int(sw)
        self.screen_h = int(sh)

        # 듀얼 모니터: 가상 화면 전체 + 모니터별 작업 영역(rcWork) 확보 (실패 시 단일 모니터 폴백)
        self.monitors = get_monitors((sw, sh))
        # 가상 화면 경계는 모니터 합집합과 SM_X/YVIRTUALSCREEN 중 더 넓은 쪽
        # (왼쪽 세로형 모니터처럼 상단 y가 음수인 배치도 그대로 포함한다)
        self.virtual_bounds = _union_bounds(get_virtual_screen_bounds((sw, sh)),
                                            monitors_bounds(self.monitors))
        prim = _primary_monitor(self.monitors)
        pwx, pwy, pww, pwh = work_area_of(prim)

        self.min_w = int(MIN_WINDOW_W * self.scale)
        self.min_h = int(MIN_WINDOW_H * self.scale)
        self.max_w = max(self.min_w, int(pww * MAX_SCREEN_RATIO))
        self.max_h = max(self.min_h, int(pwh * MAX_SCREEN_RATIO))
        self.preset_dims = preset_sizes(self.scale, self.min_w, self.min_h, self.max_w, self.max_h)

        # 기본값: 중(M) 프리셋을 주 모니터 작업 영역의 오른쪽 위에
        dw, dh = self.preset_dims.get(DEFAULT_PRESET, (int(420 * self.scale), int(660 * self.scale)))
        margin = int(round(24 * self.scale))
        top = int(round(60 * self.scale))
        x = pwx + pww - dw - margin
        y = pwy + top
        x, y = clamp_into_work(x, y, dw, dh, (pwx, pwy, pww, pwh))
        self._default_pos = (int(x), int(y))

        # 마지막 창 크기·위치 복원 — 실제로 겹치는 모니터의 작업 영역 안에서 그대로 복원(음수 좌표 보존).
        # 연결 해제된 모니터에 있던 좌표면 주 모니터 우상단으로 안전 복귀.
        saved = load_settings(self.settings_file)
        if saved:
            self.fav_decks = list(saved.get("fav_decks") or [])
            self._starter_saved = saved.get("starter") if isinstance(saved.get("starter"), dict) else None
            self._scout_saved = saved.get("scout") if isinstance(saved.get("scout"), dict) else None
            sv_w = saved.get("width", dw)
            sv_h = saved.get("height", dh)
            sv_x = saved.get("x", x)
            sv_y = saved.get("y", y)
            hit, best_area = None, 0
            for m in self.monitors:
                area = _rect_intersection(int(sv_x), int(sv_y), int(sv_w), int(sv_h),
                                          m["x"], m["y"], m["w"], m["h"])
                if area > best_area:
                    hit, best_area = m, area
            if hit is not None:
                mmin_w, mmin_h, mmax_w, mmax_h = self._monitor_limits(hit)
                w, h = clamp_window_size(sv_w, sv_h, mmin_w, mmin_h, mmax_w, mmax_h)
                sx, sy = restore_window_position(sv_x, sv_y, w, h, self.monitors, self.scale)
                dw, dh, x, y = w, h, sx, sy

        self._w, self._h, self._x, self._y = int(dw), int(dh), int(x), int(y)
        r.geometry(format_geometry(self._w, self._h, self._x, self._y))
        r.protocol("WM_DELETE_WINDOW", self.close)
        self.size_preset = match_preset(dw, dh, self.preset_dims)

    def _setup_styles(self):
        try:
            style = ttk.Style(self.root)
            try:
                style.theme_use("clam")
            except Exception:
                pass
            style.configure(
                "Tft.Vertical.TScrollbar",
                troughcolor=BG, background="#2c3342", bordercolor=BG,
                darkcolor="#2c3342", lightcolor="#2c3342", arrowcolor=MUTED,
                gripcount=0, relief="flat", width=10,
            )
            style.map(
                "Tft.Vertical.TScrollbar",
                background=[("active", "#3d475b"), ("pressed", ACCENT)],
            )
        except Exception:
            pass

    # ------------------------------------------------------------------ build
    def _build(self):
        r = self.root
        outer = tk.Frame(r, bg=BG)
        outer.pack(fill="both", expand=True)
        self.outer = outer

        # ---- header (2줄: 1줄 제목·숨김·닫기 / 2줄 크기 프리셋·투명도)
        header = tk.Frame(outer, bg=PANEL)
        header.pack(fill="x")
        self.header = header

        # 1줄: TFT Coach · F8 숨김 · ✕ — 좁은 폭에서도 제목이 절대 압축되지 않게
        hrow1 = tk.Frame(header, bg=PANEL)
        hrow1.pack(fill="x")
        self.header_row1 = hrow1

        self.btn_close = FlatButton(hrow1, "✕", self.close, bg=PANEL, fg=MUTED,
                                    hover="#3b2424", padx=9, pady=4, font=self.f_bold)
        self.btn_close.pack(side="right", padx=(0, 6))
        self.btn_hide = FlatButton(hrow1, "F8 숨김", self.hide, bg=CARD2, fg=TEXT,
                                   hover=CARD_HOVER, padx=8, pady=4, font=self.f_small)
        self.btn_hide.pack(side="right", padx=(0, 6))

        # 모니터가 2대 이상 감지될 때만 나타나는 원클릭 모니터 이동 버튼 (예: M1→2)
        self.monitor_btn = None
        if len(self._monitors()) >= 2:
            self.monitor_btn = FlatButton(hrow1, "M1→2", self.cycle_monitor, bg=CARD2, fg=TEXT,
                                          hover=CARD_HOVER, padx=5, pady=4, font=self.f_small)
            self.monitor_btn.pack(side="right", padx=(0, 6))
            self._sync_monitor_button()

        dot = tk.Canvas(hrow1, width=10, height=10, bg=PANEL, highlightthickness=0)
        dot.create_oval(1, 1, 9, 9, fill=ACCENT, outline="")
        dot.pack(side="left", padx=(12, 6), pady=8)
        self.title_lbl = tk.Label(hrow1, text="TFT Coach", bg=PANEL, fg=TEXT,
                                  font=self.f_title, anchor="w", justify="left")
        self.title_lbl.pack(side="left", fill="x", expand=True)

        # 2줄: 소/중/대 크기 프리셋 + −/+ 미세 조절 + 투명도 슬라이더
        hrow2 = tk.Frame(header, bg=PANEL)
        hrow2.pack(fill="x", padx=10, pady=(0, 7))
        self.header_row2 = hrow2

        self.alpha_lbl = tk.Label(hrow2, text="%d%%" % int(round(self.alpha * 100)), bg=PANEL,
                                  fg=MUTED, font=self.f_small, width=4, anchor="e")
        self.alpha_lbl.pack(side="right")
        self.alpha_slider = AlphaSlider(hrow2, value=self.alpha, on_change=self._on_alpha,
                                        bg=PANEL, width=64, height=22)
        self.alpha_slider.pack(side="right", padx=(4, 2))

        self.preset_btns = {}
        for key, label, _bw, _bh in SIZE_PRESETS:
            b = FlatButton(hrow2, label, lambda k=key: self.apply_preset(k), bg=CARD, fg=MUTED,
                           hover=CARD2, padx=8, pady=2, font=self.f_small)
            b.pack(side="left", padx=(0, 4))
            self.preset_btns[key] = b
        self.btn_zoom_out = FlatButton(hrow2, "−", lambda: self.zoom_step(-1), bg=CARD, fg=TEXT,
                                       hover=CARD2, padx=8, pady=2, font=self.f_bold)
        self.btn_zoom_out.pack(side="left", padx=(2, 2))
        self.btn_zoom_in = FlatButton(hrow2, "+", lambda: self.zoom_step(1), bg=CARD, fg=TEXT,
                                      hover=CARD2, padx=8, pady=2, font=self.f_bold)
        self.btn_zoom_in.pack(side="left")

        # 두 줄 모두 상단 드래그 이동 (버튼·슬라이더 제외)
        for w in (header, hrow1, dot, self.title_lbl, hrow2):
            w.bind("<Button-1>", self._drag_start)
            w.bind("<B1-Motion>", self._drag_move)
            w.bind("<ButtonRelease-1>", self._drag_end)

        # ---- update banner (새 버전이 있을 때만 헤더 아래에 표시)
        self.update_bar = tk.Frame(outer, bg="#1e4269")
        self.update_lbl = tk.Label(self.update_bar, text="", bg="#1e4269", fg=CHIP_ON_FG,
                                   font=self.f_small, anchor="w", justify="left")
        self.update_lbl.pack(side="left", padx=(10, 6), pady=5)
        self.btn_update = FlatButton(self.update_bar, UPDATE_BUTTON_LABEL, self.open_update,
                                     bg=ACCENT, fg="#08111d", hover="#6ab3ff",
                                     padx=9, pady=2, font=self.f_small)
        self.btn_update.pack(side="right", padx=(4, 8), pady=4)
        self.btn_update_dismiss = FlatButton(self.update_bar, "✕", self.dismiss_update_banner,
                                             bg="#1e4269", fg=MUTED, hover="#275586",
                                             padx=7, pady=2, font=self.f_small)
        self.btn_update_dismiss.pack(side="right")

        # ---- tab bar
        tabbar = tk.Frame(outer, bg=BG)
        tabbar.pack(fill="x")
        self.tabbar = tabbar
        self.tab_btns = {}
        for i, (key, label) in enumerate((("live", "실시간"), ("meta", "메타"), ("starter", "초반추천"), ("scout", "스카우팅"), ("slam", "초반템"), ("tips", "삼신기"))):
            tb = TabButton(tabbar, label, lambda k=key: self.show_tab(k), self.f_bold)
            tb.grid(row=0, column=i, sticky="ew", padx=1)
            tabbar.grid_columnconfigure(i, weight=1, uniform="tabs")
            self.tab_btns[key] = tb

        # ---- footer (packed before body so it stays at the bottom)
        self.footer = tk.Label(outer, text=DISCLAIMER, bg=BG, fg="#5f6878", font=self.f_tiny,
                               justify="center", anchor="center", wraplength=400)
        self.footer.pack(side="bottom", fill="x", padx=14, pady=(4, 8))

        # ---- body
        self.body = tk.Frame(outer, bg=BG)
        self.body.pack(fill="both", expand=True)

        self.tab_live = tk.Frame(self.body, bg=BG)
        self.tab_meta = tk.Frame(self.body, bg=BG)
        self.tab_starter = tk.Frame(self.body, bg=BG)
        self.tab_scout = tk.Frame(self.body, bg=BG)
        self.tab_slam = tk.Frame(self.body, bg=BG)
        self.tab_tips = tk.Frame(self.body, bg=BG)

        self._build_tab_live()
        self._build_tab_meta()
        self._build_tab_starter()
        self._build_tab_scout()
        self._build_tab_slam()
        self._build_tab_tips()

        # ---- resize handles (테두리 3면 + 두 모서리, 모두 마우스 좌표 기반)
        self._build_resize_handles(outer)

    def _build_resize_handles(self, outer):
        edge = RESIZE_EDGE
        grip = RESIZE_GRIP

        def make_frame(cursor):
            return tk.Frame(outer, bg=BG, cursor=cursor, highlightthickness=0, bd=0)

        # 왼쪽 / 오른쪽 / 아래쪽 테두리
        self.edge_left = make_frame("sb_h_double_arrow")
        self.edge_left.place(x=0, y=0, relheight=1.0, width=edge)
        self._bind_resize_handle(self.edge_left, "w")

        self.edge_right = make_frame("sb_h_double_arrow")
        self.edge_right.place(relx=1.0, x=-edge, y=0, relheight=1.0, width=edge)
        self._bind_resize_handle(self.edge_right, "e")

        self.edge_bottom = make_frame("sb_v_double_arrow")
        self.edge_bottom.place(x=0, rely=1.0, y=-edge, relwidth=1.0, height=edge)
        self._bind_resize_handle(self.edge_bottom, "s")

        # 왼쪽 아래 모서리
        self.corner_sw = make_frame("size_ne_sw")
        self.corner_sw.place(x=0, rely=1.0, y=-grip, width=grip, height=grip)
        self._bind_resize_handle(self.corner_sw, "sw")

        # 오른쪽 아래 ◢ 그립 (22×22, 눈에 띄게 + size_nw_se 커서)
        self.grip = tk.Canvas(outer, width=grip, height=grip, bg=BG, highlightthickness=0, bd=0,
                              cursor="size_nw_se")
        self._draw_grip(grip, MUTED)
        self.grip.place(relx=1.0, rely=1.0, x=-1, y=-1, anchor="se")
        self._bind_resize_handle(self.grip, "se")
        self.grip.bind("<Enter>", lambda _e: self._draw_grip(grip, ACCENT))
        self.grip.bind("<Leave>", lambda _e: self._draw_grip(grip, MUTED))

        # 다른 위젯보다 위에 유지
        for w in (self.grip, self.corner_sw, self.edge_bottom, self.edge_right, self.edge_left):
            try:
                w.lift()
            except Exception:
                pass

    def _draw_grip(self, size, color):
        """우하단 ◢ 그립(대각선 3줄 삼각형)을 다시 그린다."""
        try:
            c = self.grip
            c.delete("all")
            for off in (size - 4, size - 9, size - 14):
                c.create_line(size - off, size - 3, size - 3, size - off,
                              fill=color, width=2, capstyle="round")
        except Exception:
            pass

    def _bind_resize_handle(self, widget, mode):
        widget.bind("<Button-1>", lambda e, m=mode: self._resize_start(e, m))
        widget.bind("<B1-Motion>", self._resize_move)
        widget.bind("<ButtonRelease-1>", self._resize_end)

    def _build_tab_live(self):
        tab = self.tab_live

        # ---- live status card
        card = tk.Frame(tab, bg=CARD, highlightthickness=1, highlightbackground=BORDER)
        card.pack(fill="x", padx=10, pady=(10, 6))
        top = tk.Frame(card, bg=CARD)
        top.pack(fill="x", padx=12, pady=(10, 2))
        self.live_dot = tk.Canvas(top, width=12, height=12, bg=CARD, highlightthickness=0)
        self.live_dot_id = self.live_dot.create_oval(2, 2, 10, 10, fill=DIM, outline="")
        self.live_dot.pack(side="left", padx=(0, 8))
        self.live_title = tk.Label(top, text="게임 대기 중", bg=CARD, fg=TEXT, font=self.f_h2)
        self.live_title.pack(side="left")
        self.live_badge = tk.Label(top, text="대기", bg=CARD2, fg=MUTED, font=self.f_tiny, padx=7, pady=2)
        self.live_badge.pack(side="right")
        self.live_sub = tk.Label(card, text="Riot Live Client Data (127.0.0.1:2999) + LCU lockfile 보조 감지 · 2초마다 자동 · 읽기 전용",
                                 bg=CARD, fg=MUTED, font=self.f_small, anchor="w", justify="left")
        self.live_sub.pack(fill="x", padx=12, pady=(0, 2))
        self.live_detail = tk.Label(card, text="TFT가 진행 중이면 자동으로 연결됩니다.",
                                    bg=CARD, fg=MUTED, font=self.f_bold, anchor="w", justify="left")
        self.live_detail.pack(fill="x", padx=12, pady=(0, 10))
        self._wrap_pair(self.live_sub, card, 24)
        self._wrap_pair(self.live_detail, card, 24)
        # lockfile 탐색 진단 (권한 오류 등을 술기지 않고 표시 — 문제가 있을 때만 pack)
        self.lock_diag_lbl = tk.Label(card, text="", bg=CARD, fg=GOLD, font=self.f_tiny,
                                      anchor="w", justify="left")
        self._wrap_pair(self.lock_diag_lbl, card, 24)

        row = tk.Frame(tab, bg=BG)
        row.pack(fill="x", padx=10, pady=(0, 2))
        self.demo_btn = FlatButton(row, "▶ 데모 데이터 보기", self.toggle_demo, bg=CARD2, fg=TEXT,
                                   hover=CARD_HOVER, padx=10, pady=5, font=self.f_small)
        self.demo_btn.pack(side="left")
        self.refresh_btn = FlatButton(row, "지금 새로고침", self.refresh_now, bg=CARD, fg=MUTED,
                                      hover=CARD2, padx=10, pady=5, font=self.f_small)
        self.refresh_btn.pack(side="left", padx=(6, 0))

        # ---- smeech calculator (scrollable)
        self.live_scroll = ScrollFrame(tab, bg=BG)
        self.live_scroll.pack(fill="both", expand=True, padx=(10, 4), pady=(4, 0))
        sm = self.live_scroll.inner

        # ---- 경제 트래커: 라운드별 이자/레벨업/리롤 가이드
        econ_head = tk.Frame(sm, bg=BG)
        econ_head.pack(fill="x", padx=(0, 6), pady=(6, 0))
        tk.Label(econ_head, text="경제 트래커 · 라운드별 이자/레벨업/리롤", bg=BG, fg=TEXT,
                 font=self.f_h2).pack(side="left")
        self.econ_now_lbl = tk.Label(sm, text="", bg=CARD, fg=MUTED, font=self.f_small, anchor="w",
                                     justify="left", padx=8, pady=5)
        self.econ_now_lbl.pack(fill="x", padx=(0, 6), pady=(4, 4))
        self._wrap_pair(self.econ_now_lbl, sm, 24)
        self._set_econ_now(None)
        self.econ_box = tk.Frame(sm, bg=BG)
        self.econ_box.pack(fill="x", padx=(0, 6), pady=(0, 4))
        self._build_economy_rows(self.econ_box)
        tk.Frame(sm, bg=BORDER, height=1).pack(fill="x", padx=(0, 6), pady=(8, 8))

        hrow = tk.Frame(sm, bg=BG)
        hrow.pack(fill="x", padx=(0, 6), pady=(6, 0))
        tk.Label(hrow, text="스미치 9시너지 간이 계산기", bg=BG, fg=TEXT, font=self.f_h2).pack(side="left")
        FlatButton(hrow, "초기화", self.reset_board, bg=CARD, fg=MUTED, hover=CARD2,
                   padx=8, pady=3, font=self.f_small).pack(side="right")
        FlatButton(hrow, "예시 보드", self.preset_board, bg=CARD, fg=MUTED, hover=CARD2,
                   padx=8, pady=3, font=self.f_small).pack(side="right", padx=(0, 6))

        desc = tk.Label(sm, text="내 보드 기물을 눌러 최대 9명까지 추가하면 고유(1명 전용) 특성을 제외한 "
                                 "활성 시너지를 X/9로 계산하고, 저코스트 연결 기물을 추천합니다.",
                        bg=BG, fg=MUTED, font=self.f_small, justify="left", anchor="w")
        desc.pack(fill="x", padx=(0, 6), pady=(4, 6))
        self._wrap_pair(desc, sm, 12)

        self.board_title = tk.Label(sm, text="내 보드  0 / 9", bg=BG, fg=MUTED, font=self.f_small, anchor="w")
        self.board_title.pack(fill="x", padx=(0, 6), pady=(2, 2))
        self.board_flow = FlowFrame(sm, bg=BG, hgap=6, vgap=6)
        self.board_flow.pack(fill="x", padx=(0, 6))

        srow = tk.Frame(sm, bg=BG)
        srow.pack(fill="x", padx=(0, 6), pady=(8, 2))
        self.sm_count = tk.Label(srow, text="활성 시너지  0 / 9", bg=BG, fg=TEXT, font=self.f_h2)
        self.sm_count.pack(side="left")
        self.sm_badge = tk.Label(srow, text="9개 더 필요", bg=CARD2, fg=MUTED, font=self.f_tiny, padx=7, pady=2)
        self.sm_badge.pack(side="right")
        self.tags_flow = FlowFrame(sm, bg=BG, hgap=5, vgap=5)
        self.tags_flow.pack(fill="x", padx=(0, 6), pady=(2, 0))

        tk.Frame(sm, bg=BORDER, height=1).pack(fill="x", padx=(0, 6), pady=(10, 8))

        tk.Label(sm, text="추천 기물 (저코스트 우선 · 클릭해서 추가)", bg=BG, fg=TEXT, font=self.f_bold,
                 anchor="w").pack(fill="x", padx=(0, 6))
        self.rec_box = tk.Frame(sm, bg=BG)
        self.rec_box.pack(fill="x", padx=(0, 6), pady=(4, 0))

        tk.Frame(sm, bg=BORDER, height=1).pack(fill="x", padx=(0, 6), pady=(10, 8))

        tk.Label(sm, text="기물 추가 (5코 이하 · 해금 전용 제외)", bg=BG, fg=TEXT, font=self.f_bold,
                 anchor="w").pack(fill="x", padx=(0, 6))
        self.pick_var = tk.StringVar(master=self.root)
        self.pick_entry = tk.Entry(sm, textvariable=self.pick_var, bg=CARD, fg=TEXT, insertbackground=TEXT,
                                   relief="flat", highlightthickness=1, highlightbackground=BORDER,
                                   highlightcolor=ACCENT, font=self.f_body)
        self.pick_entry.pack(fill="x", padx=(0, 6), pady=(4, 4), ipady=4)
        self.pick_var.trace_add("write", lambda *_a: self._on_pick_query())
        self.pick_flow = FlowFrame(sm, bg=BG, hgap=5, vgap=4)
        self.pick_flow.pack(fill="x", padx=(0, 6), pady=(0, 12))

    def _build_tab_meta(self):
        tab = self.tab_meta
        # 한 줄 검색창 (덱·챔피언·시너지)
        srow = tk.Frame(tab, bg=BG)
        srow.pack(fill="x", padx=10, pady=(10, 2))
        self.meta_var = tk.StringVar(master=self.root)
        self.meta_entry = tk.Entry(srow, textvariable=self.meta_var, bg=CARD, fg=TEXT, insertbackground=TEXT,
                                   relief="flat", highlightthickness=1, highlightbackground=BORDER,
                                   highlightcolor=ACCENT, font=self.f_small)
        self.meta_entry.pack(side="left", fill="x", expand=True, ipady=4)
        self.meta_clear = FlatButton(srow, "✕", self.clear_meta_query, bg=CARD, fg=MUTED, hover=CARD2,
                                     padx=6, pady=3, font=self.f_small)
        self.meta_clear.pack(side="left", padx=(5, 0))
        self.meta_var.trace_add("write", lambda *_a: self._on_meta_query())
        self.meta_hint = tk.Label(tab, text="검색: 덱·챔피언·시너지 (예: 탈리야, 비치팝, 클래식 진)",
                                  bg=BG, fg=DIM, font=self.f_tiny, anchor="w")
        self.meta_hint.pack(fill="x", padx=10, pady=(0, 4))

        frow = tk.Frame(tab, bg=BG)
        frow.pack(fill="x", padx=10, pady=(0, 4))
        self.meta_btns = {}
        for i, (val, label) in enumerate((("ALL", "전체"), ("OP", "OP"), ("S", "S"),
                                          ("A", "A"), ("B", "B"), ("X", "주의"))):
            b = FlatButton(frow, label, lambda v=val: self.set_meta_filter(v), bg=CARD, fg=MUTED,
                           hover=CARD2, padx=4, pady=5, font=self.f_small)
            b.grid(row=0, column=i, sticky="ew", padx=(0 if i == 0 else 4, 0))
            frow.grid_columnconfigure(i, weight=1, uniform="metaf")
            self.meta_btns[val] = b

        qrow = tk.Frame(tab, bg=BG)
        qrow.pack(fill="x", padx=10, pady=(0, 4))
        self.meta_fav_btn = FlatButton(qrow, "★ 즐겨찾기만", lambda: self.set_meta_fav_only(),
                                       bg=CARD, fg=MUTED, hover=CARD2, padx=8, pady=4,
                                       font=self.f_small)
        self.meta_fav_btn.pack(side="left")
        self.meta_fav_hint = tk.Label(qrow, text="카드 ☆로 즐겨찾기 · 상단에 핀 고정", bg=BG, fg=DIM,
                                      font=self.f_tiny)
        self.meta_fav_hint.pack(side="left", padx=(8, 0))

        self.meta_scroll = ScrollFrame(tab, bg=BG)
        self.meta_scroll.pack(fill="both", expand=True, padx=(10, 4), pady=(2, 0))
        m = self.meta_scroll.inner

        # ★ 즐겨찾기 덱 핀 고정 박스 (상단에서 원클릭으로 바로 열기)
        self.fav_box = tk.Frame(m, bg=BG)
        self.fav_box.pack(fill="x", padx=(0, 6), pady=(4, 2))

        src = tk.Label(m, text="19.2b 메타 28덱 · OP.GG × PivotTFT · 12/31 (눌러서 배치도)", bg=BG, fg=DIM,
                       font=self.f_small, anchor="w")
        src.pack(fill="x", padx=(0, 6), pady=(4, 4))
        self.tier_box = tk.Frame(m, bg=BG)
        self.tier_box.pack(fill="x", padx=(0, 6))

        tk.Frame(m, bg=BORDER, height=1).pack(fill="x", padx=(0, 6), pady=(10, 8))
        tk.Label(m, text="핵심 꿀팁 (그브 · 그웬 · 루시안 · 유미 · 스미치 · 이즈)", bg=BG, fg=TEXT,
                 font=self.f_bold, anchor="w").pack(fill="x", padx=(0, 6))
        self.mtips_box = tk.Frame(m, bg=BG)
        self.mtips_box.pack(fill="x", padx=(0, 6), pady=(4, 12))

    def _build_tab_slam(self):
        tab = self.tab_slam
        self.slam_scroll = ScrollFrame(tab, bg=BG)
        self.slam_scroll.pack(fill="both", expand=True, padx=(10, 4), pady=(4, 0))
        sm = self.slam_scroll.inner

        hrow = tk.Frame(sm, bg=BG)
        hrow.pack(fill="x", padx=(0, 6), pady=(6, 0))
        tk.Label(hrow, text="초반템 계산기", bg=BG, fg=TEXT, font=self.f_h2).pack(side="left")
        FlatButton(hrow, "초기화", self.reset_slam, bg=CARD, fg=MUTED, hover=CARD2,
                   padx=8, pady=3, font=self.f_small).pack(side="right")

        desc = tk.Label(sm, text="재료 2~6개를 고르면 완성 아이템을 티어순(S→A→B→C)으로 보여 주고, "
                                 "남는 재료로 만들 다음 후보를 알려 드립니다. 같은 재료 여러 개 OK.",
                        bg=BG, fg=MUTED, font=self.f_small, justify="left", anchor="w")
        desc.pack(fill="x", padx=(0, 6), pady=(4, 6))
        self._wrap_pair(desc, sm, 12)

        crow = tk.Frame(sm, bg=BG)
        crow.pack(fill="x", padx=(0, 6), pady=(0, 4))
        tk.Label(crow, text="재료 개수", bg=BG, fg=MUTED, font=self.f_small).pack(side="left", padx=(0, 6))
        self.slam_count_btns = {}
        for k in (2, 3, 4, 5, 6):
            b = FlatButton(crow, str(k), lambda kk=k: self.set_slam_max(kk), bg=CARD, fg=MUTED,
                           hover=CARD2, padx=9, pady=3, font=self.f_small)
            b.pack(side="left", padx=(0, 4))
            self.slam_count_btns[k] = b

        self.slam_title = tk.Label(sm, text="", bg=BG, fg=TEXT, font=self.f_bold, anchor="w")
        self.slam_title.pack(fill="x", padx=(0, 6), pady=(4, 2))
        self.slam_picked_flow = FlowFrame(sm, bg=BG, hgap=5, vgap=5)
        self.slam_picked_flow.pack(fill="x", padx=(0, 6), pady=(2, 4))

        tk.Label(sm, text="기본 재료 (눌러서 추가 · 같은 재료 중복 가능)", bg=BG, fg=TEXT, font=self.f_bold,
                 anchor="w").pack(fill="x", padx=(0, 6), pady=(6, 2))
        self.slam_comp_flow = FlowFrame(sm, bg=BG, hgap=5, vgap=5)
        self.slam_comp_flow.pack(fill="x", padx=(0, 6), pady=(2, 0))

        self.slam_math = tk.Label(sm, text="", bg=CARD, fg=TEXT, font=self.f_bold, anchor="w",
                                  justify="left", padx=10, pady=7)
        self.slam_math.pack(fill="x", padx=(0, 6), pady=(10, 2))
        self.slam_math_sub = tk.Label(sm, text="", bg=BG, fg=MUTED, font=self.f_small, anchor="w",
                                      justify="left")
        self.slam_math_sub.pack(fill="x", padx=(0, 6), pady=(0, 4))
        self._wrap_pair(self.slam_math_sub, sm, 12)

        self.slam_res_title = tk.Label(sm, text="", bg=BG, fg=TEXT, font=self.f_bold, anchor="w")
        self.slam_res_title.pack(fill="x", padx=(0, 6), pady=(6, 2))
        self.slam_res_box = tk.Frame(sm, bg=BG)
        self.slam_res_box.pack(fill="x", padx=(0, 6), pady=(0, 0))

        tk.Frame(sm, bg=BORDER, height=1).pack(fill="x", padx=(0, 6), pady=(10, 8))
        tk.Label(sm, text="초반템 티어표 (36종)", bg=BG, fg=TEXT, font=self.f_bold,
                 anchor="w").pack(fill="x", padx=(0, 6))
        self.slam_tier_box = tk.Frame(sm, bg=BG)
        self.slam_tier_box.pack(fill="x", padx=(0, 6), pady=(4, 12))

    def _build_tab_tips(self):
        tab = self.tab_tips
        # ---- 증강체 화면 OCR 스캔 (Windows.Media.Ocr PowerShell 브리지)
        ocr_card = tk.Frame(tab, bg=CARD, highlightthickness=1, highlightbackground=BORDER)
        ocr_card.pack(fill="x", padx=10, pady=(10, 6))
        ocr_head = tk.Frame(ocr_card, bg=CARD)
        ocr_head.pack(fill="x", padx=10, pady=(8, 4))
        tk.Label(ocr_head, text="증강체 화면 OCR 스캔", bg=CARD, fg=TEXT,
                 font=self.f_bold).pack(side="left")
        self.ocr_btn = FlatButton(ocr_head, "📷 화면 OCR 스캔", self.scan_augments_ocr,
                                  bg=ACCENT, fg="#08111d", hover="#6ab3ff", padx=9, pady=3,
                                  font=self.f_small)
        self.ocr_btn.pack(side="right")
        self.ocr_status = tk.Label(
            ocr_card,
            text="증강체 선택 화면에서 버튼을 누르면 화면 글자를 읽어 359개 증강체와 퍼지 매칭합니다. (Windows 10/11 내장 OCR · 추가 설치 없음)",
            bg=CARD, fg=MUTED, font=self.f_small, anchor="w", justify="left")
        self.ocr_status.pack(fill="x", padx=10, pady=(0, 4))
        self._wrap_pair(self.ocr_status, ocr_card, 24)
        self.ocr_box = tk.Frame(ocr_card, bg=CARD)
        self.ocr_box.pack(fill="x", padx=10, pady=(0, 8))
        self.ocr_matches = []
        self.ocr_last_result = None
        self._ocr_busy = False

        top = tk.Frame(tab, bg=BG)
        top.pack(fill="x", padx=10, pady=(10, 2))
        self.tip_var = tk.StringVar(master=self.root)
        self.tip_entry = tk.Entry(top, textvariable=self.tip_var, bg=CARD, fg=TEXT, insertbackground=TEXT,
                                  relief="flat", highlightthickness=1, highlightbackground=BORDER,
                                  highlightcolor=ACCENT, font=self.f_body)
        self.tip_entry.pack(fill="x", ipady=5)
        self.tip_var.trace_add("write", self._on_tip_query)
        self.tip_count = tk.Label(tab, text="", bg=BG, fg=DIM, font=self.f_small, anchor="w")
        self.tip_count.pack(fill="x", padx=12, pady=(3, 2))

        self.tips_scroll = ScrollFrame(tab, bg=BG)
        self.tips_scroll.pack(fill="both", expand=True, padx=(10, 4), pady=(2, 0))
        self.tip_box = self.tips_scroll.inner

    # ------------------------------------------------------------------ helpers
    def _wrap_pair(self, label, container, reserve):
        def _on(e, _l=label, _r=reserve):
            try:
                w = max(140, e.width - _r)
                if int(float(_l.cget("wraplength") or 0)) != w:
                    _l.configure(wraplength=w)
            except Exception:
                pass
        container.bind("<Configure>", _on, add="+")

    def _clear(self, frame):
        for w in frame.winfo_children():
            w.destroy()

    def _make_tip_row(self, parent, tag_text, tag_bg, tag_fg, text, text_fg, bg=CARD, font=None):
        row = tk.Frame(parent, bg=bg)
        tag = tk.Label(row, text=tag_text, bg=tag_bg, fg=tag_fg, font=self.f_tiny, padx=6, pady=2)
        tag.pack(side="left", anchor="n", padx=(0, 8))
        lbl = tk.Label(row, text=text, bg=bg, fg=text_fg, font=font or self.f_small,
                       anchor="w", justify="left")

        def _wrap(e, _l=lbl, _t=tag):
            try:
                w = max(140, e.width - _t.winfo_reqwidth() - 14)
                if int(float(_l.cget("wraplength") or 0)) != w:
                    _l.configure(wraplength=w)
            except Exception:
                pass

        row.bind("<Configure>", _wrap, add="+")
        lbl.pack(side="left", fill="x", expand=True)
        return row

    # ------------------------------------------------------------------ economy / diagnostics
    def _build_economy_rows(self, parent):
        """경제 치트시트 행 생성: 이자·연승/연패·레벨업·리롤 타이밍 + 라운드별 가이드."""
        for tag_text, text in ECONOMY_ROWS:
            row = self._make_tip_row(parent, tag_text, CARD2, ACCENT, text, "#cfd6e2")
            row.pack(fill="x", pady=2)
        tk.Label(parent, text="라운드별 가이드", bg=BG, fg=TEXT, font=self.f_bold,
                 anchor="w").pack(fill="x", pady=(6, 2))
        for stage, lv, tip in ECONOMY_ROUNDS:
            row = self._make_tip_row(parent, stage, "#132a45", ACCENT, "%s · %s" % (lv, tip), "#cfd6e2")
            row.pack(fill="x", pady=2)

    def _set_econ_now(self, gold, level=None):
        """현재 골드·레벨 기준 이자·운영 힌트 한 줄을 갱신한다."""
        lbl = getattr(self, "econ_now_lbl", None)
        if lbl is None:
            return
        if gold is None:
            try:
                lbl.configure(text="게임 중이면 현재 골드 기준 이자와 다음 레벨업·리롤 타이밍을 표시합니다.", fg=MUTED)
            except Exception:
                pass
            return
        try:
            g = int(gold)
        except Exception:
            return
        interest = interest_for_gold(g)
        if g >= 50:
            interest_txt = "이자 +%dG (최대 유지)" % interest
        else:
            need = (10 - (g % 10)) % 10
            interest_txt = "이자 +%dG (다음 이자까지 %dG)" % (interest, need if need else 10)
        txt = "현재 %dG → %s · %s" % (g, interest_txt, economy_level_hint(g, level))
        try:
            lbl.configure(text=txt, fg=GOLD)
        except Exception:
            pass

    def _set_lock_diag(self, diags):
        """lockfile 탐색·읽기 진단 메시지를 UI에 정직하게 표시(없으면 숨김)."""
        lbl = getattr(self, "lock_diag_lbl", None)
        if lbl is None:
            return
        msgs = [str(x) for x in (diags or []) if str(x or "").strip()]
        try:
            if msgs:
                shown = msgs[:3]
                more = len(msgs) - len(shown)
                text = "lockfile 진단: " + " · ".join(shown) + ((" 외 %d건" % more) if more > 0 else "")
                lbl.configure(text=text)
                lbl.pack(fill="x", padx=12, pady=(0, 8))
            else:
                lbl.configure(text="")
                lbl.pack_forget()
        except Exception:
            pass

    # ------------------------------------------------------------------ events
    def _bind_events(self):
        r = self.root
        r.bind_all("<F8>", self._on_f8)
        r.bind_all("<MouseWheel>", self._on_mousewheel)
        r.bind_all("<Button-4>", self._on_mousewheel)
        r.bind_all("<Button-5>", self._on_mousewheel)
        for seq in ("<Control-MouseWheel>", "<Control-Button-4>", "<Control-Button-5>"):
            try:
                r.bind_all(seq, self._on_ctrl_wheel)
            except Exception:
                pass
        r.bind("<Configure>", self._on_root_configure)

    def _on_root_configure(self, e):
        if e.widget is not self.root:
            return
        try:
            self.footer.configure(wraplength=max(200, e.width - 34))
        except Exception:
            pass
        try:
            if self.update_lbl is not None:
                self.update_lbl.configure(wraplength=max(140, e.width - 150))
        except Exception:
            pass
        if e.width > 1 and e.height > 1 and (int(e.width) != self._w or int(e.height) != self._h):
            self._w, self._h = int(e.width), int(e.height)
            self._schedule_settle()
        self._sync_monitor_button()

    def _on_f8(self, _e=None):
        self.toggle_hide()

    def _on_mousewheel(self, e):
        # Ctrl 키와 함께 돌리면 스크롤 대신 창 크기 미세 조절
        if getattr(e, "state", 0) & 0x0004:
            return self._on_ctrl_wheel(e)
        w = None
        try:
            w = self.root.winfo_containing(e.x_root, e.y_root)
        except Exception:
            w = None
        sf = None
        while w is not None:
            if isinstance(w, ScrollFrame):
                sf = w
                break
            w = getattr(w, "master", None)
        if sf is None:
            return
        num = getattr(e, "num", None)
        if num == 4:
            delta = -1
        elif num == 5:
            delta = 1
        else:
            delta = -1 if getattr(e, "delta", 0) > 0 else 1
        try:
            sf.canvas.yview_scroll(delta * 3, "units")
        except Exception:
            pass

    def _on_ctrl_wheel(self, e):
        """Ctrl + 마우스 휠: 위로 = 확대, 아래로 = 축소."""
        num = getattr(e, "num", None)
        if num == 4:
            direction = 1
        elif num == 5:
            direction = -1
        else:
            direction = 1 if getattr(e, "delta", 0) > 0 else -1
        self.zoom_step(direction)
        return "break"

    def _drag_start(self, e):
        # 모니터 배치가 바뀌었을 수 있으니 드래그 시작 시 경계를 새로 읽는다(Windows만).
        try:
            self._refresh_monitors()
        except Exception:
            pass
        try:
            x0 = self.root.winfo_x()
            y0 = self.root.winfo_y()
        except Exception:
            x0, y0 = self._x, self._y
        self._drag = (e.x_root - x0, e.y_root - y0)

    def _drag_move(self, e):
        if not self._drag:
            return
        x = int(e.x_root - self._drag[0])
        y = int(e.y_root - self._drag[1])
        # 가상 화면(모든 모니터 합집합) 전체 안에서 자유롭게 이동 — 최소 가시 영역만 남김
        # 포인터/창이 위치한 모니터의 rcWork가 아니라 전체 가상 화면 기준이라
        # 왼쪽 세로형 모니터의 음수 Y(예: -400)도 그대로 허용한다.
        vx, vy, vw, vh = self._virtual_bounds()
        x = max(int(vx) - self._w + 80, min(int(vx) + int(vw) - 80, x))
        y = max(int(vy), min(int(vy) + int(vh) - 60, y))
        self._x, self._y = x, y
        try:
            self.root.geometry(format_position(x, y))
        except Exception:
            pass
        self._sync_monitor_button()
        self._schedule_save()

    def _drag_end(self, _e=None):
        """드래그 종료: 오프셋 초기화 + 현재 위치 기준 모니터 버튼·저장 갱신."""
        if not getattr(self, "_drag", None):
            return
        self._drag = None
        self._sync_monitor_button()
        self._schedule_save(delay=0)

    def _resize_start(self, e, mode="se"):
        """mode: e/w/s/n 조합 ('se' 우하단 그립, 'w' 왼쪽, 'e' 오른쪽, 's' 아래, 'sw' 좌하단)."""
        try:
            w0 = int(self.root.winfo_width())
            h0 = int(self.root.winfo_height())
            x0 = int(self.root.winfo_x())
            y0 = int(self.root.winfo_y())
        except Exception:
            w0, h0, x0, y0 = self._w, self._h, self._x, self._y
        self._resize = {"mode": mode, "x": e.x_root, "y": e.y_root,
                        "w": w0, "h": h0, "x0": x0, "y0": y0}

    def _resize_move(self, e):
        r = self._resize
        if not r:
            return
        mode = r.get("mode", "se")
        dx = e.x_root - r["x"]
        dy = e.y_root - r["y"]
        w0, h0, x0, y0 = r["w"], r["h"], r["x0"], r["y0"]
        w, h, x, y = w0, h0, x0, y0
        if "e" in mode:
            w = w0 + dx
        if "w" in mode:
            w = w0 - dx
        if "s" in mode:
            h = h0 + dy
        if "n" in mode:
            h = h0 - dy
        w, h = clamp_window_size(w, h, self.min_w, self.min_h, self.max_w, self.max_h)
        m = self._current_monitor()
        min_w, min_h, max_w, max_h = self._monitor_limits(m)
        w, h = clamp_window_size(w, h, min_w, min_h, max_w, max_h)
        # 왼쪽/위쪽 가장자리를 끌면 반대쪽 가장자리는 고정
        if "w" in mode:
            x = x0 + (w0 - w)
        if "n" in mode:
            y = y0 + (h0 - h)
        self._apply_geometry(w, h, x, y, monitor=m)

    def _resize_end(self, _e=None):
        self._resize = None
        self._schedule_settle(delay=60)
        self._schedule_save()

    # ------------------------------------------------------------------ monitors
    def _monitors(self):
        ms = getattr(self, "monitors", None)
        if ms:
            return ms
        sw = getattr(self, "screen_w", 1920)
        sh = getattr(self, "screen_h", 1080)
        return [_fallback_monitor(sw, sh)]

    def _refresh_monitors(self):
        """모니터 구성 재조회(모니터를 꼽았다 뺐을 수 있음). Windows만 재열거, 그 외는 기존 목록 유지."""
        ms = getattr(self, "monitors", None)
        if os.name != "nt":
            return ms if ms else self._monitors()
        sw = getattr(self, "screen_w", 1920)
        sh = getattr(self, "screen_h", 1080)
        try:
            new_ms = get_monitors((sw, sh))
        except Exception:
            return self._monitors()
        if new_ms:
            self.monitors = new_ms
            try:
                self.virtual_bounds = _union_bounds(get_virtual_screen_bounds((sw, sh)),
                                                    monitors_bounds(new_ms))
            except Exception:
                self.virtual_bounds = monitors_bounds(new_ms)
        return self._monitors()

    def _virtual_bounds(self):
        """드래그 가능 범위 = 모든 모니터를 감싸는 가상 화면 (음수 top/left 포함).

        캐시된 virtual_bounds가 비정상이거나 모니터 목록과 동떨어져도,
        실제 모니터 합집합을 우선 계산해 세로형 모니터 위쪽(y<0)이 잘리지 않게 한다.
        """
        mb = (0, 0, 0, 0)
        try:
            mb = monitors_bounds(self._monitors())
        except Exception:
            mb = (0, 0, 0, 0)
        cached = getattr(self, "virtual_bounds", None)
        vb = _union_bounds(cached, mb) if mb[2] > 0 and mb[3] > 0 else cached
        if vb and len(vb) == 4 and int(vb[2]) > 0 and int(vb[3]) > 0:
            return tuple(int(v) for v in vb)
        return 0, 0, int(getattr(self, "screen_w", 1920) or 1920), int(getattr(self, "screen_h", 1080) or 1080)

    def _current_monitor(self):
        """현재 창 중심이 속한 모니터."""
        cx = self._x + self._w / 2.0
        cy = self._y + self._h / 2.0
        return monitor_for_point(cx, cy, self._monitors())

    def _monitor_limits(self, m):
        """모니터 작업 영역 95% 기준 (min_w, min_h, max_w, max_h)."""
        _wx, _wy, ww, wh = work_area_of(m)
        scale = getattr(self, "scale", 1.0) or 1.0
        min_w = int(getattr(self, "min_w", int(MIN_WINDOW_W * scale)))
        min_h = int(getattr(self, "min_h", int(MIN_WINDOW_H * scale)))
        max_w = max(min_w, int(ww * MAX_SCREEN_RATIO))
        max_h = max(min_h, int(wh * MAX_SCREEN_RATIO))
        return min_w, min_h, max_w, max_h

    def _preset_dims_for(self, m):
        min_w, min_h, max_w, max_h = self._monitor_limits(m)
        return preset_sizes(getattr(self, "scale", 1.0) or 1.0, min_w, min_h, max_w, max_h)

    def _monitor_index(self, monitors=None):
        ms = monitors if monitors is not None else self._monitors()
        m = self._current_monitor()
        for i, mm in enumerate(ms):
            if mm is m or (mm.get("x"), mm.get("y"), mm.get("w"), mm.get("h")) == \
                    (m.get("x"), m.get("y"), m.get("w"), m.get("h")):
                return i
        return 0

    def _sync_monitor_button(self, monitors=None):
        btn = getattr(self, "monitor_btn", None)
        if btn is None:
            return
        ms = monitors if monitors is not None else self._monitors()
        try:
            if len(ms) < 2:
                btn.pack_forget()
                return
            cur = self._monitor_index(ms)
            nxt = (cur + 1) % len(ms)
            btn.set_style(text="M%d→%d" % (cur + 1, nxt + 1))
        except Exception:
            pass

    def cycle_monitor(self):
        """다음 모니터의 작업 영역 오른쪽 위로 즉시 이동 + 위치 저장."""
        ms = self._refresh_monitors()
        if len(ms) < 2:
            self._sync_monitor_button(ms)
            return None
        cur = self._monitor_index(ms)
        nxt = (cur + 1) % len(ms)
        m = ms[nxt]
        wx, wy, ww, wh = work_area_of(m)
        min_w, min_h, max_w, max_h = self._monitor_limits(m)
        w, h = clamp_window_size(self._w, self._h, min_w, min_h, max_w, max_h)
        scale = getattr(self, "scale", 1.0) or 1.0
        margin = int(round(24 * scale))
        top = int(round(60 * scale))
        x, y = clamp_into_work(wx + ww - w - margin, wy + top, w, h, (wx, wy, ww, wh))
        self._apply_geometry(w, h, x, y, monitor=m)
        self._sync_monitor_button(ms)
        self._schedule_save(delay=0)
        return nxt

    # ------------------------------------------------------------------ size
    def _apply_geometry(self, w, h, x=None, y=None, monitor=None):
        if x is None:
            x = self._x
        if y is None:
            y = self._y
        m = monitor if monitor is not None else self._current_monitor()
        min_w, min_h, max_w, max_h = self._monitor_limits(m)
        w, h = clamp_window_size(w, h, min_w, min_h, max_w, max_h)
        x, y = clamp_into_work(x, y, w, h, work_area_of(m))
        self._w, self._h, self._x, self._y = int(w), int(h), int(x), int(y)
        try:
            self.root.geometry(format_geometry(self._w, self._h, self._x, self._y))
        except Exception:
            pass
        self._on_geometry_changed(self._w, self._h)

    def _on_geometry_changed(self, w, h):
        self._sync_preset_buttons(w, h)
        self._schedule_settle()
        self._schedule_save()

    def apply_preset(self, key):
        """소/중/대 프리셋 즉시 적용 — 현재 창 중심이 속한 모니터의 rcWork 95% 기준."""
        dims = self.preset_dims.get(key)
        if not dims:
            return
        m = self._current_monitor()
        min_w, min_h, max_w, max_h = self._monitor_limits(m)
        sizes = self._preset_dims_for(m)
        w, h = sizes.get(key, clamp_window_size(dims[0], dims[1], min_w, min_h, max_w, max_h))
        x, y = clamp_into_work(self._x, self._y, w, h, work_area_of(m))
        self._apply_geometry(w, h, x, y, monitor=m)

    def zoom_step(self, steps):
        """−/+ 버튼·Ctrl+휠 1회분 미세 크기 변경 (비율 유지 · 현재 모니터 기준)."""
        m = self._current_monitor()
        min_w, min_h, max_w, max_h = self._monitor_limits(m)
        w, h = zoom_window_size(self._w, self._h, steps, min_w, min_h, max_w, max_h)
        self._apply_geometry(w, h, self._x, self._y, monitor=m)

    def _sync_preset_buttons(self, w=None, h=None):
        if w is None:
            w = self._w
        if h is None:
            h = self._h
        key = match_preset(w, h, self._preset_dims_for(self._current_monitor()))
        self.size_preset = key
        for k, btn in getattr(self, "preset_btns", {}).items():
            try:
                if k == key:
                    btn.set_style(bg=ACCENT, fg="#08111d", hover="#6ab3ff")
                else:
                    btn.set_style(bg=CARD, fg=MUTED, hover=CARD2)
            except Exception:
                pass

    def _cancel_job(self, attr):
        job = getattr(self, attr, None)
        if job is not None:
            try:
                self.root.after_cancel(job)
            except Exception:
                pass
        setattr(self, attr, None)

    def _schedule_settle(self, delay=140):
        """창 크기 변경 후 디바운스: 배치도 재렌더·프리셋 강조 갱신."""
        self._cancel_job("_settle_job")
        try:
            self._settle_job = self.root.after(delay, self._on_resize_settled)
        except Exception:
            self._settle_job = None

    def _on_resize_settled(self):
        self._settle_job = None
        self._sync_preset_buttons()
        self._refresh_tier_boards()
        self._sync_monitor_button()
        self._schedule_save()

    def _schedule_save(self, delay=500):
        self._cancel_job("_save_job")
        try:
            self._save_job = self.root.after(delay, self._save_settings_now)
        except Exception:
            self._save_job = None

    def _save_settings_now(self):
        self._save_job = None
        if getattr(self, "hidden", False):
            return False
        try:
            w = int(self.root.winfo_width())
            h = int(self.root.winfo_height())
            x = int(self.root.winfo_x())
            y = int(self.root.winfo_y())
            if w > 1 and h > 1:
                self._w, self._h, self._x, self._y = w, h, x, y
        except Exception:
            pass
        data = self._settings_payload()
        return save_settings(data, self.settings_file)

    # ------------------------------------------------------------------ update
    def _start_update_check(self):
        """실행 1.5초 뒤 백그라운드에서 공개 최신 릴리스를 1회 조용히 확인."""
        if os.environ.get("TFT_COACH_NO_UPDATE_CHECK"):
            return
        try:
            self.update_checker = UpdateChecker(current=APP_VERSION)
            self.update_checker.start()
        except Exception:
            self.update_checker = None

    def _check_update_result(self):
        if self.update_checker is None:
            return
        try:
            done, info = self.update_checker.result()
        except Exception:
            done, info = True, None
        if not done:
            return
        self.update_checker = None  # 한 번만 확인
        if info:
            self.show_update_banner(info)

    def show_update_banner(self, info):
        """최신 태그가 APP_VERSION보다 높을 때만 헤더 아래 배너 표시."""
        if not isinstance(info, dict):
            return False
        tag = str(info.get("tag") or "")
        if not is_newer_version(tag, APP_VERSION):
            return False
        self.update_info = dict(info)
        self.update_job = None
        self.update_stage = "idle"
        self.update_fallback = False
        self.update_progress = 0
        self._update_shown_pct = -1
        self._update_shown_stage = ""
        try:
            self.update_lbl.configure(text="새 버전 %s 있음" % tag, fg=CHIP_ON_FG)
            self.btn_update.set_style(bg=ACCENT, fg="#08111d", hover="#6ab3ff", text=UPDATE_BUTTON_LABEL)
            if self.update_bar is not None and not self.update_bar.winfo_ismapped():
                self.update_bar.pack(fill="x", before=self.tabbar)
        except Exception:
            pass
        return True

    def _set_update_banner(self, text=None, fg=CHIP_ON_FG, button=None, accent=False):
        """배너 문구·버튼 라벨/색을 한 번에 갱신(실패해도 조용히 무시)."""
        try:
            if text is not None and getattr(self, "update_lbl", None) is not None:
                self.update_lbl.configure(text=text, fg=fg)
            if getattr(self, "btn_update", None) is not None:
                kw = {}
                if button is not None:
                    kw["text"] = button
                if accent:
                    kw.update(bg=ACCENT, fg="#08111d", hover="#6ab3ff")
                if kw:
                    self.btn_update.set_style(**kw)
        except Exception:
            pass

    def _update_busy(self):
        """자동 업데이트(다운로드·검증·적용)가 진행 중인지."""
        job = getattr(self, "update_job", None)
        try:
            if job is not None and job.is_alive():
                return True
        except Exception:
            pass
        return getattr(self, "update_stage", "idle") in ("downloading", "verifying", "applying", "restarting")

    def open_update(self):
        """⬆ 자동 업데이트 클릭 라우터.

        - 배포 EXE(PyInstaller, sys.frozen): 인앱 자동 업데이트 시작
        - 소스(python overlay.py) · 자동 실패·해시 없음 폴백: 브라우저에서 EXE/릴리스 페이지 열기
        """
        if self._update_busy():
            return False
        if getattr(self, "update_fallback", False):
            return self.open_update_in_browser("브라우저로 다운로드를 열었어요. 새 EXE를 받아 실행하세요.")
        if getattr(sys, "frozen", False):
            return self.start_auto_update()
        return self.open_update_in_browser("소스 실행 중이라 브라우저로 다운로드를 열었어요. 새 EXE를 받아 실행하세요.")

    def start_auto_update(self):
        """배포 EXE용 인앱 자동 업데이트 시작: 다운로드 → SHA256 검증 → 교체 .bat → 재실행."""
        info = getattr(self, "update_info", None)
        if not isinstance(info, dict) or not info:
            return False
        if self._update_busy():
            return False
        info = dict(info)
        exe_url = str(info.get("exe_url") or "")
        if not exe_url or not is_allowed_update_url(exe_url):
            self.update_stage = "failed"
            self.update_fallback = True
            self._set_update_banner("자동 업데이트 주소를 확인할 수 없어요. 브라우저로 다운로드하세요.",
                                    fg=BAD, button=UPDATE_FALLBACK_LABEL, accent=True)
            return False
        try:
            current_exe = os.path.abspath(sys.executable or "")
        except Exception:
            current_exe = ""
        if not current_exe or not os.path.isfile(current_exe):
            self.update_stage = "failed"
            self.update_fallback = True
            self._set_update_banner("현재 실행 파일 위치를 찾지 못했어요. 브라우저로 다운로드하세요.",
                                    fg=BAD, button=UPDATE_FALLBACK_LABEL, accent=True)
            return False
        self.update_stage = "downloading"
        self.update_fallback = False
        self.update_progress = 0
        self._update_shown_pct = -1
        self._update_shown_stage = "downloading"
        self._set_update_banner("다운로드 준비 중...", fg=CHIP_ON_FG, button="⏳ 준비 중...")
        try:
            job = AutoUpdater(info, current_exe, pid=os.getpid())
            self.update_job = job
            job.start()
        except Exception as exc:
            self.update_job = None
            self.update_stage = "failed"
            self.update_fallback = True
            self._set_update_banner("자동 업데이트를 시작하지 못했어요: %s" % _short_error(exc),
                                    fg=BAD, button=UPDATE_FALLBACK_LABEL, accent=True)
            return False
        return True

    def _poll_auto_update(self):
        """_tick()에서 주기 호출: AutoUpdater 상태를 배너(진행률·검증·실패)에 반영.

        - 다운로드 중: '다운로드 중 45%...' + 버튼 '⏳ 45%'
        - 검증 중: 'SHA256 검증 중...'
        - 성공: '업데이트 적용을 위해 다시 시작합니다...' 표시 후 root.destroy()
        - 실패(불일치·해시 없음·오프라인·권한): 임시 파일은 이미 정리됨 → 브라우저 폴백 버튼
        """
        job = getattr(self, "update_job", None)
        if job is None:
            return False
        try:
            st = job.state()
        except Exception:
            return False
        if not isinstance(st, dict):
            return False
        if not st.get("done"):
            stage = st.get("stage") or "downloading"
            if stage == "verifying":
                if getattr(self, "_update_shown_stage", "") != "verifying":
                    self._update_shown_stage = "verifying"
                    self.update_stage = "verifying"
                    self._set_update_banner("SHA256 검증 중...", fg=CHIP_ON_FG, button="⏳ 검증 중")
                return False
            pct = st.get("progress", 0)
            try:
                pct = int(pct)
            except Exception:
                pct = -1
            if pct >= 0:
                if pct != getattr(self, "_update_shown_pct", -1):
                    self._update_shown_pct = pct
                    self.update_progress = pct
                    self._set_update_banner("다운로드 중 %d%%..." % pct, fg=CHIP_ON_FG,
                                            button="⏳ %d%%" % pct)
            else:
                if getattr(self, "_update_shown_pct", -1) != -2:
                    self._update_shown_pct = -2
                    kb = max(0, int(st.get("downloaded", 0) or 0) // 1024)
                    self._set_update_banner("다운로드 중 %d KB..." % kb, fg=CHIP_ON_FG, button="⏳ 받는 중")
            return False
        # 작업 완료
        self.update_job = None
        err = st.get("error")
        if err is not None:
            self.update_stage = "failed"
            self.update_fallback = True
            if isinstance(err, UpdateHashMismatch):
                msg = "SHA256 불일치 — 받은 파일을 삭제하고 업데이트를 중단했어요. 브라우저로 다운로드하세요."
            elif isinstance(err, UpdateHashUnavailable):
                msg = "SHA256 해시 정보가 없어 자동 검증할 수 없어요. 브라우저로 다운로드하세요."
            elif isinstance(err, PermissionError):
                msg = "권한이 없어 자동 업데이트할 수 없어요. 브라우저로 받아 직접 실행하세요."
            else:
                msg = "자동 업데이트 실패: %s — 브라우저로 다운로드하세요." % _short_error(err)
            self._set_update_banner(msg, fg=BAD, button=UPDATE_FALLBACK_LABEL, accent=True)
            return True
        # 성공: 교체 .bat 이 이미 분리 실행됐으니 현재 앱을 정상 종료 → bat 이 교체 후 재실행
        self.update_stage = "restarting"
        self._update_shown_stage = "restarting"
        self._set_update_banner("업데이트 적용을 위해 다시 시작합니다...", fg=GOOD, button="✓ 적용 중")
        try:
            self.root.destroy()
        except Exception:
            pass
        return True

    def open_update_in_browser(self, notice=None):
        """브라우저에서 새 EXE 다운로드 URL(없으면 릴리스 페이지)을 연다(소스 실행/폴백)."""
        info = self.update_info or {}
        url = str(info.get("exe_url") or info.get("url") or info.get("html_url") or "")
        if not url:
            return False
        opened = False
        try:
            import webbrowser

            opened = bool(webbrowser.open(url))
        except Exception:
            opened = False
        try:
            if opened:
                self.update_lbl.configure(text=notice or "다운로드를 열었어요. 창을 닫고 새 EXE를 실행하세요.",
                                          fg=CHIP_ON_FG)
            else:
                self.update_lbl.configure(text="브라우저를 열지 못했어요: %s" % url, fg=BAD)
            self.btn_update.set_style(text="⬆ 다시 열기")
        except Exception:
            pass
        return opened

    def dismiss_update_banner(self):
        if self._update_busy():
            return False
        self.update_info = None
        self.update_stage = "idle"
        self.update_fallback = False
        try:
            if self.update_bar is not None:
                self.update_bar.pack_forget()
        except Exception:
            pass
        return True

    def _on_alpha(self, v):
        self.alpha = v
        try:
            self.root.attributes("-alpha", v)
        except Exception:
            pass
        self.alpha_lbl.configure(text="%d%%" % int(round(v * 100)))

    # ------------------------------------------------------------------ hide/show
    def hide(self):
        if self.hidden:
            return
        self.hidden = True
        self.root.withdraw()
        self._show_pill()

    def show(self):
        if not self.hidden:
            return
        self.hidden = False
        if self.pill is not None:
            try:
                self.pill.withdraw()
            except Exception:
                pass
        self.root.deiconify()
        try:
            self.root.attributes("-topmost", True)
            self.root.lift()
        except Exception:
            pass

    def toggle_hide(self):
        if self.hidden:
            self.show()
        else:
            self.hide()

    def _show_pill(self):
        if self.pill is None:
            top = tk.Toplevel(self.root)
            top.withdraw()
            top.overrideredirect(True)
            try:
                top.attributes("-topmost", True)
                top.attributes("-alpha", 0.9)
            except Exception:
                pass
            top.configure(bg=BORDER)
            inner = tk.Frame(top, bg=PANEL)
            inner.pack(fill="both", expand=True, padx=1, pady=1)
            lbl = tk.Label(inner, text="TFT Coach · F8 로 표시", bg=PANEL, fg=TEXT,
                           font=self.f_small, padx=14, pady=7, cursor="hand2")
            lbl.pack()
            for w in (lbl, inner):
                w.bind("<Button-1>", lambda e: self.show())
            top.bind("<F8>", lambda e: self.show())
            self.pill = top
        top = self.pill
        try:
            top.update_idletasks()
            w = max(120, top.winfo_reqwidth())
            h = max(28, top.winfo_reqheight())
            sw = self.root.winfo_screenwidth()
            sh = self.root.winfo_screenheight()
            top.geometry("%dx%d+%d+%d" % (w, h, max(0, sw - w - 24), max(0, sh - h - 64)))
            top.deiconify()
            top.lift()
            top.attributes("-topmost", True)
        except Exception:
            pass

    # ------------------------------------------------------------------ tabs
    def show_tab(self, key):
        self.tab_key = key
        for k, frame in (("live", self.tab_live), ("meta", self.tab_meta),
                         ("starter", self.tab_starter), ("scout", self.tab_scout),
                         ("slam", self.tab_slam), ("tips", self.tab_tips)):
            if k == key:
                frame.pack(fill="both", expand=True)
            else:
                frame.pack_forget()
        for k, btn in self.tab_btns.items():
            btn.set_active(k == key)
        if key == "starter":
            self._render_starter()
        if key == "scout":
            self._render_scout()

    # ------------------------------------------------------------------ live
    def toggle_demo(self):
        self.demo = not self.demo
        self.demo_start = time.time()
        if self.demo:
            self.demo_btn.set_style(bg="#3b2f12", fg=GOLD, hover="#4a3a16", text="■ 데모 끄기")
        else:
            self.demo_btn.set_style(bg=CARD2, fg=TEXT, hover=CARD_HOVER, text="▶ 데모 데이터 보기")
        self._last_live_key = None
        self._tick()

    def refresh_now(self):
        threading.Thread(target=self.live.poll_once, daemon=True).start()
        self._last_live_key = None

    def _setup_hotkey(self):
        if sys.platform == "win32":
            try:
                self.hotkey = GlobalHotkey(callback=self._hotkey_event.set)
                self.hotkey.start()
            except Exception:
                self.hotkey = None
            try:
                # F9: 스카우팅 화면 캡처 OCR (F8은 오버레이 표시/숨김)
                self.scout_hotkey = GlobalHotkey(callback=self._scout_hotkey_event.set,
                                                 vk=GlobalHotkey.VK_F9, hotkey_id=0xA12)
                self.scout_hotkey.start()
            except Exception:
                self.scout_hotkey = None

    def _lcu_snapshot(self):
        try:
            if getattr(self, "lcu", None) is not None:
                return self.lcu.snapshot()
        except Exception:
            pass
        return {"connected": False}

    def _snapshot(self):
        lcu = self._lcu_snapshot()
        if self.demo:
            elapsed = time.time() - self.demo_start
            return {"connected": True, "demo": True, "game_time": 754 + elapsed, "level": 7,
                    "gold": 46, "champion": "루시안", "game_mode": "TFT", "lcu": lcu}
        snap = dict(self.live.snapshot())
        snap["lcu"] = lcu
        return snap

    def _tick(self):
        try:
            if self._hotkey_event.is_set():
                self._hotkey_event.clear()
                self.toggle_hide()
            if getattr(self, "_scout_hotkey_event", None) is not None and self._scout_hotkey_event.is_set():
                self._scout_hotkey_event.clear()
                try:
                    self.show_tab("scout")
                except Exception:
                    pass
                self.scout_capture_ocr()
            self._check_update_result()
            self._poll_auto_update()
            if getattr(self, "update_stage", "") == "restarting":
                return  # 자동 업데이트 적용을 위해 창을 닫는 중 — 다음 tick 예약 안 함
            self._update_live(self._snapshot())
        except Exception:
            pass
        try:
            self.root.after(400, self._tick)
        except Exception:
            pass

    def _update_live(self, snap):
        connected = bool(snap.get("connected"))
        demo = bool(snap.get("demo"))
        lcu = snap.get("lcu") if isinstance(snap.get("lcu"), dict) else {}
        lcu_connected = bool(lcu.get("connected"))
        diags = lcu.get("diagnostics") if isinstance(lcu.get("diagnostics"), list) else []
        if lcu_connected:
            lcu_key = ("on", lcu.get("phase"), lcu.get("queue_id"), lcu.get("queue_name"), lcu.get("is_tft"), tuple(diags))
        else:
            lcu_key = ("off", lcu.get("lcu_error") or "", tuple(diags))
        if connected:
            key = ("on", demo, int(snap.get("game_time", 0)) // 1, snap.get("level"), snap.get("gold"),
                   snap.get("champion"), snap.get("game_mode"), lcu_key)
        else:
            key = ("off", snap.get("error_code", ""), snap.get("error_text", ""), lcu_key)
        if key == self._last_live_key:
            return
        self._last_live_key = key
        self._set_lock_diag(diags)
        if connected:
            self.live_dot.itemconfigure(self.live_dot_id, fill=GOLD if demo else GOOD,
                                        outline="#5a4a1c" if demo else "#1c4a33")
            self.live_title.configure(text="데모 데이터" if demo else "게임 연결됨", fg=TEXT)
            if demo:
                self.live_badge.configure(text="DEMO", bg="#3b2f12", fg=GOLD)
            else:
                self.live_badge.configure(text="LIVE", bg="#143324", fg=GOOD)
            parts = ["게임 시간 " + fmt_clock(snap.get("game_time", 0))]
            if snap.get("level"):
                parts.append("Lv.%d" % int(snap["level"]))
            parts.append("%dG" % int(snap.get("gold", 0)))
            if snap.get("champion"):
                parts.append(str(snap["champion"]))
            mode = str(snap.get("game_mode") or "")
            if mode:
                parts.append(mode)
            if lcu_connected and lcu.get("queue_name") and not demo:
                parts.append(str(lcu["queue_name"]))
            self.live_detail.configure(text=" · ".join(parts), fg=ACCENT if not demo else GOLD)
            self._set_econ_now(snap.get("gold"), snap.get("level"))
            try:
                self.live_sub.configure(
                    text="Riot Live Client Data (127.0.0.1:2999) 연결됨 · 2초마다 자동 갱신 · 읽기 전용")
            except Exception:
                pass
        elif lcu_connected:
            self._render_lcu_state(lcu, snap)
            self._set_econ_now(None)
        else:
            self.live_dot.itemconfigure(self.live_dot_id, fill=DIM, outline="")
            self.live_title.configure(text="게임 대기 중", fg=TEXT)
            self.live_badge.configure(text="대기", bg=CARD2, fg=MUTED)
            lines = []
            err = str(snap.get("error_text") or "")
            if err:
                lines.append("2999: " + err)
            lcu_err = str(lcu.get("lcu_error") or "")
            if lcu_err:
                lines.append(lcu_err)
            else:
                lines.append("롤 클라이언트 감지 안 됨 (lockfile 미발견)")
            self.live_detail.configure(text=" · ".join(lines), fg=MUTED)
            self._set_econ_now(None)
            try:
                self.live_sub.configure(
                    text="Riot Live Client Data (127.0.0.1:2999) + LCU lockfile 보조 감지 · 2초마다 자동 · 읽기 전용")
            except Exception:
                pass

    def _render_lcu_state(self, lcu, snap):
        """2999 응답이 없을 때 LCU lockfile 보조 감지 상태를 솔직하게 표시."""
        phase = str(lcu.get("phase") or "")
        phase_ko = str(lcu.get("phase_ko") or LCU_PHASE_KO.get(phase, phase or "상태 확인됨"))
        is_tft = bool(lcu.get("is_tft"))
        if phase == "InProgress":
            title = "롤 클라이언트 연결됨 · 게임 진행 중(TFT)" if is_tft else "롤 클라이언트 연결됨 · 게임 진행 중"
            dot_fill, dot_outline = GOOD, "#1c4a33"
            badge_bg, badge_fg = "#143324", GOOD
        elif phase in ("Lobby", "Matchmaking", "ReadyCheck", "ChampSelect", "GameStart", "PreEndOfGame"):
            title = "롤 클라이언트 연결됨 · %s" % phase_ko
            dot_fill, dot_outline = ACCENT, "#1e4269"
            badge_bg, badge_fg = "#132a45", ACCENT
        else:
            title = "롤 클라이언트 연결됨 · %s" % phase_ko
            dot_fill, dot_outline = GOLD, "#5a4a1c"
            badge_bg, badge_fg = "#3b2f12", GOLD
        self.live_dot.itemconfigure(self.live_dot_id, fill=dot_fill, outline=dot_outline)
        self.live_title.configure(text=title, fg=TEXT)
        self.live_badge.configure(text="LCU", bg=badge_bg, fg=badge_fg)
        bits = []
        qname = str(lcu.get("queue_name") or "")
        if qname:
            bits.append(qname)
        if phase == "InProgress" and is_tft:
            bits.append("보드·상점 자동 표시는 미지원")
        err = str(snap.get("error_text") or "2999 응답 없음")
        bits.append("2999: " + err)
        self.live_detail.configure(text=" · ".join(bits), fg=GOLD if phase == "InProgress" and is_tft else MUTED)
        try:
            self.live_sub.configure(text="롤 클라이언트(LCU lockfile) 보조 감지 · 127.0.0.1 읽기 전용 · 2초마다 자동")
        except Exception:
            pass

    # ------------------------------------------------------------------ smeech
    def _on_pick_query(self):
        self.smeech_query = self.pick_var.get()
        self._render_picker()

    def _toggle_champ(self, name):
        if name in self.board:
            self.board.remove(name)
        elif len(self.board) < 9:
            self.board.append(name)
        else:
            return
        self._render_smeech()

    def _remove_champ(self, name):
        self.board = [x for x in self.board if x != name]
        self._render_smeech()

    def reset_board(self):
        self.board = []
        self._render_smeech()

    def preset_board(self):
        self.board = ["케넨", "니코", "세트", "애니", "루시안", "에코", "갈리오", "세나", "멜"]
        self._render_smeech()

    def _render_smeech(self):
        d = self.data
        by_name = {c["name"]: c for c in d.get("CHAMPIONS", [])}

        # board chips
        self.board_flow.clear()
        self.board_title.configure(text="내 보드  %d / 9" % len(self.board))
        if not self.board:
            empty = tk.Label(self.board_flow, text="아래에서 내 보드 기물을 톡톡 눌러 추가 (최대 9명)",
                             bg=CARD, fg=MUTED, font=self.f_small, padx=10, pady=8, wraplength=320,
                             justify="left")
            self.board_flow.add(empty)
        else:
            for n in self.board:
                c = by_name.get(n)
                pre = ("%s코 " % c["cost"]) if c else ""
                chip = FlatButton(self.board_flow, "%s%s  ×" % (pre, n),
                                  lambda name=n: self._remove_champ(name),
                                  bg=CHIP_ON_BG, fg=CHIP_ON_FG, hover=CHIP_ON_HOVER,
                                  padx=8, pady=4, font=self.f_small)
                self.board_flow.add(chip)
        self.board_flow.after_idle(self.board_flow.relayout)

        # traits
        active, almost, _ = calc_traits(self.board, d)
        done = len(active) >= 9
        self.sm_count.configure(text="활성 시너지  %d / 9" % len(active), fg=GOOD if done else TEXT)
        if done:
            self.sm_badge.configure(text="해금 가능!", bg="#143324", fg=GOOD)
        else:
            self.sm_badge.configure(text="%d개 더 필요" % max(0, 9 - len(active)), bg=CARD2, fg=MUTED)

        self.tags_flow.clear()
        for a in active:
            self.tags_flow.add(tk.Label(self.tags_flow, text="%s %d" % (a["t"], a["cnt"]), bg="#143324",
                                        fg=GOOD, font=self.f_small, padx=7, pady=3))
        for a in almost:
            self.tags_flow.add(tk.Label(self.tags_flow, text="%s %d/%d" % (a["t"], a["cnt"], a["need"]),
                                        bg=CARD2, fg=MUTED, font=self.f_small, padx=7, pady=3))
        if not active and not almost:
            self.tags_flow.add(tk.Label(self.tags_flow, text="기물을 추가하면 시너지가 표시됩니다.",
                                        bg=BG, fg=DIM, font=self.f_small))
        self.tags_flow.after_idle(self.tags_flow.relayout)

        # recommendations
        self._clear(self.rec_box)
        recs = recommend_champs(self.board, d, limit=8)
        if not recs:
            tk.Label(self.rec_box, text="기물을 추가하면 제일 싼 연결 기물을 자동 추천해 드려요.",
                     bg=CARD, fg=MUTED, font=self.f_small, padx=10, pady=10).pack(fill="x")
        for r in recs:
            self._rec_card(self.rec_box, r)

        self._render_picker()

    def _rec_card(self, parent, r):
        c = r["champ"]
        gain = r["gain"]
        card = tk.Frame(parent, bg=CARD, cursor="hand2", highlightthickness=1, highlightbackground=BORDER)
        card.pack(fill="x", pady=3)
        if gain >= 2:
            b_bg, b_fg, b_txt = "#143324", GOOD, "+%d" % gain
        elif gain == 1:
            b_bg, b_fg, b_txt = "#132a45", ACCENT, "+1"
        else:
            b_bg, b_fg, b_txt = CARD2, MUTED, "연결"
        badge = tk.Label(card, text=b_txt, bg=b_bg, fg=b_fg, font=self.f_bold, padx=9, pady=4)
        badge.pack(side="right", anchor="n", padx=(0, 8), pady=8)
        box = tk.Frame(card, bg=CARD)
        box.pack(side="left", fill="x", expand=True, padx=(10, 6), pady=7)
        l1 = tk.Label(box, text="%s코 %s" % (c["cost"], c["name"]), bg=CARD, fg=TEXT, font=self.f_bold,
                      anchor="w", justify="left")
        l1.pack(fill="x")
        l2 = tk.Label(box, text=c.get("traits", ""), bg=CARD, fg=DIM, font=self.f_small, anchor="w",
                      justify="left")
        l2.pack(fill="x")
        desc = ("추가 즉시 시너지 +%d개 활성" % gain) if gain > 0 else "다음 기물과 연결 준비 (+1 진행)"
        l3 = tk.Label(box, text=desc, bg=CARD, fg=ACCENT if gain > 0 else MUTED, font=self.f_small,
                      anchor="w", justify="left")
        l3.pack(fill="x", pady=(1, 0))
        self._wrap_pair(l1, box, 4)
        self._wrap_pair(l3, box, 4)

        widgets = [card, box, l1, l2, l3, badge]

        def on_enter(_e):
            for w in widgets:
                try:
                    w.configure(bg=CARD_HOVER if w is not badge else b_bg)
                except Exception:
                    pass

        def on_leave(_e):
            for w in widgets:
                try:
                    w.configure(bg=CARD if w is not badge else b_bg)
                except Exception:
                    pass

        for w in widgets:
            w.bind("<Button-1>", lambda e, name=c["name"]: self._toggle_champ(name))
            w.bind("<Enter>", on_enter)
            w.bind("<Leave>", on_leave)

    def _render_picker(self):
        d = self.data
        self.pick_flow.clear()
        cands = board_candidates(d, self.smeech_query, limit=48)
        cur = set(self.board)
        if not cands:
            self.pick_flow.add(tk.Label(self.pick_flow, text="검색 결과가 없습니다.", bg=BG, fg=DIM, font=self.f_small))
        for c in cands:
            name = c["name"]
            on = name in cur
            chip = FlatButton(self.pick_flow, "%s·%s" % (c["cost"], name),
                              lambda n=name: self._toggle_champ(n),
                              bg=CHIP_ON_BG if on else CARD2, fg=CHIP_ON_FG if on else TEXT,
                              hover=CHIP_ON_HOVER if on else CARD_HOVER,
                              padx=8, pady=4, font=self.f_small)
            self.pick_flow.add(chip)
        self.pick_flow.after_idle(self.pick_flow.relayout)

    # ------------------------------------------------------------------ meta tab
    def set_meta_filter(self, val):
        self.meta_filter = val
        for k, b in self.meta_btns.items():
            if k == val:
                b.set_style(bg=ACCENT, fg="#08111d", hover="#6ab3ff")
            else:
                b.set_style(bg=CARD, fg=MUTED, hover=CARD2)
        self._render_meta()

    def _on_meta_query(self, *_a):
        try:
            self.meta_query = self.meta_var.get()
        except Exception:
            self.meta_query = ""
        self._render_meta()

    def clear_meta_query(self):
        try:
            self.meta_var.set("")
        except Exception:
            self.meta_query = ""
            self._render_meta()

    # ------------------------------------------------------------------ favorites (핀 고정)
    def is_fav_deck(self, name):
        return str(name or "") in set(getattr(self, "fav_decks", None) or [])

    def _toggle_fav_deck(self, name):
        """★ 즐겨찾기 토글 + settings.json 에 즉시 저장 + 메타 탭 재렌더."""
        name = str(name or "")
        if not name:
            return False
        favs = list(getattr(self, "fav_decks", None) or [])
        on = name not in favs
        if on:
            favs.append(name)
        else:
            favs = [x for x in favs if x != name]
        self.fav_decks = favs[:40]
        self._persist_favorites()
        self._render_meta()
        return on

    def _persist_favorites(self):
        try:
            return save_settings(self._settings_payload(), self.settings_file)
        except Exception:
            return False

    def set_meta_fav_only(self, on=None):
        """★ 즐겨찾기만 보기 필터 토글."""
        cur = bool(getattr(self, "meta_fav_only", False))
        self.meta_fav_only = (not cur) if on is None else bool(on)
        self._style_meta_fav_btn()
        self._render_meta()
        return self.meta_fav_only

    def _style_meta_fav_btn(self):
        btn = getattr(self, "meta_fav_btn", None)
        if btn is None:
            return
        try:
            if getattr(self, "meta_fav_only", False):
                btn.set_style(bg=ACCENT, fg="#08111d", hover="#6ab3ff")
            else:
                btn.set_style(bg=CARD, fg=MUTED, hover=CARD2)
        except Exception:
            pass

    def _render_pinned_decks(self):
        """메타 탭 상단 ★ 즐겨찾기 덱 핀 고정 영역을 그린다."""
        box = getattr(self, "fav_box", None)
        if box is None:
            return
        self._clear(box)
        favs = list(getattr(self, "fav_decks", None) or [])
        if not favs:
            lbl = tk.Label(box, text="★ 즐겨찾기 덱 없음 — 카드의 ☆를 누르면 상단에 핀 고정됩니다.",
                           bg=BG, fg=DIM, font=self.f_tiny, anchor="w", justify="left")
            lbl.pack(fill="x", pady=(0, 2))
            self._wrap_pair(lbl, box, 10)
            return
        tk.Label(box, text="★ 즐겨찾기 덱 %d개 · 눌러서 바로 열기" % len(favs), bg=BG, fg=GOLD,
                 font=self.f_tiny, anchor="w").pack(fill="x", pady=(0, 3))
        flow = FlowFrame(box, bg=BG, hgap=5, vgap=5)
        flow.pack(fill="x")
        for name in favs:
            short = re.sub(r"\s*\(.*\)\s*$", "", str(name))
            chip = FlatButton(flow, "★ " + short, lambda n=name: self.open_pinned_deck(n),
                              bg="#3b2f12", fg=GOLD, hover="#4a3a16", padx=8, pady=4,
                              font=self.f_small)
            flow.add(chip)
        try:
            flow.after_idle(flow.relayout)
        except Exception:
            pass

    def open_pinned_deck(self, name):
        """핀 고정된 즐겨찾기 덱을 검색·필터 초기화 후 바로 펼쳐서 보여 준다."""
        tiers = self.data.get("META_TIERS", []) if isinstance(getattr(self, "data", None), dict) else []
        if not any(r.get("name") == name for r in tiers):
            return False
        self.meta_filter = "ALL"
        self.meta_query = ""
        self.meta_fav_only = False
        try:
            self.meta_var.set("")
        except Exception:
            pass
        self._style_meta_fav_btn()
        self.open_tier_key = name
        self._render_meta()
        try:
            self.show_tab("meta")
        except Exception:
            pass
        return True

    def _settings_payload(self):
        """settings.json 에 저장할 내용 (크기·위치 + 즐겨찾기 덱)."""
        data = {"version": 1, "width": self._w, "height": self._h, "x": self._x, "y": self._y}
        favs = [n for n in (getattr(self, "fav_decks", None) or []) if isinstance(n, str) and n]
        if favs:
            data["fav_decks"] = favs[:40]
        if getattr(self, "starter_selected", None) is not None:
            data["starter"] = {
                "selected": self.starter_selected,
                "comps": self.starter_comps,
                "picked": self.starter_picked,
                "stage": unlock_stage_key(getattr(self, "starter_stage", "auto")),
            }
        if getattr(self, "_scout_loaded", False):
            data["scout"] = {
                "units": list(getattr(self, "scout_units", []) or []),
                "traits": list(getattr(self, "scout_traits", []) or []),
                "riot_text": getattr(self, "scout_riot_text", "") or "",
            }
        return data

    def _render_meta(self):
        d = self.data
        for k, b in self.meta_btns.items():
            if k == self.meta_filter:
                b.set_style(bg=ACCENT, fg="#08111d", hover="#6ab3ff")
            else:
                b.set_style(bg=CARD, fg=MUTED, hover=CARD2)

        self._clear(self.tier_box)
        self.tier_card_states = []
        all_rows = d.get("META_TIERS", [])
        q = self.meta_query
        fav_only = bool(getattr(self, "meta_fav_only", False))
        rows = [r for r in all_rows
                if (self.meta_filter == "ALL" or r.get("tier") == self.meta_filter)
                and meta_matches(r, q)
                and (not fav_only or self.is_fav_deck(r.get("name")))]
        self._render_pinned_decks()
        if rows:
            cnt_txt = "%d덱 표시 · 전체 %d덱" % (len(rows), len(all_rows))
            if fav_only:
                cnt_txt += " · ★ 즐겨찾기만"
            tk.Label(self.tier_box, text=cnt_txt,
                     bg=BG, fg=DIM, font=self.f_tiny, anchor="w").pack(fill="x", pady=(0, 2))
        for i, r in enumerate(rows):
            self._tier_card(self.tier_box, r, i)
        if not rows:
            if fav_only and not (getattr(self, "fav_decks", None) or []):
                msg = "★ 즐겨찾기 덱이 없습니다. 카드 오른쪽 ☆를 눌러 즐겨찾기에 추가하세요."
            else:
                msg = "검색과 일치하는 덱이 없습니다: %s" % q.strip() if str(q or "").strip() else "해당 티어 항목이 없습니다."
            tk.Label(self.tier_box, text=msg, bg=BG, fg=MUTED,
                     font=self.f_small).pack(anchor="w", pady=8)

        self._clear(self.mtips_box)
        for x in d.get("META_TIPS", []):
            card = tk.Frame(self.mtips_box, bg=CARD, highlightthickness=1, highlightbackground=BORDER)
            card.pack(fill="x", pady=3)
            body = tk.Frame(card, bg=CARD)
            body.pack(fill="x", padx=10, pady=8)
            head = tk.Label(body, text=x.get("t", ""), bg=CARD, fg=ACCENT, font=self.f_bold, anchor="w",
                            justify="left")
            head.pack(fill="x", pady=(0, 3))
            desc = tk.Label(body, text=x.get("d", ""), bg=CARD, fg="#cfd6e2", font=self.f_small,
                            anchor="w", justify="left")
            desc.pack(fill="x")
            self._wrap_pair(head, body, 4)
            self._wrap_pair(desc, body, 4)

    def _tier_card(self, parent, r, idx=0):
        tier = str(r.get("tier", ""))
        colors = {
            "OP": ("#3b2f12", GOLD),
            "S": ("#143324", GOOD),
            "A": ("#132a45", ACCENT),
            "X": ("#3a1a1a", BAD),
        }
        b_bg, b_fg = colors.get(tier, (CARD2, MUTED))
        wrap = tk.Frame(parent, bg=BG)
        wrap.pack(fill="x", pady=3)
        card = tk.Frame(wrap, bg=CARD, highlightthickness=1, highlightbackground=BORDER, cursor="hand2")
        card.pack(fill="x")
        right = tk.Frame(card, bg=CARD)
        right.pack(side="right", anchor="n", padx=(0, 10), pady=8)
        fav = self.is_fav_deck(r.get("name"))
        star = FlatButton(right, "★" if fav else "☆", lambda n=r.get("name"): self._toggle_fav_deck(n),
                          bg="#3b2f12" if fav else CARD2, fg=GOLD if fav else MUTED,
                          hover="#4a3a16" if fav else CARD_HOVER, padx=6, pady=1, font=self.f_small)
        star.pack(anchor="e", pady=(0, 4))
        badge = tk.Label(right, text="주의" if tier == "X" else tier, bg=b_bg, fg=b_fg,
                         font=self.f_bold, padx=9, pady=4)
        badge.pack(anchor="e")
        cue = tk.Label(right, text="배치도 ▾", bg=CARD, fg=ACCENT, font=self.f_tiny, cursor="hand2")
        cue.pack(anchor="e", pady=(4, 0))
        box = tk.Frame(card, bg=CARD)
        box.pack(side="left", fill="x", expand=True, padx=(10, 8), pady=8)
        name = tk.Label(box, text=r.get("name", ""), bg=CARD, fg=TEXT, font=self.f_bold,
                        anchor="w", justify="left")
        name.pack(fill="x")
        desc = tk.Label(box, text=r.get("desc", ""), bg=CARD, fg=MUTED, font=self.f_small,
                        anchor="w", justify="left")
        desc.pack(fill="x", pady=(2, 0))
        self._wrap_pair(name, box, 4)
        self._wrap_pair(desc, box, 4)
        metric_txt = meta_metric_text(r)
        met = None
        if metric_txt:
            met = tk.Label(box, text=metric_txt, bg=CARD, fg=ACCENT, font=self.f_tiny,
                           anchor="w", justify="left")
            met.pack(fill="x", pady=(2, 0))
            self._wrap_pair(met, box, 4)

        panel = tk.Frame(wrap, bg=CARD, highlightthickness=1, highlightbackground=BORDER)
        state = {"wrap": wrap, "panel": panel, "r": r, "cue": cue, "built": False, "canvas": None,
                 "level": tier_default_level(r), "level_btns": {}, "head_lbl": None, "tip_lbl": None}
        self.tier_card_states.append(state)
        clickables = [card, box, name, desc, badge, right, cue]
        if met is not None:
            clickables.append(met)
        for w in clickables:
            w.bind("<Button-1>", lambda _e, s=state: self._toggle_tier(s))
        if self.open_tier_key is not None and self.open_tier_key == r.get("name"):
            self._open_tier_state(state)

    def _toggle_tier(self, state):
        key = state["r"].get("name")
        if self.open_tier_key == key:
            self.open_tier_key = None
            self._close_all_tiers()
            return
        self.open_tier_key = key
        self._close_all_tiers()
        self._open_tier_state(state)

    def _close_all_tiers(self):
        for s in self.tier_card_states:
            try:
                s["panel"].pack_forget()
                s["cue"].configure(text="배치도 ▾")
            except Exception:
                pass

    def _open_tier_state(self, state):
        panel = state["panel"]
        cur_stage = unlock_stage_key(getattr(self, "starter_stage", "auto"))
        if state.get("built") and state.get("unlock_stage") != cur_stage:
            try:
                self._clear(panel)
            except Exception:
                pass
            state["built"] = False
        if not state["built"]:
            self._build_tier_panel(panel, state["r"], state)
            state["built"] = True
            state["unlock_stage"] = cur_stage
        panel.pack(fill="x")
        state["cue"].configure(text="배치도 ▴")

    def _build_tier_panel(self, panel, r, state=None):
        keys = tier_level_keys(r)
        level = tier_default_level(r)
        if state is not None and state.get("level") in keys:
            level = state["level"]
        board, _empty, tip_text, level = tier_level_data(r, level)
        body = tk.Frame(panel, bg=CARD)
        body.pack(fill="x", padx=10, pady=8)
        if state is not None:
            state["level"] = level

        # 레벨 칩 (6렙 · 7렙 · 8렙 · 9렙) — 클릭 시 배치도·배치 핵심 즉시 전환
        if keys:
            lv_row = tk.Frame(body, bg=CARD)
            lv_row.pack(fill="x", pady=(0, 6))
            if state is not None:
                state["level_btns"] = {}
            for k in keys:
                on = (k == level)
                b = FlatButton(lv_row, "%s렙" % k, lambda kk=k: self._set_tier_level(state, kk),
                               bg=ACCENT if on else CARD2, fg="#08111d" if on else MUTED,
                               hover="#6ab3ff" if on else CARD_HOVER,
                               padx=9, pady=3, font=self.f_small)
                b.pack(side="left", padx=(0, 5))
                if state is not None:
                    state["level_btns"][k] = b

        head = tk.Frame(body, bg=CARD)
        head.pack(fill="x", pady=(0, 4))
        head_text = ("4×7 배치도 · %s렙 (%d기물)" % (level, len(board))) if level else "4×7 배치도"
        head_lbl = tk.Label(head, text=head_text, bg=CARD, fg=TEXT, font=self.f_bold)
        head_lbl.pack(side="left")
        if state is not None:
            state["head_lbl"] = head_lbl
        tk.Label(head, text="위가 1열 · 상대 진영", bg=CARD, fg=DIM, font=self.f_tiny).pack(side="right")
        if board:
            canvas = tk.Canvas(body, bg=CARD, height=150, highlightthickness=0, bd=0)
            canvas.pack(fill="x")
            if state is not None:
                state["canvas"] = canvas
            self._draw_tier_board(canvas, r, level)
            canvas.bind("<Configure>", lambda e, c=canvas, rr=r, s=state:
                        self._draw_tier_board(c, rr, s.get("level") if s else None))
            lg = tk.Frame(body, bg=CARD)
            lg.pack(fill="x", pady=(6, 0))
            for label, col in (("탱커", "#60A5FA"), ("메인캐리", "#F87171"),
                               ("서브딜", "#C4B5FD"), ("서포터", "#2DD4BF"), ("비움", "#FBBF24")):
                tk.Label(lg, text="● " + label, bg=CARD, fg=col, font=self.f_tiny).pack(side="left", padx=(0, 7))
        if tip_text:
            tip = tk.Label(body, text="배치 핵심 · " + tip_text, bg=CARD2, fg="#cfd6e2", font=self.f_small,
                           anchor="w", justify="left", padx=8, pady=6)
            tip.pack(fill="x", pady=(6, 0))
            self._wrap_pair(tip, body, 22)
            if state is not None:
                state["tip_lbl"] = tip
        # v1.0.6 — 이 덱의 해금 기물 조건·데드라인·경고 (초반추천 기준 스테이지 반영)
        try:
            ua = unlock_alerts_for_comp(r, getattr(self, "starter_stage", "auto"), self.data)
        except Exception:
            ua = {"unlocks": []}
        if ua.get("unlocks"):
            ub = tk.Frame(body, bg=CARD2)
            ub.pack(fill="x", pady=(6, 0))
            col = {"critical": BAD, "warn": GOLD, "info": ACCENT}.get(ua.get("level"), ACCENT)
            uh = tk.Label(ub, text="해금 조건 · 데드라인  " + (ua.get("summary") or ""), bg=CARD2, fg=col,
                          font=self.f_small, anchor="w", justify="left", padx=8, pady=4)
            uh.pack(fill="x")
            self._wrap_pair(uh, ub, 22)
            for u in ua["unlocks"][:4]:
                ico = "🚨" if u.get("overdue") else ("⚠️" if u.get("level") == "critical" else ("▲" if u.get("level") == "warn" else "○"))
                txt = "%s %s [%s] %s" % (ico, u["name"], u["deadline"], u["cond"])
                if u.get("line"):
                    txt += " — " + u["line"]
                col2 = BAD if (u.get("overdue") or u.get("level") == "critical") else (GOLD if u.get("level") == "warn" else MUTED)
                ul = tk.Label(ub, text=txt, bg=CARD2, fg=col2, font=self.f_tiny, anchor="w", justify="left", padx=8, pady=2)
                ul.pack(fill="x")
                self._wrap_pair(ul, ub, 22)

    def _set_tier_level(self, state, key):
        """레벨 칩 클릭: 배치도 캔버스·헤더·배치 핵심 문구를 즉시 그 레벨로 전환."""
        if state is None:
            return False
        r = state["r"]
        keys = tier_level_keys(r)
        key = str(key)
        if key not in keys:
            return False
        state["level"] = key
        for k, b in (state.get("level_btns") or {}).items():
            try:
                if k == key:
                    b.set_style(bg=ACCENT, fg="#08111d", hover="#6ab3ff")
                else:
                    b.set_style(bg=CARD2, fg=MUTED, hover=CARD_HOVER)
            except Exception:
                pass
        board, _empty, tip, _lvl = tier_level_data(r, key)
        canvas = state.get("canvas")
        if canvas is not None:
            self._draw_tier_board(canvas, r, key)
        head = state.get("head_lbl")
        if head is not None:
            try:
                head.configure(text="4×7 배치도 · %s렙 (%d기물)" % (key, len(board)))
            except Exception:
                pass
        tip_lbl = state.get("tip_lbl")
        if tip_lbl is not None:
            try:
                tip_lbl.configure(text="배치 핵심 · " + tip)
            except Exception:
                pass
        return True

    def _draw_tier_board(self, canvas, r, level=None):
        try:
            w = canvas.winfo_width()
        except Exception:
            w = 0
        if w <= 1:
            w = 360
        cw, ch, height, base_fs = board_cell_metrics(w)
        gap = 2.0
        try:
            canvas.configure(height=int(height))
            canvas.delete("all")
        except Exception:
            return
        fills = {"tank": "#1D4ED8", "carry": "#B91C1C", "sub": "#7C3AED", "sup": "#0F766E"}
        board, empty_cells, _tip, _lvl = tier_level_data(r, level)
        unit_at = {}
        for u in board:
            unit_at[(u.get("r"), u.get("c"))] = u
        empty_at = set()
        for pair in empty_cells:
            try:
                empty_at.add((int(pair[0]), int(pair[1])))
            except Exception:
                pass
        for row in range(4):
            ox = 1.0 + (cw / 2 if row % 2 == 1 else 0.0)
            for col in range(7):
                x0 = ox + col * cw + gap / 2
                y0 = 2.0 + row * ch + gap / 2
                x1 = x0 + cw - gap
                y1 = y0 + ch - gap
                pts = [
                    x0 + 0.2 * (x1 - x0), y0,
                    x0 + 0.8 * (x1 - x0), y0,
                    x1, (y0 + y1) / 2,
                    x0 + 0.8 * (x1 - x0), y1,
                    x0 + 0.2 * (x1 - x0), y1,
                    x0, (y0 + y1) / 2,
                ]
                u = unit_at.get((row, col))
                if u is not None:
                    fill = fills.get(u.get("role"), CARD2)
                    text = u.get("name", "")
                    tcol = "#FFFFFF"
                elif (row, col) in empty_at:
                    fill = "#3b2f12"
                    text = "비움"
                    tcol = GOLD
                else:
                    fill = CARD2
                    text = ""
                    tcol = MUTED
                canvas.create_polygon(pts, fill=fill, outline=CARD, width=1)
                if text:
                    n = len(text)
                    if n >= 4:
                        fs = max(6, base_fs - 2)
                    elif n == 3:
                        fs = max(6, base_fs - 1)
                    else:
                        fs = base_fs
                    canvas.create_text((x0 + x1) / 2, (y0 + y1) / 2, text=text, fill=tcol,
                                       font=(self.family, fs, "bold"))

    def _refresh_tier_boards(self):
        """창 폭이 바뀌면 열려 있는 4×7 배치도 캔버스를 현재 폭에 맞춰 다시 그린다."""
        for s in getattr(self, "tier_card_states", []):
            canvas = s.get("canvas")
            if canvas is None:
                continue
            try:
                if canvas.winfo_exists() and canvas.winfo_ismapped():
                    self._draw_tier_board(canvas, s["r"], s.get("level"))
            except Exception:
                pass

    # ------------------------------------------------------------------ slam tab
    def set_slam_max(self, k):
        try:
            k = int(k)
        except Exception:
            return
        if k not in (2, 3, 4, 5, 6):
            return
        self.slam_max = k
        if len(self.slam_picked) > k:
            self.slam_picked = self.slam_picked[:k]
        self._render_slam()

    def add_slam_comp(self, cid):
        if not cid or cid not in slam_component_map(self.data):
            return
        if len(self.slam_picked) >= self.slam_max:
            self.slam_picked = self.slam_picked[1:]  # 가득 차면 가장 오래된 재료 제거(JS와 동일)
        self.slam_picked.append(cid)
        self._render_slam()

    def remove_slam_at(self, idx):
        if 0 <= idx < len(self.slam_picked):
            self.slam_picked = self.slam_picked[:idx] + self.slam_picked[idx + 1:]
        self._render_slam()

    def reset_slam(self):
        self.slam_picked = []
        self._render_slam()

    def _render_slam(self):
        if not hasattr(self, "slam_res_box"):
            return
        data = self.data
        picked = [p for p in getattr(self, "slam_picked", []) if p]
        max_slots = int(getattr(self, "slam_max", 3) or 3)
        comps = slam_component_map(data)
        for k, b in getattr(self, "slam_count_btns", {}).items():
            try:
                if k == max_slots:
                    b.set_style(bg=ACCENT, fg="#08111d", hover="#6ab3ff")
                else:
                    b.set_style(bg=CARD, fg=MUTED, hover=CARD2)
            except Exception:
                pass
        self.slam_title.configure(text="내 재료  %d / %d" % (len(picked), max_slots))

        # 내 재료 칩 (클릭 → 제거)
        self.slam_picked_flow.clear()
        if picked:
            for idx, cid in enumerate(picked):
                name = comps.get(cid, {}).get("name", cid)
                chip = tk.Label(self.slam_picked_flow, text="%s ×" % name, bg=CHIP_ON_BG, fg=CHIP_ON_FG,
                                font=self.f_small, padx=8, pady=2, cursor="hand2")
                chip.bind("<Button-1>", lambda _e, i=idx: self.remove_slam_at(i))
                self.slam_picked_flow.add(chip)
        else:
            hint = tk.Label(self.slam_picked_flow, text="아래 기본 재료를 눌러 추가하세요.", bg=BG, fg=DIM,
                            font=self.f_small)
            self.slam_picked_flow.add(hint)
        self.slam_picked_flow.after_idle(self.slam_picked_flow.relayout)

        # 기본 재료 8종 칩 (개수 배지 표시 · 중복 선택 가능)
        counts = {}
        for c in picked:
            counts[c] = counts.get(c, 0) + 1
        self.slam_comp_flow.clear()
        for cid, comp in comps.items():
            n = counts.get(cid, 0)
            label = "%s ×%d" % (comp.get("name", cid), n) if n else comp.get("name", cid)
            chip = tk.Label(self.slam_comp_flow, text=label,
                            bg=CHIP_ON_BG if n else CARD2, fg=CHIP_ON_FG if n else TEXT,
                            font=self.f_small, padx=9, pady=3, cursor="hand2")
            chip.bind("<Button-1>", lambda _e, c=cid: self.add_slam_comp(c))
            self.slam_comp_flow.add(chip)
        self.slam_comp_flow.after_idle(self.slam_comp_flow.relayout)

        # 조합 ₙC₂ · 순열 ₙP₂
        math = slam_math(picked, data, max_slots)
        dn = math["display_n"]
        self.slam_math.configure(text="조합  %sC₂ = %d가지   ·   순열  %sP₂ = %d가지" % (
            slam_to_sub(dn), math["comb"], slam_to_sub(dn), math["perm"]))
        if math["picked"] < 2:
            self.slam_math_sub.configure(text="재료를 2개 이상 고르면 실제 조합 결과가 나옵니다.")
        elif math["actual_comb"] < math["theoretical_comb"]:
            self.slam_math_sub.configure(text="실제 가능한 조합 %d가지 (같은 재료 중복 제외 · 이론 %d가지) · 먼저 만들 1순위와 남는 재료 킵 순서를 보세요." % (
                math["actual_comb"], math["theoretical_comb"]))
        else:
            self.slam_math_sub.configure(text="실제 가능한 조합 %d가지 · 먼저 만들 1순위와 남는 재료 킵 순서를 보세요." % math["actual_comb"])

        self._clear(self.slam_res_box)
        combos = math["combos"]
        if math["picked"] < 2:
            self.slam_res_title.configure(text="완성 아이템 (재료 2개 이상)")
            tk.Label(self.slam_res_box, text="재료를 2개 이상 고르면 조합 순위와 남는 재료 다음 후보가 바로 떠요.",
                     bg=BG, fg=MUTED, font=self.f_small, anchor="w", justify="left").pack(fill="x", pady=6)
        else:
            self.slam_res_title.configure(text="완성 아이템 %d가지 (티어순 S → A → B → C)" % len(combos))
            for i, c in enumerate(combos):
                self._slam_result_card(self.slam_res_box, c, i, comps, data)

        # 전체 36종 티어표 (컴팩트)
        self._clear(self.slam_tier_box)
        tier_meta = data.get("slam_tier_meta") or {}
        items = data.get("slam_items") or []
        tier_cols = {"S": GOOD, "A": ACCENT, "B": GOLD, "C": BAD}
        for tier in ("S", "A", "B", "C"):
            rows = [it for it in items if it.get("tier") == tier]
            rows.sort(key=lambda it: -float(it.get("top4") or 0))
            if not rows:
                continue
            tm = tier_meta.get(tier) or {}
            tk.Label(self.slam_tier_box, text="■ %s (%d종)" % (tm.get("name") or tier, len(rows)),
                     bg=BG, fg=tier_cols.get(tier, MUTED), font=self.f_bold, anchor="w").pack(fill="x", pady=(4, 1))
            for it in rows:
                a = comps.get(it.get("a"), {}).get("name", it.get("a"))
                b = comps.get(it.get("b"), {}).get("name", it.get("b"))
                line = "%s — %s+%s · %s · 순방 %.1f%% (%.2f등)" % (
                    it.get("name", ""), a, b, it.get("tag", ""),
                    float(it.get("top4") or 0), float(it.get("avg") or 0))
                lbl = tk.Label(self.slam_tier_box, text=line, bg=CARD, fg="#cfd6e2", font=self.f_tiny,
                               anchor="w", justify="left", padx=8, pady=4)
                lbl.pack(fill="x", pady=1)
                self._wrap_pair(lbl, self.slam_tier_box, 18)

    def _slam_result_card(self, parent, combo, idx, comps, data):
        it = combo["item"]
        tier = it.get("tier", "")
        colors = {"S": ("#143324", GOOD), "A": ("#132a45", ACCENT),
                  "B": ("#3b2f12", GOLD), "C": ("#3a1a1a", BAD)}
        b_bg, b_fg = colors.get(tier, (CARD2, MUTED))
        card = tk.Frame(parent, bg=CARD, highlightthickness=1, highlightbackground=BORDER)
        card.pack(fill="x", pady=3)
        body = tk.Frame(card, bg=CARD)
        body.pack(fill="x", padx=10, pady=8)

        top = tk.Frame(body, bg=CARD)
        top.pack(fill="x")
        badge = tk.Label(top, text="%s · %s" % (tier, it.get("act", "")), bg=b_bg, fg=b_fg,
                         font=self.f_tiny, padx=7, pady=2)
        badge.pack(side="right", anchor="n")
        rank = "1순위 · " if idx == 0 and tier in ("S", "A") else ""
        name = tk.Label(top, text=rank + it.get("name", ""), bg=CARD, fg=TEXT, font=self.f_bold,
                        anchor="w", justify="left")
        name.pack(side="left", fill="x", expand=True)
        self._wrap_pair(name, top, 4)

        a = comps.get(it.get("a"), {}).get("name", it.get("a"))
        b = comps.get(it.get("b"), {}).get("name", it.get("b"))
        sub_txt = "%s + %s · %s · 순방 %.1f%% (%.2f등)" % (
            a, b, it.get("tag", ""), float(it.get("top4") or 0), float(it.get("avg") or 0))
        lbl_sub = tk.Label(body, text=sub_txt, bg=CARD, fg=MUTED, font=self.f_small,
                           anchor="w", justify="left")
        lbl_sub.pack(fill="x", pady=(3, 0))
        note = tk.Label(body, text=it.get("note", ""), bg=CARD, fg="#cfd6e2", font=self.f_small,
                        anchor="w", justify="left")
        note.pack(fill="x", pady=(2, 0))
        for lb in (lbl_sub, note):
            self._wrap_pair(lb, body, 4)

        left = combo.get("left") or []
        left_txt = ""
        if len(left) == 1:
            lid = left[0]
            comp = comps.get(lid, {})
            left_txt = "남는 1개: %s → %s" % (comp.get("name", lid), comp.get("leftTip", ""))
        elif len(left) >= 2:
            names = " · ".join(comps.get(x, {}).get("name", x) for x in left)
            sub_combos = slam_combos(left, data)
            if sub_combos:
                nxt = sub_combos[0]["item"]
                left_txt = "남는 %d개: %s → 다음 후보: %s (%s)" % (
                    len(left), names, nxt.get("name", ""), nxt.get("tier", ""))
            else:
                left_txt = "남는 %d개: %s" % (len(left), names)
        if left_txt:
            lbl_left = tk.Label(body, text=left_txt, bg=CARD2, fg="#cfd6e2", font=self.f_small,
                                anchor="w", justify="left", padx=8, pady=5)
            lbl_left.pack(fill="x", pady=(5, 0))
            self._wrap_pair(lbl_left, body, 20)

    # ------------------------------------------------------------------ tips tab
    def _on_tip_query(self, *_a):
        self.tip_query = self.tip_var.get()
        self._render_tips()

    def _render_tips(self):
        d = self.data
        rows = filter_tips(d.get("CHAMP_TIPS", {}), self.tip_query)
        total = len(d.get("CHAMP_TIPS", {}))
        q = self.tip_query.strip()
        if q:
            self.tip_count.configure(text="삼신기·금지·꿀팁 %d종 중 %d개 검색됨 · '%s'" % (total, len(rows), q))
        else:
            self.tip_count.configure(text="삼신기·금지·꿀팁 %d종 전체 표시 (%s)" % (total, PATCH))

        self._clear(self.tip_box)
        if not rows:
            tk.Label(self.tip_box, text="검색 결과가 없습니다. 다른 키워드로 찾아보세요.",
                     bg=BG, fg=MUTED, font=self.f_small, pady=20).pack(fill="x")
            return
        for name, t in rows:
            card = tk.Frame(self.tip_box, bg=CARD, highlightthickness=1, highlightbackground=BORDER)
            card.pack(fill="x", padx=(0, 6), pady=3)
            body = tk.Frame(card, bg=CARD)
            body.pack(fill="x", padx=10, pady=8)
            head = tk.Label(body, text=name, bg=CARD, fg=TEXT, font=self.f_h2, anchor="w")
            head.pack(fill="x", pady=(0, 4))
            bis = t.get("bis")
            warn = t.get("warn")
            tip = t.get("tip")
            if bis:
                self._make_tip_row(body, "삼신기", "#143324", GOOD, bis, "#bfeccf", bg=CARD,
                                   font=self.f_small).pack(fill="x", pady=1)
            if warn:
                self._make_tip_row(body, "금지", "#3a1a1a", BAD, warn, "#f3c0c0", bg=CARD,
                                   font=self.f_small).pack(fill="x", pady=1)
            if tip:
                self._make_tip_row(body, "TIP", CARD2, ACCENT, tip, "#cfd6e2", bg=CARD,
                                   font=self.f_small).pack(fill="x", pady=1)

    # ------------------------------------------------------------------ augment OCR
    def _set_ocr_status(self, text, color=None):
        lbl = getattr(self, "ocr_status", None)
        if lbl is not None:
            try:
                lbl.configure(text=text, fg=color or MUTED)
            except Exception:
                pass

    def scan_augments_ocr(self):
        """현재 화면을 OCR로 읽어 증강체를 매칭한다(Windows 전용 · 非Windows 안내 폴백)."""
        if getattr(self, "_ocr_busy", False):
            return False
        self._ocr_busy = True
        self._set_ocr_status("화면 OCR 스캔 중... (Windows.Media.Ocr · PowerShell 브리지)", GOLD)
        if sys.platform != "win32":
            self._ocr_busy = False
            self._apply_ocr_result({"ok": False, "text": "", "error": OCR_UNSUPPORTED_MSG % sys.platform})
            return False

        def work():
            res = run_screen_ocr()
            try:
                self.root.after(0, lambda: self._finish_ocr(res))
            except Exception:
                self._finish_ocr(res)

        try:
            threading.Thread(target=work, daemon=True, name="augment-ocr").start()
        except Exception as exc:
            self._ocr_busy = False
            self._apply_ocr_result({"ok": False, "text": "",
                                    "error": "OCR 스레드 시작 실패 (%s)" % exc.__class__.__name__})
            return False
        return True

    def _finish_ocr(self, res):
        self._ocr_busy = False
        return self._apply_ocr_result(res)

    def _apply_ocr_result(self, res):
        """OCR 결과를 오버레이에 표시하고 매칭 목록을 반환한다."""
        box = getattr(self, "ocr_box", None)
        res = res if isinstance(res, dict) else {"ok": False, "error": "OCR 결과 형식 오류"}
        self.ocr_last_result = res
        if not res.get("ok"):
            err = str(res.get("error") or "OCR 실패")
            self._set_ocr_status("OCR 스캔 실패: " + err, BAD)
            if box is not None:
                self._clear(box)
                lbl = tk.Label(box, text=err, bg=CARD, fg=BAD, font=self.f_small, anchor="w", justify="left")
                lbl.pack(fill="x")
                self._wrap_pair(lbl, box, 20)
            self.ocr_matches = []
            return []
        text = str(res.get("text") or "").strip()
        if not text:
            msg = "화면에서 글자를 찾지 못했어요. 증강체 이름이 보이게 화면을 띄운 뒤 다시 눌러 주세요."
            self._set_ocr_status(msg, GOLD)
            if box is not None:
                self._clear(box)
                tk.Label(box, text=msg, bg=CARD, fg=MUTED, font=self.f_small, anchor="w", justify="left").pack(fill="x")
            self.ocr_matches = []
            return []
        augs = self.data.get("AUGMENTS") if isinstance(getattr(self, "data", None), dict) else None
        if not augs:
            msg = "증강체 데이터(AUGMENTS 359개)가 데이터 파일에 없어 매칭할 수 없어요."
            self._set_ocr_status(msg, BAD)
            if box is not None:
                self._clear(box)
                tk.Label(box, text=msg, bg=CARD, fg=BAD, font=self.f_small, anchor="w", justify="left").pack(fill="x")
            self.ocr_matches = []
            return []
        matches = fuzzy_match_augments(text, augs, limit=5)
        self.ocr_matches = matches
        if box is not None:
            self._clear(box)
        excerpt = " ".join(text.split())[:120]
        if not matches:
            msg = "OCR로 읽은 글자에서 등록된 증강체 이름을 찾지 못했어요. (인식 %d자)" % len(text)
            self._set_ocr_status(msg, GOLD)
            if box is not None:
                lbl = tk.Label(box, text="읽은 글자: " + excerpt, bg=CARD, fg=DIM, font=self.f_tiny,
                               anchor="w", justify="left")
                lbl.pack(fill="x")
                self._wrap_pair(lbl, box, 20)
            return []
        self._set_ocr_status("증강체 %d개 매칭됨 · 화면 인식 %d자 · 아래 결과를 확인하세요" % (len(matches), len(text)), GOOD)
        if box is not None:
            for m in matches:
                row = tk.Frame(box, bg=CARD2, highlightthickness=1, highlightbackground=BORDER)
                row.pack(fill="x", pady=2)
                inner = tk.Frame(row, bg=CARD2)
                inner.pack(fill="x", padx=8, pady=6)
                head = tk.Frame(inner, bg=CARD2)
                head.pack(fill="x")
                tier = str(m.get("tier") or "-")
                t_bg = {"S": "#3a1a1a", "A": "#3b2f12", "B": "#132a45"}.get(tier, CARD)
                t_fg = {"S": BAD, "A": GOLD, "B": ACCENT}.get(tier, MUTED)
                tk.Label(head, text=tier, bg=t_bg, fg=t_fg, font=self.f_tiny, padx=6, pady=1).pack(side="left")
                tk.Label(head, text="%s · %s" % (m.get("name", ""), m.get("rarity", "")),
                         bg=CARD2, fg=TEXT, font=self.f_bold).pack(side="left", padx=(6, 0))
                tk.Label(head, text="%d%%" % int(round(float(m.get("score", 0)) * 100)),
                         bg=CARD2, fg=MUTED, font=self.f_tiny).pack(side="right")
                eff = str(m.get("effect") or "")
                if len(eff) > 90:
                    eff = eff[:90] + "…"
                body_txt = eff + ((" · " + str(m.get("fit"))) if m.get("fit") else "")
                lbl = tk.Label(inner, text=body_txt, bg=CARD2, fg="#cfd6e2", font=self.f_small,
                               anchor="w", justify="left")
                lbl.pack(fill="x", pady=(3, 0))
                self._wrap_pair(lbl, inner, 20)
        return matches

    # ------------------------------------------------------------------ close
    # ------------------------------------------------------------------ 초반추천
    def _ensure_starter_state(self):
        """초반추천 상태(선택 기물·재료·완성템)를 설정 파일 값 또는 기본 프리셋으로 채운다."""
        if getattr(self, "starter_selected", None) is not None:
            return
        saved = getattr(self, "_starter_saved", None) or {}
        data = self.data
        c = starter_ctx(data)
        raw_sel = saved.get("selected") if isinstance(saved, dict) else None
        sel = starter_normalize_selected(raw_sel if isinstance(raw_sel, list) else None)
        # 저장된 기물이 도감에 없으면 무시
        sel = [x for x in sel if x["name"] in c["by_name"]]
        if not sel:
            sel = starter_normalize_selected([{"name": "루시안", "star": 2, "qty": 1}, {"name": "잭스", "star": 1, "qty": 1}])
        raw_comps = saved.get("comps") if isinstance(saved, dict) else None
        comps = starter_normalize_comps(raw_comps if isinstance(raw_comps, dict) else None)
        # 예전 저장 형식(이름 배열)과 새 형식({name: 장수}) 둘 다 읽는다
        raw_picked = saved.get("picked") if isinstance(saved, dict) else None
        pk = starter_normalize_picked(raw_picked if raw_picked is not None else [])
        picked = {n: q for n, q in pk.items() if n in c["item_names"]}
        self.starter_selected = sel
        self.starter_comps = comps
        self.starter_picked = picked
        self.starter_query = ""
        self.starter_cost = "all"
        self.starter_show_all = False
        self.starter_stage = unlock_stage_key(saved.get("stage") if isinstance(saved, dict) else "auto")

    def _starter_save(self):
        try:
            self._schedule_save()
        except Exception:
            pass

    def apply_starter_preset(self):
        self._ensure_starter_state()
        self.starter_selected = [{"name": "루시안", "star": 2, "qty": 1}, {"name": "잭스", "star": 1, "qty": 1}]
        self._starter_save()
        self._render_starter()

    def reset_starter(self):
        self._ensure_starter_state()
        self.starter_selected = [{"name": "루시안", "star": 2, "qty": 1}, {"name": "잭스", "star": 1, "qty": 1}]
        self.starter_comps = {}
        self.starter_picked = {}
        self.starter_query = ""
        self.starter_cost = "all"
        self.starter_show_all = False
        self.starter_stage = "auto"
        try:
            if hasattr(self, "starter_search_var"):
                self.starter_search_var.set("")
        except Exception:
            pass
        self._starter_save()
        self._render_starter()

    def _starter_add_champ(self, name):
        """기물 추가 · 이미 고른 기물이면 같은 기물 장수(qty) +1 (최대 9장 · 5종 제한과 별개)."""
        self._ensure_starter_state()
        if not name or not (self.data.get("CHAMPIONS") and any(c.get("name") == name for c in self.data.get("CHAMPIONS", []))):
            return
        for s in self.starter_selected:
            if s["name"] == name:
                s["qty"] = min(STARTER_MAX_COPIES, int(s.get("qty") or 1) + 1)
                self._starter_save()
                self._render_starter()
                return
        if len(self.starter_selected) >= STARTER_MAX_CHAMPS:
            return
        self.starter_selected.append({"name": name, "star": 1, "qty": 1})
        self._starter_save()
        self._render_starter()

    def _starter_sub_champ(self, name):
        """− 버튼: 장수 2장 이상이면 1장 빼기, 1장일 때는 기물 빼기."""
        self._ensure_starter_state()
        for i, s in enumerate(self.starter_selected):
            if s["name"] == name:
                if int(s.get("qty") or 1) > 1:
                    s["qty"] = int(s["qty"]) - 1
                else:
                    self.starter_selected.pop(i)
                break
        self._starter_save()
        self._render_starter()

    def _starter_remove_champ(self, name):
        self._ensure_starter_state()
        self.starter_selected = [s for s in self.starter_selected if s["name"] != name]
        self._starter_save()
        self._render_starter()

    def _starter_cycle_champ(self, name):
        """선택 칩 클릭: 1★ → 2★ → 3★ → 1★."""
        self._ensure_starter_state()
        for s in self.starter_selected:
            if s["name"] == name:
                s["star"] = 2 if s.get("star", 1) == 1 else (3 if s.get("star") == 2 else 1)
                break
        self._starter_save()
        self._render_starter()

    def _starter_add_comp(self, cid):
        self._ensure_starter_state()
        ok = any(x.get("id") == cid for x in (self.data.get("slam_components") or []))
        if not ok:
            return
        self.starter_comps[cid] = min(STARTER_MAX_COMPS, int(self.starter_comps.get(cid, 0)) + 1)
        self._starter_save()
        self._render_starter()

    def _starter_sub_comp(self, cid):
        self._ensure_starter_state()
        n = int(self.starter_comps.get(cid, 0)) - 1
        if n <= 0:
            self.starter_comps.pop(cid, None)
        else:
            self.starter_comps[cid] = n
        self._starter_save()
        self._render_starter()

    def _starter_add_item(self, name):
        """완성템 칩 클릭: +1 (최대 4장)."""
        self._ensure_starter_state()
        if name not in starter_ctx(self.data)["item_names"]:
            return
        if not isinstance(self.starter_picked, dict):
            self.starter_picked = starter_normalize_picked(self.starter_picked)
        self.starter_picked[name] = min(STARTER_MAX_ITEM_QTY, int(self.starter_picked.get(name, 0)) + 1)
        self._starter_save()
        self._render_starter()

    def _starter_sub_item(self, name):
        """완성템 우클릭: −1 (0장이면 목록에서 뺸다)."""
        self._ensure_starter_state()
        if not isinstance(self.starter_picked, dict):
            self.starter_picked = starter_normalize_picked(self.starter_picked)
        n = int(self.starter_picked.get(name, 0)) - 1
        if n <= 0:
            self.starter_picked.pop(name, None)
        else:
            self.starter_picked[name] = n
        self._starter_save()
        self._render_starter()

    def _starter_set_cost(self, val):
        self._ensure_starter_state()
        self.starter_cost = val or "all"
        self._render_starter()

    def _starter_on_query(self, *_a):
        try:
            self._ensure_starter_state()
            self.starter_query = self.starter_search_var.get() or ""
            self._starter_render_picker()
        except Exception:
            pass

    def _starter_toggle_all(self):
        self._ensure_starter_state()
        self.starter_show_all = not self.starter_show_all
        self._render_starter()

    def _starter_set_stage(self, val):
        """해금 경고 기준 스테이지 칩 (자동 · 2 · 3 · 4 · 5스테이지+)."""
        self._ensure_starter_state()
        self.starter_stage = unlock_stage_key(val)
        self._starter_save()
        self._render_starter()

    def _starter_render_stage(self):
        flow = getattr(self, "starter_stage_flow", None)
        if flow is None:
            return
        flow.clear()
        cur = unlock_stage_key(getattr(self, "starter_stage", "auto"))
        for val, label in UNLOCK_STAGE_CHIPS:
            on = (cur == val)
            b = FlatButton(flow, label, lambda v=val: self._starter_set_stage(v),
                           bg=ACCENT if on else CARD, fg="#08111d" if on else MUTED,
                           hover="#6ab3ff" if on else CARD2, padx=8, pady=2, font=self.f_small)
            flow.add(b)
        flow.after_idle(flow.relayout)

    def _build_tab_starter(self):
        tab = self.tab_starter
        self.starter_scroll = ScrollFrame(tab, bg=BG)
        self.starter_scroll.pack(fill="both", expand=True, padx=(10, 4), pady=(4, 0))
        sm = self.starter_scroll.inner

        hrow = tk.Frame(sm, bg=BG)
        hrow.pack(fill="x", padx=(0, 6), pady=(6, 0))
        tk.Label(hrow, text="초반 기물 + 템 → 시너지·덱 추천", bg=BG, fg=TEXT, font=self.f_h2).pack(side="left")
        FlatButton(hrow, "초기화", self.reset_starter, bg=CARD, fg=MUTED, hover=CARD2,
                   padx=8, pady=3, font=self.f_small).pack(side="right")
        FlatButton(hrow, "프리셋 루시안2★+잭스1★", self.apply_starter_preset, bg=CARD, fg=MUTED,
                   hover=CARD2, padx=8, pady=3, font=self.f_small).pack(side="right", padx=(0, 4))

        desc = tk.Label(sm, text="초반 기물(1~5종 · 같은 기물을 다시 누르면 장수 +1, 최대 9장)과 재료·완성템(완성템도 장수 0~4장)을 누르면 "
                                 "지금 시너지·1명 부족 시너지의 다음 기물, 바로 만들 초반템, 50덱 메타 기준 추천 최종 덱 Top 5를 계산합니다. "
                                 "중복 기물은 시너지를 중복 계산하지 않고, 리롤 덱의 페어·성급 가산점에만 반영됩니다.",
                        bg=BG, fg=MUTED, font=self.f_small, justify="left", anchor="w")
        desc.pack(fill="x", padx=(0, 6), pady=(4, 4))
        self._wrap_pair(desc, sm, 12)

        # 1) 선택 기물 (칩 클릭: 1★ → 2★ → 3★ · −/+ 장수 · × 빼기)
        tk.Label(sm, text="1 · 초반 기물  (칩 클릭: 1★→2★→3★ · −/+ 장수 · × 빼기 · 최대 5종)", bg=BG, fg=TEXT, font=self.f_bold,
                 anchor="w").pack(fill="x", padx=(0, 6), pady=(4, 2))
        self.starter_sel_flow = FlowFrame(sm, bg=BG, hgap=5, vgap=5)
        self.starter_sel_flow.pack(fill="x", padx=(0, 6), pady=(0, 4))
        self.starter_dup_lbl = tk.Label(sm, text="중복 기물은 시너지를 중복 계산하지 않고, 리롤/성급 가산점에만 반영됩니다.",
                                        bg=BG, fg=DIM, font=self.f_tiny, justify="left", anchor="w")

        self.starter_search_var = tk.StringVar(master=self.root)
        self.starter_search_entry = tk.Entry(sm, textvariable=self.starter_search_var, bg=CARD, fg=TEXT,
                                             insertbackground=TEXT, relief="flat", highlightthickness=1,
                                             highlightbackground=BORDER, highlightcolor=ACCENT, font=self.f_body)
        self.starter_search_entry.pack(fill="x", padx=(0, 6), pady=(2, 4), ipady=4)
        self.starter_search_var.trace_add("write", self._starter_on_query)

        self.starter_cost_flow = FlowFrame(sm, bg=BG, hgap=4, vgap=4)
        self.starter_cost_flow.pack(fill="x", padx=(0, 6), pady=(0, 4))
        self.starter_pick_flow = FlowFrame(sm, bg=BG, hgap=4, vgap=4)
        self.starter_pick_flow.pack(fill="x", padx=(0, 6), pady=(0, 4))

        # 2) 재료 · 완성템
        tk.Label(sm, text="2 · 재료 · 완성템  (재료 클릭=+1·우클릭=−1 · 완성템 클릭=+1 최대 4장·우클릭=−1)", bg=BG, fg=TEXT, font=self.f_bold,
                 anchor="w").pack(fill="x", padx=(0, 6), pady=(8, 2))
        self.starter_comp_flow = FlowFrame(sm, bg=BG, hgap=4, vgap=4)
        self.starter_comp_flow.pack(fill="x", padx=(0, 6), pady=(0, 5))

        irow = tk.Frame(sm, bg=BG)
        irow.pack(fill="x", padx=(0, 6), pady=(3, 2))
        self.starter_items_lbl = tk.Label(irow, text="보유 완성템", bg=BG, fg=MUTED, font=self.f_small)
        self.starter_items_lbl.pack(side="left")
        self.starter_all_btn = FlatButton(irow, "전체 보기", self._starter_toggle_all, bg=CARD, fg=MUTED,
                                          hover=CARD2, padx=7, pady=2, font=self.f_small)
        self.starter_all_btn.pack(side="right")
        self.starter_item_flow = FlowFrame(sm, bg=BG, hgap=4, vgap=4)
        self.starter_item_flow.pack(fill="x", padx=(0, 6), pady=(0, 2))
        self.starter_item_extra_flow = FlowFrame(sm, bg=BG, hgap=4, vgap=4)
        self.starter_item_extra_flow.pack(fill="x", padx=(0, 6), pady=(0, 2))

        # 3) 시너지
        tk.Label(sm, text="3 · 지금 시너지  (다음 기물 클릭=추가)", bg=BG, fg=TEXT, font=self.f_bold,
                 anchor="w").pack(fill="x", padx=(0, 6), pady=(8, 2))
        self.starter_traits_box = tk.Frame(sm, bg=BG)
        self.starter_traits_box.pack(fill="x", padx=(0, 6), pady=(0, 2))

        # 4) 조합템
        self.starter_slams_title = tk.Label(sm, text="4 · 바로 만들 수 있는 초반템", bg=BG, fg=TEXT, font=self.f_bold,
                                            anchor="w")
        self.starter_slams_title.pack(fill="x", padx=(0, 6), pady=(8, 2))
        self.starter_slams_box = tk.Frame(sm, bg=BG)
        self.starter_slams_box.pack(fill="x", padx=(0, 6), pady=(0, 2))

        # 5) 추천 덱 Top 5
        self.starter_decks_title = tk.Label(sm, text="5 · 추천 최종 덱 Top 5", bg=BG, fg=TEXT, font=self.f_bold,
                                            anchor="w")
        self.starter_decks_title.pack(fill="x", padx=(0, 6), pady=(8, 2))
        stage_row = tk.Frame(sm, bg=BG)
        stage_row.pack(fill="x", padx=(0, 6), pady=(2, 2))
        tk.Label(stage_row, text="해금 경고 기준", bg=BG, fg=MUTED, font=self.f_tiny).pack(side="left", padx=(0, 5))
        self.starter_stage_flow = FlowFrame(stage_row, bg=BG, hgap=4, vgap=4)
        self.starter_stage_flow.pack(side="left", fill="x", expand=True)
        self.starter_decks_box = tk.Frame(sm, bg=BG)
        self.starter_decks_box.pack(fill="x", padx=(0, 6), pady=(0, 4))
        note = tk.Label(sm, text="점수 = 기물 일치(캐리 12·탱커 8·서브 6, 2★ ×1.2·3★ ×1.4) + 덱에서 실제 켜지는 공유 시너지 8(선택 2명↑ +2) "
                                 "+ 리롤 중복 가산(페어: 캐리 +2.5·장당 +0.5 최대 +4.0 · 탱커 +1.5·+0.3 최대 +2.4 · 서브·서포터 +0.8·+0.2 최대 +1.4, "
                                 "리롤 성급: 캐리 2★ +1.2·3★ +2.4) "
                                 "+ 템 궁합(캐리 BiS 20·제작 가능 17·재료 절반 3.5 · 중복 장: 요구 장수까지 ×0.8, 남는 장 ×0.3) + 티어·평균등수 보정. "
                                 "궁합 % = 기물 30·시너지 30·템 40 가중(템 미선택 시 50/50) · 중복 기물은 시너지에 중복 반영되지 않습니다.",
                       bg=BG, fg=DIM, font=self.f_tiny, justify="left", anchor="w")
        note.pack(fill="x", padx=(0, 6), pady=(2, 12))
        self._wrap_pair(note, sm, 12)

    def _render_starter(self):
        if not hasattr(self, "starter_traits_box"):
            return
        self._ensure_starter_state()
        res = starter_recommend(self.starter_selected, self.starter_comps, self.starter_picked, self.data, top_n=5)
        self._starter_res = res
        self._starter_render_sel(res)
        self._starter_render_picker()
        self._starter_render_comps()
        self._starter_render_items(res)
        self._starter_render_traits(res)
        self._starter_render_slams(res)
        self._starter_render_stage()
        self._starter_render_decks(res)

    def _starter_render_sel(self, res):
        self.starter_sel_flow.clear()
        has_dup = any(int(s.get("qty") or 1) >= 2 for s in self.starter_selected)
        try:
            if has_dup:
                self.starter_dup_lbl.pack(fill="x", padx=(0, 6), pady=(0, 4), after=self.starter_sel_flow)
            else:
                self.starter_dup_lbl.pack_forget()
        except Exception:
            pass
        if not self.starter_selected:
            self.starter_sel_flow.add(tk.Label(self.starter_sel_flow, text="기물을 눌러 추가하세요.",
                                               bg=BG, fg=DIM, font=self.f_small))
        for s in self.starter_selected:
            name = s["name"]
            qty = int(s.get("qty") or 1)
            grp = tk.Frame(self.starter_sel_flow, bg=CHIP_ON_BG)
            FlatButton(grp, "%s %d★" % (name, s["star"]), lambda n=name: self._starter_cycle_champ(n),
                       bg=CHIP_ON_BG, fg=CHIP_ON_FG, hover=CHIP_ON_HOVER, padx=7, pady=2, font=self.f_small).pack(side="left")
            FlatButton(grp, "−", lambda n=name: self._starter_sub_champ(n),
                       bg=CHIP_ON_BG, fg=CHIP_ON_FG, hover=CHIP_ON_HOVER, padx=5, pady=2, font=self.f_small).pack(side="left")
            tk.Label(grp, text="×%d" % qty, bg=GOLD if qty >= 2 else CHIP_ON_BG,
                     fg="#111827" if qty >= 2 else CHIP_ON_FG, font=self.f_small, padx=4, pady=2).pack(side="left")
            FlatButton(grp, "+", lambda n=name: self._starter_add_champ(n),
                       bg=CHIP_ON_BG, fg=CHIP_ON_FG, hover=CHIP_ON_HOVER, padx=5, pady=2, font=self.f_small).pack(side="left")
            FlatButton(grp, "×", lambda n=name: self._starter_remove_champ(n),
                       bg=CHIP_ON_BG, fg=CHIP_ON_FG, hover=CHIP_ON_HOVER, padx=5, pady=2, font=self.f_small).pack(side="left")
            self.starter_sel_flow.add(grp)
        self.starter_sel_flow.after_idle(self.starter_sel_flow.relayout)

    def _starter_render_picker(self):
        if not hasattr(self, "starter_pick_flow"):
            return
        self._ensure_starter_state()
        c = starter_ctx(self.data)
        # 코스트 필터 칩
        self.starter_cost_flow.clear()
        for val, label in (("all", "전체"), ("1", "1코"), ("2", "2코"), ("3", "3코"), ("4", "4코"), ("5", "5코")):
            on = str(self.starter_cost) == val
            b = FlatButton(self.starter_cost_flow, label, lambda v=val: self._starter_set_cost(v),
                           bg=ACCENT if on else CARD, fg="#08111d" if on else MUTED,
                           hover="#6ab3ff" if on else CARD2, padx=8, pady=2, font=self.f_small)
            self.starter_cost_flow.add(b)
        self.starter_cost_flow.after_idle(self.starter_cost_flow.relayout)
        # 검색 필터
        raw = (self.starter_query or "").strip()
        q = raw.lower()
        sel_qty = {s["name"]: int(s.get("qty") or 1) for s in self.starter_selected}
        champs = list(c["champs"])
        if self.starter_cost != "all":
            champs = [ch for ch in champs if str(ch.get("cost")) == str(self.starter_cost)]
        if q:
            def _hay(ch):
                return (str(ch.get("name", "")) + " " + str(ch.get("traits", "")) + " " + str(ch.get("role", ""))).lower()
            champs = [ch for ch in champs if q in _hay(ch) or raw.replace(" ", "") in _hay(ch)]
        champs.sort(key=lambda ch: (int(ch.get("cost") or 0), str(ch.get("name", ""))))
        self.starter_pick_flow.clear()
        if not champs:
            self.starter_pick_flow.add(tk.Label(self.starter_pick_flow, text="검색 결과 없음",
                                                bg=BG, fg=DIM, font=self.f_small))
        for ch in champs:
            name = ch.get("name", "")
            qty = sel_qty.get(name, 0)
            on = qty > 0
            un = "해금" in str(ch.get("note") or "")
            label = "%s %s%s%s" % (name, int(ch.get("cost") or 0), "코" + ("·해금" if un else ""), (" ×%d" % qty) if qty >= 2 else "")
            b = FlatButton(self.starter_pick_flow, label, lambda n=name: self._starter_add_champ(n),
                           bg=CHIP_ON_BG if on else CARD2, fg=CHIP_ON_FG if on else TEXT,
                           hover=CHIP_ON_HOVER if on else CARD_HOVER, padx=7, pady=2, font=self.f_small)
            self.starter_pick_flow.add(b)
        self.starter_pick_flow.after_idle(self.starter_pick_flow.relayout)

    def _starter_render_comps(self):
        c = starter_ctx(self.data)
        self.starter_comp_flow.clear()
        for comp in c["components"]:
            cid = comp.get("id")
            n = int(self.starter_comps.get(cid, 0))
            label = "%s ×%d" % (comp.get("name", cid), n) if n else comp.get("name", cid)
            b = FlatButton(self.starter_comp_flow, label, lambda k=cid: self._starter_add_comp(k),
                           bg=CHIP_ON_BG if n else CARD2, fg=CHIP_ON_FG if n else TEXT,
                           hover=CHIP_ON_HOVER if n else CARD_HOVER, padx=8, pady=2, font=self.f_small)
            b.bind("<Button-3>", lambda _e, k=cid: self._starter_sub_comp(k))
            self.starter_comp_flow.add(b)
        self.starter_comp_flow.after_idle(self.starter_comp_flow.relayout)

    def _starter_render_items(self, res):
        c = starter_ctx(self.data)
        picked = self.starter_picked if isinstance(self.starter_picked, dict) else starter_normalize_picked(self.starter_picked)
        tier_of = {it.get("name"): it.get("tier", "") for it in c["slam_items"]}
        total = sum(int(v or 0) for v in picked.values())
        kinds = sum(1 for v in picked.values() if int(v or 0) > 0)
        try:
            label_txt = "보유 완성템"
            if total:
                label_txt += " (%d장%s)" % (total, (" · %d종" % kinds) if total != kinds else "")
            self.starter_items_lbl.configure(text=label_txt)
        except Exception:
            pass

        def make_chip(flow, name):
            q = int(picked.get(name, 0) or 0)
            on = q > 0
            label = name + ((" " + tier_of[name]) if tier_of.get(name) else "") + ((" ×%d" % q) if q >= 2 else "")
            b = FlatButton(flow, label, lambda n=name: self._starter_add_item(n),
                           bg=CHIP_ON_BG if on else CARD2, fg=CHIP_ON_FG if on else TEXT,
                           hover=CHIP_ON_HOVER if on else CARD_HOVER, padx=7, pady=2, font=self.f_small)
            b.bind("<Button-3>", lambda _e, n=name: self._starter_sub_item(n))
            flow.add(b)

        self.starter_item_flow.clear()
        for name in STARTER_QUICK_ITEMS:
            make_chip(self.starter_item_flow, name)
        self.starter_item_flow.after_idle(self.starter_item_flow.relayout)
        self.starter_item_extra_flow.clear()
        if self.starter_show_all:
            for name in c["all_items"]:
                if name not in STARTER_QUICK_ITEMS:
                    make_chip(self.starter_item_extra_flow, name)
            self.starter_item_extra_flow.pack(fill="x", padx=(0, 6), pady=(0, 2))
            self.starter_item_extra_flow.after_idle(self.starter_item_extra_flow.relayout)
        else:
            try:
                self.starter_item_extra_flow.pack_forget()
            except Exception:
                pass
        try:
            self.starter_all_btn.set_style(text="접기 ▴" if self.starter_show_all else "전체 %d종 ▾" % len(c["all_items"]))
        except Exception:
            pass

    def _starter_render_traits(self, res):
        self._clear(self.starter_traits_box)
        box = self.starter_traits_box
        if not res["traits"]:
            tk.Label(box, text="기물을 고르면 현재 시너지와 1명 부족 시너지를 계산합니다.", bg=BG, fg=DIM,
                     font=self.f_small, anchor="w").pack(fill="x", pady=3)
            return
        active = [r for r in res["traits"] if r["status"] == "active"]
        close = [r for r in res["traits"] if r["status"] == "close"]
        far = [r for r in res["traits"] if r["status"] == "far"]
        if active:
            tk.Label(box, text="● 활성 %d개" % len(active), bg=BG, fg=GOOD, font=self.f_bold,
                     anchor="w").pack(fill="x", pady=(2, 1))
            for r in active:
                row = tk.Frame(box, bg=CARD, highlightthickness=1, highlightbackground=BORDER)
                row.pack(fill="x", pady=1)
                tk.Label(row, text=r["t"], bg=CARD, fg=GOOD, font=self.f_bold).pack(side="left", padx=(8, 4), pady=4)
                tk.Label(row, text="%d/%d · 활성" % (r["cnt"], r["need"]), bg=CARD, fg=MUTED,
                         font=self.f_small).pack(side="left", pady=4)
        if close:
            tk.Label(box, text="● 1명 부족 %d개 — 다음 기물 클릭해서 추가" % len(close), bg=BG, fg=GOLD,
                     font=self.f_bold, anchor="w").pack(fill="x", pady=(6, 1))
            for r in close:
                card = tk.Frame(box, bg=CARD, highlightthickness=1, highlightbackground=BORDER)
                card.pack(fill="x", pady=1)
                top = tk.Frame(card, bg=CARD)
                top.pack(fill="x", padx=8, pady=(4, 1))
                tk.Label(top, text=r["t"], bg=CARD, fg=GOLD, font=self.f_bold).pack(side="left")
                tk.Label(top, text="%d/%d · %d명 부족" % (r["cnt"], r["need"], r["need"] - r["cnt"]), bg=CARD,
                         fg=MUTED, font=self.f_small).pack(side="left", padx=(6, 0))
                if r["next"]:
                    flow = FlowFrame(card, bg=CARD, hgap=4, vgap=4)
                    flow.pack(fill="x", padx=8, pady=(0, 5))
                    for u in r["next"]:
                        label = "%s %d코%s" % (u["name"], u["cost"], "·해금" if u.get("unlock") else "")
                        fb = FlatButton(flow, label, lambda n=u["name"]: self._starter_add_champ(n),
                                        bg=CARD2, fg=TEXT, hover=CARD_HOVER, padx=7, pady=2, font=self.f_small)
                        flow.add(fb)
                    flow.after_idle(flow.relayout)
        if far:
            tk.Label(box, text="그 외: " + " · ".join("%s %d/%d" % (r["t"], r["cnt"], r["need"]) for r in far),
                     bg=BG, fg=DIM, font=self.f_small, anchor="w").pack(fill="x", pady=(4, 1))
        if res["linkers"]:
            txt = " · ".join("%s %d코 (%s)" % (u["name"], u["cost"], "+".join(u["traits"])) for u in res["linkers"])
            lbl = tk.Label(box, text="연결고리: " + txt + " — 시너지 2개를 동시에 채웁니다.",
                           bg=CARD2, fg=CHIP_ON_FG, font=self.f_small, anchor="w", justify="left", padx=8, pady=4)
            lbl.pack(fill="x", pady=(5, 1))
            self._wrap_pair(lbl, box, 20)

    def _starter_render_slams(self, res):
        self._clear(self.starter_slams_box)
        box = self.starter_slams_box
        slams = res["slams"]
        self.starter_slams_title.configure(text="4 · 바로 만들 수 있는 초반템 (%d종)" % len(slams) if slams
                                           else "4 · 바로 만들 수 있는 초반템")
        if not slams:
            hint = "재료 2개를 고르면 조합템 순위와 고른 기물 중 최적 장착자를 보여 드립니다." if not res["comps"] \
                else "같은 재료가 부족해 만들 수 있는 조합이 없어요."
            tk.Label(box, text=hint, bg=BG, fg=DIM, font=self.f_small, anchor="w").pack(fill="x", pady=3)
            return
        colors = {"S": GOOD, "A": ACCENT, "B": GOLD, "C": MUTED}
        for s in slams:
            card = tk.Frame(box, bg=CARD, highlightthickness=1, highlightbackground=BORDER)
            card.pack(fill="x", pady=2)
            top = tk.Frame(card, bg=CARD)
            top.pack(fill="x", padx=8, pady=(5, 1))
            tk.Label(top, text=s["tier"], bg=CARD, fg=colors.get(s["tier"], MUTED), font=self.f_bold).pack(side="left")
            tk.Label(top, text=s["name"], bg=CARD, fg=TEXT, font=self.f_bold).pack(side="left", padx=(5, 5))
            tk.Label(top, text="%s+%s" % (s["need_names"][0], s["need_names"][1]), bg=CARD, fg=MUTED,
                     font=self.f_small).pack(side="left")
            tk.Label(top, text="순방 %s%% · %s등" % (s["top4"], s["avg"]), bg=CARD, fg=MUTED,
                     font=self.f_small).pack(side="right")
            note = tk.Label(card, text=s["note"], bg=CARD, fg="#cfd6e2", font=self.f_small, anchor="w", justify="left")
            note.pack(fill="x", padx=8, pady=(0, 1))
            self._wrap_pair(note, card, 22)
            if s["holders"]:
                htxt = " · ".join("%d★ %s%s (%s)" % (h["star"], h["name"], (" ×%d" % h["qty"]) if int(h.get("qty") or 1) >= 2 else "", h["why"])
                                     for h in s["holders"])
                hold = tk.Label(card, text="추천 장착자: " + htxt, bg=CARD, fg=CHIP_ON_FG, font=self.f_small,
                                anchor="w", justify="left")
                hold.pack(fill="x", padx=8, pady=(0, 5))
                self._wrap_pair(hold, card, 22)
            else:
                tk.Label(card, text="추천 장착자: 기물을 고르면 표시", bg=CARD, fg=DIM, font=self.f_small,
                         anchor="w").pack(fill="x", padx=8, pady=(0, 5))

    def _starter_render_decks(self, res):
        self._clear(self.starter_decks_box)
        box = self.starter_decks_box
        decks = res["decks"]
        self.starter_decks_title.configure(
            text="5 · 추천 최종 덱 Top %d  (%d덱 메타에서 궁합 점수순)" % (len(decks), res["deck_count"]))
        tcol = {"OP": BAD, "S": GOLD, "A": ACCENT, "B": MUTED, "C": DIM, "X": BAD}
        for rank, d in enumerate(decks, 1):
            card = tk.Frame(box, bg=CARD, highlightthickness=1,
                            highlightbackground=ACCENT if rank == 1 else BORDER)
            card.pack(fill="x", pady=3)
            top = tk.Frame(card, bg=CARD)
            top.pack(fill="x", padx=8, pady=(6, 1))
            tk.Label(top, text="#%d" % rank, bg=CARD, fg=TEXT, font=self.f_bold).pack(side="left")
            tk.Label(top, text=d["tier_label"], bg=CARD, fg=tcol.get(d["tier"], MUTED),
                     font=self.f_bold).pack(side="left", padx=(5, 4))
            name_lbl = tk.Label(top, text=d["name"], bg=CARD, fg=TEXT, font=self.f_bold, anchor="w", justify="left")
            name_lbl.pack(side="left", fill="x", expand=True)
            tk.Label(top, text="궁합 %d%%" % d["match_pct"], bg=CARD, fg=GOOD, font=self.f_bold).pack(side="right")
            # 지표 줄
            meta_bits = []
            if d["avg"] is not None:
                meta_bits.append("평균 %.2f등" % d["avg"])
            if d["top4"] is not None:
                meta_bits.append("순방 %s%%" % d["top4"])
            if d["avg"] is None:
                tg = "tftguides %s" % d["tier_label"]
                if d["tg_rank"] is not None:
                    tg += " #%s" % d["tg_rank"]
                if d["tg_diff_ko"]:
                    tg += " · 난이도 %s" % d["tg_diff_ko"]
                meta_bits.append(tg)
            style_txt = {"리롤": "슬로우 리롤", "패스트8": "패스트 8", "패스트9": "패스트 9"}.get(d["style"], d["style"] or "운영")
            if d["default_level"]:
                style_txt += " · %s렙" % d["default_level"]
            meta_bits.append(style_txt)
            meta = tk.Label(card, text=" · ".join(meta_bits), bg=CARD, fg=MUTED, font=self.f_small,
                            anchor="w", justify="left")
            meta.pack(fill="x", padx=8, pady=(0, 3))
            self._wrap_pair(meta, card, 24)

            if d["hits"]:
                hit_txt = " · ".join("%s(%s %d★%s)" % (h["name"], STARTER_ROLE_KO.get(h["role"], h["role"]), h["star"],
                                                       (" ×%d" % h["qty"]) if int(h.get("qty") or 1) >= 2 else "")
                                     for h in d["hits"])
            else:
                hit_txt = "직접 일치 없음"
            syn_parts = []
            if d["shared_active"]:
                syn_parts.append("활성 " + "·".join(d["shared_active"]))
            if d["shared_inc"]:
                syn_parts.append("1명 " + "·".join(d["shared_inc"]))
            syn_txt = " / ".join(syn_parts) if syn_parts else "공유 시너지 없음"
            if d["has_items"]:
                mq = d.get("matched_qty") or {}
                ok_txt = " · ".join((it + ((" ×%d" % mq[it]) if int(mq.get(it) or 1) >= 2 else "")) for it in d["matched"][:4]) if d["matched"] else "없음"
                miss_txt = " · ".join(d["missing"][:2])
                item_txt = "✓ " + ok_txt + (("  / 부족 " + miss_txt) if miss_txt else "")
            else:
                item_txt = "핵심템 " + (" · ".join(d["carry_items"][:3]) if d["carry_items"] else "-")
            rows = [("겹치는 기물", hit_txt, TEXT)]
            if d.get("pairs"):
                pair_txt = " · ".join("%s %s ×%d (+%.1f)" % (p["label"], p["name"], p["qty"], p["bonus"]) for p in d["pairs"])
                rows.append(("중복", pair_txt, GOLD))
            rows += [("시너지", syn_txt, TEXT), ("템", item_txt, TEXT)]
            for tag, val, fg in rows:
                lbl = tk.Label(card, text="%s  %s" % (tag, val), bg=CARD, fg=fg, font=self.f_small,
                               anchor="w", justify="left")
                lbl.pack(fill="x", padx=8, pady=(0, 1))
                self._wrap_pair(lbl, card, 24)
            tip = tk.Label(card, text=d.get("tip", ""), bg=CARD2, fg=CHIP_ON_FG, font=self.f_small,
                           anchor="w", justify="left", padx=7, pady=4)
            tip.pack(fill="x", padx=8, pady=(3, 6))
            self._wrap_pair(tip, card, 32)
            # v1.0.6 — 해금 조건 · 데드라인 · 주의 경고
            comp = None
            try:
                comp = (self.data.get("META_TIERS") or [])[d.get("idx")]
            except Exception:
                comp = None
            ua = unlock_alerts_for_comp(comp if comp is not None else d, getattr(self, "starter_stage", "auto"), self.data)
            if ua.get("unlocks"):
                ub = tk.Frame(card, bg=CARD, highlightthickness=1, highlightbackground=BORDER)
                ub.pack(fill="x", padx=8, pady=(0, 6))
                scol = {"critical": BAD, "warn": GOLD, "info": MUTED}.get(ua.get("level"), MUTED)
                uh = tk.Label(ub, text="해금 조건 · 데드라인  " + (ua.get("summary") or ""), bg=CARD, fg=scol,
                              font=self.f_small, anchor="w", justify="left", padx=7, pady=3)
                uh.pack(fill="x")
                self._wrap_pair(uh, ub, 32)
                for u in ua["unlocks"][:5]:
                    ico = "🚨" if u.get("overdue") else ("⚠️" if u.get("level") == "critical" else ("▲" if u.get("level") == "warn" else "○"))
                    txt = "%s %s [%s] %s" % (ico, u["name"], u["deadline"], u["cond"])
                    if u.get("line"):
                        txt += " — " + u["line"]
                    col = BAD if (u.get("overdue") or u.get("level") == "critical") else (GOLD if u.get("level") == "warn" else MUTED)
                    ul = tk.Label(ub, text=txt, bg=CARD2 if u.get("level") != "info" else CARD, fg=col,
                                  font=self.f_tiny, anchor="w", justify="left", padx=7, pady=2)
                    ul.pack(fill="x", padx=3, pady=1)
                    self._wrap_pair(ul, ub, 34)

    # ------------------------------------------------------------------ 스카우팅 (v1.0.6)
    def _ensure_scout_state(self):
        """스카우팅 상태(상대 기물·시너지·Riot ID 입력)를 설정 파일 값 또는 빈 상태로 채운다."""
        if getattr(self, "_scout_loaded", False):
            return
        self._scout_loaded = True
        saved = getattr(self, "_scout_saved", None) or {}
        c = starter_ctx(self.data)
        raw_units = saved.get("units") if isinstance(saved, dict) else None
        units = []
        for n in (raw_units or []):
            if not isinstance(n, str):
                continue
            n = STARTER_BOARD_ALIAS.get(n, n)
            if n in c["by_name"] and n not in units:
                units.append(n)
        self.scout_units = units[:SCOUT_MAX_UNITS]
        raw_traits = saved.get("traits") if isinstance(saved, dict) else None
        traits = []
        for t in (raw_traits or []):
            if isinstance(t, str) and t not in traits:
                traits.append(t)
        self.scout_traits = traits[:8]
        self.scout_riot_text = str(saved.get("riot_text") or "") if isinstance(saved, dict) else ""
        self.scout_query = ""

    def _scout_save(self):
        try:
            self._schedule_save()
        except Exception:
            pass

    def _scout_toggle_unit(self, name):
        self._ensure_scout_state()
        n = STARTER_BOARD_ALIAS.get(name, name)
        c = starter_ctx(self.data)
        if n not in c["by_name"]:
            return
        if n in self.scout_units:
            self.scout_units = [x for x in self.scout_units if x != n]
        elif len(self.scout_units) < SCOUT_MAX_UNITS:
            self.scout_units.append(n)
        self._scout_save()
        self._render_scout()

    def _scout_clear_units(self):
        self._ensure_scout_state()
        self.scout_units = []
        self.scout_traits = []
        self._scout_save()
        self._render_scout()

    def _scout_remove_trait(self, trait):
        self._ensure_scout_state()
        self.scout_traits = [t for t in self.scout_traits if t != trait]
        self._scout_save()
        self._render_scout()

    def _on_scout_query(self, *_a):
        try:
            self._ensure_scout_state()
            self.scout_query = self.scout_search_var.get() or ""
            self._scout_render_picker()
        except Exception:
            pass

    def _scout_render_picker(self):
        flow = getattr(self, "scout_pick_flow", None)
        if flow is None:
            return
        self._ensure_scout_state()
        c = starter_ctx(self.data)
        raw = (self.scout_query or "").strip()
        q = raw.lower()
        champs = list(c["champs"])
        if q:
            def _hay(ch):
                return (str(ch.get("name", "")) + " " + str(ch.get("traits", "")) + " " + str(ch.get("role", ""))).lower()
            champs = [ch for ch in champs if q in _hay(ch) or raw.replace(" ", "") in _hay(ch)]
        champs.sort(key=lambda ch: (int(ch.get("cost") or 0), str(ch.get("name", ""))))
        flow.clear()
        if not champs:
            flow.add(tk.Label(flow, text="검색 결과 없음", bg=BG, fg=DIM, font=self.f_small))
        for ch in champs:
            name = ch.get("name", "")
            on = name in self.scout_units
            un = "해금" in str(ch.get("note") or "")
            label = "%s %d코%s" % (name, int(ch.get("cost") or 0), "·해금" if un else "")
            b = FlatButton(flow, label, lambda n=name: self._scout_toggle_unit(n),
                           bg=CHIP_ON_BG if on else CARD2, fg=CHIP_ON_FG if on else TEXT,
                           hover=CHIP_ON_HOVER if on else CARD_HOVER, padx=7, pady=2, font=self.f_small)
            flow.add(b)
        flow.after_idle(flow.relayout)

    def _render_scout(self):
        if not hasattr(self, "scout_sel_flow"):
            return
        self._ensure_scout_state()
        self._ensure_starter_state()
        c = starter_ctx(self.data)
        my_champs = [s["name"] for s in (self.starter_selected or [])]
        try:
            rec = starter_recommend(self.starter_selected, self.starter_comps, self.starter_picked,
                                    self.data, top_n=1, ctx=c)
            my_deck = rec["decks"][0] if rec.get("decks") else None
        except Exception:
            my_deck = None
        if my_deck:
            txt = "내 덱 기준: %s · 보유 기물 %s" % (my_deck.get("name", ""), " · ".join(my_champs) if my_champs else "없음")
        else:
            txt = "내 덱 기준: 초반추천에서 기물을 고르면 내 덱과 겹침을 자동 비교합니다"
        try:
            if self.scout_my_lbl is not None:
                self.scout_my_lbl.configure(text=txt)
        except Exception:
            pass
        try:
            w = getattr(self, "scout_riot_widget", None)
            if w is not None:
                cur = w.get("1.0", "end") or ""
                if str(cur).strip() != (self.scout_riot_text or "").strip():
                    w.delete("1.0", "end")
                    w.insert("1.0", self.scout_riot_text or "")
        except Exception:
            pass
        # 선택된 상대 기물 칩
        self.scout_sel_flow.clear()
        if not self.scout_units:
            self.scout_sel_flow.add(tk.Label(self.scout_sel_flow, text="상대 보드에서 본 기물을 아래에서 탭하세요 (최대 %d명)" % SCOUT_MAX_UNITS,
                                             bg=BG, fg=DIM, font=self.f_small))
        for n in self.scout_units:
            ch = c["by_name"].get(n, {})
            un = "해금" in str(ch.get("note") or "")
            label = "%s %d코%s ×" % (n, int(ch.get("cost") or 0), "·해금" if un else "")
            b = FlatButton(self.scout_sel_flow, label, lambda nn=n: self._scout_toggle_unit(nn),
                           bg=CHIP_ON_BG, fg=CHIP_ON_FG, hover=CHIP_ON_HOVER, padx=7, pady=2, font=self.f_small)
            self.scout_sel_flow.add(b)
        for t in (self.scout_traits or []):
            b = FlatButton(self.scout_sel_flow, "%s ×" % t, lambda tt=t: self._scout_remove_trait(tt),
                           bg="#3b2f12", fg=GOLD, hover="#4a3a16", padx=7, pady=2, font=self.f_small)
            self.scout_sel_flow.add(b)
        self.scout_sel_flow.after_idle(self.scout_sel_flow.relayout)
        self._scout_render_picker()
        res = scout_match(self.scout_units, self.scout_traits, self.data, my_champs=my_champs,
                          my_deck_idx=(my_deck.get("idx") if my_deck else None), limit=3)
        self.scout_last_result = res
        self._render_scout_results(res)
        self._render_scout_riot()

    def _render_scout_results(self, res):
        box = getattr(self, "scout_box", None)
        if box is None:
            return
        self._clear(box)
        det = res.get("detected") or {}
        units = det.get("units") or []
        traits = det.get("traits") or []
        if not units and not traits:
            tk.Label(box, text="상대 기물을 1~3명 탭하면 50덱 메타에서 상대 덱 Top 3 · 카운터/배치 · 내 덱과 겹침을 보여 드려요.",
                     bg=BG, fg=DIM, font=self.f_small, anchor="w", justify="left").pack(fill="x")
            return
        matches = res.get("matches") or []
        if not matches:
            tk.Label(box, text="선택한 기물로는 50덱 메타에서 맞는 덱을 찾지 못했어요. 다른 기물을 1~2명 더 탭해 보세요.",
                     bg=BG, fg=GOLD, font=self.f_small, anchor="w", justify="left").pack(fill="x")
            return
        det_txt = "감지: " + " · ".join(units) + ((" · 시너지 " + " · ".join(traits)) if traits else "")
        dl = tk.Label(box, text=det_txt, bg=BG, fg=MUTED, font=self.f_tiny, anchor="w", justify="left")
        dl.pack(fill="x", pady=(0, 2))
        self._wrap_pair(dl, box, 16)
        tcol = {"OP": BAD, "S": GOLD, "A": ACCENT, "B": MUTED, "C": DIM, "X": BAD}
        for i, m in enumerate(matches, 1):
            card = tk.Frame(box, bg=CARD, highlightthickness=1,
                            highlightbackground=(GOLD if m.get("overlap_warning") else (ACCENT if i == 1 else BORDER)))
            card.pack(fill="x", pady=2)
            head = tk.Frame(card, bg=CARD)
            head.pack(fill="x", padx=8, pady=(5, 1))
            tk.Label(head, text="#%d" % i, bg=CARD, fg=TEXT, font=self.f_bold).pack(side="left")
            tk.Label(head, text=m.get("tier_label", ""), bg=CARD, fg=tcol.get(m.get("tier"), MUTED),
                     font=self.f_bold).pack(side="left", padx=(5, 4))
            nl = tk.Label(head, text=m.get("name", ""), bg=CARD, fg=TEXT, font=self.f_bold, anchor="w", justify="left")
            nl.pack(side="left", fill="x", expand=True)
            tk.Label(head, text="일치 %d%%" % int(m.get("confidence", 0)), bg=CARD, fg=GOOD, font=self.f_bold).pack(side="right")
            self._wrap_pair(nl, card, 90)
            meta_bits = []
            if m.get("style"):
                meta_bits.append(m.get("style"))
            if m.get("level"):
                meta_bits.append("%s렙" % m.get("level"))
            if m.get("top_trait"):
                meta_bits.append(m.get("top_trait"))
            if m.get("carries"):
                meta_bits.append("캐리 " + "·".join(m.get("carries") or []))
            ml = tk.Label(card, text=" · ".join(meta_bits), bg=CARD, fg=MUTED, font=self.f_tiny, anchor="w", justify="left")
            ml.pack(fill="x", padx=8)
            self._wrap_pair(ml, card, 24)
            hits = " · ".join("%s(%s)" % (u["name"], STARTER_ROLE_KO.get(u["role"], u["role"])) for u in (m.get("matched_units") or []))
            hl = tk.Label(card, text="일치 기물  " + hits, bg=CARD, fg=TEXT, font=self.f_small, anchor="w", justify="left")
            hl.pack(fill="x", padx=8, pady=(2, 0))
            self._wrap_pair(hl, card, 24)
            if m.get("matched_traits"):
                tl = tk.Label(card, text="시너지  " + " · ".join("%s %s" % (t["trait"], "활성" if t.get("active") else t.get("count")) for t in m["matched_traits"]),
                              bg=CARD, fg=TEXT, font=self.f_small, anchor="w", justify="left")
                tl.pack(fill="x", padx=8, pady=(1, 0))
                self._wrap_pair(tl, card, 24)
            if m.get("missed_units"):
                ml2 = tk.Label(card, text="불일치  " + " · ".join(m["missed_units"]), bg=CARD, fg=MUTED,
                               font=self.f_small, anchor="w", justify="left")
                ml2.pack(fill="x", padx=8, pady=(1, 0))
                self._wrap_pair(ml2, card, 24)
            if m.get("overlap_warning"):
                parts = []
                for x in (m.get("overlap") or []):
                    tag = "(보유·내 덱)" if (x.get("mine_champ") and x.get("mine_deck")) else ("(보유 기물)" if x.get("mine_champ") else "(내 덱)")
                    parts.append(x.get("name", "") + tag)
                ol = tk.Label(card, text="⚠️ 내 덱과 겹침! " + " · ".join(parts), bg="#3b2f12", fg=GOLD,
                              font=self.f_small, anchor="w", justify="left", padx=7, pady=4)
                ol.pack(fill="x", padx=8, pady=(3, 0))
                self._wrap_pair(ol, card, 32)
            tip = tk.Label(card, text=m.get("tip", ""), bg=CARD2, fg=CHIP_ON_FG, font=self.f_small,
                           anchor="w", justify="left", padx=7, pady=4)
            tip.pack(fill="x", padx=8, pady=(3, 6))
            self._wrap_pair(tip, card, 32)

    def _render_scout_riot(self):
        box = getattr(self, "scout_riot_box", None)
        if box is None:
            return
        self._clear(box)
        text = self.scout_riot_text or ""
        parsed = parse_riot_ids(text)
        entries = parsed["entries"]
        if not text.strip():
            tk.Label(box, text="로비에서 본 상대 Riot ID(닉네임#KR1)를 한 줄에 하나씩 또는 쉼표로 최대 7명 입력하면 OP.GG·tactics.tools·lolchess 링크를 만들어 드려요. #태그가 없으면 KR1로 붙입니다.",
                     bg=BG, fg=DIM, font=self.f_small, anchor="w", justify="left").pack(fill="x")
            return
        if not entries:
            tk.Label(box, text="Riot ID 형식이 아니에요. 예: Hide on bush#KR1", bg=BG, fg=GOLD,
                     font=self.f_small, anchor="w", justify="left").pack(fill="x")
            return
        for en in entries:
            row = tk.Frame(box, bg=CARD, highlightthickness=1, highlightbackground=BORDER)
            row.pack(fill="x", pady=2)
            inner = tk.Frame(row, bg=CARD)
            inner.pack(fill="x", padx=8, pady=5)
            name_txt = "%s#%s%s" % (en["gameName"], en["tagLine"], "  (#KR1 자동)" if en.get("assumedTag") else "")
            nl = tk.Label(inner, text=name_txt, bg=CARD, fg=TEXT, font=self.f_bold, anchor="w", justify="left")
            nl.pack(fill="x")
            self._wrap_pair(nl, inner, 24)
            links = tk.Frame(inner, bg=CARD)
            links.pack(fill="x", pady=(4, 0))
            lk = riot_links(en, "kr") or {}
            for label, key in (("OP.GG", "opgg"), ("tactics.tools", "tactics"), ("lolchess", "lolchess")):
                url = lk.get(key) or ""
                FlatButton(links, label, lambda u=url: self._open_external(u), bg=CARD2, fg=ACCENT,
                           hover=CARD_HOVER, padx=8, pady=2, font=self.f_small).pack(side="left", padx=(0, 4))
        if parsed.get("extra"):
            tk.Label(box, text="최대 7명까지만 표시했어요 (%d명 생략)." % parsed["extra"], bg=BG, fg=MUTED,
                     font=self.f_tiny, anchor="w", justify="left").pack(fill="x")
        note = tk.Label(box, text="라이엇 공식 API는 실시간 상대 보드를 제공하지 않아요. 닉네임 링크로 OP.GG·tactics.tools·lolchess의 최근 주력 덱을 확인하고, Riot Personal API Key가 승인되면 /api/riot/sync 자동 동기화도 붙일 수 있어요.",
                        bg=BG, fg=DIM, font=self.f_tiny, anchor="w", justify="left")
        note.pack(fill="x", pady=(2, 4))
        self._wrap_pair(note, box, 16)

    def _open_external(self, url):
        if not url:
            return False
        try:
            import webbrowser
            webbrowser.open(url)
            return True
        except Exception:
            return False

    def _on_scout_riot_input(self, _e=None):
        try:
            w = getattr(self, "scout_riot_widget", None)
            if w is None:
                return
            txt = w.get("1.0", "end") or ""
            self._ensure_scout_state()
            self.scout_riot_text = str(txt).strip()
            self._scout_save()
            self._render_scout_riot()
        except Exception:
            pass

    def _scout_build_links(self):
        self._on_scout_riot_input()
        self._render_scout_riot()

    def _scout_clear_riot(self):
        self._ensure_scout_state()
        self.scout_riot_text = ""
        try:
            w = getattr(self, "scout_riot_widget", None)
            if w is not None:
                w.delete("1.0", "end")
        except Exception:
            pass
        self._scout_save()
        self._render_scout_riot()

    def _build_tab_scout(self):
        tab = self.tab_scout
        top = tk.Frame(tab, bg=BG)
        top.pack(fill="x", padx=10, pady=(8, 2))
        tk.Label(top, text="스카우팅", bg=BG, fg=TEXT, font=self.f_h2).pack(side="left")
        self.scout_btn = FlatButton(top, "📸 스카우팅 캡처 (F9)", self.scout_capture_ocr,
                                    bg=ACCENT, fg="#08111d", hover="#6ab3ff", padx=9, pady=3, font=self.f_small)
        self.scout_btn.pack(side="right")
        desc = tk.Label(tab, text="라이엇 공식 API는 실시간 상대 보드를 제공하지 않아요. ① F9(또는 버튼)로 상대 보드 화면을 OCR 캡처하거나, 상대 보드에서 본 기물을 눌러 상대 덱 Top 3 · 카운터/배치 · 내 덱과 겹침을 확인하세요. ② 로비 상대 Riot ID는 OP.GG·tactics.tools·lolchess 링크로 열 수 있어요.",
                        bg=BG, fg=MUTED, font=self.f_small, justify="left", anchor="w")
        desc.pack(fill="x", padx=10, pady=(2, 4))
        self._wrap_pair(desc, tab, 22)
        self.scout_status = tk.Label(tab, text="F9를 누르면 지금 화면(상대 보드·시너지)을 읽어 자동 분석합니다. (Windows 10/11 내장 OCR · 추가 설치 없음)",
                                     bg=BG, fg=MUTED, font=self.f_small, anchor="w", justify="left")
        self.scout_status.pack(fill="x", padx=12, pady=(0, 2))
        self._wrap_pair(self.scout_status, tab, 24)

        self.scout_scroll = ScrollFrame(tab, bg=BG)
        self.scout_scroll.pack(fill="both", expand=True, padx=(10, 4), pady=(2, 0))
        sm = self.scout_scroll.inner
        self.scout_my_lbl = tk.Label(sm, text="", bg=CARD, fg=TEXT, font=self.f_small, anchor="w", justify="left", padx=8, pady=5)
        self.scout_my_lbl.pack(fill="x", padx=(0, 6), pady=(4, 4))
        self._wrap_pair(self.scout_my_lbl, sm, 20)

        srow = tk.Frame(sm, bg=BG)
        srow.pack(fill="x", padx=(0, 6), pady=(4, 2))
        tk.Label(srow, text="1 · 상대 보드에서 본 기물 (탭=추가/해제 · 최대 %d명)" % SCOUT_MAX_UNITS,
                 bg=BG, fg=TEXT, font=self.f_bold, anchor="w").pack(side="left")
        FlatButton(srow, "비우기", self._scout_clear_units, bg=CARD, fg=MUTED, hover=CARD2,
                   padx=8, pady=2, font=self.f_small).pack(side="right")
        self.scout_sel_flow = FlowFrame(sm, bg=BG, hgap=5, vgap=5)
        self.scout_sel_flow.pack(fill="x", padx=(0, 6), pady=(0, 4))
        self.scout_search_var = tk.StringVar(master=self.root)
        self.scout_search_entry = tk.Entry(sm, textvariable=self.scout_search_var, bg=CARD, fg=TEXT,
                                           insertbackground=TEXT, relief="flat", highlightthickness=1,
                                           highlightbackground=BORDER, highlightcolor=ACCENT, font=self.f_body)
        self.scout_search_entry.pack(fill="x", padx=(0, 6), pady=(2, 4), ipady=4)
        self.scout_search_var.trace_add("write", self._on_scout_query)
        self.scout_pick_flow = FlowFrame(sm, bg=BG, hgap=4, vgap=4)
        self.scout_pick_flow.pack(fill="x", padx=(0, 6), pady=(0, 4))
        self.scout_box = tk.Frame(sm, bg=BG)
        self.scout_box.pack(fill="x", padx=(0, 6), pady=(2, 6))

        tk.Label(sm, text="2 · 로비 상대 닉네임 모스트 조회 (Riot ID 최대 7명 · 한 줄에 하나 또는 쉼표)",
                 bg=BG, fg=TEXT, font=self.f_bold, anchor="w").pack(fill="x", padx=(0, 6), pady=(8, 2))
        self.scout_riot_widget = tk.Text(sm, height=3, bg=CARD, fg=TEXT, insertbackground=TEXT, relief="flat",
                                         highlightthickness=1, highlightbackground=BORDER, highlightcolor=ACCENT,
                                         font=self.f_body, wrap="word")
        self.scout_riot_widget.pack(fill="x", padx=(0, 6), pady=(2, 2))
        self.scout_riot_widget.bind("<KeyRelease>", self._on_scout_riot_input)
        rrow = tk.Frame(sm, bg=BG)
        rrow.pack(fill="x", padx=(0, 6), pady=(0, 2))
        FlatButton(rrow, "링크 만들기", self._scout_build_links, bg=CHIP_ON_BG, fg=CHIP_ON_FG,
                   hover=CHIP_ON_HOVER, padx=8, pady=2, font=self.f_small).pack(side="left")
        FlatButton(rrow, "입력 지우기", self._scout_clear_riot, bg=CARD, fg=MUTED, hover=CARD2,
                   padx=8, pady=2, font=self.f_small).pack(side="left", padx=(4, 0))
        self.scout_riot_box = tk.Frame(sm, bg=BG)
        self.scout_riot_box.pack(fill="x", padx=(0, 6), pady=(2, 10))

    def _set_scout_status(self, text, color=None):
        lbl = getattr(self, "scout_status", None)
        if lbl is not None:
            try:
                lbl.configure(text=text, fg=color or MUTED)
            except Exception:
                pass

    def scout_capture_ocr(self):
        """현재 화면을 OCR로 읽어 상대 덱을 추정한다 (Windows 전용 · 非Windows 안내 폴백)."""
        if getattr(self, "_scout_busy", False):
            return False
        self._scout_busy = True
        self._set_scout_status("화면 OCR 스캔 중... (Windows.Media.Ocr · PowerShell 브리지)", GOLD)
        if sys.platform != "win32":
            self._scout_busy = False
            self._apply_scout_ocr({"ok": False, "text": "", "error": OCR_UNSUPPORTED_MSG % sys.platform})
            return False

        def work():
            res = run_screen_ocr()
            try:
                self.root.after(0, lambda: self._finish_scout_ocr(res))
            except Exception:
                self._finish_scout_ocr(res)

        try:
            threading.Thread(target=work, daemon=True, name="scout-ocr").start()
        except Exception as exc:
            self._scout_busy = False
            self._apply_scout_ocr({"ok": False, "text": "",
                                   "error": "OCR 스레드 시작 실패 (%s)" % exc.__class__.__name__})
            return False
        return True

    def _finish_scout_ocr(self, res):
        self._scout_busy = False
        return self._apply_scout_ocr(res)

    def _apply_scout_ocr(self, res):
        """OCR 결과를 상대 덱 추정으로 반영한다. 반환: scout_match 결과(또는 None)."""
        self._ensure_scout_state()
        res = res if isinstance(res, dict) else {"ok": False, "error": "OCR 결과 형식 오류"}
        if not res.get("ok"):
            err = str(res.get("error") or "OCR 실패")
            self._set_scout_status("스카우팅 OCR 실패: " + err + " — 아래에서 기물을 직접 탭해도 분석됩니다.", BAD)
            return None
        text = str(res.get("text") or "").strip()
        if not text:
            self._set_scout_status("화면에서 글자를 찾지 못했어요. 상대 보드가 보이게 화면을 띄운 뒤 다시 눌러 주세요.", GOLD)
            return None
        det = scout_detect_text(text, self.data)
        units, traits = det["units"], det["traits"]
        if not units and not traits:
            self._set_scout_status("OCR로 읽은 글자에서 기물·시너지 이름을 찾지 못했어요. (인식 %d자 · 아래에서 직접 탭)" % len(text), GOLD)
            return None
        self.scout_units = units[:SCOUT_MAX_UNITS]
        self.scout_traits = traits[:8]
        self._scout_save()
        self._render_scout()
        res_m = self.scout_last_result or {}
        top = (res_m.get("matches") or [None])[0]
        if top:
            self._set_scout_status("상대 추정: %s (일치 %d%%) · 카운터: %s" % (top["name"], top["confidence"], top["counter"]), GOOD)
        else:
            self._set_scout_status("기물 %d · 시너지 %d 감지 — 50덱 메타에서 맞는 덱을 찾지 못했어요." % (len(units), len(traits)), GOLD)
        return res_m

    def close(self):
        try:
            self._cancel_job("_save_job")
            self._save_settings_now()
        except Exception:
            pass
        try:
            self.live.stop()
        except Exception:
            pass
        try:
            if getattr(self, "lcu", None) is not None:
                self.lcu.stop()
        except Exception:
            pass
        try:
            if self.hotkey is not None:
                self.hotkey.stop()
        except Exception:
            pass
        try:
            if getattr(self, "scout_hotkey", None) is not None:
                self.scout_hotkey.stop()
        except Exception:
            pass
        try:
            if self.pill is not None:
                self.pill.destroy()
        except Exception:
            pass
        try:
            self.root.destroy()
        except Exception:
            pass


def self_test(out_path="tft_overlay_selftest.txt"):
    """패키징 점검용(창을 띄우지 않음): 번들된 tft_data.json을 실제로 읽고 결과를 파일에 남긴다."""
    try:
        data = load_data()
        tiers = data.get("META_TIERS", [])
        boards = sum(1 for t in tiers if isinstance(t.get("board"), list) and t.get("board") and t.get("posTip"))
        # 레벨별(6/7/8/9렙) 배치도 검증: 12덱 모두 4레벨 · 기물 수 == 레벨 숫자
        levels_ok = bool(tiers)
        level_count = 0
        for t in tiers:
            keys = tier_level_keys(t)
            if keys != ["6", "7", "8", "9"]:
                levels_ok = False
                break
            for k in keys:
                b = (t.get("levels") or {}).get(k, {}).get("board") or []
                if len(b) != int(k):
                    levels_ok = False
                level_count += 1
        # 초반템 데이터 검증: 재료 8종 · 완성 아이템 36종 · 36조합 모두 커버
        slam_comps = data.get("slam_components", [])
        slam_items = data.get("slam_items", [])
        covered = {slam_pair_key(it.get("a"), it.get("b")) for it in slam_items}
        slam_ok = (len(slam_comps) == 8 and len(slam_items) == 36 and len(covered) == 36)
        augments = data.get("AUGMENTS", [])
        aug_ok = isinstance(augments, list) and len(augments) >= 359
        # 초반추천 엔진 검증: 루시안2★+잭스1★ → 1명 부족 시너지 6개 · 재료 3개 조합템 3종 · AD/브루저 템 추천 덱
        starter_ok = False
        starter_summary = "FAIL"
        try:
            s_sel = [{"name": "루시안", "star": 2}, {"name": "잭스", "star": 1}]
            sr_none = starter_recommend(s_sel, {}, [], data, top_n=5)
            sr_slam = starter_recommend(s_sel, {"sword": 1, "bow": 1, "glove": 1}, [], data, top_n=5)
            sr_ad = starter_recommend(s_sel, {}, ["무한의 대검", "최후의 속삭임", "쇼진의 창"], data, top_n=5)
            sr_bru = starter_recommend(s_sel, {}, ["거인의 결의", "피바라기", "쇼진의 창"], data, top_n=5)
            # 중복 기물(잭스 1★ ×2)·중복 완성템(쇼진 ×2/×4) 검증
            s_jax1 = starter_recommend([{"name": "잭스", "star": 1}], {}, ["거인의 결의", "피바라기", "쇼진의 창"], data, top_n=50)
            s_jax2 = starter_recommend([{"name": "잭스", "star": 1, "qty": 2}], {}, ["거인의 결의", "피바라기", "쇼진의 창"], data, top_n=50)
            j1 = next(x for x in s_jax1["decks"] if "잭스 리롤" in x["name"])
            j2 = next(x for x in s_jax2["decks"] if "잭스 리롤" in x["name"])
            dup_traits = [t for t in s_jax2["traits"] if t["t"] in ("경호대", "EDM", "신속타격대")]
            s_dup_items = starter_recommend([{"name": "징크스", "star": 1}], {}, {"구인수의 격노검": 4}, data, top_n=50)
            s_sena2 = starter_recommend([{"name": "세나", "star": 1}], {}, ["쇼진의 창", "쇼진의 창"], data, top_n=50)
            dup_ok = bool(
                j2["total"] > j1["total"]
                and j2["dup_bonus"] == 2.5
                and len(j2["pairs"]) == 1 and j2["pairs"][0]["label"] == "페어 보유"
                and len(dup_traits) == 3 and all(t["cnt"] == 1 for t in dup_traits)
                and all(d["match_pct"] <= 100 for d in s_dup_items["decks"])
                and all(d["match_pct"] <= 100 for d in s_sena2["decks"])
                and s_sena2["picked"] == {"쇼진의 창": 2}
            )
            ad_names = [d["name"] for d in sr_ad["decks"]]
            bru_names = [d["name"] for d in sr_bru["decks"]]
            starter_ok = bool(
                len(sr_none["traits"]) == 6
                and all(t["status"] == "close" for t in sr_none["traits"])
                and len(sr_slam["slams"]) == 3
                and sr_slam["slams"][0]["holders"]
                and any("클래식 진" in n for n in ad_names)
                and any("재즈 징크스" in n for n in ad_names)
                and any("고풍 자야" in n for n in ad_names)
                and any("잭스 리롤" in n for n in bru_names)
                and dup_ok
            )
            starter_summary = "OK" if starter_ok else "FAIL ad=%s bru=%s dup=%s" % (ad_names, bru_names, dup_ok)
        except Exception as exc:
            starter_summary = "FAIL %r" % (exc,)
        # v1.0.6 해금 경고 · 스카우팅 엔진 검증
        unlock_ok = False
        unlock_summary = "FAIL"
        try:
            u_sera = unlock_info("세라핀", data)
            jax_comp = next((t for t in tiers if "잭스 리롤" in str(t.get("name", ""))), None)
            yuumi_comp = next((t for t in tiers if "전쟁기계 유미" in str(t.get("name", ""))), None)
            ua_j2 = unlock_alerts_for_comp(jax_comp, 2, data)
            ua_j3 = unlock_alerts_for_comp(jax_comp, 3, data)
            ua_y = unlock_alerts_for_comp(yuumi_comp, "auto", data)
            names2 = {u["name"]: u for u in ua_j2["unlocks"]}
            names_y = {u["name"]: u for u in ua_y["unlocks"]}
            sera_j3 = next((u for u in ua_j3["unlocks"] if u["name"] == "세라핀"), {})
            sm = scout_match(["잭스", "티버"], None, data, my_champs=["잭스"], my_deck_idx=5, limit=3)
            top_m = sm["matches"][0] if sm["matches"] else None
            ids = parse_riot_ids("Hide on bush#KR1\n상대2")
            lk = riot_links(ids["entries"][0], "kr") if ids["entries"] else {}
            unlock_ok = bool(
                len(UNLOCK_INFO) == 38 and u_sera and u_sera["deadline"] == "2-7 전"
                and "리롤 4회" in str(u_sera.get("alert", ""))
                and names2.get("세라핀", {}).get("level") == "critical"
                and names2.get("세라핀", {}).get("deadline") == "2-7 전"
                and names2.get("티버", {}).get("level") == "warn"
                and names_y.get("자크", {}).get("level") == "warn"
                and names_y.get("탈리야", {}).get("deadline") == "5-1 전"
                and sera_j3.get("overdue") is True
                and bool(top_m) and "잭스" in top_m["name"] and bool(top_m["overlap_warning"])
                and ids["count"] == 2 and ids["entries"][1]["tagLine"] == "KR1"
                and str(lk.get("opgg", "")).startswith("https://op.gg/tft/summoners/kr/Hide%20on%20bush-KR1")
            )
            unlock_summary = "OK" if unlock_ok else "FAIL"
        except Exception as exc:
            unlock_summary = "FAIL %r" % (exc,)
        metric_count = sum(1 for t in tiers
                           if isinstance(t.get("avg"), (int, float))
                           and isinstance(t.get("top4"), (int, float))
                           and isinstance(t.get("win"), (int, float)))
        metric_expected = sum(1 for t in tiers if isinstance(t.get("avg"), (int, float)))
        tg_count = sum(1 for t in tiers if t.get("tgUrl"))
        default_ok = bool(tiers) and all(str(t.get("defaultLevel", "")) in tier_level_keys(t) for t in tiers)
        summary = "OK path=%s champ_tips=%d meta_tiers=%d meta_tips=%d champions=%d tier_boards=%d tier_levels=%d/%s meta_metrics=%d/%d meta_default=%s tg_decks=%d slam_components=%d slam_items=%d augments=%d starter=%s unlock=%s" % (
            resource_path("tft_data.json"),
            len(data.get("CHAMP_TIPS", {})),
            len(tiers),
            len(data.get("META_TIPS", [])),
            len(data.get("CHAMPIONS", [])),
            boards,
            level_count,
            "OK" if levels_ok else "FAIL",
            metric_count,
            metric_expected,
            "OK" if default_ok else "FAIL",
            tg_count,
            len(slam_comps),
            len(slam_items),
            len(augments),
            starter_summary,
            unlock_summary,
        )
        code = 0
        if not tiers or boards != len(tiers):
            summary = "FAIL tier_boards=%d/%d" % (boards, len(tiers))
            code = 1
        elif not levels_ok:
            summary = "FAIL tier_levels=%d" % level_count
            code = 1
        elif metric_count != metric_expected or not default_ok:
            summary = "FAIL meta_metrics=%d/%d meta_default=%s" % (
                metric_count, metric_expected, "OK" if default_ok else "FAIL")
            code = 1
        elif tg_count != 43:
            summary = "FAIL tg_decks=%d (expected 43)" % tg_count
            code = 1
        elif not slam_ok:
            summary = "FAIL slam_components=%d slam_items=%d slam_covered=%d" % (
                len(slam_comps), len(slam_items), len(covered))
            code = 1
        elif not aug_ok:
            summary = "FAIL augments=%d (expected 359)" % len(augments)
            code = 1
        elif not starter_ok:
            summary = "FAIL starter=%s" % starter_summary
            code = 1
        elif not unlock_ok:
            summary = "FAIL unlock=%s" % unlock_summary
            code = 1
    except Exception as exc:
        summary = "FAIL %r" % (exc,)
        code = 1
    try:
        with open(out_path, "w", encoding="utf-8") as f:
            f.write(summary + "\n")
    except Exception:
        pass
    try:
        if sys.stdout is not None:
            sys.stdout.write(summary + "\n")
        if sys.stderr is not None:
            sys.stderr.write(summary + "\n")
    except Exception:
        pass
    return code


def enable_windows_dpi_awareness():
    """Windows 고DPI(125%/150%)에서 글자가 흐릿·뭉개지지 않도록 창 생성 전에 호출."""
    if sys.platform != "win32":
        return False
    try:
        import ctypes

        try:
            ctypes.windll.shcore.SetProcessDpiAwareness(1)  # PROCESS_SYSTEM_DPI_AWARE
            return True
        except Exception:
            pass
        try:
            ctypes.windll.user32.SetProcessDPIAware()
            return True
        except Exception:
            return False
    except Exception:
        return False


def main():
    if "--self-test" in sys.argv[1:]:
        args = sys.argv[1:]
        idx = args.index("--self-test")
        out_path = args[idx + 1] if idx + 1 < len(args) and not args[idx + 1].startswith("--") else "tft_overlay_selftest.txt"
        return self_test(out_path)

    data_path = resource_path("tft_data.json")
    try:
        data = load_data(data_path)
    except Exception as exc:
        try:
            from tkinter import messagebox

            r = tk.Tk()
            r.withdraw()
            messagebox.showerror(APP_NAME, "tft_data.json 파일을 읽을 수 없습니다.\n%s\n\n%s" % (data_path, exc))
            r.destroy()
        except Exception:
            sys.stderr.write("tft_data.json load failed: %s\n" % exc)
        return 1

    if sys.platform == "win32":
        enable_windows_dpi_awareness()

    root = tk.Tk()
    root.withdraw()
    app = OverlayApp(root, data, data_path)
    root.deiconify()
    try:
        root.attributes("-topmost", True)
        root.lift()
    except Exception:
        pass
    root.mainloop()
    return 0


if __name__ == "__main__":
    sys.exit(main())
