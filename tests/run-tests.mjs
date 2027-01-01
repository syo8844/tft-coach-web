#!/usr/bin/env node
// TFT 코치 웹·미니앱 공용 프론트엔드 자동화 테스트 (외부 의존성 없음)
// - tests/run-tests.mjs : node tests/run-tests.mjs
// 가짜 DOM/스토리지로 public/tft-coach/{augments,slam,meta}.js 를 실제 실행해 검증한다.
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const PUBLIC_DIR = path.join(ROOT, "public", "tft-coach");

let passed = 0;
const failures = [];
function check(name, cond, detail = "") {
  if (cond) {
    passed += 1;
    console.log(`[PASS] ${name}`);
  } else {
    failures.push({ name, detail });
    console.log(`[FAIL] ${name}${detail ? " — " + (typeof detail === "string" ? detail : JSON.stringify(detail)) : ""}`);
  }
}

// ---------------------------------------------------------------------------
// 최소 가짜 DOM
// ---------------------------------------------------------------------------
class FakeClassList {
  constructor(el) { this.el = el; this.set = new Set(); }
  add(...cs) { cs.forEach((c) => c && this.set.add(c)); }
  remove(...cs) { cs.forEach((c) => this.set.delete(c)); }
  toggle(c, force) {
    const on = force === undefined ? !this.set.has(c) : !!force;
    if (on) this.set.add(c); else this.set.delete(c);
    return on;
  }
  contains(c) { return this.set.has(c); }
  toString() { return [...this.set].join(" "); }
}

class FakeElement {
  constructor(tag, id = "") {
    this.tagName = String(tag || "div").toUpperCase();
    this.id = id;
    this._innerHTML = "";
    this.textContent = "";
    this.value = "";
    this.dataset = {};
    this.style = {};
    this.attrs = {};
    this.children = [];
    this.listeners = {};
    this.classList = new FakeClassList(this);
    this.className = "";
  }
  set innerHTML(v) { this._innerHTML = String(v); if (String(v) === "") this.children = []; }
  get innerHTML() { return this._innerHTML; }
  addEventListener(t, fn) { (this.listeners[t] = this.listeners[t] || []).push(fn); }
  removeEventListener() {}
  dispatch(t, ev = {}) { (this.listeners[t] || []).forEach((fn) => fn(ev)); }
  setAttribute(k, v) { this.attrs[k] = String(v); if (k === "class") this.className = String(v); }
  getAttribute(k) { return this.attrs[k]; }
  appendChild(c) { if (c) c.parentNode = this; this.children.push(c); if (c && c.id) doc._els.set(c.id, c); return c; }
  removeChild(c) { this.children = this.children.filter((x) => x !== c); if (c) { c.parentNode = null; if (c.id && doc._els.get(c.id) === c) doc._els.delete(c.id); } return c; }
  querySelectorAll() { return []; }
  querySelector() { return null; }
  closest() { return null; }
  focus() {}
  select() {}
  setSelectionRange() {}
  scrollIntoView() {}
}

const KNOWN_IDS = [
  "metaTierCards", "metaTipsList", "metaSearchHint", "metaSearch",
  "statsChamp", "statsSynergy", "statsTier", "statsExplorerInfo", "statsResetBtn",
  "metaFavOnlyBtn", "metaRecentRow", "itemMatrix", "itemMatrixInfo",
];

const doc = {
  readyState: "complete",
  _els: new Map(),
  _toastSeq: 0,
  body: new FakeElement("body", "body"),
  createElement(tag) { return new FakeElement(tag); },
  getElementById(id) {
    if (this._els.has(id)) return this._els.get(id);
    if (KNOWN_IDS.includes(id)) {
      const el = new FakeElement("div", id);
      this._els.set(id, el);
      return el;
    }
    return null;
  },
  querySelectorAll() { return []; },
  querySelector() { return null; },
  addEventListener() {},
  execCommand(cmd) { return cmd === "copy" ? doc._execCopyOk !== false : false; },
  _execCopyOk: true,
};

const store = new Map();
const localStorage = {
  getItem(k) { return store.has(k) ? store.get(k) : null; },
  setItem(k, v) { store.set(k, String(v)); },
  removeItem(k) { store.delete(k); },
  clear() { store.clear(); },
};

const copiedTexts = [];
let clipWriteOk = true;
const navigator = {
  clipboard: {
    writeText: async (t) => {
      if (!clipWriteOk) throw new Error("denied");
      copiedTexts.push(String(t));
    },
  },
};

