/* TFT 코치 · 초반 기물 + 템 → 시너지·덱 추천기 (웹·미니앱 공용 · overlay/overlay.py 와 동일 규칙)
 * 데이터: window.TFT_META_API (meta.js 50덱·TRAIT_MIN·CHAMP_TIPS) · window.TFT_SLAM_API (slam.js 8재료·36완성템)
 *         window.TFT_DATA.champions (data.js) 또는 window.initialData.champions (미니앱 api/load)
 */
(function () {
  "use strict";
  if (window.__TFT_STARTER_READY__) return;
  window.__TFT_STARTER_READY__ = true;

  // ---------------------------------------------------------------- static maps
  // 배치도에 줄여 쓴 이름 → 챔피언 도감 정식 이름
  var BOARD_ALIAS = {
    "그브": "그레이브즈", "미포": "미스 포츈", "문도": "문도 박사",
    "트페": "트위스티드 페이트", "트리": "트리스타나", "아칼리": "아칼리 (K/DA)"
  };
  // 팁/도감의 줄임말 → 완성 아이템 정식 이름
  var ITEM_ALIAS = {
    "크라켄": "크라켄의 분노", "거결": "거인의 결의", "쇼진": "쇼진의 창", "피바": "피바라기",
    "무대": "무한의 대검", "라위": "최후의 속삭임", "정손": "정의의 손길", "블루": "푸른 파수꾼",
    "밤끝": "밤의 끝자락", "모렐로": "모렐로노미콘", "공허": "공허의 지팡이", "철퇴": "타격대의 철퇴",
    "스테락": "스테락의 도전", "굳심": "굳건한 심장", "수맹": "수호자의 맹세", "여명": "은빛 여명",
    "도리깨": "스트라이커의 도리깨", "가고일": "가고일 돌갑옷", "내셔": "내셔의 이빨",
    "구인수": "구인수의 격노검", "덤불": "덤불 조끼"
  };
  // 36종 조합표 밖의 상징·유물 등 (선택만 가능 · 조합 재료 없음)
  var SPECIAL_ITEMS = ["학살자 상징", "스타 제조기 상징", "경호대 상징", "신속타격대 상징", "은빛 여명"];
  // 빠른 선택 칩 (자주 쓰는 핵심 완성템 12종)
  var QUICK_ITEMS = [
    "무한의 대검", "최후의 속삭임", "구인수의 격노검", "크라켄의 분노", "쇼진의 창", "거인의 결의",
    "피바라기", "학살자 상징", "정령의 형상", "크라운가드", "워모그의 갑옷", "굳건한 심장"
  ];
  // 덱 점수 보정 (40점 만점 아님 · 합산 점수): OP.GG 티어 + tftguides 티어
  var TIER_SCORE = { OP: 6.0, S: 4.5, A: 3.0, B: 1.5, C: -4.5, X: -6.0 };
  var TIER_ORDER = { OP: 0, S: 1, A: 2, B: 3, C: 4, X: 5 };
  var TIER_LABEL = { OP: "OP", S: "S", A: "A", B: "B", C: "C", X: "주의" };
  var ROLE_KO = { carry: "메인캐리", tank: "탱커", sub: "서브", sup: "서포터" };
  var MAX_CHAMPS = 5;
  var MAX_COPIES = 9;      // 같은 기물 최대 장수 (5명 제한과 별개 — 페어가 다른 기물 자리를 막지 않는다)
  var MAX_ITEM_QTY = 4;    // 완성템 한 종당 최대 장수 (기본 재료와 같은 0~4)
  var MAX_COMPS = 4;
  // 리롤 덱 한정 중복(페어·성급) 가산표 — 역할별 {star: 성급 1단계당, pair: 페어 기본, step: 3장째부터 장당, cap: 페어 최대}
  var REROLL_BONUS = {
    carry: { star: 1.2, pair: 2.5, step: 0.5, cap: 4.0 },
    tank:  { star: 0.6, pair: 1.5, step: 0.3, cap: 2.4 },
    sub:   { star: 0.3, pair: 0.8, step: 0.2, cap: 1.4 }
  };
  // 역할 적합도 판정용 아이템 계열
  var AD_ITEMS = {
    "무한의 대검": 1, "최후의 속삭임": 1, "거인 학살자": 1, "죽음의 검": 1, "쇼진의 창": 1, "피바라기": 1,
    "스테락의 도전": 1, "밤의 끝자락": 1, "크라켄의 분노": 1, "구인수의 격노검": 1, "타격대의 철퇴": 1,
    "마법공학 총검": 1, "학살자 상징": 1, "은빛 여명": 1, "황금 징수기": 1, "거대한 히드라": 1,
    "도박꾼의 칼날": 1, "스트라이커의 도리깨": 1
  };
  var AP_ITEMS = {
    "라바돈의 죽음모자": 1, "대천사의 지팡이": 1, "공허의 지팡이": 1, "모렐로노미콘": 1, "보석 건틀릿": 1,
    "내셔의 이빨": 1, "이온 충격기": 1, "붉은 덩굴정령": 1, "크라운가드": 1, "스타 제조기 상징": 1,
    "새벽의 핵": 1, "구인수의 격노검": 1
  };
  var TANK_ITEMS = {
    "가고일 돌갑옷": 1, "워모그의 갑옷": 1, "정령의 형상": 1, "수호자의 맹세": 1, "굳건한 심장": 1,
    "저녁갑주": 1, "덤불 조끼": 1, "적응형 투구": 1, "태양불꽃 망토": 1, "용의 발톱": 1, "용의 발톱": 1,
    "크라운가드": 1, "수은": 1, "구원": 1, "경호대 상징": 1, "신속타격대 상징": 1
  };

  // 한국어 · 초성 · 두벌식 영타 검색 (app.js / meta.js 와 같은 규칙)
  var CHO = ["ㄱ","ㄲ","ㄴ","ㄷ","ㄸ","ㄹ","ㅁ","ㅂ","ㅃ","ㅅ","ㅆ","ㅇ","ㅈ","ㅉ","ㅊ","ㅋ","ㅌ","ㅍ","ㅎ"];
  var JUNG = ["ㅏ","ㅐ","ㅑ","ㅒ","ㅓ","ㅔ","ㅕ","ㅖ","ㅗ","ㅘ","ㅙ","ㅚ","ㅛ","ㅜ","ㅝ","ㅞ","ㅟ","ㅠ","ㅡ","ㅢ","ㅣ"];
  var JONG = ["","ㄱ","ㄲ","ㄳ","ㄴ","ㄵ","ㄶ","ㄷ","ㄹ","ㄺ","ㄻ","ㄼ","ㄽ","ㄾ","ㄿ","ㅀ","ㅁ","ㅂ","ㅄ","ㅅ","ㅆ","ㅇ","ㅈ","ㅊ","ㅋ","ㅌ","ㅍ","ㅎ"];
  var ENG_MAP = {
    q:"ㅂ",w:"ㅈ",e:"ㄷ",r:"ㄱ",t:"ㅅ",y:"ㅛ",u:"ㅕ",i:"ㅑ",o:"ㅐ",p:"ㅔ",
    a:"ㅁ",s:"ㄴ",d:"ㅇ",f:"ㄹ",g:"ㅎ",h:"ㅗ",j:"ㅓ",k:"ㅏ",l:"ㅣ",
    z:"ㅋ",x:"ㅌ",c:"ㅊ",v:"ㅍ",b:"ㅠ",n:"ㅜ",m:"ㅡ"
  };
  var COMP_JUNG = { "ㅗㅏ":"ㅘ","ㅗㅐ":"ㅙ","ㅗㅣ":"ㅚ","ㅜㅓ":"ㅝ","ㅜㅔ":"ㅞ","ㅜㅣ":"ㅟ","ㅡㅣ":"ㅢ" };
  var COMP_JONG = { "ㄱㅅ":"ㄳ","ㄴㅈ":"ㄵ","ㄴㅎ":"ㄶ","ㄹㄱ":"ㄺ","ㄹㅁ":"ㄻ","ㄹㅂ":"ㄼ","ㄹㅅ":"ㄽ","ㄹㅌ":"ㄾ","ㄹㅍ":"ㄿ","ㄹㅎ":"ㅀ","ㅂㅅ":"ㅄ" };
  function isJamoV(c) { return JUNG.indexOf(c) >= 0; }
  function isJamoC(c) { return CHO.indexOf(c) >= 0 || JONG.indexOf(c) >= 0; }

  function engToKo(raw) {
    if (!/[a-zA-Z]/.test(raw)) return "";
    var arr = [], i;
    for (i = 0; i < raw.length; i++) arr.push(ENG_MAP[raw[i]] || raw[i]);
    var out = "", p = 0;
    while (p < arr.length) {
      var c = arr[p];
      if (!isJamoC(c) || !isJamoV(arr[p + 1])) { out += c; p++; continue; }
      var choIdx = CHO.indexOf(c);
      if (choIdx < 0) { out += c; p++; continue; }
      var v = arr[p + 1]; p += 2;
      if (p < arr.length && isJamoV(arr[p]) && COMP_JUNG[v + arr[p]]) { v = COMP_JUNG[v + arr[p]]; p++; }
      var jungIdx = JUNG.indexOf(v), jongIdx = 0;
      if (p < arr.length && isJamoC(arr[p])) {
        var nextIsV = p + 1 < arr.length && isJamoV(arr[p + 1]);
        if (!nextIsV) {
          var j = arr[p];
          if (p + 1 < arr.length && isJamoC(arr[p + 1]) && !(p + 2 < arr.length && isJamoV(arr[p + 2])) && COMP_JONG[j + arr[p + 1]]) {
            var cand = COMP_JONG[j + arr[p + 1]];
            if (JONG.indexOf(cand) >= 0) { j = cand; p += 2; } else { p++; }
          } else { p++; }
          var ji = JONG.indexOf(j);
          if (ji > 0) jongIdx = ji;
        }
      }
      out += String.fromCharCode(0xAC00 + choIdx * 588 + jungIdx * 28 + jongIdx);
    }
    return out;
  }
  function getChoseong(str) {
    var out = "";
    for (var i = 0; i < str.length; i++) {
      var code = str.charCodeAt(i) - 0xAC00;
      if (code >= 0 && code < 11172) out += CHO[Math.floor(code / 588)];
      else out += str[i];
    }
    return out;
  }
  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }
  function splitTraits(text) {
    if (!text) return [];
    return String(text).split(/[·,/]/).map(function (t) { return t.trim(); }).filter(Boolean);
  }

  // ---------------------------------------------------------------- context (data)
  var CACHE = null;
  function buildCtx() {
    var metaApi = window.TFT_META_API || {};
    var slamApi = window.TFT_SLAM_API || {};
    var tftData = window.TFT_DATA || {};
    var init = window.initialData || {};
    var champs = (tftData.champions && tftData.champions.length ? tftData.champions : null)
      || (init.champions && init.champions.length ? init.champions : null)
      || (init.champion_guide && init.champion_guide.length ? init.champion_guide : null)
      || (window.TFT_CHAMPIONS || []);
    var comps = metaApi.tiers || [];
    var traitMin = metaApi.traitMin || {};
    var uniqueTraits = {};
    var ut = metaApi.uniqueTraits || [];
    for (var i = 0; i < ut.length; i++) uniqueTraits[ut[i]] = 1;
    var tips = metaApi.champTips || window.CHAMP_TIPS || {};
    var components = slamApi.components || [];
    var slamItems = slamApi.items || [];
    var byName = {};
    for (i = 0; i < champs.length; i++) byName[champs[i].name] = champs[i];
    var recipes = {};
    var itemNames = {};
    for (i = 0; i < slamItems.length; i++) {
      recipes[slamItems[i].name] = [slamItems[i].a, slamItems[i].b];
      itemNames[slamItems[i].name] = 1;
    }
    for (i = 0; i < SPECIAL_ITEMS.length; i++) itemNames[SPECIAL_ITEMS[i]] = 1;
    // 완성템 목록: 36종(티어순 S→A→B→C · top4순) + 특수 상징/유물
    var tierIdx = { S: 0, A: 1, B: 2, C: 3 };
    var allItems = slamItems.slice().sort(function (a, b) {
      var d = (tierIdx[a.tier] == null ? 9 : tierIdx[a.tier]) - (tierIdx[b.tier] == null ? 9 : tierIdx[b.tier]);
      if (d) return d;
      return (Number(b.top4) || 0) - (Number(a.top4) || 0);
    }).map(function (it) { return it.name; });
    for (i = 0; i < SPECIAL_ITEMS.length; i++) if (allItems.indexOf(SPECIAL_ITEMS[i]) < 0) allItems.push(SPECIAL_ITEMS[i]);

    // 덱별 프로필(핵심 아이템: 캐리 1.0 · 탱커 0.55 · 서브/서포터 0.3, 팁 BiS ×0.9)
    // demands = 덱 기물 중 한 기물이 그 완성템을 최대 몇 장 원하는지 (예: 세나 '쇼진+쇼진' → 2~3장)
    var profiles = [], demands = [];
    for (var ci = 0; ci < comps.length; ci++) {
      profiles.push(buildProfile(comps[ci], byName, tips, itemNames, recipes));
      demands.push(buildDemand(comps[ci], byName, tips, itemNames));
    }

    CACHE = {
      champs: champs, byName: byName, comps: comps, traitMin: traitMin, uniqueTraits: uniqueTraits,
      tips: tips, components: components, slamItems: slamItems, recipes: recipes, itemNames: itemNames,
      allItems: allItems, profiles: profiles, demands: demands
    };
    return CACHE;
  }
  function ctx() {
    if (!CACHE || !CACHE.champs.length || !CACHE.comps.length) return buildCtx();
    return CACHE;
  }
  function boardChamps(comp) {
    var b = comp.board || [], out = [];
    for (var i = 0; i < b.length; i++) {
      var n = BOARD_ALIAS[b[i].name] || b[i].name;
      out.push({ name: n, role: b[i].role || "sub" });
    }
    return out;
  }
  function buildProfile(comp, byName, tips, itemNames, recipes) {
    var prof = {};
    var bc = boardChamps(comp);
    for (var i = 0; i < bc.length; i++) {
      var c = byName[bc[i].name];
      if (!c) continue;
      var role = bc[i].role;
      var rw = role === "carry" ? 1.0 : (role === "tank" ? 0.55 : 0.3);
      var items = c.items || [];
      for (var k = 0; k < items.length; k++) {
        var it = ITEM_ALIAS[items[k]] || items[k];
        if (itemNames[it]) prof[it] = Math.max(prof[it] || 0, rw);
      }
      var tip = tips[bc[i].name];
      var bis = tip && tip.bis ? String(tip.bis) : "";
      if (bis) {
        var toks = bis.split(/[·+\/(),> \t]+/);
        for (k = 0; k < toks.length; k++) {
          var tok = toks[k].trim();
          if (!tok) continue;
          tok = ITEM_ALIAS[tok] || tok;
          if (itemNames[tok]) prof[tok] = Math.max(prof[tok] || 0, rw * 0.9);
        }
      }
    }
    return prof;
  }
  // 덱이 그 완성템을 몇 장까지 원하는지 (기물 1명 기준 최대 요구 장수 · items 목록과 bis 문구의 반복 횟수)
  function buildDemand(comp, byName, tips, itemNames) {
    var dem = {};
    var bc = boardChamps(comp);
    for (var i = 0; i < bc.length; i++) {
      var c = byName[bc[i].name];
      if (!c) continue;
      var counts = {}, bcnt = {}, it, k;
      var items = c.items || [];
      for (k = 0; k < items.length; k++) {
        it = ITEM_ALIAS[items[k]] || items[k];
        if (itemNames[it]) counts[it] = (counts[it] || 0) + 1;
      }
      var tip = tips[bc[i].name];
      var bis = tip && tip.bis ? String(tip.bis) : "";
      if (bis) {
        var toks = bis.split(/[·+\/(),> \t]+/);
        for (k = 0; k < toks.length; k++) {
          var tok = toks[k].trim();
          if (!tok) continue;
          var num = 1;
          var m = /^(\d+)(.+)$/.exec(tok);
          if (m) { num = Number(m[1]) || 1; tok = m[2]; }
          tok = ITEM_ALIAS[tok] || tok;
          if (itemNames[tok]) bcnt[tok] = (bcnt[tok] || 0) + num;
        }
      }
      Object.keys(counts).concat(Object.keys(bcnt)).forEach(function (name) {
        var n = Math.max(counts[name] || 0, bcnt[name] || 0);
        if (n > (dem[name] || 0)) dem[name] = n;
      });
    }
    Object.keys(dem).forEach(function (name) { dem[name] = Math.max(1, Math.min(MAX_ITEM_QTY, dem[name])); });
    return dem;
  }

  function normStar(v) { var n = Number(v); return n >= 3 ? 3 : (n === 2 ? 2 : 1); }
  function normQty(v, cap) { var n = Math.floor(Number(v) || 0); if (!(n > 0)) n = 1; return Math.min(cap || MAX_COPIES, n); }

  // 정규화: 선택 챔피언 [{name, star:1~3, qty:1~9}] (이름당 1항목 · 최대 5종)
  //   같은 이름이 여러 번 들어오면(예전/외부 데이터) qty 를 합치고 별 등급은 큰 쪽을 남긴다.
  function normalizeSelected(sel) {
    var out = [], idx = {};
    (sel || []).forEach(function (s) {
      var name = s && s.name ? s.name : s;
      if (!name) return;
      var star = normStar(s && s.star);
      var qty = normQty(s && s.qty);
      if (idx[name] !== undefined) {
        var cur = out[idx[name]];
        cur.qty = Math.min(MAX_COPIES, cur.qty + qty);
        if (star > cur.star) cur.star = star;
        return;
      }
      if (out.length >= MAX_CHAMPS) return;
      idx[name] = out.length;
      out.push({ name: name, star: star, qty: qty });
    });
    return out;
  }
  // 정규화: 완성템 {name: qty 1~4} — 예전 배열(["무한의 대검", ...]) 과 중복 배열(["구인수의 격노검","구인수의 격노검"]) 둘 다 읽는다
  function normalizePicked(picked) {
    var out = {};
    function put(name, q) {
      if (!name) return;
      var n = Math.min(MAX_ITEM_QTY, Math.max(0, Math.floor(Number(q) || 0)));
      if (n <= 0) return;
      out[name] = Math.min(MAX_ITEM_QTY, (out[name] || 0) + n);
    }
    if (Array.isArray(picked)) {
      picked.forEach(function (x) {
        if (typeof x === "string") put(x, 1);
        else if (x && typeof x === "object" && x.name) put(x.name, x.qty === undefined ? 1 : x.qty);
      });
    } else if (picked && typeof picked === "object") {
      Object.keys(picked).forEach(function (k) { put(k, picked[k]); });
    }
    return out;
  }
  function normalizeComps(cc) {
    var out = {};
    if (!cc) return out;
    Object.keys(cc).forEach(function (k) {
      var n = Math.max(0, Math.min(MAX_COMPS, Number(cc[k]) || 0));
      if (n > 0) out[k] = n;
    });
    return out;
  }

  // ---------------------------------------------------------------- traits
  // 시너지는 '이름당 1회'만 센다 — 같은 기물 2장(잭스 1★ ×2)이어도 경호대·EDM·신속타격대는 각각 1 (실제 TFT 규칙)
  function calcTraits(selected) {
    var c = ctx();
    var sel = normalizeSelected(selected);
    var counts = {}, src = {};
    sel.forEach(function (s) {
      var ch = c.byName[s.name];
      if (!ch) return;
      splitTraits(ch.traits).forEach(function (t) {
        if (c.uniqueTraits[t] || !c.traitMin[t]) return;
        counts[t] = (counts[t] || 0) + 1;
        (src[t] = src[t] || []).push(s.name);
      });
    });
    var rows = Object.keys(counts).map(function (t) {
      var cnt = counts[t], need = Number(c.traitMin[t]) || 2;
      var status = cnt >= need ? "active" : (cnt === need - 1 ? "close" : "far");
      return {
        t: t, cnt: cnt, need: need, status: status, src: src[t],
        next: status === "active" ? [] : nextUnitsForTrait(t, sel)
      };
    });
    var order = { active: 0, close: 1, far: 2 };
    rows.sort(function (a, b) {
      if (order[a.status] !== order[b.status]) return order[a.status] - order[b.status];
      var ra = a.cnt / a.need, rb = b.cnt / b.need;
      if (rb !== ra) return rb - ra;
      return a.t.localeCompare(b.t);
    });
    return rows;
  }
  // 1명 부족 시너지를 채워 줄 저코스트 연결 기물 (해금 기물도 표시하되 '해금' 표시)
  function nextUnitsForTrait(trait, selected, limit) {
    var c = ctx();
    var cur = {};
    normalizeSelected(selected).forEach(function (s) { cur[s.name] = 1; });
    var out = [];
    for (var i = 0; i < c.champs.length; i++) {
      var ch = c.champs[i];
      if (cur[ch.name]) continue;
      if (Number(ch.cost) > 7) continue;
      var cost = Number(ch.cost) || 0;
      if (cost > 5) continue; // 7코 해금 기물은 초반 연결로 제외
      if (splitTraits(ch.traits).indexOf(trait) < 0) continue;
      out.push({ name: ch.name, cost: cost, unlock: !!(ch.note && String(ch.note).indexOf("해금") >= 0), traits: splitTraits(ch.traits) });
    }
    out.sort(function (a, b) {
      if (a.cost !== b.cost) return a.cost - b.cost;
      return a.name.localeCompare(b.name);
    });
    return out.slice(0, limit || 4);
  }
  // 부족한 시너지 2개 이상을 한 기물로 채워 주는 연결고리
  function findLinkers(selected, traits) {
    var c = ctx();
    var close = {};
    (traits || []).forEach(function (r) { if (r.status === "close") close[r.t] = 1; });
    var keys = Object.keys(close);
    if (keys.length < 2) return [];
    var cur = {};
    normalizeSelected(selected).forEach(function (s) { cur[s.name] = 1; });
    var out = [];
    for (var i = 0; i < c.champs.length; i++) {
      var ch = c.champs[i];
      if (cur[ch.name] || Number(ch.cost) > 5) continue;
      var tr = splitTraits(ch.traits);
      var hit = tr.filter(function (t) { return close[t]; });
      if (hit.length >= 2) {
        out.push({ name: ch.name, cost: Number(ch.cost) || 0, traits: hit, unlock: !!(ch.note && String(ch.note).indexOf("해금") >= 0) });
      }
    }
    out.sort(function (a, b) {
      if (b.traits.length !== a.traits.length) return b.traits.length - a.traits.length;
      if (a.cost !== b.cost) return a.cost - b.cost;
      return a.name.localeCompare(b.name);
    });
    return out.slice(0, 4);
  }

  // ---------------------------------------------------------------- craftable slams
  function craftableItemNames(compCounts) {
    var c = ctx(), out = {};
    c.slamItems.forEach(function (it) {
      var a = it.a, b = it.b;
      var ok = a === b ? (compCounts[a] || 0) >= 2 : (compCounts[a] || 0) >= 1 && (compCounts[b] || 0) >= 1;
      if (ok) out[it.name] = 1;
    });
    return out;
  }
  // 선택한 기물 중 이 아이템의 최적 장착자
  function bestHolders(itemName, selected) {
    var c = ctx(), sel = normalizeSelected(selected), out = [];
    var isAD = !!AD_ITEMS[itemName], isAP = !!AP_ITEMS[itemName], isTank = !!TANK_ITEMS[itemName];
    sel.forEach(function (s) {
      var ch = c.byName[s.name];
      if (!ch) return;
      var bis = false, chars = ch.items || [];
      for (var i = 0; i < chars.length; i++) {
        if ((ITEM_ALIAS[chars[i]] || chars[i]) === itemName) bis = true;
      }
      var tip = c.tips[s.name];
      if (!bis && tip && tip.bis && String(tip.bis).indexOf(itemName) >= 0) bis = true;
      if (!bis && tip && tip.bis) {
        var toks = String(tip.bis).split(/[·+\/(),> \t]+/);
        for (i = 0; i < toks.length; i++) {
          var tok = ITEM_ALIAS[toks[i].trim()] || toks[i].trim();
          if (tok === itemName) bis = true;
        }
      }
      var role = String(ch.role || "");
      var roleFit = (isTank && role.indexOf("탱커") >= 0) || (isAD && role.indexOf("공격력") >= 0) || (isAP && role.indexOf("주문력") >= 0);
      var score = (bis ? 6 : 0) + (roleFit ? 2 : 0) + (s.star > 1 ? 1.2 * (s.star - 1) : 0);
      if (!bis && !roleFit) score += 0.3; // 아무 기물이나 홀더는 가능
      out.push({ name: s.name, star: s.star, qty: s.qty || 1, why: bis ? "BiS" : (roleFit ? "역할 적합" : "홀더"), score: score });
    });
    out.sort(function (a, b) { return b.score - a.score || a.name.localeCompare(b.name); });
    return out.slice(0, 2);
  }
  function craftableSlams(compCounts, selected) {
    var c = ctx(), cc = normalizeComps(compCounts);
    var can = craftableItemNames(cc);
    var compName = {};
    c.components.forEach(function (x) { compName[x.id] = x.name; });
    var tierOrd = { S: 0, A: 1, B: 2, C: 3 };
    var out = c.slamItems.filter(function (it) { return can[it.name]; }).map(function (it) {
      return {
        name: it.name, tier: it.tier || "", top4: Number(it.top4) || 0, avg: Number(it.avg) || 0,
        tag: it.tag || "", note: it.note || "", act: it.act || "",
        need: [it.a, it.b], needNames: [compName[it.a] || it.a, compName[it.b] || it.b],
        holders: bestHolders(it.name, selected)
      };
    });
    out.sort(function (a, b) {
      var d = (tierOrd[a.tier] == null ? 9 : tierOrd[a.tier]) - (tierOrd[b.tier] == null ? 9 : tierOrd[b.tier]);
      if (d) return d;
      if (b.top4 !== a.top4) return b.top4 - a.top4;
      return a.name.localeCompare(b.name);
    });
    return out;
  }

  // ---------------------------------------------------------------- recommend
  function rerollBucket(role) { return role === "carry" ? "carry" : (role === "tank" ? "tank" : "sub"); }
  // 중복 장수의 완만한 가중 (1장 1.0 · 2장 1.35 · 3장 1.70 · ··· 최대 5장분 2.4)
  function copyWeight(qty) { return 1 + 0.35 * Math.min(Math.max(0, (Number(qty) || 1) - 1), 4); }
  function starWeight(star) { return star >= 2 ? 1.0 : 0.8; }

  function scoreComp(comp, idx, selected, cc, picked) {
    var c = ctx(), prof = c.profiles[idx], demand = (c.demands && c.demands[idx]) || {};
    var sel = normalizeSelected(selected);
    var selMap = {};
    sel.forEach(function (s) { selMap[s.name] = s; });
    var bc = boardChamps(comp), bnames = {};
    bc.forEach(function (b) { bnames[b.name] = b.role; });
    var isReroll = comp.style === "리롤";

    // 1) 기물 일치: 캐리 12 · 탱커 8 · 서브/서포터 6 (1★ ×1.0 · 2★ ×1.2 · 3★ ×1.4)
    //    + 리롤 덱 한정 중복 가산: 성급(2★·3★) + 같은 기물 2장 이상(페어 보유·중복 ×N)
    var champScore = 0, hits = [], pairs = [], dupBonus = 0;
    bc.forEach(function (b) {
      var s = selMap[b.name];
      if (!s) return;
      var qty = s.qty || 1;
      var base = b.role === "carry" ? 12 : (b.role === "tank" ? 8 : 6);
      champScore += base * (1 + 0.2 * (s.star - 1));
      hits.push({ name: b.name, role: b.role, star: s.star, qty: qty, cost: Number((c.byName[b.name] || {}).cost) || 0 });
      if (isReroll) {
        var rb = REROLL_BONUS[rerollBucket(b.role)];
        var starBonus = s.star > 1 ? rb.star * (s.star - 1) : 0;
        var pairBonus = qty >= 2 ? Math.min(rb.cap, rb.pair + rb.step * Math.max(0, qty - 2)) : 0;
        dupBonus += starBonus + pairBonus;
        if (qty >= 2) {
          pairs.push({
            name: b.name, qty: qty, star: s.star, role: b.role,
            bonus: Math.round((starBonus + pairBonus) * 100) / 100,
            label: qty === 2 ? "페어 보유" : "중복 ×" + qty
          });
        }
      }
    });

    // 덱 최종 보드의 시너지 개수
    var compTraits = {}, compTraitNames = {};
    bc.forEach(function (b) {
      var ch = c.byName[b.name];
      if (!ch) return;
      splitTraits(ch.traits).forEach(function (t) {
        if (c.uniqueTraits[t] || !c.traitMin[t]) return;
        compTraits[t] = (compTraits[t] || 0) + 1;
        (compTraitNames[t] = compTraitNames[t] || []).push(b.name);
      });
    });
    // 선택 기물의 시너지 (이름당 1회 — 중복 장수는 시너지에 반영하지 않는다. 2 잭스도 경호대 1)
    var selTraits = {};
    sel.forEach(function (s) {
      var ch = c.byName[s.name];
      if (!ch) return;
      splitTraits(ch.traits).forEach(function (t) {
        if (c.uniqueTraits[t] || !c.traitMin[t]) return;
        selTraits[t] = (selTraits[t] || 0) + 1;
      });
    });
    // 2) 시너지: 덱에서 실제로 켜지는 공유 시너지 +8 (선택 기물 2명 이상이면 +2) · 안 켜지는 공유 시너지 +1.5
    var traitScore = 0, sharedActive = [], sharedInc = [];
    Object.keys(selTraits).forEach(function (t) {
      if (!compTraits[t]) return;
      var need = Number(c.traitMin[t]) || 2;
      if (compTraits[t] >= need) {
        traitScore += 8 + (selTraits[t] >= 2 ? 2 : 0);
        sharedActive.push(t);
      } else {
        traitScore += 1.5;
        sharedInc.push(t);
      }
    });

    // 3) 템 궁합 — 보유 완성템은 장수(qty)까지 반영
    //    첫 장 w×20 · 중복 장은 덱이 그 장수만큼 요구하면 w×20×0.8, 요구하지 않으면 w×20×0.3
    var owned = {}, craft = craftableItemNames(cc), matched = [], matchedQty = {};
    var pk = normalizePicked(picked);
    Object.keys(pk).forEach(function (n) { if (c.itemNames[n]) owned[n] = pk[n]; });
    var itemScore = 0;
    Object.keys(prof).forEach(function (it) {
      var w = prof[it];
      var q = owned[it] || 0;
      if (q > 0) {
        itemScore += w * 20;
        matched.push(it);
        matchedQty[it] = q;
        var dm = Number(demand[it]) || 1;
        for (var k = 2; k <= q; k++) itemScore += w * 20 * (dm >= k ? 0.8 : 0.3);
      }
      else if (craft[it]) { itemScore += w * 17; matched.push(it); matchedQty[it] = 1; }
      else if (c.recipes[it]) {
        var r = c.recipes[it], a = r[0], b = r[1];
        var have = (cc[a] > 0 ? 1 : 0) + ((a === b ? cc[a] > 1 : cc[b] > 0) ? 1 : 0);
        if (have) itemScore += w * 20 * 0.35 * (have / 2);
      }
    });
    // 궁합 %: 보유 완성템 1.0(장수만큼 토큰 · 덱 요구 장수를 넘는 장은 0.5) · 재료 0.6 토큰이 덱 프로필에 걸리는 비율 → 항상 0~1
    var tokens = [];
    Object.keys(owned).forEach(function (n) {
      for (var k = 1; k <= owned[n]; k++) tokens.push(["item", n, k]);
    });
    Object.keys(cc).forEach(function (cid) { for (var k = 0; k < cc[cid]; k++) tokens.push(["comp", cid, 1]); });
    var matchTok = 0, totalTok = 0;
    tokens.forEach(function (tk) {
      var wt = tk[0] === "item" ? 1.0 : 0.6; totalTok += wt;
      if (tk[0] === "item") {
        if (!prof[tk[1]]) return;
        if (tk[2] <= 1) { matchTok += wt; return; }
        var dm2 = Number(demand[tk[1]]) || 1;
        matchTok += wt * (dm2 >= tk[2] ? 1.0 : 0.5);
      } else {
        var compId = tk[1], hit = false;
        Object.keys(prof).forEach(function (it) {
          var r = c.recipes[it];
          if (r && (r[0] === compId || r[1] === compId)) hit = true;
        });
        if (hit) matchTok += wt;
      }
    });
    var itemRatio = totalTok ? matchTok / totalTok : 0;
    // 기물 궁합 비율: 중복 장수는 완만한 가중(copyWeight)으로만 반영 → hitW/denom 은 항상 0~1
    var denom = 0; sel.forEach(function (s) { denom += starWeight(s.star) * copyWeight(s.qty); });
    var hitW = 0; hits.forEach(function (h) { hitW += starWeight(h.star) * copyWeight(h.qty); });
    var champRatio = sel.length ? hitW / denom : 0;
    var trSum = 0, selTraitKeys = Object.keys(selTraits);
    selTraitKeys.forEach(function (t) {
      if (sharedActive.indexOf(t) >= 0) trSum += 1.0;
      else if (sharedInc.indexOf(t) >= 0) trSum += 0.4;
    });
    var traitRatio = selTraitKeys.length ? trSum / selTraitKeys.length : 0;
    var hasItems = tokens.length > 0;
    var matchPct;
    if (sel.length && hasItems) matchPct = 100 * (0.30 * champRatio + 0.30 * traitRatio + 0.40 * itemRatio);
    else if (sel.length) matchPct = 100 * (0.50 * champRatio + 0.50 * traitRatio);
    else if (hasItems) matchPct = 100 * itemRatio;
    else matchPct = 0;

    // 4) 티어 · 평균 등수 보정
    var tierKey = comp.tier || "";
    var tierScore = TIER_SCORE[tierKey] != null ? TIER_SCORE[tierKey] : 0;
    var avg = typeof comp.avg === "number" ? comp.avg : null;
    if (avg != null) tierScore += (4.5 - avg) * 3.0;
    var total = champScore + dupBonus + traitScore + itemScore + tierScore;

    // 맞는 템 · 부족한 핵심템(캐리 0.9 이상) · 핵심템(선택 없을 때 안내)
    matched.sort(function (a, b) { return (prof[b] || 0) - (prof[a] || 0) || a.localeCompare(b); });
    var missing = Object.keys(prof).filter(function (it) { return prof[it] >= 0.9 && !owned[it] && !craft[it]; });
    missing.sort(function (a, b) { return prof[b] - prof[a] || a.localeCompare(b); });
    var carryItems = Object.keys(prof).filter(function (it) { return prof[it] >= 0.9; });
    carryItems.sort(function (a, b) { return prof[b] - prof[a]; });

    return {
      idx: idx, name: comp.name || "", tier: tierKey, tierLabel: TIER_LABEL[tierKey] || tierKey,
      total: Math.round(total * 100) / 100, matchPct: Math.round(matchPct),
      champScore: Math.round(champScore * 10) / 10, dupBonus: Math.round(dupBonus * 10) / 10,
      traitScore: Math.round(traitScore * 10) / 10,
      itemScore: Math.round(itemScore * 10) / 10, tierScore: Math.round(tierScore * 10) / 10,
      avg: avg, top4: typeof comp.top4 === "number" ? comp.top4 : null,
      style: comp.style || "", defaultLevel: comp.defaultLevel || "",
      tgRank: comp.tgRank != null ? comp.tgRank : null, tgDiffKo: comp.tgDiffKo || "",
      source: comp.source || "", desc: comp.desc || "", posTip: comp.posTip || "",
      hits: hits, pairs: pairs, sharedActive: sharedActive, sharedInc: sharedInc,
      matched: matched, matchedQty: matchedQty, missing: missing, carryItems: carryItems,
      hasItems: hasItems, board: bc
    };
  }

  function recommend(selected, compCounts, pickedItems, topN) {
    var c = ctx();
    var sel = normalizeSelected(selected);
    var cc = normalizeComps(compCounts);
    var pk = normalizePicked(pickedItems), picked = {};
    Object.keys(pk).forEach(function (n) { if (c.itemNames[n]) picked[n] = pk[n]; });
    var rows = [];
    for (var i = 0; i < c.comps.length; i++) rows.push(scoreComp(c.comps[i], i, sel, cc, picked));
    rows.sort(function (a, b) {
      if (b.total !== a.total) return b.total - a.total;
      var aa = a.avg == null ? 9 : a.avg, ba = b.avg == null ? 9 : b.avg;
      if (aa !== ba) return aa - ba;
      var at = a.top4 == null ? -1 : a.top4, bt = b.top4 == null ? -1 : b.top4;
      if (bt !== at) return bt - at;
      return a.idx - b.idx;
    });
    var traits = calcTraits(sel);
    var n = topN || 5;
    var decks = rows.slice(0, n);
    for (var k = 0; k < decks.length; k++) decks[k].tip = buildTip(decks[k], sel);
    return {
      selected: sel, comps: cc, picked: picked,
      traits: traits,
      linkers: findLinkers(sel, traits),
      slams: craftableSlams(cc, sel),
      decks: decks,
      deckCount: rows.length
    };
  }

  function josaParticle(name, withJong, noJong) {
    var str = String(name || "");
    if (!str) return noJong;
    var code = str.charCodeAt(str.length - 1) - 0xAC00;
    if (code >= 0 && code < 11172) return (code % 28) > 0 ? withJong : noJong;
    return noJong;
  }

  // 1줄 다음 단계 전환 팁
  function buildTip(deck, selected) {
    var c = ctx();
    var sel = normalizeSelected(selected);
    var carryHit = null, otherHit = null;
    deck.hits.forEach(function (h) {
      if (h.role === "carry" && !carryHit) carryHit = h;
      else if (!otherHit && h.role !== "carry") otherHit = h;
    });
    var carryName = carryHit ? carryHit.name : "";
    if (!carryName) {
      for (var i = 0; i < deck.board.length; i++) if (deck.board[i].role === "carry") { carryName = deck.board[i].name; break; }
    }
    var nextBuys = [];
    for (i = 0; i < deck.board.length && nextBuys.length < 2; i++) {
      var b = deck.board[i];
      if (b.name === carryName) continue;
      var already = false;
      for (var k = 0; k < sel.length; k++) if (sel[k].name === b.name) already = true;
      if (already) continue;
      var ch = c.byName[b.name] || {};
      if (Number(ch.cost) > 5) continue;
      nextBuys.push(b.name + (Number(ch.cost) ? " " + ch.cost + "코" : ""));
    }
    var firstItem = deck.matched.length ? deck.matched[0] : (deck.carryItems[0] || "핵심템");
    var levelTxt = deck.defaultLevel ? deck.defaultLevel + "렙" : "";
    var head;
    if (carryHit && carryHit.star >= 2) {
      head = carryHit.name + " " + carryHit.star + "★가 이미 메인 캐리 — " + firstItem + " 주고 " + (nextBuys.join("·") || "보드 채우기") + "까지 " + (levelTxt || "운영");
    } else if (carryHit) {
      var pairHead = (carryHit.qty || 1) >= 2 ? " 페어 보유 —" : "";
      head = carryHit.name + pairHead + " 2성 먼저 뽑고 " + firstItem + " 장착 → " + (nextBuys.join("·") || "보드 채우기") + " 추가";
    } else if (otherHit) {
      head = otherHit.name + " " + otherHit.star + "★은 " + (ROLE_KO[otherHit.role] || "서브") + "·아이템 홀더로 두고 " + carryName + "에게 " + firstItem + " 넘기는 전환";
    } else if (sel.length) {
      head = sel[0].name + josaParticle(sel[0].name, "은", "는") + " 아이템 홀더로 쓰고 " + carryName + " 캐리로 전환 — " + firstItem + " 필요";
    } else {
      head = carryName + " 캐리 덱 — " + firstItem + "부터";
    }
    if (nextBuys.length && head.indexOf(nextBuys[0].split(" ")[0]) < 0 && levelTxt) head += " (" + levelTxt + ")";
    return "→ " + head;
  }

  // ---------------------------------------------------------------- 해금 정보 (시즌 19 · 챔피언 도감 note 기반)
  // stage = 이 스테이지 안에 해금을 마쳐야 하는 마감 스테이지 (5 = 5스테이지+)
  // cond  = data.js 챔피언 note("해금: …") 원문 · deadline/alert = 운영 가이드
  var UNLOCK_INFO = {
    "세라핀": { stage: 2, deadline: "2-7 전", alert: "2-7 전 리롤 4회 필수! 놓치면 6렙 리롤 타이밍 붕괴" },
    "나서스": { stage: 2, deadline: "2-5 전", alert: "2-5 전 클래식 챔피언에게 아이템 1개 장착! 놓치면 나서스 리롤 시작 불가" },
    "코부코": { stage: 2, deadline: "2-7 전", alert: "2-7 전 아이템 1개 장착한 2성 직스! 초반 직스 2성 확보" },
    "레나타 글라스크": { stage: 3, deadline: "3-2 전", alert: "3-2 전 클래식·안무가 기물에 아이템 장착! 늦으면 프론트맨 보드가 흔들림" },
    "룰루": { stage: 3, deadline: "3-5 전", alert: "3-5 전 하이퍼팝 활성 상태로 스킬 10회! 하이퍼팝 보드 먼저 깔기" },
    "사미라": { stage: 3, deadline: "3-5 전", alert: "3-5 전 클래식·무법자·재주꾼 기물에 아이템 2개! 놓치면 캐리 전환" },
    "애니": { stage: 3, deadline: "3-5 전", alert: "3-5 전 애니 2성 + 템 1개! 티버 해금과 전쟁기계 앞라인 완성" },
    "애쉬": { stage: 3, deadline: "3-5 전", alert: "3-5 전 비치 팝 챔피언에게 아이템 2개 장착! 놓치면 애쉬 리롤 불가" },
    "트리스타나": { stage: 3, deadline: "3-5 전", alert: "3-5 전 하이퍼팝 활성 상태로 5킬! 트리스타나 2성으로 킬 적립" },
    "티버": { stage: 3, deadline: "3-5 전", alert: "3-5 전 아이템 1개 장착한 2성 애니! 애니 2성 못 만들면 티버 합류 불가" },
    "갈리오": { stage: 4, deadline: "3-5~4-2 전", alert: "7렙(3-5~4-2) 전 경호대/전쟁기계/프론트맨 활성!" },
    "신드라": { stage: 4, deadline: "3-5~4-2 전", alert: "7렙(3-5~4-2) 전 비치 팝·안무가 별 레벨 합 달성!" },
    "이블린": { stage: 4, deadline: "3-5~4-2 전", alert: "7렙(3-5~4-2) 전 서로 다른 K/DA·무법자 3명 배치!" },
    "베인": { stage: 4, deadline: "3-5~4-2 전", alert: "7렙(3-5~4-2) 전 락·재주꾼 별 레벨 합 5!" },
    "알룬": { stage: 4, deadline: "3-5~4-2 전", alert: "7렙(3-5~4-2) 전 서로 다른 HEARTSTEEL·신동 4명 배치!" },
    "알리스타": { stage: 4, deadline: "3-5~4-2 전", alert: "7렙(3-5~4-2) 전 마법사/원딜에게 쇠사슬 조끼 장착!" },
    "야스오": { stage: 4, deadline: "3-5~4-2 전", alert: "7렙(3-5~4-2) 전 True Damage·학살자 별 레벨 합 6!" },
    "자크": { stage: 4, deadline: "3-5~4-2 전", alert: "7렙(3-5~4-2) 전 서로 다른 비치 팝/전쟁기계 5명 배치!" },
    "징크스": { stage: 4, deadline: "3-5~4-2 전", alert: "7렙(3-5~4-2) 전 Ionic Spark·스타 제조기 기물에 템 3개 장착!" },
    "케일": { stage: 4, deadline: "3-5~4-2 전", alert: "7렙(3-5~4-2) 전 서로 다른 펜타킬·신속타격대 4명 배치!" },
    "파이크": { stage: 4, deadline: "4-2 전", alert: "7렙에서 85G 이상 모은 채 전투 종료! 4-2 전 골드 비축 필수" },
    "그웬": { stage: 5, deadline: "5-1 전", alert: "5-1 전 Ionic Spark 팬 250회 응원 누적! 응원 놓치면 그웬 합류 불가" },
    "리 신": { stage: 5, deadline: "5-1 전", alert: "자야를 보드에 둔 채 플레이어 피해 40 누적! 5-1 전 리 신 해금 필요" },
    "모데카이저": { stage: 5, deadline: "5-1 전", alert: "5-1 전 서로 다른 펜타킬 별 레벨 합 9! 펜타킬 3성·2성으로 달성" },
    "블라디미르": { stage: 5, deadline: "5-1 전", alert: "8렙에서 전방 2열에 챔피언 1명만 배치! 5-1 전 해금 필요" },
    "아칼리 (K/DA)": { stage: 5, deadline: "5-1 전", alert: "5-1 전 서로 다른 K/DA 별 레벨 합 12! (True Damage 미해금 상태)" },
    "아칼리 (True Damage)": { stage: 5, deadline: "5-1 전", alert: "5-1 전 True Damage 블링 320 누적! (K/DA 미해금 상태)" },
    "아펠리오스": { stage: 5, deadline: "5-1 전", alert: "5-1 전 2성 알룬 또는 요네 확보! 하트스틸 7 완성의 전제 조건" },
    "잔나": { stage: 5, deadline: "5-1 전", alert: "자야를 보드에 두고 이자 25G 획득! 50G 이자 운영하며 5-1 전 달성" },
    "탈리야": { stage: 5, deadline: "5-1 전", alert: "5-1 전 각 단계 챔피언이 비치 팝 칸에서 시작! 비치 팝 보드 유지 필수" },
    "티모": { stage: 5, deadline: "5-1 전", alert: "5-1 전 하이퍼팝 열광 900개 수집! 하이퍼팝 보드로 누적 필요" },
    "쓰레쉬": { stage: 5, deadline: "5-1 전", alert: "5-1 전 클래식 보드로 적 275초 매료 누적!" },
    "오공": { stage: 5, deadline: "5-1 전", alert: "자야를 보드에 두고 아군 피해 25000 누적! 5-1 전 오공 해금" },
    "내셔 남작": { stage: 5, deadline: "5-1 전", alert: "5-1 전 앙상블 5명 + 말자하 피해 60000 누적! 놓치면 7코 내셔 남작 합류 불가" },
    "라칸": { stage: 5, deadline: "5-1 전", alert: "8렙 도달 후 4연승 또는 3연패로 라칸 해금! 놓치면 9렙 타이밍 지연" },
    "소나": { stage: 5, deadline: "6-1 전 (10렙)", alert: "10렙 + 콜라보 챔피언 20회 영감! 9렙 이후 경험치 운영 필수" },
    "스미치": { stage: 5, deadline: "5-1 전", alert: "9렙에서 비고유 특성 9개 이상 활성! 루시안·갈리오·크산테·에코로 9시너지" },
    "말자하": { stage: 5, deadline: "5-1 전", alert: "악기 5개 수집 + 말자하 피해 60000! 5-1 전 내셔 남작 해금 필요" }
  };
  var UNLOCK_STAGE_CHIPS = [["auto", "자동"], ["2", "2스테이지"], ["3", "3스테이지"], ["4", "4스테이지"], ["5", "5스테이지+"]];

  function normalizeUnlockStage(v) {
    if (v == null || v === "" || v === "auto") return null;
    var n = Math.floor(Number(v));
    if (!(n >= 2)) return null;
    return Math.min(5, n);
  }
  function unlockStageKey(v) { var n = normalizeUnlockStage(v); return n == null ? "auto" : String(n); }
  function unlockList() { return Object.keys(UNLOCK_INFO); }
  function unlockInfo(name) {
    var meta = UNLOCK_INFO[name];
    if (!meta) return null;
    var c = ctx();
    var ch = (c.byName && c.byName[name]) || {};
    var note = String(ch.note || "").trim();
    var cond = note.replace(/^해금\s*:\s*/, "").replace(/^해금\s+/, "");
    if (!cond) cond = meta.cond || "";
    return {
      name: name, cost: Number(ch.cost) || 0, traits: ch.traits || "", cond: cond,
      deadline: meta.deadline, stage: meta.stage, alert: meta.alert
    };
  }
  // 경고 레벨: critical(지금 마감·이미 지남) / warn(다음 스테이지 마감) / info(여유)
  function unlockLevel(stage, currentStage) {
    var st = normalizeUnlockStage(currentStage);
    if (st == null) return stage <= 2 ? "critical" : (stage <= 4 ? "warn" : "info");
    if (st < stage) return (st + 1 === stage) ? "warn" : "info";
    return "critical";
  }
  function unlockAlertLine(info, level, overdue, st) {
    if (overdue) return "마감(" + info.deadline + ") 지남 — 이미 해금 놓침 · 덱 전환 고려";
    if (st == null) {
      if (level === "critical") return info.alert;
      if (level === "warn") return "지금 준비 — " + info.deadline + " 마감";
      return "";
    }
    if (level === "critical") return info.alert;
    if (level === "warn") return "다음 스테이지 마감 — " + info.cond + " (" + info.deadline + ")";
    return "";
  }
  // 덱(메타 comp 또는 recommend 덱)에 등장하는 해금 기물 · 연관 해금(keys)의 조건·데드라인·경고
  function unlockAlertsForComp(comp, currentStage) {
    var c = ctx();
    var st = normalizeUnlockStage(currentStage);
    var out = {
      compIdx: null, compName: "", stage: st, auto: st == null, unlocks: [],
      total: 0, criticalCount: 0, warnCount: 0, infoCount: 0, overdueCount: 0, summary: "", level: "info"
    };
    if (!comp) return out;
    var raw = comp;
    if (raw.idx != null && c.comps[raw.idx] && !raw.levels && !raw.keys) raw = c.comps[raw.idx];
    out.compIdx = comp.idx != null ? comp.idx : (raw.idx != null ? raw.idx : (c.comps.indexOf(raw) >= 0 ? c.comps.indexOf(raw) : null));
    out.compName = comp.name || raw.name || "";
    var rel = {};
    function add(name, relation) {
      if (!name) return;
      var n = BOARD_ALIAS[name] || name;
      if (!UNLOCK_INFO[n]) return;
      if (!rel[n] || relation === "board") rel[n] = relation;
    }
    (raw.board || []).forEach(function (u) { add(u.name, "board"); });
    Object.keys(raw.levels || {}).forEach(function (k) { ((raw.levels[k] || {}).board || []).forEach(function (u) { add(u.name, "board"); }); });
    (raw.keys || []).forEach(function (k) { if (UNLOCK_INFO[k] && !rel[k]) rel[k] = "related"; });
    out.unlocks = Object.keys(rel).map(function (name) {
      var info = unlockInfo(name);
      if (!info) return null;
      var level = unlockLevel(info.stage, st);
      var overdue = (st != null && st > info.stage);
      return {
        name: name, cost: info.cost, cond: info.cond, deadline: info.deadline, stage: info.stage,
        alert: info.alert, level: level, overdue: overdue, relation: rel[name],
        line: unlockAlertLine(info, level, overdue, st)
      };
    }).filter(Boolean);
    var ord = { critical: 0, warn: 1, info: 2 };
    out.unlocks.sort(function (a, b) {
      if (a.overdue !== b.overdue) return a.overdue ? -1 : 1;
      if (ord[a.level] !== ord[b.level]) return ord[a.level] - ord[b.level];
      if (a.stage !== b.stage) return a.stage - b.stage;
      if (a.relation !== b.relation) return a.relation === "board" ? -1 : 1;
      return a.name.localeCompare(b.name);
    });
    out.unlocks.forEach(function (u) {
      if (u.overdue) out.overdueCount += 1;
      else if (u.level === "critical") out.criticalCount += 1;
      else if (u.level === "warn") out.warnCount += 1;
      else out.infoCount += 1;
    });
    out.total = out.unlocks.length;
    if (out.overdueCount || out.criticalCount) out.level = "critical";
    else if (out.warnCount) out.level = "warn";
    var crit = out.unlocks.filter(function (u) { return u.overdue || u.level === "critical"; });
    var warn = out.unlocks.filter(function (u) { return !u.overdue && u.level === "warn"; });
    if (out.overdueCount) out.summary = "🚨 해금 마감 " + out.overdueCount + "건 · " + crit.slice(0, 3).map(function (u) { return u.name + " " + u.deadline; }).join(" / ");
    else if (out.criticalCount) out.summary = "⚠️ 해금 주의 " + out.criticalCount + "건 · " + crit.slice(0, 3).map(function (u) { return u.name + " " + u.deadline; }).join(" / ");
    else if (out.warnCount) out.summary = "⚠️ 해금 준비 " + out.warnCount + "건 · " + warn.slice(0, 3).map(function (u) { return u.name + " " + u.deadline; }).join(" / ");
    else if (out.total) out.summary = "해금 " + out.total + "기물 · " + out.unlocks.slice(0, 4).map(function (u) { return u.name + " " + u.deadline; }).join(" / ");
    return out;
  }
  // 해금 경고 HTML (초반추천 덱 카드 + 메타 상세 공용)
  function unlockBlockHtml(comp, currentStage, opts) {
    var o = opts || {};
    var ua = unlockAlertsForComp(comp, currentStage);
    if (!ua.unlocks.length) return "";
    var cls = o.className || "ul-block";
    var head = o.head === false ? "" : '<div class="ul-head"><b>해금 조건 · 데드라인</b>'
      + (ua.summary ? '<span class="ul-sum ' + ua.level + '">' + esc(ua.summary) + "</span>" : "")
      + (ua.auto ? "" : '<span class="ul-stage">기준 ' + (ua.stage >= 5 ? "5스테이지+" : ua.stage + "스테이지") + "</span>")
      + "</div>";
    var rows = ua.unlocks.map(function (u) {
      var badge = u.overdue ? "🚨" : (u.level === "critical" ? "⚠️" : (u.level === "warn" ? "▲" : "○"));
      return '<div class="ul-row ' + u.level + (u.overdue ? " overdue" : "") + '" data-unlock="' + esc(u.name) + '">'
        + '<div class="ul-line"><span class="ul-ico">' + badge + '</span><b class="ul-name">' + esc(u.name) + '</b>'
        + '<span class="ul-dl">' + esc(u.deadline) + '</span>'
        + (u.relation === "related" ? '<span class="ul-rel">연관</span>' : "")
        + (o.showCost ? '<span class="ul-cost">' + esc(costText(u.cost)) + "</span>" : "")
        + "</div>"
        + '<div class="ul-cond">' + esc(u.cond) + "</div>"
        + (u.line ? '<div class="ul-alert">' + esc(u.line) + "</div>" : "")
        + "</div>";
    }).join("");
    return '<div class="' + esc(cls) + '" data-unlock-stage="' + (ua.auto ? "auto" : String(ua.stage)) + '"'
      + (o.id ? ' id="' + esc(o.id) + '"' : "") + ">" + head + '<div class="ul-rows">' + rows + "</div></div>";
  }

  // ---------------------------------------------------------------- 스카우팅 (상대 덱 추정 · 겹침 경고 · 카운터/배치 · Riot ID 링크)
  var SCOUT_CACHE = null;
  var SCOUT_ROLE_RANK = { carry: 0, tank: 1, sub: 2, sup: 3 };
  var SCOUT_COUNTERS = [
    { trait: "경호대", min: 4, counter: "치감(모렐로노미콘)으로 회복 차단 + 집중 포커스로 앞라인 캐리(잭스·나서스) 먼저 끊기", pos: "탱커를 1열 중앙에 두고 원딜은 양 끝칸에 분산" },
    { trait: "전쟁기계", min: 4, counter: "치감 + 방깎(최후의 속삭임)으로 전쟁기계 앞라인부터 녹이기", pos: "진형을 넓게 분산해 광역 스킬을 한 명에게만 맞히기" },
    { trait: "펜타킬", min: 4, counter: "치감(모렐로노미콘)으로 아군 회복·리젠 차단 + 광역기로 뭉친 진영 노리기", pos: "딜러를 2열 안쪽에 두고 탱커를 앞에 세워 진입로 막기" },
    { trait: "학살자", min: 4, counter: "암살자 진입 주의 — 캐리를 진영 안쪽에 숨기고 군중제어로 진입 끊기", pos: "캐리를 끝칸 대신 안쪽에 두고 탱커 2명을 1열에 배치" },
    { trait: "Ionic Spark", min: 4, counter: "마법 광역 딜 — 마법 방어(드래곤 크로우)와 분산 배치로 버티기", pos: "진형을 2줄로 분산하고 캐리를 양 끝칸에 배치" },
    { trait: "하이퍼팝", min: 4, counter: "하이퍼팝 리롤 — 초반에 압박해 3성 타이밍을 늦추고 치감으로 회복 차단", pos: "탱커를 1열에 깔고 상대 캐리 앞에 붙이기" },
    { trait: "비치 팝", min: 4, counter: "비치 팝 광역 딜 — 진형을 넓게 분산하고 앞라인 탱커로 버티기", pos: "딜러를 끝칸에 분산해 광역 스킬 피격 인원 줄이기" },
    { trait: "True Damage", min: 4, counter: "True Damage 진입 — 캐리를 안쪽에 숨기고 군중제어로 진입 끊기", pos: "탱커를 양옆에 세워 캐리로 가는 길 막기" },
    { trait: "무법자", min: 4, counter: "무법자 측면 암살자 주의 — 끝칸에 캐리 숨기고 탱커로 중앙 방어", pos: "캐리를 중앙 안쪽에 두고 탱커를 양 끝칸에 배치" },
    { trait: "고풍", min: 4, counter: "고풍 원거리 캐리(자야·리 신) — 측면 진입으로 먼저 끊기", pos: "탱커 1열 중앙 · 캐리는 4열 양 끝칸에 분산" },
    { trait: "HEARTSTEEL", min: 5, counter: "하트스틸 탱커 벽 — 치감 + 방깎으로 앞라인부터 녹이고 아펠리오스 집중 포커스", pos: "탱커·암살자로 4열 아펠리오스를 먼저 노리기" },
    { trait: "신동", min: 3, counter: "신동 스케일링 — 캐리(말자하·알룬)를 먼저 끊어 성장을 늦추기", pos: "측면 진입으로 4열 캐리 집중 공격" },
    { trait: "재주꾼", min: 3, counter: "재주꾼 원거리 딜 — 측면 진입으로 캐리 먼저 끊기", pos: "탱커를 1열에 두고 캐리를 양 끝칸에 분산" },
    { trait: "신속타격대", min: 3, counter: "신속타격대 공속 캐리 — 치감 + 군중제어로 공격 속도 늦추기", pos: "탱커를 상대 캐리 앞에 붙여 딜 시간 벌기" },
    { trait: "클래식", min: 4, counter: "클래식 진 — 진의 사거리 밖에서 측면 진입으로 먼저 끊기", pos: "탱커를 1열 중앙에 두고 암살자로 4열 진을 노리기" },
    { trait: "락", min: 3, counter: "락(베인·파이크) — 치감 + 집중 포커스로 캐리 먼저 끊기", pos: "탱커를 1열에 깔고 캐리를 진영 안쪽에 두기" },
    { trait: "앙코르", min: 2, counter: "앙코르 캐리(루시안·이즈리얼) — 마법 방어와 치감으로 스킬 딜 버티기", pos: "진형을 분산해 광역 스킬을 한 명에게만 맞히기" },
    { trait: "비전 마법사", min: 2, counter: "비전 마법사 광역 딜 — 마법 방어와 분산 배치로 버티기", pos: "진형을 넓게 분산해 광역 스킬 피격 인원 줄이기" },
    { trait: "프론트맨", min: 2, counter: "프론트맨 탱커 라인 — 치감 + 방깎으로 앞라인부터 녹이기", pos: "탱커로 앞줄 받치고 원딜은 3~4열에 배치" },
    { trait: "안무가", min: 2, counter: "안무가 지원형 — 캐리 먼저 끊으면 보드 화력이 급감", pos: "측면 진입으로 4열 캐리 집중 공격" },
    { trait: "일류 비트", min: 2, counter: "일류 비트 캐리 — 치감 + 집중 포커스로 먼저 끊기", pos: "탱커를 1열에 두고 딜러를 분산" },
    { trait: "스타 제조기", min: 2, counter: "스타 제조기 캐리 — 아이템 각을 끊고 집중 포커스", pos: "탱커를 1열에 두고 캐리를 양 끝칸에 분산" },
    { trait: "매니저", min: 2, counter: "매니저 버프 — 버퍼를 먼저 끊으면 캐리 딜이 약해짐", pos: "4열 버퍼·캐리 쪽으로 측면 진입" }
  ];

  function scoutRows() {
    var c = ctx();
    if (SCOUT_CACHE && SCOUT_CACHE.src === c.comps && SCOUT_CACHE.byName === c.byName) return SCOUT_CACHE.rows;
    var rows = [];
    for (var i = 0; i < c.comps.length; i++) {
      var comp = c.comps[i];
      var units = {}, finalUnits = {};
      var addB = function (b, isFinal) {
        for (var k = 0; k < b.length; k++) {
          var u = b[k], n = BOARD_ALIAS[u.name] || u.name, role = u.role || "sub";
          if (!units[n] || (SCOUT_ROLE_RANK[role] != null && SCOUT_ROLE_RANK[role] < SCOUT_ROLE_RANK[units[n]])) units[n] = role;
          if (isFinal) finalUnits[n] = units[n];
        }
      };
      addB(comp.board || [], true);
      Object.keys(comp.levels || {}).forEach(function (k) { addB((comp.levels[k] || {}).board || [], false); });
      var traitCounts = {};
      Object.keys(units).forEach(function (n) {
        var ch = c.byName[n];
        if (!ch) return;
        splitTraits(ch.traits).forEach(function (t) {
          if (c.uniqueTraits[t] || !c.traitMin[t]) return;
          traitCounts[t] = (traitCounts[t] || 0) + 1;
        });
      });
      var activeTraits = Object.keys(traitCounts).filter(function (t) { return traitCounts[t] >= (Number(c.traitMin[t]) || 2); });
      var carries = Object.keys(finalUnits).filter(function (n) { return finalUnits[n] === "carry"; });
      if (!carries.length) carries = Object.keys(units).filter(function (n) { return units[n] === "carry"; });
      rows.push({
        idx: i, name: comp.name || "", tier: comp.tier || "", style: comp.style || "", level: comp.defaultLevel || "",
        avg: typeof comp.avg === "number" ? comp.avg : null,
        units: units, finalUnits: finalUnits, traitCounts: traitCounts, activeTraits: activeTraits, carries: carries, comp: comp
      });
    }
    SCOUT_CACHE = { src: c.comps, byName: c.byName, rows: rows };
    return rows;
  }
  function scoutTopTrait(row) {
    var best = null, bc = 0;
    Object.keys(row.traitCounts).forEach(function (t) {
      var n = row.traitCounts[t];
      if (row.activeTraits.indexOf(t) >= 0 && (n > bc || (n === bc && best && t.localeCompare(best) < 0))) { best = t; bc = n; }
    });
    if (!best) Object.keys(row.traitCounts).forEach(function (t) { var n = row.traitCounts[t]; if (n > bc) { best = t; bc = n; } });
    return best ? best + " " + bc : "";
  }
  function scoutCounterTip(row) {
    var tc = row.traitCounts || {};
    for (var i = 0; i < SCOUT_COUNTERS.length; i++) {
      var r = SCOUT_COUNTERS[i];
      if ((tc[r.trait] || 0) >= r.min) return { counter: r.counter, position: r.pos, rule: r.trait };
    }
    var carry = (row.carries && row.carries[0]) || "상대 캐리";
    return { counter: carry + " 집중 포커스 — 치감·방깎 조합으로 앞라인부터 녹이기", position: "탱커 1열 중앙 · 캐리 3~4열 분산 배치", rule: "default" };
  }
  // OCR 텍스트에서 챔피언·시너지 이름 감지 (오버레이 화면 캡처 분석)
  function scoutDetectText(text) {
    var c = ctx();
    var flat = String(text || "").toLowerCase().replace(/\s+/g, "");
    var units = [], traits = [];
    if (!flat) return { units: units, traits: traits };
    var seen = {};
    var baseMap = {};
    c.champs.forEach(function (ch) {
      var n = ch.name, base = n.replace(/\s*\(.*\)\s*$/, "");
      if (base && base !== n) (baseMap[base] = baseMap[base] || []).push(n);
    });
    var champs = c.champs.map(function (ch) { return ch.name; }).sort(function (a, b) { return b.length - a.length; });
    for (var i = 0; i < champs.length; i++) {
      var n = champs[i], key = n.toLowerCase().replace(/\s+/g, "");
      if (key && flat.indexOf(key) >= 0 && !seen[n]) { seen[n] = 1; units.push(n); }
    }
    Object.keys(baseMap).forEach(function (base) {
      var bk = base.toLowerCase().replace(/\s+/g, "");
      var any = baseMap[base].some(function (n) { return seen[n]; });
      if (!any && bk && flat.indexOf(bk) >= 0) baseMap[base].forEach(function (n) { if (!seen[n]) { seen[n] = 1; units.push(n); } });
    });
    Object.keys(BOARD_ALIAS).forEach(function (a) {
      var full = BOARD_ALIAS[a];
      if (a.length < 2) return;
      if (flat.indexOf(a.toLowerCase()) >= 0 && !seen[full]) { seen[full] = 1; units.push(full); }
    });
    var tseen = {};
    Object.keys(c.traitMin || {}).forEach(function (t) {
      if (c.uniqueTraits[t]) return;
      var tk = t.toLowerCase().replace(/\s+/g, "");
      if (tk && flat.indexOf(tk) >= 0 && !tseen[t]) { tseen[t] = 1; traits.push(t); }
    });
    return { units: units, traits: traits };
  }
  // 상대 기물/시너지 → 50덱 메타에서 상대 덱 Top N + 카운터/배치 팁 + 내 덱과 겹침 경고
  function scoutMatch(input, opts) {
    var o = opts || {};
    var rows = scoutRows();
    var units = [], traits = [], detectedText = "";
    if (typeof input === "string") {
      detectedText = input;
      var det = scoutDetectText(input);
      units = det.units; traits = det.traits;
    } else if (Array.isArray(input)) {
      units = input;
    } else if (input && typeof input === "object") {
      units = input.units || []; traits = input.traits || [];
    }
    var uSeen = {}, uList = [];
    (units || []).forEach(function (n) {
      if (!n) return;
      var name = BOARD_ALIAS[String(n).trim()] || String(n).trim();
      if (!uSeen[name]) { uSeen[name] = 1; uList.push(name); }
    });
    var tSeen = {}, tList = [];
    (traits || []).forEach(function (t) {
      t = String(t || "").trim();
      if (t && !tSeen[t]) { tSeen[t] = 1; tList.push(t); }
    });

    var myChamps = [];
    (o.myChamps || []).forEach(function (n) {
      var name = BOARD_ALIAS[n] || n;
      if (!myChamps.some(function (x) { return x.name === name; })) myChamps.push({ name: name });
    });
    var myRow = null;
    if (o.myDeckIdx != null && rows[o.myDeckIdx]) myRow = rows[o.myDeckIdx];
    else if (o.myDeckIdx == null && o.inferMyDeck && myChamps.length) {
      var best = null, bestHit = 0;
      rows.forEach(function (row) {
        var hit = 0;
        myChamps.forEach(function (m) {
          if (row.units[m.name]) hit += 2;
          if (row.name.indexOf(m.name) >= 0) hit += 1;
        });
        var tro = TIER_ORDER[row.tier] != null ? TIER_ORDER[row.tier] : 9;
        var tbo = best && TIER_ORDER[best.tier] != null ? TIER_ORDER[best.tier] : 9;
        if (hit > bestHit || (hit === bestHit && hit > 0 && best && tro < tbo)) { best = row; bestHit = hit; }
      });
      if (best) myRow = best;
    }
    var myDeckUnits = myRow ? myRow.units : {};
    var myChampSet = {};
    myChamps.forEach(function (m) { myChampSet[m.name] = 1; });

    var hasUnits = uList.length > 0, hasTraits = tList.length > 0;
    var matches = [];
    rows.forEach(function (row) {
      var uScore = 0, matchedUnits = [], missedUnits = [];
      uList.forEach(function (n) {
        var role = row.units[n];
        if (!role) { missedUnits.push(n); return; }
        var w = role === "carry" ? 3 : (role === "tank" ? 2.2 : 1.6);
        if (!row.finalUnits[n]) w *= 0.75;
        uScore += w;
        matchedUnits.push({ name: n, role: role, final: !!row.finalUnits[n] });
      });
      var tScore = 0, matchedTraits = [];
      tList.forEach(function (t) {
        if (row.activeTraits.indexOf(t) >= 0) { tScore += 2.5; matchedTraits.push({ trait: t, active: true, count: row.traitCounts[t] || 0 }); }
        else if ((row.traitCounts[t] || 0) > 0) { tScore += 1.2; matchedTraits.push({ trait: t, active: false, count: row.traitCounts[t] || 0 }); }
      });
      if (!matchedUnits.length && !matchedTraits.length) return;
      var evU = uList.length <= 1 ? 0.6 : (uList.length === 2 ? 0.8 : 1.0);
      var rawU = hasUnits ? (0.65 * Math.min(1, uScore / (3 * uList.length)) + 0.35 * (matchedUnits.length / uList.length)) * evU : 0;
      var evT = tList.length <= 1 ? 0.5 : (tList.length === 2 ? 0.7 : (tList.length === 3 ? 0.85 : 1.0));
      var rawT = hasTraits ? (0.65 * Math.min(1, tScore / (2.5 * tList.length)) + 0.35 * (matchedTraits.length / tList.length)) * evT : 0;
      var conf = (hasUnits && hasTraits) ? (0.75 * rawU + 0.25 * rawT) : (hasUnits ? rawU : rawT);
      var overlap = [];
      matchedUnits.forEach(function (m) {
        var mineChamp = !!myChampSet[m.name];
        var mineDeck = !!myDeckUnits[m.name];
        if (mineChamp || mineDeck) overlap.push({ name: m.name, role: m.role, mineChamp: mineChamp, mineDeck: mineDeck });
      });
      var ct = scoutCounterTip(row);
      var nameBonus = 0;
      uList.forEach(function (n) {
        var base = n.replace(/\s*\(.*\)\s*$/, "");
        if (row.name.indexOf(n) >= 0 || (base && row.name.indexOf(base) >= 0)) nameBonus += 1.5;
      });
      matches.push({
        idx: row.idx, name: row.name, tier: row.tier, tierLabel: TIER_LABEL[row.tier] || row.tier,
        style: row.style, level: row.level, avg: row.avg,
        score: Math.round((uScore + tScore + nameBonus) * 100) / 100,
        confidence: Math.round(conf * 100),
        matchedUnits: matchedUnits, missedUnits: missedUnits, matchedTraits: matchedTraits,
        carries: row.carries.slice(0, 3), topTrait: scoutTopTrait(row),
        overlap: overlap, overlapWarning: overlap.length > 0,
        overlapNames: overlap.map(function (x) { return x.name; }),
        counter: ct.counter, position: ct.position, rule: ct.rule,
        tip: "카운터: " + ct.counter + " · 배치: " + ct.position
      });
    });
    matches.sort(function (a, b) {
      if (b.confidence !== a.confidence) return b.confidence - a.confidence;
      if (b.score !== a.score) return b.score - a.score;
      var ta = TIER_ORDER[a.tier] != null ? TIER_ORDER[a.tier] : 9, tb = TIER_ORDER[b.tier] != null ? TIER_ORDER[b.tier] : 9;
      if (ta !== tb) return ta - tb;
      var aa = a.avg == null ? 9 : a.avg, ba = b.avg == null ? 9 : b.avg;
      return aa - ba;
    });
    var limit = o.limit || 3;
    var top = matches.slice(0, limit);
    return {
      detected: { units: uList, traits: tList }, text: detectedText,
      myDeck: myRow ? { idx: myRow.idx, name: myRow.name, tier: myRow.tier, units: Object.keys(myRow.finalUnits) } : null,
      myChamps: myChamps.map(function (m) { return m.name; }),
      matches: top, total: matches.length,
      overlapWarning: top.some(function (m) { return m.overlapWarning; })
    };
  }
  // Riot ID("닉네임#KR1") 목록 파싱 — 줄바꿈·쉼표·세미콜론 구분 · #태그 없으면 KR1 자동 · 최대 7명
  function parseRiotIds(text) {
    var raw = String(text || "").replace(/＃/g, "#").split(/[\n,;]+/);
    var entries = [], seen = {}, extra = 0;
    raw.forEach(function (part) {
      var s = String(part).trim();
      if (!s) return;
      var idx = s.lastIndexOf("#");
      var name = "", tag = "", assumed = false;
      if (idx > 0) { name = s.slice(0, idx).trim(); tag = s.slice(idx + 1).trim(); }
      else { name = s; assumed = true; }
      if (!name) return;
      if (name.length > 16) name = name.slice(0, 16);
      tag = tag.replace(/[^0-9A-Za-z]/g, "").toUpperCase().slice(0, 5);
      if (!tag) { tag = "KR1"; assumed = true; }
      var key = (name + "#" + tag).toLowerCase();
      if (seen[key]) return;
      seen[key] = 1;
      if (entries.length >= 7) { extra += 1; return; }
      entries.push({ gameName: name, tagLine: tag, riotId: name + "#" + tag, assumedTag: assumed });
    });
    return { entries: entries, count: entries.length, extra: extra };
  }
  // 상대 프로필 1탭 링크 (OP.GG TFT · tactics.tools · lolchess) — 전부 공개 페이지
  function riotLinks(entry, region) {
    var en = typeof entry === "string" ? (parseRiotIds(entry).entries[0] || null) : entry;
    if (!en || !en.gameName) return null;
    var reg = String(region || "kr").toLowerCase().replace(/[^a-z0-9]/g, "") || "kr";
    if (reg.length < 2 || reg.length > 4) reg = "kr";
    var g = encodeURIComponent(en.gameName), t = encodeURIComponent(en.tagLine);
    return {
      opgg: "https://op.gg/tft/summoners/" + reg + "/" + g + "-" + t,
      tactics: "https://tactics.tools/player/" + reg + "/" + g + "/" + t,
      lolchess: "https://lolchess.gg/profile/" + reg + "/" + g + "-" + t
    };
  }

  // ---------------------------------------------------------------- UI
  var LS_KEYS = { champs: "tft_starter_champs", comps: "tft_starter_comps", items: "tft_starter_items", stage: "tft_starter_stage" };
  var DEFAULT_PRESET = [{ name: "루시안", star: 2, qty: 1 }, { name: "잭스", star: 1, qty: 1 }];
  var ui = { selected: null, comps: null, picked: null, query: "", cost: "all", showAllItems: false, stage: "auto", bound: false };

  function lsGet(k) {
    try { return localStorage.getItem(k); } catch (e) { return null; }
  }
  function lsSet(k, v) {
    try { localStorage.setItem(k, v); } catch (e) {}
  }
  function lsDel(k) {
    try { localStorage.removeItem(k); } catch (e) {}
  }
  function ensureUi() {
    if (ui.selected) return;
    loadUiState();
  }
  function loadUiState() {
    var sel = null, cc = {}, pk = null;
    try { sel = JSON.parse(lsGet(LS_KEYS.champs) || "null"); } catch (e) { sel = null; }
    try { cc = JSON.parse(lsGet(LS_KEYS.comps) || "null") || {}; } catch (e) { cc = {}; }
    try { pk = JSON.parse(lsGet(LS_KEYS.items) || "null"); } catch (e) { pk = null; }
    ui.selected = Array.isArray(sel) ? normalizeSelected(sel) : normalizeSelected(DEFAULT_PRESET);
    ui.comps = normalizeComps(cc);
    // 예전 저장 형식(이름 배열 ["무한의 대검", ...])과 새 형식({name: 장수}) 둘 다 읽는다
    var np = normalizePicked(pk || []);
    var itemNames = (ctx() || {}).itemNames || {};
    var hasItems = Object.keys(itemNames).length > 0;
    var fp = {};
    Object.keys(np).forEach(function (n) { if (!hasItems || itemNames[n]) fp[n] = np[n]; });
    ui.picked = fp;
    ui.query = "";
    ui.cost = "all";
    ui.showAllItems = false;
    ui.stage = unlockStageKey(lsGet(LS_KEYS.stage) || "auto");
  }
  function saveUi() {
    lsSet(LS_KEYS.champs, JSON.stringify(ui.selected || []));
    lsSet(LS_KEYS.comps, JSON.stringify(ui.comps || {}));
    lsSet(LS_KEYS.items, JSON.stringify(ui.picked || {}));
    lsSet(LS_KEYS.stage, unlockStageKey(ui.stage));
  }
  function resetStarter() {
    ui.selected = normalizeSelected(DEFAULT_PRESET);
    ui.comps = {};
    ui.picked = {};
    ui.query = "";
    ui.cost = "all";
    ui.showAllItems = false;
    saveUi();
    renderStarterTab();
  }

  // ---- state mutations (render 포함)
  // 탭=추가 · 이미 고른 기물을 다시 탭하면 같은 기물 장수(qty) +1 (최대 9장 · 5종 제한과 별개)
  function addChamp(name) {
    ensureUi();
    if (!name || !ctx().byName[name]) return;
    var cur = null;
    ui.selected.forEach(function (s) { if (s.name === name) cur = s; });
    if (cur) {
      cur.qty = Math.min(MAX_COPIES, (cur.qty || 1) + 1);
      saveUi(); renderStarterTab();
      return;
    }
    if (ui.selected.length >= MAX_CHAMPS) return;
    ui.selected.push({ name: name, star: 1, qty: 1 });
    saveUi(); renderStarterTab();
  }
  // − 버튼: 장수 2장 이상이면 1장 빼기, 1장일 때는 기물 빼기
  function subChamp(name) {
    ensureUi();
    var cur = null;
    ui.selected.forEach(function (s) { if (s.name === name) cur = s; });
    if (!cur) return;
    if ((cur.qty || 1) > 1) cur.qty -= 1;
    else ui.selected = ui.selected.filter(function (s) { return s.name !== name; });
    saveUi(); renderStarterTab();
  }
  // ★ 버튼: 1★ → 2★ → 3★ → 1★
  function toggleStar(name) {
    ensureUi();
    ui.selected.forEach(function (s) { if (s.name === name) s.star = s.star === 1 ? 2 : (s.star === 2 ? 3 : 1); });
    saveUi(); renderStarterTab();
  }
  function removeChamp(name) {
    ensureUi();
    ui.selected = ui.selected.filter(function (s) { return s.name !== name; });
    saveUi(); renderStarterTab();
  }
  function addComp(cid) {
    ensureUi();
    var c = ctx();
    var ok = c.components.some(function (x) { return x.id === cid; });
    if (!ok) return;
    ui.comps[cid] = Math.min(MAX_COMPS, (ui.comps[cid] || 0) + 1);
    saveUi(); renderStarterTab();
  }
  function removeComp(cid) {
    ensureUi();
    if (!ui.comps[cid]) return;
    ui.comps[cid] -= 1;
    if (ui.comps[cid] <= 0) delete ui.comps[cid];
    saveUi(); renderStarterTab();
  }
  // 완성템 칩 탭=+1 (최대 4장) · − 버튼=−1 (0장이면 목록에서 빠짐)
  function addItem(name) {
    ensureUi();
    if (!ctx().itemNames[name]) return;
    ui.picked[name] = Math.min(MAX_ITEM_QTY, (ui.picked[name] || 0) + 1);
    saveUi(); renderStarterTab();
  }
  function subItem(name) {
    ensureUi();
    if (!ui.picked[name]) return;
    if (ui.picked[name] > 1) ui.picked[name] -= 1;
    else delete ui.picked[name];
    saveUi(); renderStarterTab();
  }
  function applyPreset() {
    ensureUi();
    ui.selected = normalizeSelected(DEFAULT_PRESET);
    saveUi(); renderStarterTab();
  }

  // ---- CSS (한 번만 주입 · 웹/미니앱 공통 변수 사용)
  var STYLE_ID = "tftStarterStyle";
  function ensureStyle() {
    try {
      if (document.getElementById(STYLE_ID)) return;
      var css = ""
        + ".st-root{display:flex;flex-direction:column;gap:12px;min-width:0}"
        + ".st-card{background:var(--card);border-radius:16px;padding:13px 13px 14px;min-width:0}"
        + ".st-head{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:6px;margin-bottom:8px}"
        + ".st-title{margin:0;font-size:14.5px;font-weight:800;letter-spacing:-.01em}"
        + ".st-sub{font-size:11.5px;font-weight:600;color:var(--quiet);margin-left:4px}"
        + ".st-head-actions{display:flex;flex-wrap:wrap;gap:6px}"
        + ".st-chip{appearance:none;border:0;border-radius:999px;background:var(--fill);color:var(--text);font:inherit;font-size:12px;font-weight:700;min-height:36px;padding:0 11px;cursor:pointer;white-space:nowrap}"
        + ".st-chip:active{transform:scale(.97)}"
        + ".st-chip.on{background:#2563EB;color:#fff}"
        + ".st-sel{display:flex;flex-wrap:wrap;gap:6px;align-items:center;min-height:40px;margin-bottom:8px}"
        + ".st-selchip{display:inline-flex;align-items:stretch;border-radius:12px;overflow:hidden;background:#2563EB;color:#fff;font-size:13px;font-weight:800;max-width:100%;min-width:0}"
        + ".st-selchip.dup{box-shadow:inset 0 0 0 2px #F59E0B}"
        + ".st-selchip .st-sel-name{border:0;background:transparent;color:#fff;font:inherit;padding:0 9px;min-height:44px;display:inline-flex;align-items:center;gap:4px;cursor:pointer;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}"
        + ".st-selchip .st-sel-name b{font-size:10.5px;font-weight:700;opacity:.82;flex:none}"
        + ".st-selchip .st-star,.st-selchip .st-minus,.st-selchip .st-plus,.st-selchip .st-x{border:0;background:rgba(255,255,255,.16);color:#fff;font:inherit;font-size:13px;font-weight:800;min-width:38px;min-height:44px;padding:0;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;border-left:1px solid rgba(255,255,255,.22);flex:none}"
        + ".st-selchip .st-star{min-width:40px;font-size:12px}"
        + ".st-selchip .st-minus,.st-selchip .st-plus{font-size:17px;line-height:1}"
        + ".st-selchip .st-x{font-size:15px;min-width:36px}"
        + ".st-selchip button:active{background:rgba(255,255,255,.34)}"
        + ".st-selchip button:disabled{opacity:.35;cursor:default}"
        + ".st-selchip .st-qty{display:inline-flex;align-items:center;justify-content:center;min-width:30px;padding:0 4px;font-size:12px;font-weight:800;background:rgba(0,0,0,.16);flex:none}"
        + ".st-selchip .st-qty.dup{background:#F59E0B;color:#111827}"
        + ".st-dupnote{font-size:11px;line-height:1.45;color:var(--quiet);margin:-2px 0 8px}"
        + ".st-empty{font-size:12.5px;color:var(--quiet)}"
        + ".st-tools{display:flex;flex-direction:column;gap:7px;margin-bottom:8px;min-width:0}"
        + ".st-costbar{display:flex;flex-wrap:wrap;gap:5px}"
        + ".st-search{width:100%;min-height:44px;border:0;border-radius:12px;background:var(--fill);color:var(--text);font:inherit;font-size:13px;padding:0 12px}"
        + ".st-search::placeholder{color:var(--faint)}"
        + ".st-pick{display:grid;grid-template-columns:repeat(auto-fill,minmax(92px,1fr));gap:5px;max-height:228px;overflow-y:auto;padding:2px 1px}"
        + ".st-champ{appearance:none;border:0;border-radius:11px;background:var(--fill);color:var(--text);font:inherit;min-height:44px;padding:4px 6px;display:flex;align-items:center;justify-content:space-between;gap:4px;cursor:pointer;min-width:0}"
        + ".st-champ.on{background:#2563EB;color:#fff}"
        + ".st-champ-name{font-size:12.5px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}"
        + ".st-champ-qty{flex:none;font-size:10px;font-weight:800;background:#F59E0B;color:#111827;border-radius:999px;padding:1px 5px}"
        + ".st-champ-cost{font-size:10.5px;font-weight:800;opacity:.72;flex:none}"
        + ".st-compgrid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:5px;margin-bottom:10px}"
        + "@media(max-width:360px){.st-compgrid{grid-template-columns:repeat(2,minmax(0,1fr))}}"
        + ".st-comp{display:flex;min-width:0}"
        + ".st-comp-main{flex:1;min-width:0;min-height:46px;border:0;border-radius:11px;background:var(--fill);color:var(--text);font:inherit;font-size:12px;font-weight:800;padding:3px 4px;cursor:pointer;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;line-height:1.15}"
        + ".st-comp.on .st-comp-main{background:#2563EB;color:#fff;border-radius:11px 0 0 11px}"
        + ".st-comp-main small{font-size:10px;font-weight:700;opacity:.72}"
        + ".st-comp-minus{flex:none;width:30px;min-height:46px;border:0;border-radius:0 11px 11px 0;background:#1D4ED8;color:#fff;font:inherit;font-size:16px;font-weight:800;cursor:pointer}"
        + ".st-subhead{display:flex;align-items:center;justify-content:space-between;gap:6px;font-size:12px;font-weight:800;color:var(--quiet);margin:2px 0 6px}"
        + ".st-chips{display:flex;flex-wrap:wrap;gap:5px}"
        + ".st-itemwrap{display:inline-flex;align-items:stretch;max-width:100%;min-width:0}"
        + ".st-itemchip{appearance:none;border:0;border-radius:999px;background:var(--fill);color:var(--text);font:inherit;font-size:12px;font-weight:700;min-height:40px;padding:0 11px;cursor:pointer;display:inline-flex;align-items:center;gap:4px;white-space:nowrap;max-width:100%}"
        + ".st-itemchip.on{background:#15803D;color:#fff}"
        + ".st-itemwrap.on .st-itemchip{border-radius:999px 0 0 999px;padding-right:8px}"
        + ".st-itemchip small{font-size:10px;font-weight:800;opacity:.8}"
        + ".st-itemchip .st-iqty{font-size:10.5px;font-weight:800;background:#F59E0B;color:#111827;border-radius:999px;padding:1px 5px;margin-left:2px}"
        + ".st-itemminus{appearance:none;border:0;border-left:1px solid rgba(255,255,255,.25);border-radius:0 999px 999px 0;background:#166534;color:#fff;font:inherit;font-size:17px;font-weight:800;min-width:36px;min-height:40px;cursor:pointer;padding:0;line-height:1}"
        + ".st-itemminus:active{transform:scale(.97)}"
        + ".st-extra{display:flex;flex-wrap:wrap;gap:5px;margin-top:6px;padding-top:6px;border-top:1px solid rgba(127,127,127,.2)}"
        + ".st-traitlist{display:flex;flex-direction:column;gap:6px}"
        + ".st-trait{border-radius:12px;background:var(--fill);padding:7px 9px}"
        + ".st-trait.active{box-shadow:inset 3px 0 0 #16A34A}"
        + ".st-trait.close{box-shadow:inset 3px 0 0 #D97706}"
        + ".st-trait.far{opacity:.72}"
        + ".st-trait-top{display:flex;flex-wrap:wrap;align-items:center;gap:6px;font-size:13px}"
        + ".st-trait-top b{font-weight:800}"
        + ".st-trait-cnt{font-size:12px;font-weight:800;color:var(--quiet)}"
        + ".st-tag{font-size:10.5px;font-weight:800;border-radius:999px;padding:1px 7px;background:rgba(127,127,127,.18);color:var(--quiet)}"
        + ".st-trait.active .st-tag{background:var(--good-bg);color:var(--good)}"
        + ".st-trait.close .st-tag{background:var(--warn-bg);color:var(--warn)}"
        + ".st-nextrow{display:flex;flex-wrap:wrap;align-items:center;gap:5px;margin-top:6px}"
        + ".st-nextlbl{font-size:11px;font-weight:700;color:var(--quiet)}"
        + ".st-next{appearance:none;border:0;border-radius:999px;background:var(--card);color:var(--text);font:inherit;font-size:12px;font-weight:700;min-height:36px;padding:0 10px;cursor:pointer;display:inline-flex;align-items:center;gap:3px}"
        + ".st-next i{font-style:normal;font-size:10px;font-weight:800;color:var(--faint)}"
        + ".st-next em{font-style:normal;font-size:9.5px;font-weight:800;color:var(--warn)}"
        + ".st-linkers{margin-top:8px;font-size:12px;color:var(--text);background:var(--fill);border-radius:10px;padding:7px 9px;line-height:1.5}"
        + ".st-linkers b{font-weight:800}"
        + ".st-slams{display:flex;flex-direction:column;gap:6px}"
        + ".st-slam{border-radius:12px;background:var(--fill);padding:8px 10px}"
        + ".st-slam-head{display:flex;flex-wrap:wrap;align-items:center;gap:6px;font-size:13px}"
        + ".st-slam-head b{font-weight:800}"
        + ".st-slam-recipe{font-size:11.5px;font-weight:700;color:var(--quiet)}"
        + ".st-slam-meta{font-size:11px;font-weight:700;color:var(--quiet);margin-left:auto}"
        + ".st-slam-note{font-size:12px;color:var(--quiet);margin-top:3px;line-height:1.45}"
        + ".st-slam-holder{font-size:12px;margin-top:4px;color:var(--text)}"
        + ".st-slam-holder b{font-weight:800;color:#2563EB}"
        + "@media(prefers-color-scheme:dark){.st-slam-holder b{color:#93C5FD}}"
        + ".st-tbadge{flex:none;display:inline-flex;align-items:center;justify-content:center;min-width:26px;height:22px;padding:0 5px;border-radius:7px;font-size:11px;font-weight:800;background:#334155;color:#e2e8f0}"
        + ".st-tbadge.tOP{background:#DC2626;color:#fff}.st-tbadge.tS{background:#D97706;color:#fff}"
        + ".st-tbadge.tA{background:#2563EB;color:#fff}.st-tbadge.tB{background:#475569;color:#fff}"
        + ".st-tbadge.tC{background:#64748B;color:#fff}.st-tbadge.tX{background:#7F1D1D;color:#fecaca}"
        + ".st-comps{display:flex;flex-direction:column;gap:8px}"
        + ".st-deck{border-radius:13px;background:var(--fill);padding:10px 10px 9px;min-width:0}"
        + ".st-deck:first-child{outline:2px solid #2563EB;outline-offset:-2px}"
        + ".st-deck-head{display:flex;flex-wrap:wrap;align-items:center;gap:6px;min-width:0}"
        + ".st-rank{flex:none;width:22px;height:22px;border-radius:999px;background:var(--key);color:var(--on-key);font-size:11.5px;font-weight:800;display:inline-flex;align-items:center;justify-content:center}"
        + ".st-deck-name{font-size:13.5px;font-weight:800;min-width:0;overflow-wrap:anywhere}"
        + ".st-match{margin-left:auto;flex:none;font-size:11.5px;font-weight:800;border-radius:999px;padding:2px 9px;background:var(--good-bg);color:var(--good)}"
        + ".st-deck-meta{font-size:11.5px;font-weight:700;color:var(--quiet);margin:5px 0 5px}"
        + ".st-deck-row{font-size:12px;line-height:1.5;color:var(--text);margin-top:2px;overflow-wrap:anywhere}"
        + ".st-k{display:inline-block;font-size:10.5px;font-weight:800;color:var(--quiet);background:var(--card);border-radius:6px;padding:1px 6px;margin-right:4px}"
        + ".st-deck-row em{font-style:normal;font-weight:800;color:var(--good)}"
        + ".st-deck-row em.inc{color:var(--warn)}"
        + ".st-pair{font-style:normal;font-weight:800;color:var(--warn);background:var(--warn-bg);border-radius:999px;padding:0 6px;margin-right:4px}"
        + ".st-tip{margin-top:6px;font-size:12px;font-weight:700;line-height:1.45;color:var(--text);background:var(--card);border-radius:10px;padding:6px 8px}"
        + ".st-note{font-size:11px;line-height:1.5;color:var(--faint);margin-top:9px}"
        + ".st-hint{font-size:12.5px;color:var(--quiet);margin:2px 0}"
        + ".st-scrollhint{font-size:11.5px;color:var(--quiet);margin-top:6px}"
        // v1.0.6 해금 경고 · 스테이지 칩
        + ".st-stagebar{display:flex;flex-wrap:wrap;gap:5px;align-items:center;margin:0 0 8px}"
        + ".st-stagebar .st-lbl{font-size:11px;font-weight:800;color:var(--quiet)}"
        + ".st-stagechip{appearance:none;border:0;border-radius:999px;background:var(--fill);color:var(--text);font:inherit;font-size:11.5px;font-weight:700;min-height:34px;padding:0 10px;cursor:pointer;white-space:nowrap}"
        + ".st-stagechip.on{background:#2563EB;color:#fff}"
        + ".st-stagechip:active{transform:scale(.97)}"
        + ".ul-block{margin-top:7px;border-radius:11px;background:rgba(127,127,127,.12);padding:8px 9px;min-width:0}"
        + ".ul-head{display:flex;flex-wrap:wrap;align-items:center;gap:5px;font-size:11.5px;margin-bottom:4px}"
        + ".ul-head b{font-weight:800}"
        + ".ul-sum{font-weight:800;border-radius:999px;padding:1px 7px;background:rgba(127,127,127,.16);color:var(--quiet);font-size:10.5px;overflow-wrap:anywhere}"
        + ".ul-sum.critical{background:rgba(220,38,38,.18);color:#f87171}"
        + ".ul-sum.warn{background:var(--warn-bg);color:var(--warn)}"
        + ".ul-stage{font-size:10.5px;font-weight:700;color:var(--quiet);margin-left:auto}"
        + ".ul-rows{display:flex;flex-direction:column;gap:4px}"
        + ".ul-row{border-radius:9px;background:var(--card);padding:5px 7px;font-size:11.5px;line-height:1.4;min-width:0}"
        + ".ul-row.critical{box-shadow:inset 3px 0 0 #DC2626}"
        + ".ul-row.warn{box-shadow:inset 3px 0 0 #D97706}"
        + ".ul-row.overdue{opacity:.94;box-shadow:inset 3px 0 0 #7F1D1D}"
        + ".ul-line{display:flex;flex-wrap:wrap;align-items:center;gap:4px}"
        + ".ul-ico{flex:none}"
        + ".ul-name{font-weight:800;overflow-wrap:anywhere}"
        + ".ul-dl{flex:none;font-size:10.5px;font-weight:800;border-radius:999px;padding:1px 6px;background:rgba(37,99,235,.16);color:#3B82F6}"
        + ".ul-row.critical .ul-dl,.ul-row.overdue .ul-dl{background:rgba(220,38,38,.2);color:#DC2626}"
        + ".ul-row.warn .ul-dl{background:var(--warn-bg);color:var(--warn)}"
        + ".ul-rel,.ul-cost{font-size:10px;font-weight:800;color:var(--quiet);border-radius:999px;padding:1px 6px;background:rgba(127,127,127,.16)}"
        + ".ul-cond{color:var(--quiet);margin-top:1px;overflow-wrap:anywhere}"
        + ".ul-alert{font-weight:700;color:var(--text);margin-top:2px;overflow-wrap:anywhere}"
        + ".ul-row.critical .ul-alert,.ul-row.overdue .ul-alert{color:#DC2626}"
        + ".ul-row.warn .ul-alert{color:var(--warn)}"
        + "@media(prefers-color-scheme:dark){.ul-row.critical .ul-alert,.ul-row.overdue .ul-alert{color:#FCA5A5}.ul-dl{color:#93C5FD}.ul-row.critical .ul-dl,.ul-row.overdue .ul-dl{color:#FCA5A5}.ul-sum.critical{color:#FCA5A5}}"
        // v1.0.6 스카우팅
        + ".sc-root{}"
        + ".sc-intro .st-note{font-size:11.5px;line-height:1.5;color:var(--quiet)}"
        + ".sc-my{margin-top:7px;font-size:12px;font-weight:700;background:var(--fill);border-radius:10px;padding:6px 8px;overflow-wrap:anywhere}"
        + ".sc-traits{display:flex;flex-wrap:wrap;gap:5px;margin-bottom:8px;align-items:center}"
        + ".sc-tchip{appearance:none;border:0;border-radius:999px;background:var(--warn-bg);color:var(--warn);font:inherit;font-size:11.5px;font-weight:800;min-height:34px;padding:0 10px;cursor:pointer}"
        + ".sc-results{display:flex;flex-direction:column;gap:7px;margin-top:10px}"
        + ".sc-detect{font-size:11.5px;font-weight:700;color:var(--quiet);overflow-wrap:anywhere}"
        + ".sc-match{border-radius:13px;background:var(--fill);padding:10px 10px 9px;min-width:0;box-shadow:inset 3px 0 0 #2563EB}"
        + ".sc-match.overlap{box-shadow:inset 3px 0 0 #D97706}"
        + ".sc-row{font-size:12px;line-height:1.5;margin-top:2px;overflow-wrap:anywhere}"
        + ".sc-overlap{margin-top:5px;font-size:12px;font-weight:800;line-height:1.45;border-radius:9px;padding:5px 8px;background:var(--warn-bg);color:var(--warn);overflow-wrap:anywhere}"
        + ".sc-textarea{width:100%;min-height:76px;border:0;border-radius:11px;background:var(--fill);color:var(--text);font:inherit;font-size:13px;line-height:1.45;padding:9px 10px;resize:vertical;box-sizing:border-box}"
        + ".sc-riotlist{display:flex;flex-direction:column;gap:6px;margin-top:8px}"
        + ".sc-riot{border-radius:11px;background:var(--fill);padding:7px 9px;min-width:0}"
        + ".sc-riot-name{display:flex;flex-wrap:wrap;align-items:center;gap:4px;font-size:12.5px;min-width:0;overflow-wrap:anywhere}"
        + ".sc-riot-name b{font-weight:800}"
        + ".sc-riot-name em{font-style:normal;font-size:10px;font-weight:800;color:var(--quiet);background:rgba(127,127,127,.16);border-radius:999px;padding:1px 6px}"
        + ".sc-links{display:flex;flex-wrap:wrap;gap:5px;margin-top:5px}"
        + ".sc-link{display:inline-flex;align-items:center;min-height:36px;padding:0 11px;border-radius:999px;background:var(--card);color:var(--text);font-size:12px;font-weight:800;text-decoration:none}"
        + ".sc-link:active{transform:scale(.97)}";
      var el = document.createElement("style");
      el.id = STYLE_ID;
      el.textContent = css;
      (document.head || document.body).appendChild(el);
    } catch (e) {}
  }

  function costText(n) { return n ? n + "코" : ""; }
  function tierBadge(tier) {
    var label = TIER_LABEL[tier] || tier || "-";
    var cls = tier === "X" ? "X" : (tier || "C");
    return '<span class="st-tbadge t' + esc(cls) + '">' + esc(label) + "</span>";
  }

  function selectedHtml() {
    if (!ui.selected.length) return '<span class="st-empty">기물을 탭하면 추가됩니다. (최대 5명 · 같은 기물을 다시 탭하거나 + 로 장수 추가 · ★ 칩으로 1★→2★→3★)</span>';
    var c = ctx();
    return ui.selected.map(function (s) {
      var ch = c.byName[s.name] || {};
      var qty = s.qty || 1;
      var dup = qty >= 2;
      return '<span class="st-selchip' + (dup ? " dup" : "") + '" data-name="' + esc(s.name) + '">'
        + '<button type="button" class="st-sel-name" data-act="champ-toggle" data-name="' + esc(s.name) + '" title="탭해서 별 등급 변경 (1★→2★→3★)">'
        + esc(s.name) + ' <b>' + esc(costText(Number(ch.cost) || 0)) + "</b></button>"
        + '<button type="button" class="st-star" data-act="champ-star" data-name="' + esc(s.name) + '" aria-label="' + esc(s.name) + ' 별 등급 변경 (현재 ' + s.star + '★)">' + s.star + "★</button>"
        + '<button type="button" class="st-minus" data-act="champ-sub" data-name="' + esc(s.name) + '" aria-label="' + esc(s.name) + (qty <= 1 ? " 빼기" : " 한 장 빼기") + '">−</button>'
        + '<span class="st-qty' + (dup ? " dup" : "") + '" aria-label="' + esc(s.name) + " " + qty + '장">×' + qty + "</span>"
        + '<button type="button" class="st-plus" data-act="champ-add-copy" data-name="' + esc(s.name) + '" aria-label="' + esc(s.name) + ' 한 장 추가"' + (qty >= MAX_COPIES ? " disabled" : "") + ">+</button>"
        + '<button type="button" class="st-x" data-act="champ-remove" data-name="' + esc(s.name) + '" aria-label="' + esc(s.name) + ' 전부 빼기">×</button>'
        + "</span>";
    }).join("");
  }

  function filteredChampions(query, cost) {
    var c = ctx();
    var rawQ = String(query || "").trim();
    var q = rawQ.toLowerCase();
    var koFromEng = rawQ && /^[a-zA-Z\s]+$/.test(rawQ) ? engToKo(rawQ) : "";
    var isCho = rawQ && /^[ㄱ-ㅎ\s]+$/.test(rawQ);
    var out = c.champs.filter(function (ch) {
      if (cost && cost !== "all" && String(ch.cost) !== String(cost)) return false;
      if (!q) return true;
      var hay = (ch.name + " " + (ch.traits || "") + " " + (ch.role || "")).toLowerCase();
      if (hay.indexOf(q) >= 0) return true;
      if (koFromEng && hay.indexOf(koFromEng.toLowerCase()) >= 0) return true;
      if (isCho && getChoseong(ch.name + " " + (ch.traits || "")).indexOf(rawQ.replace(/\s+/g, "")) >= 0) return true;
      return false;
    });
    out.sort(function (a, b) {
      var ca = Number(a.cost) || 0, cb = Number(b.cost) || 0;
      if (ca !== cb) return ca - cb;
      return String(a.name).localeCompare(String(b.name));
    });
    return out;
  }

  function pickerHtml() {
    var list = filteredChampions(ui.query, ui.cost);
    var selMap = {};
    ui.selected.forEach(function (s) { selMap[s.name] = s.qty || 1; });
    if (!list.length) return '<div class="st-hint">검색 결과가 없어요. (한글 · 초성 ㅈㅅ · 영타 fn)</div>';
    return list.map(function (ch) {
      var qty = selMap[ch.name] || 0;
      var on = qty > 0;
      var un = ch.note && String(ch.note).indexOf("해금") >= 0;
      return '<button type="button" class="st-champ' + (on ? " on" : "") + '" data-act="champ-add" data-name="' + esc(ch.name) + '" aria-pressed="' + (on ? "true" : "false") + '" title="' + (on ? "탭해서 한 장 더 추가 (현재 " + qty + "장)" : "탭해서 추가") + '">'
        + '<span class="st-champ-name">' + esc(ch.name) + (un ? " <em style=\"font-style:normal;font-size:9.5px;opacity:.75\">해금</em>" : "") + "</span>"
        + (qty >= 2 ? '<span class="st-champ-qty">×' + qty + "</span>" : "")
        + '<span class="st-champ-cost">' + esc(costText(Number(ch.cost) || 0)) + "</span></button>";
    }).join("");
  }

  function compsHtml() {
    var c = ctx();
    return c.components.map(function (x) {
      var n = ui.comps[x.id] || 0;
      return '<div class="st-comp' + (n ? " on" : "") + '">'
        + '<button type="button" class="st-comp-main" data-act="comp-add" data-id="' + esc(x.id) + '">'
        + '<span>' + esc(x.name) + "</span>" + (n ? "<small>×" + n + "</small>" : "<small>" + esc(x.role || "") + "</small>") + "</button>"
        + (n ? '<button type="button" class="st-comp-minus" data-act="comp-sub" data-id="' + esc(x.id) + '" aria-label="' + esc(x.name) + ' 1개 빼기">−</button>' : "")
        + "</div>";
    }).join("");
  }

  function itemsHtml() {
    var c = ctx();
    function chip(name) {
      var it = null;
      for (var i = 0; i < c.slamItems.length; i++) if (c.slamItems[i].name === name) it = c.slamItems[i];
      var q = ui.picked[name] || 0;
      var on = q > 0;
      return '<span class="st-itemwrap' + (on ? " on" : "") + '">'
        + '<button type="button" class="st-itemchip' + (on ? " on" : "") + '" data-act="item-add" data-name="' + esc(name) + '" aria-pressed="' + (on ? "true" : "false") + '" title="' + (on ? "탭해서 한 장 더 (+1 · 최대 " + MAX_ITEM_QTY + "장 · 현재 " + q + "장)" : "탭해서 보유 완성템에 추가 (+1 · 최대 " + MAX_ITEM_QTY + "장)") + '">'
        + esc(name) + (it ? " <small>" + esc(it.tier) + "</small>" : "") + (q >= 2 ? '<b class="st-iqty">×' + q + "</b>" : "") + "</button>"
        + (on ? '<button type="button" class="st-itemminus" data-act="item-sub" data-name="' + esc(name) + '" aria-label="' + esc(name) + ' 한 장 빼기">−</button>' : "")
        + "</span>";
    }
    var html = QUICK_ITEMS.map(chip).join("");
    if (ui.showAllItems) {
      var rest = c.allItems.filter(function (n) { return QUICK_ITEMS.indexOf(n) < 0; });
      html += '<div class="st-extra">' + rest.map(chip).join("") + "</div>";
    }
    return html;
  }

  function traitsHtml(res) {
    var active = res.traits.filter(function (r) { return r.status === "active"; });
    var close = res.traits.filter(function (r) { return r.status === "close"; });
    var far = res.traits.filter(function (r) { return r.status === "far"; });
    if (!res.traits.length) return '<div class="st-hint">기물을 고르면 현재 켜지는 시너지와 1명 부족한 시너지를 계산합니다.</div>';
    var parts = [];
    if (active.length) {
      parts.push('<div class="st-hint" style="font-weight:800;color:var(--good)">활성 ' + active.length + "개</div>");
      parts.push('<div class="st-traitlist">' + active.map(function (r) {
        return '<div class="st-trait active"><div class="st-trait-top"><b>' + esc(r.t) + '</b><span class="st-trait-cnt">' + r.cnt + "/" + r.need + '</span><span class="st-tag">활성</span></div></div>';
      }).join("") + "</div>");
    }
    if (close.length) {
      parts.push('<div class="st-hint" style="font-weight:800;color:var(--warn);margin-top:8px">1명 부족 ' + close.length + "개 — 눌러서 바로 추가</div>");
      parts.push('<div class="st-traitlist">' + close.map(function (r) {
        var nexts = (r.next || []).map(function (u) {
          return '<button type="button" class="st-next" data-act="champ-add" data-name="' + esc(u.name) + '">' + esc(u.name)
            + " <i>" + esc(costText(u.cost)) + "</i>" + (u.unlock ? " <em>해금</em>" : "") + "</button>";
        }).join("");
        return '<div class="st-trait close"><div class="st-trait-top"><b>' + esc(r.t) + '</b><span class="st-trait-cnt">' + r.cnt + "/" + r.need
          + '</span><span class="st-tag">' + (r.need - r.cnt) + '명 부족</span></div>'
          + (nexts ? '<div class="st-nextrow"><span class="st-nextlbl">다음 기물</span>' + nexts + "</div>" : "") + "</div>";
      }).join("") + "</div>");
    }
    if (far.length) {
      parts.push('<div class="st-chips" style="margin-top:8px">' + far.map(function (r) {
        return '<span class="st-tag">' + esc(r.t) + " " + r.cnt + "/" + r.need + "</span>";
      }).join(" ") + "</div>");
    }
    if (res.linkers && res.linkers.length) {
      parts.push('<div class="st-linkers"><b>연결고리</b> — ' + res.linkers.map(function (u) {
        return esc(u.name) + " " + esc(costText(u.cost)) + " <span style=\"color:var(--quiet)\">(" + esc(u.traits.join("+")) + ")</span>" + (u.unlock ? " <em style=\"font-style:normal;color:var(--warn)\">해금</em>" : "");
      }).join(" · ") + " 처럼 시너지 2개를 동시에 채우는 기물도 있어요.</div>");
    }
    return parts.join("");
  }

  function slamsHtml(res) {
    if (!res.slams.length) {
      if (Object.keys(res.comps).length) return '<div class="st-hint">같은 재료가 부족해 만들 수 있는 조합이 없어요. 재료를 하나 더 고르거나 같은 재료를 2개 골라 보세요.</div>';
      return '<div class="st-hint">재료 2개를 고르면 바로 만들 수 있는 조합템을 순방률 순으로 보여 주고, 고른 기물 중 최적 장착자를 붙여 드립니다.</div>';
    }
    return '<div class="st-slams">' + res.slams.map(function (s) {
      var holders = s.holders.length ? s.holders.map(function (h) {
        return "<b>" + h.star + "★ " + esc(h.name) + ((h.qty || 1) >= 2 ? " ×" + h.qty : "") + "</b> (" + esc(h.why) + ")";
      }).join(" · ") : '<span style="color:var(--quiet)">기물을 고르면 장착자 추천</span>';
      return '<div class="st-slam"><div class="st-slam-head">' + tierBadge(s.tier) + "<b>" + esc(s.name) + "</b>"
        + '<span class="st-slam-recipe">' + esc(s.needNames[0]) + " + " + esc(s.needNames[1]) + "</span>"
        + '<span class="st-slam-meta">순방 ' + (s.top4 || 0) + "% · " + (s.avg || 0) + "등</span></div>"
        + '<div class="st-slam-note">' + esc(s.note) + "</div>"
        + '<div class="st-slam-holder">추천 장착자: ' + holders + "</div></div>";
    }).join("") + "</div>";
  }

  function deckHtml(d, rank) {
    var c = ctx();
    var metaBits = [];
    if (d.avg != null) metaBits.push("평균 " + d.avg.toFixed(2) + "등");
    if (d.top4 != null) metaBits.push("순방 " + d.top4 + "%");
    if (d.avg == null) metaBits.push("tftguides " + (d.tierLabel || d.tier) + (d.tgRank != null ? " #" + d.tgRank : "") + (d.tgDiffKo ? " · 난이도 " + d.tgDiffKo : ""));
    var styleTxt = d.style === "리롤" ? "슬로우 리롤" : (d.style === "패스트8" ? "패스트 8" : (d.style === "패스트9" ? "패스트 9" : (d.style || "운영")));
    if (d.style === "리롤" && d.defaultLevel) styleTxt += " · " + d.defaultLevel + "렙";
    else if (d.style !== "리롤" && d.defaultLevel) styleTxt += " · " + d.defaultLevel + "렙";
    metaBits.push(styleTxt);

    var hitTxt = d.hits.length ? d.hits.map(function (h) {
      return esc(h.name) + "(" + esc(ROLE_KO[h.role] || h.role) + " " + h.star + "★" + ((h.qty || 1) >= 2 ? " ×" + h.qty : "") + ")";
    }).join(" · ") : '<span style="color:var(--quiet)">직접 일치 없음</span>';

    var pairRow = d.pairs && d.pairs.length
      ? '<div class="st-deck-row"><span class="st-k">중복</span>' + d.pairs.map(function (p) {
          return '<em class="st-pair">' + esc(p.label) + "</em>" + esc(p.name) + " ×" + p.qty + ' <span style="color:var(--quiet)">(리롤 가산 +' + Number(p.bonus).toFixed(1) + ")</span>";
        }).join(" · ") + "</div>"
      : "";

    var synBits = [];
    if (d.sharedActive.length) synBits.push("<em>활성</em> " + d.sharedActive.map(esc).join(" · "));
    if (d.sharedInc.length) synBits.push('<em class="inc">1명</em> ' + d.sharedInc.map(esc).join(" · "));
    var synTxt = synBits.length ? synBits.join(" / ") : '<span style="color:var(--quiet)">공유 시너지 없음</span>';

    var itemTxt;
    if (d.hasItems) {
      var mq = d.matchedQty || {};
      var okNames = d.matched.slice(0, 4).map(function (it) { return esc(it) + ((mq[it] || 1) >= 2 ? " ×" + mq[it] : ""); }).join(" · ") || "없음";
      var missNames = d.missing.slice(0, 2).map(esc).join(" · ");
      itemTxt = "✓ " + okNames + (missNames ? ' <span style="color:var(--warn)">/ 부족 ' + missNames + "</span>" : "");
    } else {
      itemTxt = '<span style="color:var(--quiet)">핵심템</span> ' + (d.carryItems.slice(0, 3).map(esc).join(" · ") || "-");
    }

    return '<article class="st-deck" data-deck-idx="' + d.idx + '">'
      + '<div class="st-deck-head"><span class="st-rank">' + rank + "</span>" + tierBadge(d.tier) + '<b class="st-deck-name">' + esc(d.name) + "</b>"
      + '<span class="st-match">궁합 ' + d.matchPct + "%</span></div>"
      + '<div class="st-deck-meta">' + esc(metaBits.join(" · ")) + "</div>"
      + '<div class="st-deck-row"><span class="st-k">겹치는 기물</span>' + hitTxt + "</div>"
      + pairRow
      + '<div class="st-deck-row"><span class="st-k">시너지</span>' + synTxt + "</div>"
      + '<div class="st-deck-row"><span class="st-k">템</span>' + itemTxt + "</div>"
      + '<div class="st-tip">' + esc(d.tip || buildTip(d, res_selected)) + "</div>"
      + unlockBlockHtml(d.idx != null ? c.comps[d.idx] : d, ui.stage, { className: "ul-block st-unlock", showCost: true })
      + "</article>";
  }

  // render 단계에서 쓰는 현재 선택(클로저 대신 전역 변수)
  var res_selected = [];

  function renderStarterTab() {
    var root = document.getElementById("starterRoot");
    if (!root) return;
    ensureStyle();
    ensureUi();
    var res = recommend(ui.selected, ui.comps, ui.picked, 5);
    res_selected = res.selected;
    var costChips = [["all", "전체"], ["1", "1코"], ["2", "2코"], ["3", "3코"], ["4", "4코"], ["5", "5코"]].map(function (cc) {
      return '<button type="button" class="st-chip' + (String(ui.cost) === cc[0] ? " on" : "") + '" data-act="cost" data-cost="' + cc[0] + '">' + cc[1] + "</button>";
    }).join("");
    var hasDup = ui.selected.some(function (s) { return (s.qty || 1) >= 2; });
    var dupNote = hasDup ? '<div class="st-dupnote" id="starterDupNote">중복 기물은 시너지를 중복 계산하지 않고, 리롤/성급 가산점에만 반영됩니다.</div>' : "";
    var pickedKinds = 0, pickedTotal = 0;
    Object.keys(ui.picked).forEach(function (k) { if (ui.picked[k] > 0) { pickedKinds += 1; pickedTotal += ui.picked[k]; } });
    var pickedLabel = pickedTotal ? " (" + pickedTotal + "장" + (pickedTotal !== pickedKinds ? " · " + pickedKinds + "종" : "") + ")" : "";
    var html = '<div class="st-root">'
      // 1) 기물
      + '<section class="st-card" id="stCardChamps">'
      + '<div class="st-head"><h2 class="st-title">1 · 초반 기물 <span class="st-sub">탭=추가(다시 탭=+1장) · ★=1★→3★ · −/+ 장수 · 최대 5명</span></h2>'
      + '<div class="st-head-actions"><button type="button" class="st-chip" data-act="preset">프리셋 루시안2★+잭스1★</button>'
      + '<button type="button" class="st-chip" data-act="reset">초기화</button></div></div>'
      + '<div class="st-sel" id="starterSel">' + selectedHtml() + "</div>"
      + dupNote
      + '<div class="st-tools"><div class="st-costbar">' + costChips + "</div>"
      + '<input class="st-search" id="starterSearch" type="text" inputmode="text" lang="ko" placeholder="챔피언 검색 (한글 · 초성 ㅈㅅ · 영타 fn)" autocomplete="off" value="' + esc(ui.query) + '" /></div>'
      + '<div class="st-pick" id="starterPicker">' + pickerHtml() + "</div>"
      + "</section>"
      // 2) 재료/완성템
      + '<section class="st-card" id="stCardItems">'
      + '<div class="st-head"><h2 class="st-title">2 · 재료 · 완성템 <span class="st-sub">재료 탭=+1 · −=빼기 · 완성템도 탭=+1(최대 4장)</span></h2>'
      + '<div class="st-head-actions"><button type="button" class="st-chip" data-act="reset">초기화</button></div></div>'
      + '<div class="st-compgrid">' + compsHtml() + "</div>"
      + '<div class="st-subhead"><span>보유 완성템' + pickedLabel + "</span>"
      + '<button type="button" class="st-chip" data-act="toggle-all-items">' + (ui.showAllItems ? "접기 ▴" : "전체 " + ctx().allItems.length + "종 ▾") + "</button></div>"
      + '<div class="st-chips">' + itemsHtml() + "</div>"
      + "</section>"
      // 3) 시너지
      + '<section class="st-card" id="stCardTraits">'
      + '<h2 class="st-title">3 · 지금 시너지 <span class="st-sub">선택 기물 기준 · 다음 기물은 눌러서 추가</span></h2>'
      + '<div style="margin-top:8px">' + traitsHtml(res) + "</div></section>"
      // 4) 조합템
      + '<section class="st-card" id="stCardSlams">'
      + '<h2 class="st-title">4 · 바로 만들 수 있는 초반템 <span class="st-sub">' + (res.slams.length ? res.slams.length + "종" : "재료로 계산") + "</span></h2>"
      + '<div style="margin-top:8px">' + slamsHtml(res) + "</div></section>"
      // 5) 추천 덱
      + '<section class="st-card" id="stCardDecks">'
      + '<div class="st-head"><h2 class="st-title">5 · 추천 최종 덱 Top ' + res.decks.length + ' <span class="st-sub">' + res.deckCount + "덱 메타에서 기물·시너지·템 궁합 점수순</span></h2></div>"
      + '<div class="st-stagebar" id="starterStageBar"><span class="st-lbl">해금 경고 기준</span>'
      + UNLOCK_STAGE_CHIPS.map(function (sc) {
          var on = unlockStageKey(ui.stage) === sc[0];
          return '<button type="button" class="st-stagechip' + (on ? " on" : "") + '" data-act="stage" data-stage="' + sc[0] + '" aria-pressed="' + (on ? "true" : "false") + '">' + esc(sc[1]) + "</button>";
        }).join("")
      + "</div>"
      + '<div class="st-comps" style="margin-top:8px">' + res.decks.map(function (d, i) { return deckHtml(d, i + 1); }).join("") + "</div>"
      + '<div class="st-note">점수 = 기물 일치(캐리 12 · 탱커 8 · 서브 6, 2★ ×1.2 · 3★ ×1.4) + 덱에서 실제 켜지는 공유 시너지 8(선택 2명↑ +2) + 리롤 중복 가산(페어: 캐리 +2.5·장당 +0.5 최대 +4.0 · 탱커 +1.5·+0.3 최대 +2.4 · 서브·서포터 +0.8·+0.2 최대 +1.4, 리롤 성급: 캐리 2★ +1.2·3★ +2.4) + 템 궁합(캐리 BiS 20 · 제작 가능 17 · 재료 절반 3.5 · 중복 장: 요구 장수까지 ×0.8, 남는 장 ×0.3) + 티어·평균등수 보정. 궁합 % = 기물 30 · 시너지 30 · 템 40 가중(템 미선택 시 50/50) · 중복 기물은 시너지에 중복 반영되지 않습니다.</div>'
      + "</section>"
      + "</div>";
    root.innerHTML = html;
    if (!ui.bound) bindUi(root);
  }

  function onRootClick(e) {
    var t = e && e.target;
    var el = t && t.closest ? t.closest("[data-act]") : null;
    if (!el) return;
    var act = el.getAttribute("data-act");
    var name = el.getAttribute("data-name");
    var id = el.getAttribute("data-id");
    if (act === "champ-add") { addChamp(name); }
    else if (act === "champ-toggle") {
      ensureUi();
      var exists = ui.selected.some(function (s) { return s.name === name; });
      if (exists) toggleStar(name); // 칩 이름을 탭하면 별 등급 토글 (1★→2★→3★)
    }
    else if (act === "champ-star") toggleStar(name);
    else if (act === "champ-add-copy") addChamp(name);
    else if (act === "champ-sub") subChamp(name);
    else if (act === "champ-remove") removeChamp(name);
    else if (act === "comp-add") addComp(id);
    else if (act === "comp-sub") removeComp(id);
    else if (act === "item-add") addItem(name);
    else if (act === "item-sub") subItem(name);
    else if (act === "cost") { ensureUi(); ui.cost = el.getAttribute("data-cost") || "all"; renderStarterTab(); }
    else if (act === "stage") { ensureUi(); ui.stage = unlockStageKey(el.getAttribute("data-stage")); saveUi(); renderStarterTab(); }
    else if (act === "toggle-all-items") { ensureUi(); ui.showAllItems = !ui.showAllItems; renderStarterTab(); }
    else if (act === "preset") applyPreset();
    else if (act === "reset") resetStarter();
  }
  function onRootInput(e) {
    var t = e && e.target;
    if (!t || t.id !== "starterSearch") return;
    ensureUi();
    ui.query = t.value || "";
    var pick = document.getElementById("starterPicker");
    if (pick) pick.innerHTML = pickerHtml();
  }
  function bindUi(root) {
    if (ui.bound) return;
    ui.bound = true;
    if (root && root.addEventListener) root.addEventListener("click", onRootClick);
    if (root && root.addEventListener) root.addEventListener("input", onRootInput);
    if (root && root.addEventListener) root.addEventListener("compositionend", onRootInput);
  }

  // ---- 스카우팅 탭 UI (웹 · 미니앱 공용 · #scoutRoot)
  var LS_SCOUT = { units: "tft_scout_units", traits: "tft_scout_traits", riot: "tft_scout_riotids" };
  var scoutUi = { units: null, traits: null, query: "", riotText: "", bound: false };
  var SCOUT_MAX_UNITS = 5;

  function ensureScoutUi() {
    if (scoutUi.units) return;
    var c = ctx();
    var u = null, t = null;
    try { u = JSON.parse(lsGet(LS_SCOUT.units) || "null"); } catch (e) { u = null; }
    try { t = JSON.parse(lsGet(LS_SCOUT.traits) || "null"); } catch (e) { t = null; }
    scoutUi.riotText = lsGet(LS_SCOUT.riot) || "";
    scoutUi.units = (Array.isArray(u) ? u : []).map(function (n) { return BOARD_ALIAS[n] || n; })
      .filter(function (n, i, arr) { return c.byName[n] && arr.indexOf(n) === i; }).slice(0, SCOUT_MAX_UNITS);
    scoutUi.traits = (Array.isArray(t) ? t : []).filter(function (x, i, arr) { return x && arr.indexOf(x) === i; }).slice(0, 8);
    scoutUi.query = "";
  }
  function saveScoutUi() {
    lsSet(LS_SCOUT.units, JSON.stringify(scoutUi.units || []));
    lsSet(LS_SCOUT.traits, JSON.stringify(scoutUi.traits || []));
    lsSet(LS_SCOUT.riot, scoutUi.riotText || "");
  }
  function scoutAddUnit(name) {
    ensureScoutUi();
    var n = BOARD_ALIAS[name] || name;
    if (!ctx().byName[n]) return;
    if (scoutUi.units.indexOf(n) >= 0) scoutUi.units = scoutUi.units.filter(function (x) { return x !== n; });
    else if (scoutUi.units.length < SCOUT_MAX_UNITS) scoutUi.units.push(n);
    saveScoutUi();
    renderScoutTab();
  }
  function scoutRemoveUnit(name) {
    ensureScoutUi();
    var n = BOARD_ALIAS[name] || name;
    scoutUi.units = scoutUi.units.filter(function (x) { return x !== n; });
    saveScoutUi();
    renderScoutTab();
  }
  function scoutClear() {
    ensureScoutUi();
    scoutUi.units = []; scoutUi.traits = [];
    saveScoutUi();
    renderScoutTab();
  }
  function scoutRemoveTrait(trait) {
    ensureScoutUi();
    scoutUi.traits = scoutUi.traits.filter(function (x) { return x !== trait; });
    saveScoutUi();
    renderScoutTab();
  }
  function scoutSetUnits(units, traits) {
    ensureScoutUi();
    var c = ctx();
    scoutUi.units = (units || []).map(function (n) { return BOARD_ALIAS[n] || n; })
      .filter(function (n, i, arr) { return c.byName[n] && arr.indexOf(n) === i; }).slice(0, SCOUT_MAX_UNITS);
    if (traits !== undefined) scoutUi.traits = (traits || []).filter(function (x, i, arr) { return x && arr.indexOf(x) === i; }).slice(0, 8);
    saveScoutUi();
    renderScoutTab();
  }
  function scoutSetRiotText(text) {
    ensureScoutUi();
    scoutUi.riotText = String(text == null ? "" : text);
    saveScoutUi();
    renderScoutTab();
  }
  function scoutMyContext() {
    ensureUi();
    var myChamps = (ui.selected || []).map(function (s) { return s.name; });
    var rec = recommend(ui.selected, ui.comps, ui.picked, 1);
    var myDeck = rec.decks[0] || null;
    return { myChamps: myChamps, myDeck: myDeck, myDeckIdx: myDeck ? myDeck.idx : null };
  }
  function scoutPickerHtml() {
    var list = filteredChampions(scoutUi.query, "all");
    if (!list.length) return '<div class="st-hint">검색 결과가 없어요. (한글 · 초성 · 영타 fn)</div>';
    var sel = {};
    scoutUi.units.forEach(function (n) { sel[n] = 1; });
    return list.map(function (ch) {
      var on = !!sel[ch.name];
      return '<button type="button" class="st-champ' + (on ? " on" : "") + '" data-act="scout-add" data-name="' + esc(ch.name) + '" aria-pressed="' + (on ? "true" : "false") + '">'
        + '<span class="st-champ-name">' + esc(ch.name) + "</span>"
        + '<span class="st-champ-cost">' + esc(costText(Number(ch.cost) || 0)) + "</span></button>";
    }).join("");
  }
  function scoutChipsHtml() {
    var c = ctx();
    if (!scoutUi.units.length) return '<span class="st-empty">상대 보드에서 본 기물을 아래에서 1~3명 탭하세요. (최대 ' + SCOUT_MAX_UNITS + "명 · 다시 탭하면 빠짐)</span>";
    return scoutUi.units.map(function (n) {
      var ch = c.byName[n] || {};
      var un = ch.note && String(ch.note).indexOf("해금") >= 0;
      return '<span class="st-selchip" data-name="' + esc(n) + '">'
        + '<button type="button" class="st-sel-name" data-act="scout-remove" data-name="' + esc(n) + '" title="탭해서 빼기">' + esc(n) + ' <b>' + esc(costText(Number(ch.cost) || 0)) + (un ? " · 해금" : "") + "</b></button>"
        + '<button type="button" class="st-x" data-act="scout-remove" data-name="' + esc(n) + '" aria-label="' + esc(n) + ' 빼기">×</button>'
        + "</span>";
    }).join("");
  }
  function scoutResultsHtml(res) {
    if (!res.detected.units.length && !res.detected.traits.length) {
      return '<div class="st-hint">상대 기물을 1~3명 탭하면 50덱 메타에서 상대 덱 Top 3 · 카운터/배치 팁 · 내 덱과 겹침 경고를 바로 보여 드려요.</div>';
    }
    if (!res.matches.length) {
      return '<div class="st-hint">선택한 기물로는 50덱 메타에서 맞는 덱을 찾지 못했어요. 상대 보드의 다른 기물을 1~2명 더 탭해 보세요.</div>';
    }
    var detectTxt = "감지: " + res.detected.units.map(esc).join(" · ")
      + (res.detected.traits.length ? ' <span class="sc-trait">· 시너지 ' + res.detected.traits.map(esc).join(" · ") + "</span>" : "");
    var html = '<div class="sc-detect">' + detectTxt + "</div>";
    html += res.matches.map(function (m, i) {
      var hits = m.matchedUnits.map(function (u) { return esc(u.name) + "(" + esc(ROLE_KO[u.role] || u.role) + ")"; }).join(" · ");
      var traits = m.matchedTraits.length ? '<div class="sc-row"><span class="st-k">시너지</span>' + m.matchedTraits.map(function (t) { return esc(t.trait) + (t.active ? " 활성" : " " + t.count); }).join(" · ") + "</div>" : "";
      var missing = m.missedUnits.length ? '<div class="sc-row"><span class="st-k">불일치</span>' + m.missedUnits.map(esc).join(" · ") + "</div>" : "";
      var ov = m.overlapWarning ? '<div class="sc-overlap">⚠️ 내 덱과 겹침! ' + m.overlap.map(function (x) {
        return esc(x.name) + (x.mineChamp && x.mineDeck ? "(보유·내 덱)" : (x.mineChamp ? "(보유 기물)" : "(내 덱)"));
      }).join(" · ") + "</div>" : "";
      var metaBits = [];
      if (m.style) metaBits.push(m.style);
      if (m.level) metaBits.push(m.level + "렙");
      if (m.topTrait) metaBits.push(m.topTrait);
      if (m.carries.length) metaBits.push("캐리 " + m.carries.join("·"));
      return '<article class="sc-match' + (m.overlapWarning ? " overlap" : "") + '" data-scout-idx="' + m.idx + '">'
        + '<div class="st-deck-head"><span class="st-rank">' + (i + 1) + "</span>" + tierBadge(m.tier) + '<b class="st-deck-name">' + esc(m.name) + '</b><span class="st-match">일치 ' + m.confidence + "%</span></div>"
        + '<div class="st-deck-meta">' + esc(metaBits.join(" · ")) + "</div>"
        + '<div class="sc-row"><span class="st-k">일치 기물</span>' + hits + "</div>"
        + traits + missing + ov
        + '<div class="st-tip">' + esc(m.tip) + "</div>"
        + "</article>";
    }).join("");
    return html;
  }
  function scoutRiotHtml() {
    var parsed = parseRiotIds(scoutUi.riotText);
    var entries = parsed.entries;
    if (!String(scoutUi.riotText || "").trim()) {
      return '<div class="st-hint">로비에서 본 상대 Riot ID(닉네임#KR1)를 한 줄에 하나씩 또는 쉼표로 최대 7명 입력하세요. #태그가 없으면 KR1로 붙여 드려요.</div>';
    }
    if (!entries.length) {
      return '<div class="st-hint">Riot ID 형식이 아니에요. 예: Hide on bush#KR1</div>';
    }
    var out = entries.map(function (en) {
      var lk = riotLinks(en, "kr");
      return '<div class="sc-riot" data-riot="' + esc(en.riotId) + '"><div class="sc-riot-name"><b>' + esc(en.gameName) + '</b><span>#' + esc(en.tagLine) + "</span>" + (en.assumedTag ? '<em>#KR1 자동</em>' : "") + "</div>"
        + '<div class="sc-links">'
        + '<a class="sc-link" href="' + esc(lk.opgg) + '" target="_blank" rel="noopener noreferrer">OP.GG</a>'
        + '<a class="sc-link" href="' + esc(lk.tactics) + '" target="_blank" rel="noopener noreferrer">tactics.tools</a>'
        + '<a class="sc-link" href="' + esc(lk.lolchess) + '" target="_blank" rel="noopener noreferrer">lolchess</a>'
        + "</div></div>";
    }).join("");
    if (parsed.extra > 0) out += '<div class="st-hint">최대 7명까지만 표시했어요 (' + parsed.extra + "명 생략).</div>";
    out += '<div class="st-note">라이엇 공식 API는 실시간 상대 보드를 제공하지 않아요. 닉네임 링크로 OP.GG·tactics.tools·lolchess의 최근 주력 덱을 1탭으로 확인하고, Riot Personal API Key가 승인되면 <b>/api/riot/sync</b> 자동 동기화도 붙일 수 있어요.</div>';
    return out;
  }
  function renderScoutTab() {
    var root = document.getElementById("scoutRoot");
    if (!root) return;
    ensureStyle();
    ensureScoutUi();
    var my = scoutMyContext();
    var res = scoutMatch({ units: scoutUi.units, traits: scoutUi.traits }, { myChamps: my.myChamps, myDeckIdx: my.myDeckIdx, limit: 3 });
    var myTxt = my.myDeck
      ? '<b>' + esc(my.myDeck.name) + "</b> · 보유 기물 " + (my.myChamps.length ? my.myChamps.map(esc).join(" · ") : "없음")
      : "초반추천에서 기물을 고르면 내 덱과 겹침을 자동 비교합니다";
    var html = '<div class="st-root sc-root">'
      + '<section class="st-card sc-intro" id="scCardIntro">'
      + '<div class="st-head"><h2 class="st-title">스카우팅 <span class="st-sub">상대 덱 추정 · 겹침 경고 · 카운터/배치</span></h2></div>'
      + '<div class="st-note" style="margin-top:0">라이엇 공식 API는 <b>실시간 상대 보드</b>를 제공하지 않아요. 대신 ① 상대 보드에서 본 기물을 탭해 50덱 메타에서 상대 덱·카운터·내 덱과의 겹침을 바로 확인하고, ② 로비 상대 Riot ID로 OP.GG·tactics.tools·lolchess 최근 주력 덱을 1탭으로 열어요. (Windows 오버레이는 <b>F9</b> 화면 캡처 OCR 분석)</div>'
      + '<div class="sc-my" id="scoutMyDeck">내 덱 기준: ' + myTxt + "</div>"
      + "</section>"
      + '<section class="st-card" id="scCardGuess">'
      + '<div class="st-head"><h2 class="st-title">1 · 상대 덱 체크 <span class="st-sub">상대 보드 기물 1~3명 탭</span></h2>'
      + '<div class="st-head-actions"><button type="button" class="st-chip" data-act="scout-clear">비우기</button></div></div>'
      + '<div class="st-sel" id="scoutSel">' + scoutChipsHtml() + "</div>"
      + (scoutUi.traits.length ? '<div class="sc-traits"><span class="st-k">감지 시너지</span>' + scoutUi.traits.map(function (t) { return '<button type="button" class="sc-tchip" data-act="scout-trait-remove" data-trait="' + esc(t) + '">' + esc(t) + " ×</button>"; }).join("") + "</div>" : "")
      + '<div class="st-tools"><input class="st-search" id="scoutSearch" type="text" inputmode="text" lang="ko" placeholder="상대 기물 검색 (한글 · 초성 · 영타)" autocomplete="off" value="' + esc(scoutUi.query) + '" /></div>'
      + '<div class="st-pick" id="scoutPicker">' + scoutPickerHtml() + "</div>"
      + '<div class="sc-results" id="scoutResults">' + scoutResultsHtml(res) + "</div>"
      + "</section>"
      + '<section class="st-card" id="scCardRiot">'
      + '<div class="st-head"><h2 class="st-title">2 · 로비 상대 닉네임 모스트 조회 <span class="st-sub">Riot ID 최대 7명 · 1탭 링크</span></h2></div>'
      + '<textarea class="sc-textarea" id="scoutRiotInput" rows="3" placeholder="예) Hide on bush#KR1&#10;상대2#KR2, 상대3#KR1" autocomplete="off" spellcheck="false">' + esc(scoutUi.riotText) + "</textarea>"
      + '<div class="st-head-actions" style="margin-top:6px"><button type="button" class="st-chip on" data-act="scout-riot-build">링크 만들기</button><button type="button" class="st-chip" data-act="scout-riot-clear">입력 지우기</button></div>'
      + '<div class="sc-riotlist" id="scoutRiotLinks">' + scoutRiotHtml() + "</div>"
      + "</section>"
      + "</div>";
    root.innerHTML = html;
    if (!scoutUi.bound) bindScout(root);
  }
  function onScoutClick(e) {
    var t = e && e.target;
    var el = t && t.closest ? t.closest("[data-act]") : null;
    if (!el) return;
    var act = el.getAttribute("data-act");
    var name = el.getAttribute("data-name");
    if (act === "scout-add") scoutAddUnit(name);
    else if (act === "scout-remove") scoutRemoveUnit(name);
    else if (act === "scout-clear") scoutClear();
    else if (act === "scout-trait-remove") scoutRemoveTrait(el.getAttribute("data-trait"));
    else if (act === "scout-riot-build") {
      ensureScoutUi();
      var ta = document.getElementById("scoutRiotInput");
      if (ta) scoutUi.riotText = ta.value || "";
      saveScoutUi();
      var box = document.getElementById("scoutRiotLinks");
      if (box) box.innerHTML = scoutRiotHtml();
    } else if (act === "scout-riot-clear") {
      ensureScoutUi();
      scoutUi.riotText = "";
      saveScoutUi();
      var ta2 = document.getElementById("scoutRiotInput");
      if (ta2 && ta2.value !== undefined) ta2.value = "";
      var box2 = document.getElementById("scoutRiotLinks");
      if (box2) box2.innerHTML = scoutRiotHtml();
    }
  }
  function onScoutInput(e) {
    var t = e && e.target;
    if (!t) return;
    if (t.id === "scoutSearch") {
      ensureScoutUi();
      scoutUi.query = t.value || "";
      var pick = document.getElementById("scoutPicker");
      if (pick) pick.innerHTML = scoutPickerHtml();
    } else if (t.id === "scoutRiotInput") {
      ensureScoutUi();
      scoutUi.riotText = t.value || "";
      saveScoutUi();
      var box = document.getElementById("scoutRiotLinks");
      if (box) box.innerHTML = scoutRiotHtml();
    }
  }
  function bindScout(root) {
    if (scoutUi.bound) return;
    scoutUi.bound = true;
    if (root && root.addEventListener) {
      root.addEventListener("click", onScoutClick);
      root.addEventListener("input", onScoutInput);
      root.addEventListener("compositionend", onScoutInput);
    }
  }

  // ---------------------------------------------------------------- export
  window.TFT_STARTER_API = {
    // pure logic (tests + overlay parity)
    recommend: recommend,
    calcTraits: calcTraits,
    craftableSlams: craftableSlams,
    bestHolders: bestHolders,
    findLinkers: findLinkers,
    searchChampions: filteredChampions,
    boardChamps: boardChamps,
    normalizeSelected: normalizeSelected,
    normalizePicked: normalizePicked,
    // v1.0.6 해금 경고 · 스카우팅 (pure)
    UNLOCK_INFO: UNLOCK_INFO,
    UNLOCK_STAGE_CHIPS: UNLOCK_STAGE_CHIPS,
    unlockList: unlockList,
    unlockInfo: unlockInfo,
    unlockLevel: unlockLevel,
    unlockAlertsForComp: unlockAlertsForComp,
    unlockBlockHtml: unlockBlockHtml,
    scoutMatch: scoutMatch,
    scoutDetectText: scoutDetectText,
    parseRiotIds: parseRiotIds,
    riotLinks: riotLinks,
    // UI
    renderStarterTab: renderStarterTab,
    renderScoutTab: renderScoutTab,
    resetStarter: resetStarter,
    addChamp: addChamp,
    subChamp: subChamp,
    toggleStar: toggleStar,
    removeChamp: removeChamp,
    addComp: addComp,
    removeComp: removeComp,
    addItem: addItem,
    subItem: subItem,
    applyPreset: applyPreset,
    getUiState: function () { ensureUi(); return { selected: ui.selected.map(function (s) { return { name: s.name, star: s.star, qty: s.qty || 1 }; }), comps: JSON.parse(JSON.stringify(ui.comps)), picked: JSON.parse(JSON.stringify(ui.picked)), query: ui.query, cost: ui.cost, showAllItems: ui.showAllItems, stage: unlockStageKey(ui.stage) }; },
    setUiState: function (o) {
      ensureUi();
      if (o) {
        if (o.selected) ui.selected = normalizeSelected(o.selected);
        if (o.comps) ui.comps = normalizeComps(o.comps);
        if (o.picked) ui.picked = normalizePicked(o.picked);
        if (o.query !== undefined) ui.query = o.query;
        if (o.cost !== undefined) ui.cost = o.cost;
        if (o.showAllItems !== undefined) ui.showAllItems = !!o.showAllItems;
        if (o.stage !== undefined) ui.stage = unlockStageKey(o.stage);
      }
    },
    reloadState: function () { ui.selected = null; ui.bound = false; loadUiState(); },
    // v1.0.6 해금 기준 스테이지 · 스카우팅 상태
    setUnlockStage: function (v) { ensureUi(); ui.stage = unlockStageKey(v); saveUi(); renderStarterTab(); },
    getUnlockStage: function () { ensureUi(); return unlockStageKey(ui.stage); },
    getScoutState: function () { ensureScoutUi(); return { units: scoutUi.units.slice(), traits: scoutUi.traits.slice(), query: scoutUi.query, riotText: scoutUi.riotText }; },
    setScoutState: function (o) {
      ensureScoutUi();
      if (o) {
        if (o.units) scoutUi.units = (o.units || []).map(function (n) { return BOARD_ALIAS[n] || n; }).filter(function (n, i, arr) { return ctx().byName[n] && arr.indexOf(n) === i; }).slice(0, SCOUT_MAX_UNITS);
        if (o.traits) scoutUi.traits = (o.traits || []).slice(0, 8);
        if (o.query !== undefined) scoutUi.query = o.query;
        if (o.riotText !== undefined) scoutUi.riotText = o.riotText;
        saveScoutUi();
        renderScoutTab();
      }
    },
    scoutAddUnit: scoutAddUnit,
    scoutRemoveUnit: scoutRemoveUnit,
    scoutClear: scoutClear,
    scoutSetUnits: scoutSetUnits,
    scoutSetRiotText: scoutSetRiotText,
    SCOUT_COUNTERS: SCOUT_COUNTERS,
    SCOUT_MAX_UNITS: SCOUT_MAX_UNITS,
    DEFAULT_PRESET: DEFAULT_PRESET,
    TIER_SCORE: TIER_SCORE,
    QUICK_ITEMS: QUICK_ITEMS,
    SPECIAL_ITEMS: SPECIAL_ITEMS,
    MAX_CHAMPS: MAX_CHAMPS,
    MAX_COPIES: MAX_COPIES,
    MAX_ITEM_QTY: MAX_ITEM_QTY,
    REROLL_BONUS: REROLL_BONUS
  };
  window.renderStarterTab = renderStarterTab;
  window.renderScoutTab = renderScoutTab;
})();
