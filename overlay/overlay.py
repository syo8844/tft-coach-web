#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
TFT Coach Overlay (무료 파이썬 투명 오버레이 · 19.2b)

- Python 3 표준 라이브러리(tkinter, urllib.request, ssl, json, threading, re)만 사용
- Riot 공식 로컬 Live Client Data API(https://127.0.0.1:2999/liveclientdata/allgamedata)를
  2초마다 읽어 게임 상태를 표시 (self-signed 인증서 무시, 읽기 전용, 외부 전송 없음)
- 3개 탭: 실시간/스미치 계산기 · 메타 19.2b · 삼신기/경고
- F8(전역 단축키, Windows) 또는 '숨김' 버튼으로 표시/숨김
- 데이터: 같은 폴더의 tft_data.json
"""
import json
import os
import re
import ssl
import sys
import threading
import time
import urllib.request

import tkinter as tk
from tkinter import font as tkfont
from tkinter import ttk

APP_NAME = "TFT Coach Overlay"
PATCH = "19.2b"
LIVE_URL = "https://127.0.0.1:2999/liveclientdata/allgamedata"
POLL_INTERVAL = 2.0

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
        except Exception:
            snap = {"connected": False}
        with self._lock:
            self._state = snap

    def snapshot(self):
        with self._lock:
            return dict(self._state)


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
        self.open_tier_key = None
        self.tier_card_states = []
        self.tip_query = ""
        self.smeech_query = ""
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

        self._setup_fonts()
        self._setup_window()
        self._setup_styles()
        self._build()
        self._bind_events()

        self.live = LiveClient()
        self.live.start()
        self._setup_hotkey()

        self.tabs = {"live": self.tab_live, "meta": self.tab_meta, "tips": self.tab_tips}
        self.show_tab("live")
        self._render_smeech()
        self._render_meta()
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
        w = min(int(432 * self.scale), int(sw * 0.9))
        h = min(int(720 * self.scale), int(sh * 0.88))
        x = max(0, sw - w - int(24 * self.scale))
        y = max(0, int(60 * self.scale))
        self.min_w = int(360 * self.scale)
        self.min_h = int(460 * self.scale)
        r.geometry("%dx%d+%d+%d" % (w, h, x, y))
        r.protocol("WM_DELETE_WINDOW", self.close)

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

        # ---- header
        header = tk.Frame(outer, bg=PANEL, height=42)
        header.pack(fill="x")
        header.pack_propagate(False)
        self.header = header

        self.btn_close = FlatButton(header, "✕", self.close, bg=PANEL, fg=MUTED,
                                    hover="#3b2424", padx=10, pady=5, font=self.f_bold)
        self.btn_close.pack(side="right", padx=(0, 6))
        self.btn_hide = FlatButton(header, "숨김 F8", self.hide, bg=CARD2, fg=TEXT,
                                   hover=CARD_HOVER, padx=9, pady=4, font=self.f_small)
        self.btn_hide.pack(side="right", padx=(0, 6))
        self.alpha_lbl = tk.Label(header, text="%d%%" % int(round(self.alpha * 100)), bg=PANEL,
                                  fg=MUTED, font=self.f_small, width=4)
        self.alpha_lbl.pack(side="right", padx=(2, 2))
        self.alpha_slider = AlphaSlider(header, value=self.alpha, on_change=self._on_alpha, bg=PANEL)
        self.alpha_slider.pack(side="right", padx=(4, 2))

        dot = tk.Canvas(header, width=10, height=10, bg=PANEL, highlightthickness=0)
        dot.create_oval(1, 1, 9, 9, fill=ACCENT, outline="")
        dot.pack(side="left", padx=(12, 6))
        self.title_lbl = tk.Label(header, text="TFT Coach · %s" % PATCH, bg=PANEL, fg=TEXT, font=self.f_title)
        self.title_lbl.pack(side="left")
        for w in (header, dot, self.title_lbl):
            w.bind("<Button-1>", self._drag_start)
            w.bind("<B1-Motion>", self._drag_move)

        # ---- tab bar
        tabbar = tk.Frame(outer, bg=BG)
        tabbar.pack(fill="x")
        self.tab_btns = {}
        for i, (key, label) in enumerate((("live", "실시간 · 스미치"), ("meta", "메타 %s" % PATCH), ("tips", "삼신기 · 경고"))):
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
        self.tab_tips = tk.Frame(self.body, bg=BG)

        self._build_tab_live()
        self._build_tab_meta()
        self._build_tab_tips()

        # resize grip (bottom-right corner)
        self.grip = tk.Label(outer, text="◢", bg=BG, fg=DIM, font=self.f_small, cursor="size_nw_se")
        self.grip.place(relx=1.0, rely=1.0, x=-3, y=-3, anchor="se")
        self.grip.bind("<Button-1>", self._resize_start)
        self.grip.bind("<B1-Motion>", self._resize_move)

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
        self.live_sub = tk.Label(card, text="Riot Live Client Data (127.0.0.1:2999) · 2초마다 자동 감지 · 읽기 전용",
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
        frow = tk.Frame(tab, bg=BG)
        frow.pack(fill="x", padx=10, pady=(10, 4))
        self.meta_btns = {}
        for i, (val, label) in enumerate((("ALL", "전체"), ("OP", "OP"), ("S", "S"), ("A", "A"), ("X", "함정"))):
            b = FlatButton(frow, label, lambda v=val: self.set_meta_filter(v), bg=CARD, fg=MUTED,
                           hover=CARD2, padx=6, pady=5, font=self.f_small)
            b.grid(row=0, column=i, sticky="ew", padx=(0 if i == 0 else 5, 0))
            frow.grid_columnconfigure(i, weight=1, uniform="metaf")
            self.meta_btns[val] = b

        self.meta_scroll = ScrollFrame(tab, bg=BG)
        self.meta_scroll.pack(fill="both", expand=True, padx=(10, 4), pady=(2, 0))
        m = self.meta_scroll.inner

        src = tk.Label(m, text="19.2b 메타 티어 · 12/31 정동글 × 고헬클 × 실력과운", bg=BG, fg=DIM,
                       font=self.f_small, anchor="w")
        src.pack(fill="x", padx=(0, 6), pady=(4, 4))
        self.tier_box = tk.Frame(m, bg=BG)
        self.tier_box.pack(fill="x", padx=(0, 6))

        tk.Frame(m, bg=BORDER, height=1).pack(fill="x", padx=(0, 6), pady=(10, 8))
        tk.Label(m, text="핵심 꿀팁 (그브 · 그웬 · 루시안 · 유미 · 스미치 · 이즈)", bg=BG, fg=TEXT,
                 font=self.f_bold, anchor="w").pack(fill="x", padx=(0, 6))
        self.mtips_box = tk.Frame(m, bg=BG)
        self.mtips_box.pack(fill="x", padx=(0, 6), pady=(4, 12))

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
        r.bind("<Configure>", self._on_root_configure)

    def _on_root_configure(self, e):
        if e.widget is not self.root:
            return
        try:
            self.footer.configure(wraplength=max(200, e.width - 34))
        except Exception:
            pass

    def _on_f8(self, _e=None):
        self.toggle_hide()

    def _on_mousewheel(self, e):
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

    def _drag_start(self, e):
        self._drag = (e.x_root - self.root.winfo_x(), e.y_root - self.root.winfo_y())

    def _drag_move(self, e):
        if not self._drag:
            return
        x = e.x_root - self._drag[0]
        y = e.y_root - self._drag[1]
        self.root.geometry("+%d+%d" % (x, y))

    def _resize_start(self, e):
        self._resize = (e.x_root, e.y_root, self.root.winfo_width(), self.root.winfo_height())

    def _resize_move(self, e):
        if not self._resize:
            return
        x0, y0, w0, h0 = self._resize
        w = max(self.min_w, w0 + (e.x_root - x0))
        h = max(self.min_h, h0 + (e.y_root - y0))
        self.root.geometry("%dx%d+%d+%d" % (w, h, self.root.winfo_x(), self.root.winfo_y()))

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
        for k, frame in (("live", self.tab_live), ("meta", self.tab_meta), ("tips", self.tab_tips)):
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

    def _snapshot(self):
        if self.demo:
            elapsed = time.time() - self.demo_start
            return {"connected": True, "demo": True, "game_time": 754 + elapsed, "level": 7,
                    "gold": 46, "champion": "루시안", "game_mode": "TFT"}
        return self.live.snapshot()

    def _tick(self):
        try:
            if self._hotkey_event.is_set():
                self._hotkey_event.clear()
                self.toggle_hide()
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
        if connected:
            key = ("on", demo, int(snap.get("game_time", 0)) // 1, snap.get("level"), snap.get("gold"),
                   snap.get("champion"), snap.get("game_mode"))
        else:
            key = ("off",)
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
            self.live_detail.configure(text=" · ".join(parts), fg=ACCENT if not demo else GOLD)
        else:
            self.live_dot.itemconfigure(self.live_dot_id, fill=DIM, outline="")
            self.live_title.configure(text="게임 대기 중", fg=TEXT)
            self.live_badge.configure(text="대기", bg=CARD2, fg=MUTED)
            self.live_detail.configure(text="TFT가 진행 중이면 자동으로 연결됩니다. (실패 시 2초마다 조용히 재시도)",
                                       fg=MUTED)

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

    def _render_meta(self):
        d = self.data
        for k, b in self.meta_btns.items():
            if k == self.meta_filter:
                b.set_style(bg=ACCENT, fg="#08111d", hover="#6ab3ff")
            else:
                b.set_style(bg=CARD, fg=MUTED, hover=CARD2)

        self._clear(self.tier_box)
        self.tier_card_states = []
        rows = [r for r in d.get("META_TIERS", [])
                if self.meta_filter == "ALL" or r.get("tier") == self.meta_filter]
        for i, r in enumerate(rows):
            self._tier_card(self.tier_box, r, i)
        if not rows:
            tk.Label(self.tier_box, text="해당 티어 항목이 없습니다.", bg=BG, fg=MUTED,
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
        badge = tk.Label(right, text="함정" if tier == "X" else tier, bg=b_bg, fg=b_fg,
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

        panel = tk.Frame(wrap, bg=CARD, highlightthickness=1, highlightbackground=BORDER)
        state = {"wrap": wrap, "panel": panel, "r": r, "cue": cue, "built": False}
        self.tier_card_states.append(state)
        for w in (card, box, name, desc, badge, right, cue):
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
            self._build_tier_panel(panel, state["r"])
            state["built"] = True
        panel.pack(fill="x")
        state["cue"].configure(text="배치도 ▴")

    def _build_tier_panel(self, panel, r):
        board = r.get("board") or []
        body = tk.Frame(panel, bg=CARD)
        body.pack(fill="x", padx=10, pady=8)
        head = tk.Frame(body, bg=CARD)
        head.pack(fill="x", pady=(0, 4))
        tk.Label(head, text="4×7 배치도", bg=CARD, fg=TEXT, font=self.f_bold).pack(side="left")
        tk.Label(head, text="위가 1열 · 상대 진영", bg=CARD, fg=DIM, font=self.f_tiny).pack(side="right")
        if board:
            canvas = tk.Canvas(body, bg=CARD, height=150, highlightthickness=0, bd=0)
            canvas.pack(fill="x")
            self._draw_tier_board(canvas, r)
            canvas.bind("<Configure>", lambda e, c=canvas, rr=r: self._draw_tier_board(c, rr))
            lg = tk.Frame(body, bg=CARD)
            lg.pack(fill="x", pady=(6, 0))
            for label, col in (("탱커", "#60A5FA"), ("메인캐리", "#F87171"),
                               ("서브딜", "#C4B5FD"), ("서포터", "#2DD4BF"), ("비움", "#FBBF24")):
                tk.Label(lg, text="● " + label, bg=CARD, fg=col, font=self.f_tiny).pack(side="left", padx=(0, 7))
        tip_text = r.get("posTip")
        if tip_text:
            tip = tk.Label(body, text="배치 핵심 · " + tip_text, bg=CARD2, fg="#cfd6e2", font=self.f_small,
                           anchor="w", justify="left", padx=8, pady=6)
            tip.pack(fill="x", pady=(6, 0))
            self._wrap_pair(tip, body, 22)

    def _draw_tier_board(self, canvas, r):
        try:
            w = canvas.winfo_width()
        except Exception:
            w = 0
        if w <= 1:
            w = 360
        cw = (w - 2) / 7.5
        ch = cw / 1.2
        gap = 2.0
        height = 4 * ch + 4
        try:
            canvas.configure(height=int(height))
            canvas.delete("all")
        except Exception:
            return
        fills = {"tank": "#1D4ED8", "carry": "#B91C1C", "sub": "#7C3AED", "sup": "#0F766E"}
        unit_at = {}
        for u in (r.get("board") or []):
            unit_at[(u.get("r"), u.get("c"))] = u
        empty_at = set()
        for pair in (r.get("empty") or []):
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
                    fs = 7 if n >= 4 else (8 if n == 3 else 9)
                    canvas.create_text((x0 + x1) / 2, (y0 + y1) / 2, text=text, fill=tcol,
                                       font=(self.family, fs, "bold"))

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
            self.live.stop()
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
        summary = "OK path=%s champ_tips=%d meta_tiers=%d meta_tips=%d champions=%d tier_boards=%d" % (
            resource_path("tft_data.json"),
            len(data.get("CHAMP_TIPS", {})),
            len(tiers),
            len(data.get("META_TIPS", [])),
            len(data.get("CHAMPIONS", [])),
            boards,
        )
        code = 0
        if not tiers or boards != len(tiers):
            summary = "FAIL tier_boards=%d/%d" % (boards, len(tiers))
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
        try:
            import ctypes

            try:
                ctypes.windll.shcore.SetProcessDpiAwareness(1)
            except Exception:
                ctypes.windll.user32.SetProcessDPIAware()
        except Exception:
            pass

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