const listeners = {};
const sandbox = {
  console,
  setTimeout: (fn, ms) => setTimeout(fn, Math.min(ms || 0, 5)),
  clearTimeout,
  document: doc,
  localStorage,
  navigator,
  location: {
    origin: "https://tft-coach-kr.vercel.app",
    pathname: "/",
    search: "",
    hash: "",
    href: "https://tft-coach-kr.vercel.app/",
  },
  addEventListener: (t, fn) => { (listeners[t] = listeners[t] || []).push(fn); },
};
sandbox.window = sandbox;
sandbox.globalThis = sandbox;
const ctx = vm.createContext(sandbox);

function loadScript(name) {
  const code = fs.readFileSync(path.join(PUBLIC_DIR, name), "utf8");
  vm.runInContext(code, ctx, { filename: name });
}

// 스크립트 로드 순서 (index.html / TftCoachApp.tsx 와 동일)
loadScript("augments.js");
loadScript("slam.js");
loadScript("meta.js");

const META = sandbox.TFT_META_API;
const SLAM = sandbox.TFT_SLAM_API;
const AUG = sandbox.AUGMENTS_DATA;

// ---------------------------------------------------------------------------
// 1) 데이터 회귀 (50덱 · 200레벨 보드 · 359증강 · 36초반템)
// ---------------------------------------------------------------------------
{
  check("augments.js: 증강체 359개 로드", Array.isArray(AUG) && AUG.length === 359, AUG && AUG.length);
  check("slam.js: 기본 재료 8종 · 완성 아이템 36종", SLAM.components.length === 8 && SLAM.items.length === 36);
  check("meta.js: 메타 50덱(OP.GG 28 + tftguides 신규 22) · 전 덱 6/7/8/9렙 200보드", META.tiers.length === 50 &&
    META.tiers.every((r) => ["6", "7", "8", "9"].every((k) => r.levels && r.levels[k] && Array.isArray(r.levels[k].board) && r.levels[k].board.length === Number(k))));
}

