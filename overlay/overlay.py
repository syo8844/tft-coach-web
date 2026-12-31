#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
TFT Coach Overlay (무료 파이썬 투명 오버레이 · 19.2b)

- Python 3 표준 라이브러리(tkinter, urllib.request, ssl, json, threading, re)만 사용
- Riot 공식 로컬 Live Client Data API(https://127.0.0.1:2999/liveclientdata/allgamedata)를
  2초마다 읽어 게임 상태를 표시 (self-signed 인증서 무시, 읽기 전용, 외부 전송 없음)
  * TFT에서는 2999 API가 404/미지원인 경우가 많아, 실패 원인을 한 줄로 표시하고
    LeagueClientUx lockfile 기반 LCU(gameflow-phase/session) 보조 감지로 게임 진행 여부를 확인
- 4개 탭: 실시간/스미치 계산기 · 메타 19.2b(레벨별 6/7/8/9렙 배치도) · 슬램 계산기 · 삼신기/경고
- F8(전역 단축키, Windows) 또는 'F8 숨김' 버튼으로 표시/숨김
- 크기 조절: 헤더 2줄의 소/중/대 프리셋 · −/+ · Ctrl+휠 · 테두리/◢ 그립 드래그 · 마지막 크기·위치 기억
- 듀얼 모니터: 가상 화면 + 모니터별 작업 영역(rcWork) 기준 복원·클램프, 2대 이상이면 헤더에 'M1→2' 모니터 이동 버튼
- 자동 업데이트 확인: 실행 1.5초 뒤 GitHub 공개 releases/latest 1회 조회(읽기 전용) → 새 버전이면 ⬆ 업데이트 배너
- 데이터: 같은 폴더의 tft_data.json
"""
import base64
import json
import os
import re
import ssl
import sys
import threading
import time
import urllib.error
import urllib.request

import tkinter as tk
from tkinter import font as tkfont
from tkinter import ttk

APP_NAME = "TFT Coach Overlay"
APP_VERSION = "1.0.0"
PATCH = "19.2b"
LIVE_URL = "https://127.0.0.1:2999/liveclientdata/allgamedata"
POLL_INTERVAL = 2.0
UPDATE_API_URL = "https://api.github.com/repos/syo8844/tft-coach-web/releases/latest"
UPDATE_TIMEOUT = 5.0
UPDATE_CHECK_DELAY = 1.5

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
    """저장해 둔 창 크기·위치를 읽는다. 파일이 없거나 깨졌으면 조용히 {}."""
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
    """음수 좌표를 정확히 포맷: 420x660-420+40 ('+-420'이 되지 않게 %+d 사용)."""
    return "%dx%d%+d%+d" % (int(w), int(h), int(x), int(y))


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
    parts = [str(r.get(k, "") or "") for k in ("name", "desc", "style", "tier", "source")]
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
    return " · ".join(parts)


# ----------------------------------------------------------------------------
# Slam calculator helpers (2~6 재료 조합 ₙC₂ · 순열 ₙP₂)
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
    """GitHub releases/latest JSON -> 새 버전 정보 dict, 최신이면 None."""
    if not isinstance(release, dict):
        return None
    tag = str(release.get("tag_name") or "").strip()
    if not is_newer_version(tag, current):
        return None
    html_url = str(release.get("html_url") or "")
    exe_url = ""
    for a in release.get("assets") or []:
        if isinstance(a, dict) and str(a.get("name", "")).lower() == "tftcoachoverlay.exe":
            exe_url = str(a.get("browser_download_url") or "")
            break
    return {"tag": tag, "url": exe_url or html_url, "exe_url": exe_url, "html_url": html_url}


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


def lcu_lockfile_candidates():
    """LeagueClientUx lockfile 후보 경로 (Windows 대표 설치 경로 + 환경변수 override)."""
    out = []
    env = os.environ.get("TFT_COACH_LCU_LOCKFILE")
    if env:
        out.append(env)
    if sys.platform == "win32":
        for drive in "CDEFGH":
            for sub in (r"Riot Games\League of Legends\lockfile",
                        r"Program Files\Riot Games\League of Legends\lockfile",
                        r"Program Files (x86)\Riot Games\League of Legends\lockfile"):
                out.append("%s:\\%s" % (drive, sub))
    else:
        out.append("/Applications/League of Legends.app/Contents/LoL/lockfile")
    return out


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

    def __init__(self, lockfile_paths=None, interval=POLL_INTERVAL, timeout=1.2):
        super().__init__(daemon=True, name="lcu-poll")
        self.lockfile_paths = lockfile_paths
        self.interval = interval
        self.timeout = timeout
        self.ctx = ssl.create_default_context()
        self.ctx.check_hostname = False
        self.ctx.verify_mode = ssl.CERT_NONE
        self._lock = threading.Lock()
        self._state = {"connected": False}
        self._stop = threading.Event()

    def _candidates(self):
        if self.lockfile_paths is not None:
            return self.lockfile_paths
        return lcu_lockfile_candidates()

    def find_lockfile(self):
        for p in self._candidates():
            try:
                if p and os.path.isfile(p):
                    return p
            except Exception:
                continue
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
        path = self.find_lockfile()
        if path:
            info = None
            try:
                with open(path, "r", encoding="utf-8", errors="replace") as f:
                    info = parse_lockfile(f.read(512))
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
    """Windows 전용 전역 F8 핫키 (ctypes / user32만 사용). 실패해도 조용히 넘어간다."""

    HOTKEY_ID = 0xA11
    VK_F8 = 0x77
    MOD_NOREPEAT = 0x4000
    WM_HOTKEY = 0x0312
    WM_QUIT = 0x0012

    def __init__(self, callback=None):
        super().__init__(daemon=True, name="global-hotkey")
        self.callback = callback
        self._tid = 0
        self.active = False

    def run(self):
        try:
            import ctypes
            from ctypes import wintypes

            user32 = ctypes.windll.user32
            self._tid = int(ctypes.windll.kernel32.GetCurrentThreadId())
            if not user32.RegisterHotKey(None, self.HOTKEY_ID, self.MOD_NOREPEAT, self.VK_F8):
                return
            self.active = True
            msg = wintypes.MSG()
            while user32.GetMessageW(ctypes.byref(msg), None, 0, 0) > 0:
                if msg.message == self.WM_HOTKEY and int(msg.wParam) == self.HOTKEY_ID:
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

                    ctypes.windll.user32.UnregisterHotKey(None, self.HOTKEY_ID)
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

        # 업데이트 확인 상태
        self.update_checker = None
        self.update_info = None
        self.update_bar = None
        self.update_lbl = None
        self.btn_update = None
        self.lcu = None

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
                     "slam": self.tab_slam, "tips": self.tab_tips}
        self.show_tab("live")
        self._render_smeech()
        self._render_meta()
        self._render_slam()
        self._render_tips()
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
        self.virtual_bounds = get_virtual_screen_bounds((sw, sh))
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

        # ---- update banner (새 버전이 있을 때만 헤더 아래에 표시)
        self.update_bar = tk.Frame(outer, bg="#1e4269")
        self.update_lbl = tk.Label(self.update_bar, text="", bg="#1e4269", fg=CHIP_ON_FG,
                                   font=self.f_small, anchor="w", justify="left")
        self.update_lbl.pack(side="left", padx=(10, 6), pady=5)
        self.btn_update = FlatButton(self.update_bar, "⬆ 업데이트", self.open_update,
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
        for i, (key, label) in enumerate((("live", "실시간"), ("meta", "메타"), ("slam", "슬램"), ("tips", "삼신기"))):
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
        self.tab_slam = tk.Frame(self.body, bg=BG)
        self.tab_tips = tk.Frame(self.body, bg=BG)

        self._build_tab_live()
        self._build_tab_meta()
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

        self.meta_scroll = ScrollFrame(tab, bg=BG)
        self.meta_scroll.pack(fill="both", expand=True, padx=(10, 4), pady=(2, 0))
        m = self.meta_scroll.inner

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
        tk.Label(hrow, text="초반 슬램 계산기", bg=BG, fg=TEXT, font=self.f_h2).pack(side="left")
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
        tk.Label(sm, text="슬램 티어표 (36종)", bg=BG, fg=TEXT, font=self.f_bold,
                 anchor="w").pack(fill="x", padx=(0, 6))
        self.slam_tier_box = tk.Frame(sm, bg=BG)
        self.slam_tier_box.pack(fill="x", padx=(0, 6), pady=(4, 12))

    def _build_tab_tips(self):
        tab = self.tab_tips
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
        vb = getattr(self, "virtual_bounds", None) or (0, 0, self.screen_w, self.screen_h)
        vx, vy, vw, vh = vb
        x = max(int(vx) - self._w + 80, min(int(vx) + int(vw) - 80, x))
        y = max(int(vy), min(int(vy) + int(vh) - 60, y))
        self._x, self._y = x, y
        try:
            self.root.geometry("+%d%+d" % (x, y))
        except Exception:
            pass
        self._sync_monitor_button()
        self._schedule_save()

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
            vb = get_virtual_screen_bounds((sw, sh))
        except Exception:
            return self._monitors()
        if new_ms:
            self.monitors = new_ms
            self.virtual_bounds = vb
        return self._monitors()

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
        data = {"version": 1, "width": self._w, "height": self._h, "x": self._x, "y": self._y}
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
        try:
            self.update_lbl.configure(text="새 버전 %s 있음" % tag, fg=CHIP_ON_FG)
            self.btn_update.set_style(bg=ACCENT, fg="#08111d", hover="#6ab3ff", text="⬆ 업데이트")
            if self.update_bar is not None and not self.update_bar.winfo_ismapped():
                self.update_bar.pack(fill="x", before=self.tabbar)
        except Exception:
            pass
        return True

    def open_update(self):
        """⬆ 업데이트 클릭: 브라우저에서 새 EXE 다운로드 URL(없으면 릴리스 페이지)을 연다."""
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
                self.update_lbl.configure(text="다운로드를 열었어요. 창을 닫고 새 EXE를 실행하세요.", fg=CHIP_ON_FG)
            else:
                self.update_lbl.configure(text="브라우저를 열지 못했어요: %s" % url, fg=BAD)
            self.btn_update.set_style(text="⬆ 다시 열기")
        except Exception:
            pass
        return opened

    def dismiss_update_banner(self):
        self.update_info = None
        try:
            if self.update_bar is not None:
                self.update_bar.pack_forget()
        except Exception:
            pass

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
                         ("slam", self.tab_slam), ("tips", self.tab_tips)):
            if k == key:
                frame.pack(fill="both", expand=True)
            else:
                frame.pack_forget()
        for k, btn in self.tab_btns.items():
            btn.set_active(k == key)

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
            self._check_update_result()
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
        if lcu_connected:
            lcu_key = ("on", lcu.get("phase"), lcu.get("queue_id"), lcu.get("queue_name"), lcu.get("is_tft"))
        else:
            lcu_key = ("off", lcu.get("lcu_error") or "")
        if connected:
            key = ("on", demo, int(snap.get("game_time", 0)) // 1, snap.get("level"), snap.get("gold"),
                   snap.get("champion"), snap.get("game_mode"), lcu_key)
        else:
            key = ("off", snap.get("error_code", ""), snap.get("error_text", ""), lcu_key)
        if key == self._last_live_key:
            return
        self._last_live_key = key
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
            try:
                self.live_sub.configure(
                    text="Riot Live Client Data (127.0.0.1:2999) 연결됨 · 2초마다 자동 갱신 · 읽기 전용")
            except Exception:
                pass
        elif lcu_connected:
            self._render_lcu_state(lcu, snap)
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
        rows = [r for r in all_rows
                if (self.meta_filter == "ALL" or r.get("tier") == self.meta_filter)
                and meta_matches(r, q)]
        if rows:
            tk.Label(self.tier_box, text="%d덱 표시 · 전체 %d덱" % (len(rows), len(all_rows)),
                     bg=BG, fg=DIM, font=self.f_tiny, anchor="w").pack(fill="x", pady=(0, 2))
        for i, r in enumerate(rows):
            self._tier_card(self.tier_box, r, i)
        if not rows:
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
        if not state["built"]:
            self._build_tier_panel(panel, state["r"], state)
            state["built"] = True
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

    # ------------------------------------------------------------------ close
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
        # 슬램 데이터 검증: 재료 8종 · 완성 아이템 36종 · 36조합 모두 커버
        slam_comps = data.get("slam_components", [])
        slam_items = data.get("slam_items", [])
        covered = {slam_pair_key(it.get("a"), it.get("b")) for it in slam_items}
        slam_ok = (len(slam_comps) == 8 and len(slam_items) == 36 and len(covered) == 36)
        metric_count = sum(1 for t in tiers
                           if isinstance(t.get("avg"), (int, float))
                           and isinstance(t.get("top4"), (int, float))
                           and isinstance(t.get("win"), (int, float)))
        default_ok = bool(tiers) and all(str(t.get("defaultLevel", "")) in tier_level_keys(t) for t in tiers)
        summary = "OK path=%s champ_tips=%d meta_tiers=%d meta_tips=%d champions=%d tier_boards=%d tier_levels=%d/%s meta_metrics=%d/%d meta_default=%s slam_components=%d slam_items=%d" % (
            resource_path("tft_data.json"),
            len(data.get("CHAMP_TIPS", {})),
            len(tiers),
            len(data.get("META_TIPS", [])),
            len(data.get("CHAMPIONS", [])),
            boards,
            level_count,
            "OK" if levels_ok else "FAIL",
            metric_count,
            len(tiers),
            "OK" if default_ok else "FAIL",
            len(slam_comps),
            len(slam_items),
        )
        code = 0
        if not tiers or boards != len(tiers):
            summary = "FAIL tier_boards=%d/%d" % (boards, len(tiers))
            code = 1
        elif not levels_ok:
            summary = "FAIL tier_levels=%d" % level_count
            code = 1
        elif metric_count != len(tiers) or not default_ok:
            summary = "FAIL meta_metrics=%d/%d meta_default=%s" % (
                metric_count, len(tiers), "OK" if default_ok else "FAIL")
            code = 1
        elif not slam_ok:
            summary = "FAIL slam_components=%d slam_items=%d slam_covered=%d" % (
                len(slam_comps), len(slam_items), len(covered))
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