// ---------------------------------------------------------------------------
// 2) 8×8 기본 재료 조합 치트시트
// ---------------------------------------------------------------------------
{
  const cells = SLAM.buildMatrixCells();
  check("8×8 조합표: 64칸 생성", cells.length === 64, cells.length);
  check("8×8 조합표: 64칸 모두 아이템 매칭(빈칸 0)", cells.every((c) => c && c.item && c.item.name));
  const uniq = new Set(cells.map((c) => c.item.name));
  check("8×8 조합표: 서로 다른 완성 아이템 36종", uniq.size === 36, uniq.size);
  const find = (a, b) => cells.find((c) => c.a === a && c.b === b).item;
  check("8×8 조합표: 대검+대검 = 죽음의 검", find("sword", "sword").name === "죽음의 검");
  check("8×8 조합표: 대검+곡궁 = 거인 학살자", find("sword", "bow").name === "거인 학살자");
  check("8×8 조합표: 지팡이+망토 = 이온 충격기 (S)", find("rod", "cloak").name === "이온 충격기" && find("rod", "cloak").tier === "S");
  check("8×8 조합표: 조끼+장갑 = 굳건한 심장", find("vest", "glove").name === "굳건한 심장");
  check("8×8 조합표: 허리띠+여눈 = 정령의 형상", find("belt", "tear").name === "정령의 형상");
  check("8×8 조합표: 대칭(대검+곡궁 == 곡궁+대검)", find("sword", "bow").name === find("bow", "sword").name);
  check("8×8 조합표: 아이템 객체에 이름·등급·효과(note)·순방·평균 포함",
    cells.every((c) => c.item.name && c.item.tier && c.item.note && typeof c.item.top4 === "number" && typeof c.item.avg === "number"));
  const html = SLAM.buildMatrixHtml();
  const cellCount = (html.match(/class="im-cell /g) || []).length;
  check("8×8 조합표 HTML: im-cell 버튼 64개", cellCount === 64, cellCount);
  check("8×8 조합표 HTML: 표 헤더(재료 8열) + 행 헤더 8행", (html.match(/class="im-colhead"/g) || []).length === 8 &&
    (html.match(/class="im-rowhead"/g) || []).length === 8);
  SLAM.renderItemMatrix();
  const host = doc.getElementById("itemMatrix");
  check("renderItemMatrix(): #itemMatrix 에 64칸 렌더", (host.innerHTML.match(/class="im-cell /g) || []).length === 64);
  check("renderItemMatrix(): 안내 문구 초기화", doc.getElementById("itemMatrixInfo").innerHTML.includes("완성 아이템 이름"));
}

// ---------------------------------------------------------------------------
// 3) Stats Explorer: 챔피언 · 시너지 · 티어 다중 필터
// ---------------------------------------------------------------------------
{
  const all = META.filterMetaDecks({ tier: "ALL", query: "" });
  check("Stats Explorer: 필터 없음 = 50덱", all.length === 50, all.length);
  check("Stats Explorer: 티어 OP = 2덱", META.filterMetaDecks({ tier: "OP" }).length === 2);
  const champs = META.allDeckChampions();
  const traits = META.allDeckTraits();
  check("Stats Explorer: 챔피언 목록 60종 이상", champs.length >= 60, champs.length);
  check("Stats Explorer: 시너지 목록에 핵심 시너지 포함",
    ["무법자", "K/DA", "경호대", "학살자", "HEARTSTEEL", "비치 팝", "고풍", "전쟁기계", "신속타격대"].every((t) => traits.includes(t)),
    traits);
  const byChamp = META.filterMetaDecks({ champion: "키아나" });
  check("Stats Explorer: 챔피언 '키아나' → 키아나 리롤 포함", byChamp.some((x) => x.r.name.includes("키아나 리롤")), byChamp.map((x) => x.r.name));
  const bySyn = META.filterMetaDecks({ synergy: "경호대" });
  check("Stats Explorer: 시너지 '경호대' → 경호대 아리·잭스·나서스 포함",
    ["경호대 아리", "잭스 리롤", "나서스 리롤"].every((n) => bySyn.some((x) => x.r.name.includes(n))),
    bySyn.map((x) => x.r.name));
  const hs = META.filterMetaDecks({ synergy: "HEARTSTEEL" });
  check("Stats Explorer: 시너지 'HEARTSTEEL' 별칭(하트스틸) 매칭 → 하트스틸 아펠리오스 포함",
    hs.some((x) => x.r.name.includes("하트스틸 아펠리오스")) && hs.every((x) => META.deckHasTrait(x.r, "HEARTSTEEL")),
    hs.map((x) => x.r.name));
  const combo = META.filterMetaDecks({ tier: "B", synergy: "경호대" });
  check("Stats Explorer: 다중 필터(티어 B + 시너지 경호대) → 경호대 아리 포함 · 전부 B·경호대",
    combo.some((x) => x.r.name.includes("경호대 아리")) && combo.every((x) => x.r.tier === "B" && META.deckHasTrait(x.r, "경호대")),
    combo.map((x) => x.r.name));
  const combo2 = META.filterMetaDecks({ champion: "아칼리", tier: "A" });
  check("Stats Explorer: 챔피언 아칼리 + 티어 A → True Damage 아칼리 포함",
    combo2.some((x) => x.r.name.includes("True Damage 아칼리")), combo2.map((x) => x.r.name));
  const withSearch = META.filterMetaDecks({ tier: "ALL", query: "탈리야" });
  check("기존 검색 회귀: '탈리야' 검색 3덱(비치 팝·전쟁기계 유미·라이프가드)", withSearch.length === 3, withSearch.map((x) => x.r.name));
  const eng = META.filterMetaDecks({ query: "xkffldi" });
  check("기존 검색 회귀: 영타 'xkffldi' → 비치 팝 탈리야 포함", eng.some((x) => x.r.name.includes("탈리야")));
}

// ---------------------------------------------------------------------------
// 4) 베이지안 보정 점수 & 정렬
// ---------------------------------------------------------------------------
{
  const kiana = META.tiers[0];
  const b = META.metaBayes(kiana);
  const expected = (kiana.games * kiana.avg + 20000 * 4.5) / (kiana.games + 20000);
  check("베이지안: 사전 평균 4.50 · 사전 강도 20,000판 상수", META.BAYES_PRIOR_MEAN === 4.5 && META.BAYES_PRIOR_GAMES === 20000);
  check("베이지안: 키아나 보정 = (n×avg + 20000×4.5)/(n+20000)", Math.abs(b.score - expected) < 1e-9, { got: b.score, expected });
  check("베이지안: 실측 표본(games) 사용 · estimated=false", b.n === kiana.games && b.estimated === false);
  const small = META.metaBayes({ avg: 4.56, games: 2234 });
  check("베이지안: 소표본(2,234판, 4.56등) → 4.50 방향으로 수축", small.score > 4.50 && small.score < 4.56 && Math.abs(small.score - 4.506) < 0.002, small.score);
  const big = META.metaBayes({ avg: 4.56, games: 400000 });
  check("베이지안: 대표본(40만판)은 실측에 가깝게 유지", Math.abs(big.score - 4.56) < 0.01, big.score);
  const missing = META.metaBayes({ avg: 4.60 });
  check("베이지안: games 없으면 10,000판 추정 가정 + estimated=true",
    missing.estimated === true && missing.n === 10000 && Math.abs(missing.score - (10000 * 4.6 + 20000 * 4.5) / 30000) < 1e-9, missing);

  META.setState({ metaFilter: "ALL", metaQuery: "", metaFavOnly: false, statsChamp: "", statsSynergy: "", metaSort: "bayes" });
  META.renderMeta();
  const html = doc.getElementById("metaTierCards").innerHTML;
  const order = [...html.matchAll(/class="tier-card[^"]*" data-tier-idx="(\d+)"/g)].map((m) => Number(m[1]));
  const scores = order.map((i) => META.metaBayes(META.tiers[i]).score);
  const sortedOk = scores.every((s, i) => i === 0 || scores[i - 1] <= s + 1e-12);
  check("보정순 정렬: 50덱이 보정 점수 오름차순", order.length === 50 && sortedOk, scores);
  check("보정순 정렬: 카드에 '보정' 점수 배지 표시", html.includes('tier-m bayes') && html.includes("보정 <b>"));
  check("보정순 정렬: 1위는 키아나 리롤(대표본 4.13)", order[0] === 0, order[0]);
  META.setState({ metaSort: "tier" });
  META.renderMeta();
  const htmlTier = doc.getElementById("metaTierCards").innerHTML;
  check("정렬 회귀: 티어순 기본 50덱 · 카운트 문구", (htmlTier.match(/class="tier-card/g) || []).length === 50 && htmlTier.includes("50덱 표시"));
  check("정렬 회귀: 티어순은 보정 배지 숨김", !htmlTier.includes("tier-m bayes"));
}

// ---------------------------------------------------------------------------
// 5) 즐겨찾기 (per-deck localStorage) + 즐겨찾기만 보기
// ---------------------------------------------------------------------------
{
  store.clear();
  check("즐겨찾기: 초기 없음", META.favIndices().length === 0);
  META.toggleFav(0);
  META.toggleFav(4);
  check("즐겨찾기: 토글 후 [0,4]", JSON.stringify(META.favIndices()) === "[0,4]", META.favIndices());
  check("즐겨찾기: 덱별 개별 키 저장(tft_meta_fav_0/4)", localStorage.getItem("tft_meta_fav_0") === "1" && localStorage.getItem("tft_meta_fav_4") === "1");
  const fakeBtn = new FakeElement("button");
  META.toggleFav(4, fakeBtn);
  check("즐겨찾기: 재토글 해제 + 버튼 상태 갱신", JSON.stringify(META.favIndices()) === "[0]" && localStorage.getItem("tft_meta_fav_4") === null && fakeBtn.textContent === "☆", fakeBtn.textContent);

  META.setState({ metaFilter: "ALL", metaQuery: "", statsChamp: "", statsSynergy: "", metaSort: "tier", metaFavOnly: true });
  META.renderMeta();
  const favHtml = doc.getElementById("metaTierCards").innerHTML;
  check("즐겨찾기만 보기: 1덱 표시 + 문구", favHtml.includes("1덱 표시") && favHtml.includes("즐겨찾기만"), favHtml.slice(0, 120));
  check("즐겨찾기만 보기: 해당 덱 카드에 ★ 표시", favHtml.includes("tier-star on") && favHtml.includes(">★</button>"));
  check("즐겨찾기만 보기 필터 결과 1덱", META.filterMetaDecks({ favOnly: true }).length === 1);
  META.setState({ metaFavOnly: false });
  META.renderMeta();
  check("즐겨찾기 해제 후 전체 50덱 복귀", (doc.getElementById("metaTierCards").innerHTML.match(/class="tier-card/g) || []).length === 50);
  META.setFav(0, false);
}

// ---------------------------------------------------------------------------
// 6) 최근 본 덱
// ---------------------------------------------------------------------------
{
  store.clear();
  META.pushRecent(5);
  META.pushRecent(3);
  META.pushRecent(5);
  const st = META.getState();
  check("최근 본 덱: 중복 제거 + 최신 우선 [5,3]", JSON.stringify(st.metaRecent) === "[5,3]", st.metaRecent);
  check("최근 본 덱: localStorage tft_meta_recent 저장", localStorage.getItem("tft_meta_recent") === "[5,3]");
  check("최근 본 덱: loadRecent 복원", JSON.stringify(META.loadRecent()) === "[5,3]");
  for (let i = 0; i < 8; i++) META.pushRecent(i);
  check("최근 본 덱: 최대 6개 유지", META.getState().metaRecent.length === 6, META.getState().metaRecent);
  META.renderMeta();
  const recentHtml = doc.getElementById("metaRecentRow").innerHTML;
  check("최근 본 덱: 최근 본 덱 칩 렌더", recentHtml.includes("최근 본 덱") && recentHtml.includes("data-recent-idx"));
  META.openDeck(7);
  check("최근 본 덱: openDeck(7) → 카드 열림 + 최근 목록 최상단",
    META.getState().openTierIdx === 7 && META.getState().metaRecent[0] === 7, META.getState());
  const openHtml = doc.getElementById("metaTierCards").innerHTML;
  check("최근 본 덱: 연 카드에 open 클래스", /class="tier-card open" data-tier-idx="7"/.test(openHtml));
  META.setState({ openTierIdx: null, metaQuery: "" });
  META.renderMeta();
}

// ---------------------------------------------------------------------------
// 7) 공유용 팀 구성 요약 · 덱 해시 링크 복사 + 토스트
// ---------------------------------------------------------------------------
{
  copiedTexts.length = 0;
  const r = META.tiers[0];
  const summary = META.buildTeamSummary(r);
  check("팀 요약: 헤더·지표 포함", summary.includes("[TFT 코치 19.2b] OP · 키아나 리롤") && summary.includes("평균 4.13등") && summary.includes("순방 57.6%") && summary.includes("승률 13.9%"));
  check("팀 요약: 기물·역할·배치 핵심 포함", summary.includes("기물(8렙):") && summary.includes("키아나(메인캐리)") && summary.includes("배치 핵심:"));
  check("팀 요약: 라이엇 공식 코드 아님을 정직 표기", summary.includes("라이엇 공식 TFT 팀 플래너 코드가 아닙니다"));
  check("팀 요약: Riot 공식 암호화 포맷을 꾸며내지 않음(해시/코드 없음)", !/riot:\/\/|teamcode|planner code/i.test(summary));
  const link = META.buildDeckLink(r);
  check("덱 링크: 사이트 URL + #deck=인코딩", link === "https://tft-coach-kr.vercel.app/#deck=" + encodeURIComponent(r.name), link);

  const ok1 = await META.copyDeckSummary(0);
  check("팀 요약 복사: 클립보드에 요약 텍스트 전달", ok1 === true && copiedTexts[0] === summary);
  check("팀 요약 복사: 성공 토스트 표시", doc.getElementById("tftToast").textContent.includes("팀 구성 요약을 복사했어요") && doc.getElementById("tftToast").className.includes("show"));
  const ok2 = await META.copyDeckLink(1);
  check("덱 링크 복사: 클립보드에 해시 링크 전달", ok2 === true && copiedTexts[1] === META.buildDeckLink(META.tiers[1]));
  check("덱 링크 복사: 성공 토스트 표시", doc.getElementById("tftToast").textContent.includes("덱 바로가기 해시 링크를 복사했어요"));

  // 클립보드 API 거부 시 execCommand 폴백
  clipWriteOk = false;
  doc._execCopyOk = true;
  copiedTexts.length = 0;
  const ok3 = await META.copyDeckSummary(2);
  check("팀 요약 복사: clipboard 거부 시 execCommand 폴백 성공", ok3 === true && doc.getElementById("tftToast").textContent.includes("복사했어요"));
  check("팀 요약 복사: 폴백 경로에서는 선택 가능한 글자 패널도 함께 표시",
    doc.getElementById("tierSharePanel").classList.contains("show")
    && doc.getElementById("tierSharePanel").children.find((c) => c.tagName === "TEXTAREA").value === META.buildTeamSummary(META.tiers[2]));

  // 클립보드·execCommand 모두 실패(미니앱 화면) → 선택 가능한 텍스트 패널 표시
  doc._execCopyOk = false;
  const ok4 = await META.copyDeckSummary(2);
  const panel = doc.getElementById("tierSharePanel");
  const panelText = panel && panel.children.find((c) => c.tagName === "TEXTAREA");
  check("복사 불가 시: 실패 반환 + 길게 눌러 복사 안내 토스트",
    ok4 === false && doc.getElementById("tftToast").textContent.includes("자동 복사가 안 돼요") && doc.getElementById("tftToast").textContent.includes("길게"));
  check("복사 불가 시: 선택 가능한 textarea 패널에 요약 텍스트 표시",
    !!panel && panel.classList.contains("show") && !!panelText && panelText.value === META.buildTeamSummary(META.tiers[2])
    && panelText.getAttribute("readonly") === "readonly");
  const ok5 = await META.copyDeckLink(2);
  check("링크 복사 불가 시: 링크 텍스트 패널로 대체", ok5 === false && doc.getElementById("tierSharePanel").children.find((c) => c.tagName === "TEXTAREA").value === META.buildDeckLink(META.tiers[2]));
  doc._execCopyOk = true;
  clipWriteOk = true;
  await META.copyDeckSummary(2);
  const panelAfter = doc.getElementById("tierSharePanel");
  check("복사 성공 시: 대체 패널 숨김", !panelAfter || panelAfter.classList.contains("show") === false);
  copiedTexts.length = 0;

  // 해시 딥링크 진입
  const targetIdx = 9;
  sandbox.location.hash = "#deck=" + encodeURIComponent(META.tiers[targetIdx].name);
  const opened = META.applyHashDeck();
  check("덱 해시 링크 진입: 해당 덱 열림", opened === true && META.getState().openTierIdx === targetIdx, META.getState().openTierIdx);
  check("덱 해시 링크 진입: 카드 open 렌더", new RegExp(`class="tier-card open" data-tier-idx="${targetIdx}"`).test(doc.getElementById("metaTierCards").innerHTML));
  sandbox.location.hash = "";
  META.setState({ openTierIdx: null });
  META.renderMeta();
}

// ---------------------------------------------------------------------------
// 8) 웹·미니앱 HTML 마크업 · 공용 파일 동기화 확인
// ---------------------------------------------------------------------------
{
  const webHtml = fs.readFileSync(path.join(ROOT, "components", "TftCoachApp.tsx"), "utf8");
  const miniHtml = fs.readFileSync(path.resolve(ROOT, "..", "mini-apps", "tft-coach", "index.html"), "utf8");
  for (const [label, html] of [["웹", webHtml], ["미니앱", miniHtml]]) {
    check(`${label} 마크업: Sort 바에 보정순(bayes)`, html.includes('data-sort="bayes"'));
    check(`${label} 마크업: 즐겨찾기만 보기 버튼`, html.includes('id="metaFavOnlyBtn"'));
    check(`${label} 마크업: 최근 본 덱 컨테이너`, html.includes('id="metaRecentRow"'));
    check(`${label} 마크업: Stats Explorer 챔피언/시너지/티어 셀렉트`, html.includes('id="statsChamp"') && html.includes('id="statsSynergy"') && html.includes('id="statsTier"'));
    check(`${label} 마크업: 베이지안 가정 문구`, html.includes("10,000판으로 추정한 가정값") && html.includes("평균 4.50으로"));
    check(`${label} 마크업: 8×8 조합표 컨테이너`, html.includes('id="itemMatrix"') && html.includes('id="itemMatrixInfo"'));
    // 탭 개명: 슬램 → 초반템 (내부 id/data-tab="slam"은 유지)
    check(`${label} 마크업: 탭 라벨 '초반템' (data-tab="slam")`, /data-tab="slam"[^>]*>\s*초반템\s*</.test(html) || /label: "초반템"/.test(html));
    check(`${label} 마크업: 사용자에게 보이는 '슬램' 문자열 없음`, !html.includes("슬램") && !html.includes("초반 슬램"));
    check(`${label} 마크업: 36종 초반템 티어표 제목`, html.includes("36종 초반템 티어표"));
    // 메타 티어 필터 칩 6개(전체·OP·S·A·B·주의) 전부 마크업에 존재
    for (const [val, text] of [["ALL", "전체"], ["OP", "OP"], ["S", "S"], ["A", "A"], ["B", "B"], ["C", "C"], ["X", "주의"]]) {
      const re = new RegExp(`data-val="${val}"[^>]*>\\s*${text}\\s*<`);
      check(`${label} 마크업: 메타 티어 필터 칩 data-val="${val}" (${text})`, re.test(html));
    }
    // 필터 바는 가로 스크롤이 아니라 줄바꿈(flex-wrap: wrap)으로 모든 칩이 한눈에 보여야 함
    const cssBlock = label === "웹"
      ? fs.readFileSync(path.join(ROOT, "app", "globals.css"), "utf8")
      : html;
    const fb = cssBlock.match(/\.filter-bar\s*\{([^}]*)\}/);
    check(`${label} CSS: .filter-bar 줄바꿈(flex-wrap: wrap) — 가로 잘림 없음`,
      !!fb && /flex-wrap:\s*wrap/.test(fb[1]) && !/overflow-x:\s*auto/.test(fb[1]), fb ? fb[1].replace(/\s+/g, " ").trim() : "no .filter-bar rule");
  }
  // 메타 티어 필터 data-val 별 덱 개수 (데이터 기준: OP 2 · S 6 · A 7 · B 9 · 주의 4 · 전체 28)
  const tierCounts = { ALL: 50, OP: 2, S: 6, A: 13, B: 19, C: 6, X: 4 };
  for (const [val, want] of Object.entries(tierCounts)) {
    const got = META.filterMetaDecks({ tier: val }).length;
    check(`메타 티어 필터: tier=${val} → ${want}덱`, got === want, got);
  }
  const webMeta = fs.readFileSync(path.join(PUBLIC_DIR, "meta.js"), "utf8");
  const webSlam = fs.readFileSync(path.join(PUBLIC_DIR, "slam.js"), "utf8");
  const miniMeta = fs.readFileSync(path.resolve(ROOT, "..", "mini-apps", "tft-coach", "meta.js"), "utf8");
  const miniSlam = fs.readFileSync(path.resolve(ROOT, "..", "mini-apps", "tft-coach", "slam.js"), "utf8");
  check("공용 파일 동기화: 웹 meta.js == 미니앱 meta.js", webMeta === miniMeta);
  check("공용 파일 동기화: 웹 slam.js == 미니앱 slam.js", webSlam === miniSlam);
}


// ---------------------------------------------------------------------------
// 9) tftguides 43덱 확장 · 정동글 1/1 팁 검증
// ---------------------------------------------------------------------------
{
  const tiers = META.tiers;
  const tgDecks = tiers.filter((r) => r.tgUrl);
  check("tftguides 43덱 전수 커버(중복 0)", tgDecks.length === 43 && new Set(tgDecks.map((r) => r.tgUrl)).size === 43, tgDecks.length);
  check("tftguides 링크 형식 https://tftguides.net/comps/<slug>/", tgDecks.every((r) => /^https:\/\/tftguides\.net\/comps\/[a-z0-9-]+\/$/.test(r.tgUrl)));
  check("tftguides 메타 필드(tgTier·tgPlay·tgDiff·tgRank) 전 덱 존재",
    tgDecks.every((r) => ["S", "A", "B", "C"].includes(r.tgTier) && Number.isInteger(r.tgRank) && r.tgPlay && r.tgPlayKo && r.tgDiff && r.tgDiffKo));
  const schemaOk = tiers.every((r) => {
    const lvOk = ["6", "7", "8", "9"].every((k) => {
      const lv = r.levels && r.levels[k];
      if (!lv || !Array.isArray(lv.board) || lv.board.length !== Number(k)) return false;
      if (!lv.tip || !String(lv.tip).trim()) return false;
      const cells = new Set();
      for (const u of lv.board) {
        if (!u || !u.name || !["tank", "carry", "sub", "sup"].includes(u.role)) return false;
        if (!Number.isInteger(u.r) || !Number.isInteger(u.c) || u.r < 0 || u.r > 3 || u.c < 0 || u.c > 6) return false;
        const key = u.r + "," + u.c;
        if (cells.has(key)) return false;
        cells.add(key);
      }
      return true;
    });
    return lvOk && !!(r.desc || "").trim() && !!(r.posTip || "").trim() && Array.isArray(r.keys) && r.keys.length > 0;
  });
  check("확장 스키마: 50덱 전 덱 6/7/8/9렙 기물 수 일치 · 셀 중복 0 · 역할/팁/키 완비", schemaOk);
  const badNames = [];
  tiers.forEach((r) => ["6", "7", "8", "9"].forEach((k) => r.levels[k].board.forEach((u) => {
    if (!/[\uac00-\ud7a3]/.test(u.name) || /^(Akali|Kai'Sa|K'Sante|Dr\. Mundo|Twisted Fate|Miss Fortune|Nunu & Willump|Lee Sin|Baron Nashor|Renata Glasc)$/.test(u.name)) badNames.push(r.name + ":" + k + ":" + u.name);
  })));
  check("미번역 영문 기물명 0건(아칼리 태그 제외)", badNames.length === 0, badNames.slice(0, 5));
  const englishNames = ["Akali", "Kai'Sa", "K'Sante", "Smeech", "Aurora", "Graves", "Jinx", "Vayne", "Ahri", "Yuumi", "Rakan", "Pyke", "Garen", "Illaoi", "Qiyana"];
  check("보드에 영문 기물명 직접 노출 0건", englishNames.every((en) => !tiers.some((r) => ["6", "7", "8", "9"].some((k) => r.levels[k].board.some((u) => u.name === en)))));
  const newTiers = tiers.slice(28);
  check("신규 22덱: OP.GG 실측 수치를 지어내지 않음(avg/top4/win/games 없음)",
    newTiers.length === 22 && newTiers.every((r) => r.avg === undefined && r.top4 === undefined && r.win === undefined && r.games === undefined));
  check("신규 22덱: 티어는 tftguides S/A/B/C만 사용", newTiers.every((r) => ["S", "A", "B", "C"].includes(r.tier)));
  check("기존 28덱: 검증된 수치·좌표 보존(키아나 avg 4.13 · 8렙 첫 기물 키아나 0,0)",
    tiers[0].avg === 4.13 && tiers[0].levels["8"].board[0].name === "키아나" && tiers[0].levels["8"].board[0].r === 0 && tiers[0].levels["8"].board[0].c === 0 && tiers[4].avg === 4.3);
  const gotByName = (q) => META.filterMetaDecks({ query: q }).map((x) => x.r.name);
  check("검색: tftguides 영문 덱명 'Deadly Duet' → 키아나 리롤", gotByName("Deadly Duet").some((n) => n.includes("키아나 리롤")), gotByName("Deadly Duet"));
  check("검색: 병합 덱 별칭 'SeraGuards' → 나서스 리롤", gotByName("SeraGuards").some((n) => n.includes("나서스 리롤")), gotByName("SeraGuards"));
  check("검색: 신규 덱 'Greatest Tricks' / '그레이티스트' → 신규 덱 히트", gotByName("Greatest Tricks").some((n) => n.includes("그레이티스트")) && gotByName("그레이티스트").some((n) => n.includes("그레이티스트")));
  check("검색: 신규 영웅증강 덱 'Lifeguard' → 라이프가드 온 듀티", gotByName("Lifeguard").some((n) => n.includes("라이프가드")));
  check("검색: 초성 'ㅅㄹㄱㄷ' → 세라가드(나서스 리롤)", gotByName("ㅅㄹㄱㄷ").some((n) => n.includes("나서스 리롤")), gotByName("ㅅㄹㄱㄷ"));
  check("검색: 영타 'xkffldi' → 비치 팝 탈리야 포함", gotByName("xkffldi").some((n) => n.includes("탈리야")));
  check("C티어 필터: 신규 C덱 6개", META.filterMetaDecks({ tier: "C" }).length === 6 && META.filterMetaDecks({ tier: "C" }).every((x) => x.r.tier === "C"));
  META.setState({ metaFilter: "ALL", metaQuery: "", metaSort: "tier", metaFavOnly: false, statsChamp: "", statsSynergy: "" });
  META.renderMeta();
  const allHtml = doc.getElementById("metaTierCards").innerHTML;
  check("카드 렌더: tftguides 배지(tier-m tg) 표시", allHtml.includes('class="tier-m tg"') && allHtml.includes("tftguides <b>"));
  check("카드 렌더: 43덱 tftguides 상세 링크 노출", (allHtml.match(/tier-tg-link/g) || []).length === 43 && allHtml.includes("https://tftguides.net/comps/deadly-duet/"));
  const tipHtml = doc.getElementById("metaTipsList").innerHTML;
  check("정동글 1/1 팁 4종 렌더: 명성 175 · 1.5티어 · 찬란한 도적의 장갑 · 맞배치",
    tipHtml.includes("명성 175") && tipHtml.includes("1.5티어") && tipHtml.includes("찬란한 도적의 장갑") && tipHtml.includes("맞배치"));
  check("챔프 꿀팁: 정동글 1/1 일라오이·라칸·가렌·파이크 추가", ["일라오이", "라칸", "가렌", "파이크"].every((n) => sandbox.CHAMP_TIPS[n] && String(sandbox.CHAMP_TIPS[n].tip).includes("정동글")));
  META.setState({ metaSort: "avg" });
  META.renderMeta();
  const avgHtml = doc.getElementById("metaTierCards").innerHTML;
  check("정렬 안전: 평균등수순 50덱 · NaN 없음", (avgHtml.match(/class="tier-card/g) || []).length === 50 && !avgHtml.includes("NaN"));
  META.setState({ metaSort: "top4" });
  META.renderMeta();
  const topHtml = doc.getElementById("metaTierCards").innerHTML;
  check("정렬 안전: 순방률순 50덱 · NaN 없음", (topHtml.match(/class="tier-card/g) || []).length === 50 && !topHtml.includes("NaN"));
  META.setState({ metaSort: "tier" });
  META.renderMeta();
  const sumNew = META.buildTeamSummary(tiers[28]);
  check("팀 요약: 신규 덱에 tftguides 출처 줄 포함 · NaN 없음", sumNew.includes("tftguides #") && sumNew.includes("https://tftguides.net/comps/") && !sumNew.includes("NaN"));
  const sumOld = META.buildTeamSummary(tiers[0]);
  check("팀 요약 회귀: 기존 키아나 요약 유지 + tftguides 링크", sumOld.includes("[TFT 코치 19.2b] OP · 키아나 리롤") && sumOld.includes("평균 4.13등") && sumOld.includes("tftguides #1 S"));
}

console.log("\n==================================================");
console.log(`TOTAL ${passed} / ${passed + failures.length} passed`);
if (failures.length) {
  for (const f of failures) console.log(`FAILED: ${f.name} — ${typeof f.detail === "string" ? f.detail : JSON.stringify(f.detail)}`);
  process.exit(1);
}
process.exit(0);
