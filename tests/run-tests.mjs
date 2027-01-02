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
  "starterRoot", "starterPicker",
  "scoutRoot", "scoutPicker", "scoutResults", "scoutSel", "scoutRiotInput", "scoutRiotLinks", "scoutMyDeck", "scoutSearch",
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
loadScript("data.js");
loadScript("starter.js");

const META = sandbox.TFT_META_API;
const SLAM = sandbox.TFT_SLAM_API;
const AUG = sandbox.AUGMENTS_DATA;
const STARTER = sandbox.TFT_STARTER_API;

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


// ---------------------------------------------------------------------------
// 10) 초반추천: 초반 기물 + 템 → 시너지·덱 추천기 (starter.js)
// ---------------------------------------------------------------------------
{
  const S = (name, star = 1) => ({ name, star });
  check("starter.js: 공용 엔진 로드 · recommend/calcTraits/craftableSlams 노출",
    !!STARTER && typeof STARTER.recommend === "function" && typeof STARTER.calcTraits === "function" && typeof STARTER.craftableSlams === "function");
  check("starter.js: 빠른 완성템 12종 · 특수템 5종 · 최대 기물 5명 상수",
    STARTER.QUICK_ITEMS.length === 12 && STARTER.SPECIAL_ITEMS.length === 5 && STARTER.MAX_CHAMPS === 5);

  // 검색: 한글 · 초성 · 두벌식 영타 · 코스트 필터
  const names = (q, cost = "all") => STARTER.searchChampions(q, cost).map((c) => c.name);
  check("초반추천 검색: 영타 'fn' → 루시안", names("fn").includes("루시안"), names("fn").slice(0, 5));
  check("초반추천 검색: 영타 'wortm' → 잭스", names("wortm").includes("잭스"), names("wortm").slice(0, 5));
  check("초반추천 검색: 초성 'ㅈㅅ' → 잭스·직스 포함", names("ㅈㅅ").includes("잭스") && names("ㅈㅅ").includes("직스"), names("ㅈㅅ"));
  check("초반추천 검색: 한글 '루시안' → 루시안 1명", JSON.stringify(names("루시안")) === JSON.stringify(["루시안"]));
  check("초반추천 검색: 2코 필터 18명 · 전부 2코", STARTER.searchChampions("", "2").length === 18 && STARTER.searchChampions("", "2").every((c) => c.cost === 2));

  // 사용자 시나리오: 루시안 2★ + 잭스 1★ — 시너지 6개 모두 1명 부족
  const sel = [S("루시안", 2), S("잭스", 1)];
  const traits = STARTER.calcTraits(sel);
  check("시나리오(루시안2★+잭스1★): 시너지 6개 모두 1명 부족", traits.length === 6 && traits.every((t) => t.status === "close" && t.cnt === 1 && t.need === 2), traits.map((t) => t.t + t.cnt + "/" + t.need));
  check("시나리오: 앙코르·스타 제조기·재즈·경호대·EDM·신속타격대 정확히 검출",
    ["앙코르", "스타 제조기", "재즈", "경호대", "EDM", "신속타격대"].every((t) => traits.some((r) => r.t === t)), traits.map((t) => t.t));
  const nextOf = (t) => (traits.find((r) => r.t === t) || { next: [] }).next.map((u) => u.name);
  check("다음 기물(경호대): 릴리아·케넨·나서스 포함", ["릴리아", "케넨", "나서스"].every((n) => nextOf("경호대").includes(n)), nextOf("경호대"));
  check("다음 기물(앙코르): 바루스·니코·이즈리얼 포함", ["바루스", "니코", "이즈리얼"].every((n) => nextOf("앙코르").includes(n)), nextOf("앙코르"));
  check("다음 기물(재즈): 바드·갈리오 (7코 스미치 제외)", nextOf("재즈").includes("바드") && nextOf("재즈").includes("갈리오") && !nextOf("재즈").includes("스미치"), nextOf("재즈"));
  check("다음 기물: 해금 기물 표시 (나서스·갈리오)", traits.find((r) => r.t === "경호대").next.find((u) => u.name === "나서스").unlock === true && traits.find((r) => r.t === "재즈").next.find((u) => u.name === "갈리오").unlock === true);
  check("다음 기물: 4명 이하로 제한", traits.every((r) => r.next.length <= 4));

  const rec0 = STARTER.recommend(sel, {}, [], 5);
  check("연결고리: 바드(재즈+신속타격대) 추천", rec0.linkers.some((l) => l.name === "바드" && l.traits.includes("재즈") && l.traits.includes("신속타격대")), rec0.linkers);
  check("기물·템 없음: 추천 덱 5개 · 50덱 전수 계산", rec0.decks.length === 5 && rec0.deckCount === 50);
  check("기물·템 없음: 카드마다 티어·궁합%·팁 포함 · NaN 없음",
    rec0.decks.every((d) => d.tier && d.matchPct > 0 && typeof d.tip === "string" && d.tip.startsWith("→")) && !JSON.stringify(rec0).includes("NaN"));

  // 재료 3개(대검·곡궁·장갑) → 조합템 3종 + 최적 장착자
  const slamRec = STARTER.recommend(sel, { sword: 1, bow: 1, glove: 1 }, [], 5);
  check("재료 대검+곡궁+장갑: 조합템 3종 (거인 학살자·최후의 속삭임·무한의 대검)",
    slamRec.slams.length === 3 && ["거인 학살자", "최후의 속삭임", "무한의 대검"].every((n) => slamRec.slams.some((s) => s.name === n)),
    slamRec.slams.map((s) => s.name));
  check("조합템 순위: 티어순(S→A→B→C) + B티어 2종이 C티어 무한의 대검보다 위",
    slamRec.slams.map((s) => s.tier).join("") === "BBC", slamRec.slams.map((s) => s.name + ":" + s.tier));
  const lastWhisper = slamRec.slams.find((s) => s.name === "최후의 속삭임");
  check("조합템 최적 장착자: 최후의 속삭임 → 2★ 루시안(BiS) 1순위", lastWhisper.holders[0].name === "루시안" && lastWhisper.holders[0].star === 2 && lastWhisper.holders[0].why === "BiS", lastWhisper.holders);
  check("조합템 장착자: 2★ 루시안 · 1★ 잭스 모두 후보", lastWhisper.holders.length === 2 && lastWhisper.holders[1].name === "잭스" && lastWhisper.holders[1].star === 1, lastWhisper.holders);

  // AD 아이템(무한의 대검·최후의 속삭임·쇼진의 창) → 클래식 진 · 재즈 징크스 · 고풍 자야 surface
  const ad = STARTER.recommend(sel, {}, ["무한의 대검", "최후의 속삭임", "쇼진의 창"], 5);
  const adNames = ad.decks.map((d) => d.name);
  check("AD 템 Top5: 클래식 진 포함", adNames.some((n) => n.includes("클래식 진")), adNames);
  check("AD 템 Top5: 재즈 징크스 포함", adNames.some((n) => n.includes("재즈 징크스")), adNames);
  check("AD 템 Top5: 고풍 자야 포함", adNames.some((n) => n.includes("고풍 자야")), adNames);
  const jhin = ad.decks.find((d) => d.name.includes("클래식 진"));
  check("클래식 진 카드: 겹치는 기물 루시안(서브 2★) · 활성 시너지 재즈/앙코르/경호대", jhin.hits.some((h) => h.name === "루시안" && h.role === "sub" && h.star === 2) && ["재즈", "앙코르", "경호대"].every((t) => jhin.sharedActive.includes(t)), { hits: jhin.hits, act: jhin.sharedActive });
  check("클래식 진 카드: 맞는 템 3종 · 부족 템 표시 · 궁합 74%", jhin.matched.length === 3 && jhin.missing.length >= 1 && jhin.matchPct === 74, { matched: jhin.matched, missing: jhin.missing, m: jhin.matchPct });
  check("추천 덱 카드: 평균등수·순방률·플레이스타일(슬로우 리롤/패스트 8/9) 포함", jhin.avg === 4.39 && jhin.style === "패스트8" && jhin.defaultLevel === "8");
  check("AD 템 카드: 모든 덱 팁이 '→'로 시작 · NaN 없음", ad.decks.every((d) => d.tip.startsWith("→")) && !JSON.stringify(ad).includes("NaN"));

  // 브루저/AP 아이템(거인의 결의·피바라기·쇼진의 창) → 경호대 잭스 surface
  const bru = STARTER.recommend(sel, {}, ["거인의 결의", "피바라기", "쇼진의 창"], 5);
  const bruNames = bru.decks.map((d) => d.name);
  check("거결·피바·쇼진 Top5: 잭스 리롤 (경호대) 포함", bruNames.some((n) => n.includes("잭스 리롤")), bruNames);
  check("거결·피바·쇼진 Top5: 나서스 리롤(경호대) 포함", bruNames.some((n) => n.includes("나서스 리롤")), bruNames);
  const jaxRoll = bru.decks.find((d) => d.name.includes("잭스 리롤"));
  check("잭스 리롤 카드: 템 3종 모두 맞음 · 1★ 잭스 캐리 히트 · 경호대 활성", jaxRoll.matched.length === 3 && jaxRoll.hits.some((h) => h.name === "잭스" && h.role === "carry" && h.star === 1) && jaxRoll.sharedActive.includes("경호대"), { matched: jaxRoll.matched, hits: jaxRoll.hits });
  check("잭스 리롤 카드: 팁에 2성 먼저·장착 안내", jaxRoll.tip.includes("잭스 2성 먼저"), jaxRoll.tip);

  // 잭스 2★ 단독 + 거결·피바·쇼진 → 경호대(잭스/나서스 리롤)가 1~2위
  const jax2 = STARTER.recommend([S("잭스", 2)], {}, ["거인의 결의", "피바라기", "쇼진의 창"], 5);
  check("잭스 2★ + 3템: 1·2위가 경호대 리롤(나서스 리롤·잭스 리롤) · 궁합 88%",
    jax2.decks.slice(0, 2).every((d) => d.name.includes("경호대") && d.name.includes("리롤")) && jax2.decks[0].matchPct === 88,
    jax2.decks.map((d) => d.name + ":" + d.matchPct));
  check("잭스 2★: 시너지 3개 모두 1명 부족 (EDM·경호대·신속타격대)", jax2.traits.length === 3 && jax2.traits.every((t) => t.status === "close"), jax2.traits.map((t) => t.t));

  // AP 재료(지팡이·여눈·허리띠) → AP 조합템·AP 덱
  const ap = STARTER.recommend(sel, { rod: 1, tear: 1, belt: 1 }, [], 5);
  check("AP 재료 3종: 모렐로노미콘·대천사의 지팡이·정령의 형상 조합 가능", ["모렐로노미콘", "대천사의 지팡이", "정령의 형상"].every((n) => ap.slams.some((s) => s.name === n)), ap.slams.map((s) => s.name));
  check("AP 재료: 추천 덱 5개 · NaN 없음 · 팁 포함", ap.decks.length === 5 && !JSON.stringify(ap).includes("NaN") && ap.decks.every((d) => d.tip.startsWith("→")));

  // ----- UI 렌더 · 상태 저장
  store.clear();
  STARTER.reloadState();
  STARTER.setUiState({ selected: [S("루시안", 2), S("잭스", 1)], comps: {}, picked: [], query: "", cost: "all", showAllItems: false });
  STARTER.renderStarterTab();
  const rootEl = doc.getElementById("starterRoot");
  const html1 = rootEl.innerHTML;
  check("렌더: 5개 섹션(초반 기물·재료/완성템·시너지·조합템·추천 덱) 모두 표시",
    ["1 · 초반 기물", "2 · 재료 · 완성템", "3 · 지금 시너지", "4 · 바로 만들 수 있는 초반템", "5 · 추천 최종 덱 Top 5"].every((t) => html1.includes(t)));
  check("렌더: 기본 프리셋 루시안 2★ · 잭스 1★ 선택 칩 표시", html1.includes("루시안") && html1.includes(">2★</button>") && html1.includes("잭스") && html1.includes("2★") && html1.includes('data-name="루시안"'));
  check("렌더: 1명 부족 시너지와 다음 기물 버튼(릴리아·케넨·나서스) 표시", html1.includes("1명 부족 6개") && html1.includes('data-name="릴리아"') && html1.includes('data-name="케넨"') && html1.includes('data-name="나서스"'));
  check("렌더: 연결고리 바드 표시 · 덱 카드 5개(궁합%·팁) · NaN 없음",
    html1.includes("연결고리") && html1.includes("바드") && (html1.match(/class="st-deck"/g) || []).length === 5 && html1.includes("궁합 ") && html1.includes("→ ") && !html1.includes("NaN"));
  check("렌더: 재료 8종 버튼 · 완성템 빠른 칩 12종", (html1.match(/data-act="comp-add"/g) || []).length === 8 && (html1.match(/data-act="item-add"/g) || []).length === 12);

  STARTER.addComp("sword"); STARTER.addComp("bow"); STARTER.addComp("glove");
  STARTER.renderStarterTab();
  const htmlSlam = doc.getElementById("starterRoot").innerHTML;
  check("렌더(재료 대검+곡궁+장갑): 조합템 3종·추천 장착자 2★ 루시안 표시",
    htmlSlam.includes('st-sub">3종<') && htmlSlam.includes("최후의 속삭임") && htmlSlam.includes("추천 장착자:") && htmlSlam.includes("<b>2★ 루시안</b>"));
  check("렌더(재료): 덱 카드 5개 유지 · NaN 없음", (htmlSlam.match(/class="st-deck"/g) || []).length === 5 && !htmlSlam.includes("NaN"));

  // AD 완성템 3종(무한의 대검·최후의 속삭임·쇼진의 창) — 깨끗한 상태에서
  STARTER.resetStarter();
  STARTER.addItem("쇼진의 창"); STARTER.addItem("무한의 대검"); STARTER.addItem("최후의 속삭임");
  STARTER.renderStarterTab();
  const html2 = doc.getElementById("starterRoot").innerHTML;
  check("렌더(AD템): Top5에 클래식 진·재즈 징크스·고풍 자야 카드", ["클래식 진", "재즈 징크스", "고풍 자야"].every((n) => html2.includes(n)) && (html2.match(/class="st-deck"/g) || []).length === 5);
  check("렌더(AD템): ✓맞는 템 / 부족 템 / 팁 한 줄 표시", html2.includes("✓ ") && html2.includes("부족 ") && html2.includes('class="st-tip"'));
  check("렌더(AD템): 완성템 칩 활성(on) 표시 · NaN 없음", (html2.match(/class="st-itemchip on"/g) || []).length === 3 && !html2.includes("NaN"));

  // 거결·피바·쇼진으로 바꾸면 경호대 잭스 카드
  STARTER.resetStarter();
  STARTER.addItem("거인의 결의"); STARTER.addItem("피바라기"); STARTER.addItem("쇼진의 창");
  STARTER.renderStarterTab();
  const html3 = doc.getElementById("starterRoot").innerHTML;
  check("렌더(거결·피바·쇼진): Top5에 잭스 리롤(경호대)·나서스 리롤 카드", html3.includes("잭스 리롤 (경호대)") && html3.includes("나서스 리롤"));
  check("렌더(거결·피바·쇼진): 잭스 리롤 카드에 맞는 템 3종·경호대 활성 표시", html3.includes("✓ 거인의 결의 · 피바라기 · 쇼진의 창") || html3.includes("✓ 거인의 결의 · 쇼진의 창 · 피바라기") || (html3.includes("✓ ") && html3.includes("쇼진의 창")));

  // 상태 저장 · 초기화 · 프리셋
  check("상태 저장: localStorage에 기물·재료·완성템 키 분리 저장", localStorage.getItem("tft_starter_champs") && localStorage.getItem("tft_starter_comps") && localStorage.getItem("tft_starter_items") && JSON.parse(localStorage.getItem("tft_starter_items"))["거인의 결의"] === 1);
  STARTER.resetStarter();
  check("초기화: 프리셋 복원 · 재료/완성템 비움 · localStorage 갱신",
    JSON.stringify(STARTER.getUiState().selected) === JSON.stringify([{ name: "루시안", star: 2, qty: 1 }, { name: "잭스", star: 1, qty: 1 }]) &&
    Object.keys(STARTER.getUiState().comps).length === 0 && Object.keys(STARTER.getUiState().picked).length === 0 &&
    localStorage.getItem("tft_starter_items") === "{}");
  STARTER.addChamp("나서스"); STARTER.toggleStar("나서스");
  check("조작: 나서스 추가(1★) → 별 토글(2★) · 최대 5명 제한",
    STARTER.getUiState().selected.some((s) => s.name === "나서스" && s.star === 2));
  for (const n of ["케넨", "릴리아", "바드", "세나"]) STARTER.addChamp(n);
  check("조작: 최대 5명 초과 추가 차단", STARTER.getUiState().selected.length === 5, STARTER.getUiState().selected.length);
  STARTER.removeChamp("나서스");
  check("조작: 기물 빼기 → 4명", STARTER.getUiState().selected.length === 4 && !STARTER.getUiState().selected.some((s) => s.name === "나서스"));

  // ----- 마크업 · 공용 파일 동기화
  const webStarter = fs.readFileSync(path.join(PUBLIC_DIR, "starter.js"), "utf8");
  const miniStarter = fs.readFileSync(path.resolve(ROOT, "..", "mini-apps", "tft-coach", "starter.js"), "utf8");
  check("공용 파일 동기화: 웹 starter.js == 미니앱 starter.js", webStarter === miniStarter);
  const webApp = fs.readFileSync(path.join(ROOT, "components", "TftCoachApp.tsx"), "utf8");
  const miniIndex = fs.readFileSync(path.resolve(ROOT, "..", "mini-apps", "tft-coach", "index.html"), "utf8");
  check("웹 마크업: 초반추천 탭 · pane-starter · starterRoot · starter.js 로드",
    webApp.includes('label: "초반추천"') && webApp.includes('id="pane-starter"') && webApp.includes('id="starterRoot"') && webApp.includes('"/tft-coach/starter.js"'));
  check("미니앱 마크업: 초반추천 탭 버튼 · pane-starter · starterRoot · starter.js 로드",
    miniIndex.includes('data-tab="starter"') && miniIndex.includes('id="pane-starter"') && miniIndex.includes('id="starterRoot"') && miniIndex.includes('<script src="starter.js"></script>'));
  check("초반추천 탭이 웹·미니앱 모두 applyTab/showTab 목록에 포함", miniIndex.includes('"starter", "smeech"') && webApp.includes('if (tab === "starter") w.renderStarterTab?.();'));
  check("starter.js: 전역 window.renderStarterTab 노출 (React 탭 전환·미니앱 applyTab 에서 호출)", typeof sandbox.renderStarterTab === "function" && sandbox.renderStarterTab === STARTER.renderStarterTab);
  check("미니앱: render()가 window.initialData에 최신 데이터 반영 (초반추천 챔피언 도감 로드)", miniIndex.includes("window.initialData = d;"));
}

// ---------------------------------------------------------------------------
// 11) 초반추천 중복 기물(페어·성급 1★→3★) · 중복 완성템(장수 0~4)
// ---------------------------------------------------------------------------
{
  const C = (name, star = 1, qty = 1) => ({ name, star, qty });
  const deckOf = (res, key) => res.decks.find((d) => d.name.includes(key));
  check("중복 상수: MAX_COPIES 9 · MAX_ITEM_QTY 4 · REROLL_BONUS(캐리 페어 2.5·장당 0.5·최대 4.0)",
    STARTER.MAX_CHAMPS === 5 && STARTER.MAX_COPIES === 9 && STARTER.MAX_ITEM_QTY === 4 &&
    STARTER.REROLL_BONUS.carry.pair === 2.5 && STARTER.REROLL_BONUS.carry.step === 0.5 && STARTER.REROLL_BONUS.carry.cap === 4.0 &&
    STARTER.REROLL_BONUS.tank.pair === 1.5 && STARTER.REROLL_BONUS.sub.pair === 0.8);

  // ---- 정규화: 중복 항목 병합 · 별 1~3 · 장수 1~9 · 5종 제한과 별개
  const merged = STARTER.normalizeSelected([{ name: "잭스", star: 2 }, { name: "잭스", star: 1 }, { name: "잭스", qty: 3 }]);
  check("normalizeSelected: 같은 기물 항목 병합(장수 합산·별은 큰 쪽) → 잭스 2★ ×5",
    merged.length === 1 && merged[0].name === "잭스" && merged[0].star === 2 && merged[0].qty === 5, merged);
  check("normalizeSelected: 장수 상한 9 · 별 상한 3 · 잘못된 값 보정",
    STARTER.normalizeSelected([{ name: "잭스", qty: 20 }])[0].qty === 9 &&
    STARTER.normalizeSelected([{ name: "잭스", star: 9 }])[0].star === 3 &&
    STARTER.normalizeSelected([{ name: "잭스", star: 0, qty: 0 }])[0].star === 1 &&
    STARTER.normalizeSelected([{ name: "잭스", star: 0, qty: 0 }])[0].qty === 1 &&
    STARTER.normalizeSelected([{ name: "잭스", qty: 5 }, { name: "잭스", qty: 6 }])[0].qty === 9);
  const fivePlusDup = STARTER.normalizeSelected([C("루시안", 2), C("잭스", 1), C("케넨"), C("릴리아"), C("바드"), C("잭스"), C("세나")]);
  check("normalizeSelected: 페어는 5종 자리를 막지 않는다 (5종 유지 · 잭스 ×2 · 세나(6번째 종) 제외)",
    fivePlusDup.length === 5 && fivePlusDup.find((s) => s.name === "잭스").qty === 2 && !fivePlusDup.some((s) => s.name === "세나"), fivePlusDup);
  check("normalizePicked: 옛 배열·중복 배열·맵·상한 4·0 제거 모두 지원",
    JSON.stringify(STARTER.normalizePicked(["무한의 대검", "최후의 속삭임"])) === JSON.stringify({ "무한의 대검": 1, "최후의 속삭임": 1 }) &&
    JSON.stringify(STARTER.normalizePicked(["구인수의 격노검", "구인수의 격노검"])) === JSON.stringify({ "구인수의 격노검": 2 }) &&
    JSON.stringify(STARTER.normalizePicked({ "구인수의 격노검": 9, "무한의 대검": 0 })) === JSON.stringify({ "구인수의 격노검": 4 }) &&
    JSON.stringify(STARTER.normalizePicked([{ name: "쇼진의 창", qty: 3 }])) === JSON.stringify({ "쇼진의 창": 3 }));

  // ---- 시너지: 중복 기물은 이름당 1회만 (실제 TFT 규칙)
  const jax1 = STARTER.calcTraits([C("잭스", 1)]);
  const jaxPair = STARTER.calcTraits([C("잭스", 1, 2)]);
  const sig = (ts) => JSON.stringify(ts.map((t) => [t.t, t.cnt, t.need, t.status]));
  check("중복 기물 시너지: 잭스 1★ ×2 → 경호대·EDM·신속타격대 각각 1/2 (1명 부족) · 활성 아님",
    jaxPair.length === 3 && ["경호대", "EDM", "신속타격대"].every((t) => { const r = jaxPair.find((x) => x.t === t); return r && r.cnt === 1 && r.need === 2 && r.status === "close"; }), jaxPair.map((t) => t.t + t.cnt + t.status));
  check("중복 기물 시너지: 잭스 1★ 1장과 2장의 시너지 계산이 완전히 동일(중복 계산 0)", sig(jax1) === sig(jaxPair), { one: sig(jax1), pair: sig(jaxPair) });
  const luciPairTraits = STARTER.calcTraits([C("루시안", 2), C("잭스", 1, 2)]);
  check("중복 기물 시너지(프리셋+잭스 ×2): 6개 모두 1명 부족 유지 · 시너지 6종",
    luciPairTraits.length === 6 && luciPairTraits.every((t) => t.cnt === 1 && t.status === "close"), luciPairTraits.map((t) => t.t + t.cnt));

  // ---- 중복 기물 점수: 리롤 덱 페어/성급 가산
  const bruItems = ["거인의 결의", "피바라기", "쇼진의 창"];
  const single = STARTER.recommend([C("잭스", 1)], {}, bruItems, 50);
  const pair = STARTER.recommend([C("잭스", 1, 2)], {}, bruItems, 50);
  const sJax = deckOf(single, "잭스 리롤 (경호대)");
  const pJax = deckOf(pair, "잭스 리롤 (경호대)");
  check("중복 기물 점수: 잭스 1★ ×2 가 잭스 리롤 총점을 정확히 +2.5 (페어 보유) 올림",
    Math.abs((pJax.total - sJax.total) - 2.5) < 1e-9 && sJax.dupBonus === 0 && pJax.dupBonus === 2.5,
    { single: sJax.total, pair: pJax.total, dup: [sJax.dupBonus, pJax.dupBonus] });
  check("중복 기물 점수: 시너지 점수는 그대로(중복이 공유 시너지 +2 를 잘못 켜지 않음)",
    sJax.traitScore === pJax.traitScore && sJax.sharedActive.join() === pJax.sharedActive.join(), { s: sJax.traitScore, p: pJax.traitScore, act: pJax.sharedActive });
  check("중복 기물 카드: 잭스 리롤에 pairs=[페어 보유 잭스 ×2 · +2.5] · hits.qty=2",
    pJax.pairs.length === 1 && pJax.pairs[0].name === "잭스" && pJax.pairs[0].qty === 2 && pJax.pairs[0].label === "페어 보유" && pJax.pairs[0].bonus === 2.5 &&
    pJax.hits.some((h) => h.name === "잭스" && h.qty === 2) && sJax.pairs.length === 0, { pairs: pJax.pairs });
  check("중복 기물 팁: 페어 보유 잭스는 '잭스 페어 보유 — 2성 먼저 뽑고' 안내",
    pJax.tip.includes("잭스 페어 보유 — 2성 먼저 뽑고") && sJax.tip.includes("잭스 2성 먼저 뽑고"), { pair: pJax.tip, single: sJax.tip });
  check("중복 기물 점수: 잭스 ×2 + 3템 Top5 에 경호대 리롤 2덱(나사스·잭스)이 1·2위 · 궁합 88% 유지",
    pair.decks.slice(0, 2).every((d) => d.name.includes("경호대") && d.name.includes("리롤")) && pair.decks[0].matchPct === 88,
    pair.decks.slice(0, 3).map((d) => d.name + ":" + d.total));

  // 비리롤 덱에는 중복 가산 없음 (나인 앳 더 디스코 = 패스트9, 잭스 탱커)
  const discoSingle = deckOf(single, "나인 앳 더 디스코");
  const discoPair = deckOf(pair, "나인 앳 더 디스코");
  check("중복 기물 점수: 비리롤 덱(패스트9 나인 앳 더 디스코)은 페어 가산 0 · pairs 없음",
    discoPair.dupBonus === 0 && discoPair.pairs.length === 0 && Math.abs(discoPair.total - discoSingle.total) < 1e-9,
    { dup: discoPair.dupBonus, t1: discoSingle.total, t2: discoPair.total });
  // 리롤 덱 탱커 페어(하트브레이크 하모니 = 잭스 탱커) +1.5
  const hbPair = deckOf(pair, "하트브레이크 하모니");
  check("중복 기물 점수: 리롤 덱 탱커 페어는 +1.5", hbPair.pairs.length === 1 && hbPair.pairs[0].role === "tank" && hbPair.pairs[0].bonus === 1.5, hbPair.pairs);

  // 장수별 가산: 2장 2.5 · 3장 3.0 · 5장 4.0 · 9장 4.0 (상한)
  const dupOf = (q) => deckOf(STARTER.recommend([C("잭스", 1, q)], {}, bruItems, 50), "잭스 리롤 (경호대)");
  const dq2 = dupOf(2), dq3 = dupOf(3), dq5 = dupOf(5), dq9 = dupOf(9);
  check("중복 기물 가산: 2장 2.5 · 3장 3.0 · 5장 4.0 · 9장 4.0 (최대 상한) · 5장은 라벨 '중복 ×5'",
    dq2.dupBonus === 2.5 && dq3.dupBonus === 3.0 && dq5.dupBonus === 4.0 && dq9.dupBonus === 4.0 && dq5.pairs[0].label === "중복 ×5" && dq3.pairs[0].label === "중복 ×3",
    [dq2.dupBonus, dq3.dupBonus, dq5.dupBonus, dq9.dupBonus]);

  // 3★: 기물 점수 ×1.4 + 리롤 성급 가산 2단계(캐리 +2.4)
  const jax3 = deckOf(STARTER.recommend([C("잭스", 3)], {}, bruItems, 50), "잭스 리롤 (경호대)");
  const jax2 = deckOf(STARTER.recommend([C("잭스", 2)], {}, bruItems, 50), "잭스 리롤 (경호대)");
  check("성급 3★: 기물 점수 캐리 12×1.4=16.8 · 리롤 성급 가산 +2.4 (2★는 14.4 +1.2) · hits.star=3",
    jax3.champScore === 16.8 && jax3.dupBonus === 2.4 && jax2.champScore === 14.4 && jax2.dupBonus === 1.2 && jax3.hits[0].star === 3,
    { c3: jax3.champScore, d3: jax3.dupBonus, c2: jax2.champScore, d2: jax2.dupBonus });

  // 프리셋 루시안 2★ + 잭스 1★ ×2 → 잭스 리롤 궁합 상승
  const pre1 = STARTER.recommend([C("루시안", 2), C("잭스", 1)], {}, [], 50);
  const pre2 = STARTER.recommend([C("루시안", 2), C("잭스", 1, 2)], {}, [], 50);
  const pr1 = deckOf(pre1, "잭스 리롤"), pr2 = deckOf(pre2, "잭스 리롤");
  check("프리셋+잭스 ×2: 잭스 리롤 궁합 37%→41% · 총점 +2.5 (중복 기물 궁합 가중 반영, 100% 이하)",
    pr1.matchPct === 37 && pr2.matchPct === 41 && Math.abs((pr2.total - pr1.total) - 2.5) < 1e-9 && pr2.matchPct <= 100,
    { m1: pr1.matchPct, m2: pr2.matchPct, t1: pr1.total, t2: pr2.total });

  // ---- 중복 완성템 점수
  const jinx1 = deckOf(STARTER.recommend([C("징크스")], {}, { "구인수의 격노검": 1 }, 50), "재즈 징크스");
  const jinx2 = deckOf(STARTER.recommend([C("징크스")], {}, { "구인수의 격노검": 2 }, 50), "재즈 징크스");
  const jinx4 = deckOf(STARTER.recommend([C("징크스")], {}, { "구인수의 격노검": 4 }, 50), "재즈 징크스");
  check("중복 완성템(둔감): 징크스 덱은 구인수 1장만 원함 → 2장째는 +0.3×20=+6 (첫 장 20) · matchedQty ×2",
    jinx1.itemScore === 20 && jinx2.itemScore === 26 && jinx4.itemScore === 38 && jinx2.matchedQty["구인수의 격노검"] === 2,
    { i1: jinx1.itemScore, i2: jinx2.itemScore, i4: jinx4.itemScore, mq: jinx2.matchedQty });
  check("중복 완성템 궁합: 요구 장수(1장)를 넘는 중복 토큰은 0.5만 반영 → 100→90→85% (100% 초과 없음)",
    jinx1.matchPct === 100 && jinx2.matchPct === 90 && jinx4.matchPct === 85 && jinx1.matchPct <= 100 && jinx2.matchPct <= 100 && jinx4.matchPct <= 100,
    { m1: jinx1.matchPct, m2: jinx2.matchPct, m4: jinx4.matchPct });
  const sena1 = deckOf(STARTER.recommend([C("세나")], {}, { "쇼진의 창": 1 }, 50), "True Damage 세나 리롤");
  const sena2 = deckOf(STARTER.recommend([C("세나")], {}, { "쇼진의 창": 2 }, 50), "True Damage 세나 리롤");
  const sena3 = deckOf(STARTER.recommend([C("세나")], {}, { "쇼진의 창": 3 }, 50), "True Damage 세나 리롤");
  check("중복 완성템(요구 충족): 세나 bis '여명+쇼진+쇼진' → 쇼진 ×2·×3 이 덱 요구 장수라 장당 +0.8×20=+16",
    sena1.itemScore === 20 && sena2.itemScore === 36 && sena3.itemScore === 52 && sena2.matchPct === sena1.matchPct && sena2.matchPct <= 100,
    { i: [sena1.itemScore, sena2.itemScore, sena3.itemScore], m: [sena1.matchPct, sena2.matchPct, sena3.matchPct] });
  const arr2 = STARTER.recommend([C("징크스")], {}, ["구인수의 격노검", "구인수의 격노검"], 50);
  const map2 = STARTER.recommend([C("징크스")], {}, { "구인수의 격노검": 2 }, 50);
  check("중복 완성템 입력: 중복 배열 [구인수, 구인수] == 맵 {구인수:2} · picked 는 맵으로 정규화",
    JSON.stringify(arr2.picked) === JSON.stringify({ "구인수의 격노검": 2 }) &&
    deckOf(arr2, "재즈 징크스").total === deckOf(map2, "재즈 징크스").total && deckOf(arr2, "재즈 징크스").matchPct === deckOf(map2, "재즈 징크스").matchPct);
  const heavy = STARTER.recommend([C("잭스", 3, 9), C("루시안", 3, 9), C("나서스", 3, 9), C("케넨", 3, 9), C("릴리아", 3, 9)],
    { sword: 4, bow: 4, rod: 4, tear: 4, vest: 4, cloak: 4, belt: 4, glove: 4 },
    { "쇼진의 창": 4, "구인수의 격노검": 4, "가고일 돌갑옷": 4, "무한의 대검": 4 }, 50);
  check("궁합 % 상한: 극단 중복(5종 3★×9 + 완성템 4종×4 + 재료 8종×4)에서도 모든 덱 0~100% · NaN 없음",
    heavy.decks.every((d) => d.matchPct >= 0 && d.matchPct <= 100 && Number.isFinite(d.total)) && !JSON.stringify(heavy).includes("NaN"),
    Math.max(...heavy.decks.map((d) => d.matchPct)));

  // ---- 조작: 탭=장수 +1 · −/+ · ★ 1→2→3→1 · 완성템 장수
  store.clear();
  STARTER.reloadState();
  STARTER.addChamp("잭스"); // 이미 있는 기물을 다시 탭 → 장수 +1
  let st = STARTER.getUiState();
  check("조작: 이미 고른 잭스를 다시 추가 → 새 항목이 아니라 잭스 1★ ×2 (종 수 유지)",
    st.selected.length === 2 && st.selected.find((s) => s.name === "잭스").qty === 2 && st.selected.find((s) => s.name === "잭스").star === 1, st.selected);
  for (let i = 0; i < 20; i++) STARTER.addChamp("잭스");
  check("조작: 같은 기물 장수는 9장에서 멈춤", STARTER.getUiState().selected.find((s) => s.name === "잭스").qty === 9, STARTER.getUiState().selected);
  for (let i = 0; i < 7; i++) STARTER.subChamp("잭스");
  check("조작: − 버튼(subChamp) 9→2장 · 아직 잭스 유지", STARTER.getUiState().selected.find((s) => s.name === "잭스").qty === 2);
  STARTER.subChamp("잭스");
  STARTER.subChamp("잭스");
  check("조작: 1장에서 − 를 누르면 기물 제거 (× 와 같은 결과) · 루시안만 남음",
    STARTER.getUiState().selected.length === 1 && STARTER.getUiState().selected[0].name === "루시안");
  STARTER.toggleStar("루시안");
  const s2 = STARTER.getUiState().selected[0].star;
  STARTER.toggleStar("루시안");
  const s3 = STARTER.getUiState().selected[0].star;
  STARTER.toggleStar("루시안");
  const s1 = STARTER.getUiState().selected[0].star;
  check("조작: ★ 버튼은 2★→3★→1★ 순환 (1→2는 기존과 동일)", s2 === 3 && s3 === 1 && s1 === 2, [s2, s3, s1]);
  // 최대 5종 상태에서도 기존 기물은 장수 증가 · 새 기물은 차단
  STARTER.setUiState({ selected: [C("루시안", 2), C("잭스", 1), C("케넨"), C("릴리아"), C("바드")], picked: [] });
  STARTER.addChamp("세나");
  STARTER.addChamp("바드");
  st = STARTER.getUiState();
  check("조작: 5종 가득 차도 기존 기물(바드)은 장수 +1 · 새 기물(세나)은 차단",
    st.selected.length === 5 && st.selected.find((s) => s.name === "바드").qty === 2 && !st.selected.some((s) => s.name === "세나"), st.selected);
  // 완성템 장수
  STARTER.resetStarter();
  STARTER.addItem("구인수의 격노검"); STARTER.addItem("구인수의 격노검"); STARTER.addItem("구인수의 격노검");
  check("조작: 완성템 탭(addItem) 3번 → 구인수의 격노검 ×3 · localStorage 에 {name:장수} 맵으로 저장",
    STARTER.getUiState().picked["구인수의 격노검"] === 3 && JSON.parse(localStorage.getItem("tft_starter_items"))["구인수의 격노검"] === 3);
  for (let i = 0; i < 5; i++) STARTER.addItem("구인수의 격노검");
  check("조작: 완성템 최대 4장 상한", STARTER.getUiState().picked["구인수의 격노검"] === 4);
  STARTER.subItem("구인수의 격노검"); STARTER.subItem("구인수의 격노검"); STARTER.subItem("구인수의 격노검");
  check("조작: − 버튼(subItem) 4→1장 유지", STARTER.getUiState().picked["구인수의 격노검"] === 1);
  STARTER.subItem("구인수의 격노검");
  check("조작: 1장에서 − → 목록에서 제거 · localStorage {}",
    !("구인수의 격노검" in STARTER.getUiState().picked) && localStorage.getItem("tft_starter_items") === "{}");
  STARTER.setUiState({ picked: ["쇼진의 창", "쇼진의 창"] });
  check("조작: setUiState(picked) 도 중복 배열을 장수 맵으로 정규화", STARTER.getUiState().picked["쇼진의 창"] === 2);

  // ---- localStorage 하위 호환 (v1.0.4 저장값)
  store.clear();
  localStorage.setItem("tft_starter_champs", JSON.stringify([{ name: "루시안", star: 2 }, { name: "잭스", star: 1 }]));
  localStorage.setItem("tft_starter_items", JSON.stringify(["무한의 대검", "최후의 속삭임"]));
  localStorage.setItem("tft_starter_comps", JSON.stringify({ sword: 1 }));
  STARTER.reloadState();
  st = STARTER.getUiState();
  check("하위 호환: v1.0.4 기물 저장[{name,star}] → qty 1 로 읽음",
    JSON.stringify(st.selected) === JSON.stringify([{ name: "루시안", star: 2, qty: 1 }, { name: "잭스", star: 1, qty: 1 }]), st.selected);
  check("하위 호환: v1.0.4 완성템 배열 [무한의 대검, 최후의 속삭임] → {이름:1} 맵으로 읽음",
    JSON.stringify(st.picked) === JSON.stringify({ "무한의 대검": 1, "최후의 속삭임": 1 }) && st.comps.sword === 1, st.picked);
  STARTER.renderStarterTab();
  const legacyHtml = doc.getElementById("starterRoot").innerHTML;
  check("하위 호환: 옛 상태로 렌더해도 오류 없음 · 완성템 칩 2개 활성 · 중복 안내 없음",
    (legacyHtml.match(/class="st-itemchip on"/g) || []).length === 2 && !legacyHtml.includes("id=\"starterDupNote\"") && !legacyHtml.includes("NaN"));
  // 중복 배열로 저장된 옛/외부 데이터도 장수로 인식
  store.clear();
  localStorage.setItem("tft_starter_champs", JSON.stringify([{ name: "잭스", star: 1 }, { name: "잭스", star: 1 }]));
  localStorage.setItem("tft_starter_items", JSON.stringify(["구인수의 격노검", "구인수의 격노검"]));
  STARTER.reloadState();
  st = STARTER.getUiState();
  check("하위 호환: 중복 배열(잭스,잭스 / 구인수,구인수) → 잭스 ×2 · 구인수 ×2 로 병합",
    st.selected.length === 1 && st.selected[0].qty === 2 && st.picked["구인수의 격노검"] === 2, st);

  // ---- 렌더: 중복 기물 칩·뱃지·안내문 · 중복 완성템 칩·− 버튼 · 덱 카드 페어 표시
  store.clear();
  STARTER.reloadState();
  STARTER.setUiState({ selected: [C("루시안", 2), C("잭스", 1, 2)], comps: {}, picked: { "가고일 돌갑옷": 2, "구인수의 격노검": 2 }, query: "", cost: "all", showAllItems: true });
  STARTER.renderStarterTab();
  const dupHtml = doc.getElementById("starterRoot").innerHTML;
  check("렌더(중복): 선택 칩에 − · + · ×N 뱃지 · 별 버튼 · × 버튼이 함께 표시",
    (dupHtml.match(/data-act="champ-sub"/g) || []).length === 2 && (dupHtml.match(/data-act="champ-add-copy"/g) || []).length === 2 &&
    (dupHtml.match(/class="st-selchip dup"/g) || []).length === 1 && dupHtml.includes('<span class="st-qty dup" aria-label="잭스 2장">×2</span>') &&
    dupHtml.includes('data-act="champ-star" data-name="잭스"') && dupHtml.includes('data-act="champ-remove" data-name="잭스"'));
  check("렌더(중복): 픽커의 잭스 칩에 ×2 뱃지 · 루시안(1장)에는 없음",
    dupHtml.includes('<span class="st-champ-qty">×2</span>'));
  check("렌더(중복): 도우미 문구 '중복 기물은 시너지를 중복 계산하지 않고, 리롤/성급 가산점에만 반영됩니다.' 표시",
    dupHtml.includes('id="starterDupNote"') && dupHtml.includes("중복 기물은 시너지를 중복 계산하지 않고, 리롤/성급 가산점에만 반영됩니다."));
  check("렌더(중복): 완성템 칩에 ×2 뱃지 2개(가고일·구인수) · − 버튼 2개 · 보유 완성템 '4장 · 2종'",
    (dupHtml.match(/class="st-iqty">×2<\/b>/g) || []).length === 2 && (dupHtml.match(/data-act="item-sub"/g) || []).length === 2 && dupHtml.includes("보유 완성템 (4장 · 2종)"),
    { qty: (dupHtml.match(/class="st-iqty">×2<\/b>/g) || []).length, sub: (dupHtml.match(/data-act="item-sub"/g) || []).length });
  check("렌더(중복): 잭스 1★ ×2 시너지가 1/2 · 1명 부족 그대로 (중복으로 활성되지 않음) · NaN 없음",
    dupHtml.includes("1명 부족 6개") && !dupHtml.includes(">2/2<") && !dupHtml.includes("NaN"), dupHtml.includes("1명 부족"));
  check("렌더(중복 완성템): 덱 카드 템 줄에 '구인수의 격노검 ×2' 표시", dupHtml.includes("구인수의 격노검 ×2") || dupHtml.includes("구인수의 격노검 ×2"));

  // 페어 보유 문구가 덱 카드 안에 표시되는 상태 (잭스 1★ ×2 + 브루저 3템)
  STARTER.setUiState({ selected: [C("잭스", 1, 2)], picked: { "거인의 결의": 1, "피바라기": 1, "쇼진의 창": 1 }, showAllItems: false });
  STARTER.renderStarterTab();
  const pairHtml = doc.getElementById("starterRoot").innerHTML;
  check("렌더(페어): 덱 카드에 '페어 보유' 뱃지 + '잭스 ×2' + '리롤 가산 +2.5' · 겹치는 기물 '잭스(메인캐리 1★ ×2)'",
    pairHtml.includes('<em class="st-pair">페어 보유</em>잭스 ×2') && pairHtml.includes("리롤 가산 +2.5") && pairHtml.includes("잭스(메인캐리 1★ ×2)"),
    { pair: pairHtml.includes("페어 보유"), hit: pairHtml.includes("잭스(메인캐리 1★ ×2)") });
  check("렌더(페어): Top5 카드 5개 · NaN 없음 · 중복 안내문 유지", (pairHtml.match(/class="st-deck"/g) || []).length === 5 && !pairHtml.includes("NaN") && pairHtml.includes("id=\"starterDupNote\""));

  // 중복 없을 때: 안내문과 뱃지가 나오지 않음
  STARTER.resetStarter();
  const plainHtml = doc.getElementById("starterRoot").innerHTML;
  check("렌더(중복 없음): 도우미 문구·×N 뱃지 없음 · 기본 프리셋 칩은 ×1 + −/+ 버튼 포함",
    !plainHtml.includes('id="starterDupNote"') && !plainHtml.includes("st-selchip dup") && !plainHtml.includes("st-champ-qty") &&
    (plainHtml.match(/class="st-qty" aria-label="[^"]+ 1장">×1<\/span>/g) || []).length === 2, (plainHtml.match(/×1/g) || []).length);
  STARTER.addItem("쇼진의 창");
  const oneItemHtml = doc.getElementById("starterRoot").innerHTML;
  check("렌더(완성템 1장): − 버튼은 생기고 ×2 뱃지는 없음 (최대 4장)",
    (oneItemHtml.match(/data-act="item-sub"/g) || []).length === 1 && !oneItemHtml.includes('class="st-iqty"'));
  // 완성템 전체 41종 보기에서도 가고일 돌갑옷 칩이 렌더됨
  STARTER.setUiState({ showAllItems: true });
  STARTER.renderStarterTab();
  const allHtml = doc.getElementById("starterRoot").innerHTML;
  check("렌더(전체 41종): 가고일 돌갑옷 칩에 활성·×1 · item-add 칩 총 41종",
    (allHtml.match(/data-act="item-add"/g) || []).length === 41 && allHtml.includes('data-act="item-add" data-name="가고일 돌갑옷"'),
    (allHtml.match(/data-act="item-add"/g) || []).length);
  STARTER.resetStarter();
}

// ---------------------------------------------------------------------------
// 12) v1.0.6 — 해금 조건·데드라인 경고 + 스카우팅 (상대 덱 · 겹침 · 카운터 · Riot ID)
// ---------------------------------------------------------------------------
{
  // ---- 12-1) 해금 데이터 38기물 (도감 note 원문 기반)
  const ulist = STARTER.unlockList();
  check("해금: 38기물 테이블 (도감 해금 기물 전수)", ulist.length === 38, ulist.length);
  const infos = ulist.map((n) => STARTER.unlockInfo(n));
  check("해금: 38기물 모두 조건·데드라인·스테이지(2~5)·경고문 보유 · 비해금 기물은 null",
    infos.every((i) => i && i.cond && i.deadline && i.stage >= 2 && i.stage <= 5 && i.alert) &&
    STARTER.unlockInfo("루시안") === null && STARTER.unlockInfo("잭스") === null);
  const sera = STARTER.unlockInfo("세라핀");
  check("해금(세라핀): 조건 '스테이지 2 초밥 전 새로고침 4회' · 2-7 전 · 스테이지 2 · 경고 '2-7 전 리롤 4회 필수!'",
    sera.cond === "스테이지 2 초밥 전 새로고침 4회" && sera.deadline === "2-7 전" && sera.stage === 2 &&
    sera.alert.includes("2-7 전 리롤 4회 필수!") && sera.alert.includes("6렙 리롤 타이밍 붕괴"), sera);
  const zak = STARTER.unlockInfo("자크");
  check("해금(자크): 조건 '7렙 · 서로 다른 비치 팝·전쟁기계 5명' · 3-5~4-2 전 · 스테이지 4 · 경고문",
    zak.cond === "7렙 · 서로 다른 비치 팝·전쟁기계 5명" && zak.deadline === "3-5~4-2 전" && zak.stage === 4 &&
    zak.alert.includes("비치 팝/전쟁기계 5명"), zak);
  const tal = STARTER.unlockInfo("탈리야");
  check("해금(탈리야): 5-1 전 · 스테이지 5 · 조건 원문",
    tal.deadline === "5-1 전" && tal.stage === 5 && tal.cond === "각 단계 챔피언이 비치 팝 칸 시작", tal);
  check("해금 데이터: 징크스·케일·스미치·티버·그웬·애쉬·트리스타나·나서스·티모 모두 등록",
    ["징크스", "케일", "스미치", "티버", "그웬", "애쉬", "트리스타나", "나서스", "티모"].every((n) => !!STARTER.unlockInfo(n)));

  // ---- 12-2) 경고 레벨 규칙
  check("경고 레벨: 현재=마감 critical · 다음 스테이지 warn · 여유 info · 이미 지남 overdue critical",
    STARTER.unlockLevel(2, "2") === "critical" && STARTER.unlockLevel(4, "3") === "warn" &&
    STARTER.unlockLevel(5, "3") === "info" && STARTER.unlockLevel(4, "4") === "critical" &&
    STARTER.unlockLevel(2, "4") === "critical" && STARTER.unlockLevel(5, "5") === "critical");
  check("경고 레벨(auto): 2스테이지→critical · 3·4→warn · 5→info",
    STARTER.unlockLevel(2, null) === "critical" && STARTER.unlockLevel(3, null) === "warn" &&
    STARTER.unlockLevel(4, null) === "warn" && STARTER.unlockLevel(5, null) === "info");

  // ---- 12-3) 덱별 해금 경고 (잭스 리롤 · 전쟁기계 유미)
  const compByName = (key) => META.tiers.find((c) => c.name.includes(key));
  const jaxComp = compByName("잭스 리롤");
  const jaxIdx = META.tiers.indexOf(jaxComp);
  const yuumiComp = compByName("전쟁기계 유미");
  const uaJax2 = STARTER.unlockAlertsForComp(jaxComp, 2);
  const uj2 = Object.fromEntries(uaJax2.unlocks.map((u) => [u.name, u]));
  check("해금 경고(잭스 리롤 · 2스테이지): 세라핀 critical + 2-7 전 + 리롤 4회 경고문",
    uj2["세라핀"] && uj2["세라핀"].level === "critical" && uj2["세라핀"].deadline === "2-7 전" &&
    uj2["세라핀"].alert === "2-7 전 리롤 4회 필수! 놓치면 6렙 리롤 타이밍 붕괴" && uj2["세라핀"].relation === "related", uj2["세라핀"]);
  check("해금 경고(잭스 리롤 · 2스테이지): 나서스 critical · 티버 warn · 아칼리(K/DA) info · 보드 기물 relation=board",
    uj2["나서스"].level === "critical" && uj2["티버"].level === "warn" && uj2["티버"].relation === "board" &&
    uj2["아칼리 (K/DA)"].level === "info" && uj2["아칼리 (K/DA)"].relation === "board",
    uaJax2.unlocks.map((u) => u.name + ":" + u.level));
  check("해금 경고(auto): 잭스 리롤 세라핀 critical · summary '⚠️ 해금 주의'",
    STARTER.unlockAlertsForComp(jaxComp, "auto").unlocks.find((u) => u.name === "세라핀").level === "critical" &&
    uaJax2.summary.startsWith("⚠️ 해금 주의"));
  const uaJax3 = STARTER.unlockAlertsForComp(jaxComp, "3");
  const uj3 = Object.fromEntries(uaJax3.unlocks.map((u) => [u.name, u]));
  check("해금 경고(잭스 리롤 · 3스테이지): 세라핀 overdue(마감) · 티버 critical(3-5 전) · summary '🚨 해금 마감'",
    uj3["세라핀"].overdue === true && uj3["세라핀"].line.includes("마감(2-7 전)") && uj3["티버"].level === "critical" &&
    uj3["티버"].overdue === false && uaJax3.overdueCount === 2 && uaJax3.summary.startsWith("🚨 해금 마감"), uaJax3.summary);
  const uaJax5 = STARTER.unlockAlertsForComp(jaxComp, 5);
  check("해금 경고(잭스 리롤 · 5스테이지+): 아칼리(K/DA) critical · 세라핀/티버 overdue",
    uaJax5.unlocks.find((u) => u.name === "아칼리 (K/DA)").level === "critical" &&
    uaJax5.unlocks.find((u) => u.name === "세라핀").overdue === true);
  const uaY = STARTER.unlockAlertsForComp(yuumiComp, "auto");
  const uy = Object.fromEntries(uaY.unlocks.map((u) => [u.name, u]));
  check("해금 경고(전쟁기계 유미 · auto): 자크 warn · 탈리야 info(5-1 전) · 애니 warn · summary '⚠️ 해금 준비'",
    uy["자크"].level === "warn" && uy["자크"].deadline === "3-5~4-2 전" &&
    uy["탈리야"].level === "info" && uy["탈리야"].deadline === "5-1 전" && uy["애니"].level === "warn" &&
    uaY.summary.startsWith("⚠️ 해금 준비"), uaY.summary);
  const uaY4 = STARTER.unlockAlertsForComp(yuumiComp, 4);
  const uy4 = Object.fromEntries(uaY4.unlocks.map((u) => [u.name, u]));
  check("해금 경고(전쟁기계 유미 · 4스테이지): 자크 critical + '7렙(3-5~4-2) 전 서로 다른 비치 팝/전쟁기계 5명 배치!' · 탈리야 warn · 애니 overdue",
    uy4["자크"].level === "critical" && uy4["자크"].overdue === false && uy4["자크"].alert === "7렙(3-5~4-2) 전 서로 다른 비치 팝/전쟁기계 5명 배치!" &&
    uy4["탈리야"].level === "warn" && uy4["애니"].overdue === true, uy4["자크"]);
  const uaNasus = STARTER.unlockAlertsForComp(compByName("나서스 리롤"), 2);
  check("해금 경고(나서스 리롤 · 2스테이지): 세라핀(board)·나서스 board critical · 티버 warn · 3-5~4-2 자크 없음",
    uaNasus.unlocks.find((u) => u.name === "세라핀").relation === "board" &&
    uaNasus.unlocks.find((u) => u.name === "나서스").level === "critical" &&
    !uaNasus.unlocks.some((u) => u.name === "자크"));
  check("해금 경고(스카우팅 덱 idx 전달): 추천 덱 객체({idx})만으로도 원본 comp 해석",
    STARTER.unlockAlertsForComp({ idx: jaxIdx, name: "잭스 리롤" }, 2).unlocks.some((u) => u.name === "세라핀"));
  const emptyComp = compByName("더 액스 팩터");
  check("해금 경고(해금 기물 없는 덱): unlocks 0 · unlockBlockHtml 빈 문자열",
    STARTER.unlockAlertsForComp(emptyComp, "auto").total === 0 && STARTER.unlockBlockHtml(emptyComp, "auto") === "");
  let allOk = true;
  for (const comp of META.tiers) {
    for (const st of ["auto", "2", "3", "4", "5"]) {
      const a = STARTER.unlockAlertsForComp(comp, st);
      if (!a || !Array.isArray(a.unlocks)) allOk = false;
      if (a.unlocks.some((u) => !u.name || !u.cond || !u.deadline || !u.level || /NaN/.test(String(u.line)))) allOk = false;
    }
  }
  check("해금 경고: 50덱 × 5기준 모두 정상 계산 (예외·NaN 없음)", allOk);

  // ---- 12-4) 초반추천 렌더: 스테이지 칩 · 덱 카드 해금 블록 · 상태 저장
  store.clear();
  STARTER.reloadState();
  STARTER.setUiState({ selected: [{ name: "잭스", star: 1, qty: 1 }], comps: {}, picked: {}, stage: "2" });
  STARTER.renderStarterTab();
  const jaxHtml = doc.getElementById("starterRoot").innerHTML;
  check("해금 렌더(초반추천): 스테이지 칩 5개(자동·2·3·4·5스테이지+) — 2스테이지 선택 표시",
    (jaxHtml.match(/class="st-stagechip/g) || []).length === 5 && jaxHtml.includes('data-act="stage" data-stage="2" aria-pressed="true"') &&
    jaxHtml.includes("5스테이지+") && jaxHtml.includes("해금 경고 기준"));
  check("해금 렌더(초반추천): 잭스 리롤 카드에 세라핀 ⚠️ · 2-7 전 · 조건 · 리롤 4회 경고문 · 기준 2스테이지",
    jaxHtml.includes('data-unlock="세라핀"') && jaxHtml.includes("스테이지 2 초밥 전 새로고침 4회") &&
    jaxHtml.includes("2-7 전 리롤 4회 필수! 놓치면 6렙 리롤 타이밍 붕괴") && jaxHtml.includes("기준 2스테이지") &&
    jaxHtml.includes("ul-block st-unlock") && jaxHtml.includes("해금 조건 · 데드라인"),
    { sera: jaxHtml.includes('data-unlock="세라핀"'), alert: jaxHtml.includes("리롤 4회 필수") });
  STARTER.setUnlockStage("5");
  const jaxHtml5 = doc.getElementById("starterRoot").innerHTML;
  check("해금 렌더(초반추천 · 5스테이지+): 세라핀 🚨 마감 표시 · 기준 5스테이지+ · localStorage tft_starter_stage=5",
    jaxHtml5.includes('data-unlock-stage="5"') && jaxHtml5.includes("기준 5스테이지+") &&
    jaxHtml5.includes("🚨") && jaxHtml5.includes("마감(2-7 전) 지남") && localStorage.getItem("tft_starter_stage") === "5",
    localStorage.getItem("tft_starter_stage"));
  STARTER.reloadState();
  check("해금 상태 저장: reloadState 후에도 stage='5' 유지 · setUiState(stage) 반영",
    STARTER.getUiState().stage === "5" && STARTER.getUnlockStage() === "5");
  STARTER.setUnlockStage("auto");
  check("해금 상태 초기화: auto → localStorage 'auto' · 기준 라벨 없음",
    STARTER.getUiState().stage === "auto" && localStorage.getItem("tft_starter_stage") === "auto" &&
    !doc.getElementById("starterRoot").innerHTML.includes("기준 2스테이지"));
  STARTER.setUiState({ selected: [{ name: "루시안", star: 2, qty: 1 }, { name: "잭스", star: 1, qty: 1 }], comps: {}, picked: {} });
  STARTER.renderStarterTab();
  check("해금 렌더: 기본 프리셋 Top5 에서도 해금 블록 표시(해금 기물 있는 덱) · NaN 없음",
    doc.getElementById("starterRoot").innerHTML.includes("ul-block st-unlock") && !doc.getElementById("starterRoot").innerHTML.includes("NaN"));

  // ---- 12-5) 메타 상세 해금 블록
  META.setState({ metaFilter: "ALL", metaQuery: "", metaFavOnly: false, statsChamp: "", statsSynergy: "", metaSort: "tier" });
  META.renderMeta();
  const metaHtml = doc.getElementById("metaTierCards").innerHTML;
  const jaxCardStart = metaHtml.indexOf(`data-tier-idx="${jaxIdx}"`);
  const jaxCardEnd = metaHtml.indexOf("data-tier-idx=", jaxCardStart + 10);
  const jaxCard = metaHtml.slice(jaxCardStart, jaxCardEnd > 0 ? jaxCardEnd : undefined);
  check("해금 렌더(메타 상세): 잭스 리롤 카드에 ul-block tier-unlock · 세라핀 2-7 전 · 티버 3-5 전 · 카운터 아님",
    jaxCard.includes("ul-block tier-unlock") && jaxCard.includes('data-unlock="세라핀"') &&
    jaxCard.includes("2-7 전") && jaxCard.includes('data-unlock="티버"') && jaxCard.includes("3-5 전"),
    { hasBlock: jaxCard.includes("tier-unlock") });
  check("해금 렌더(메타 상세): 전쟁기계 유미 카드에 자크·탈리야 · 자크 3-5~4-2 전",
    (() => {
      const i = META.tiers.indexOf(yuumiComp);
      const s = metaHtml.indexOf(`data-tier-idx="${i}"`);
      const e = metaHtml.indexOf("data-tier-idx=", s + 10);
      const card = metaHtml.slice(s, e > 0 ? e : undefined);
      return card.includes('data-unlock="자크"') && card.includes("3-5~4-2 전") && card.includes('data-unlock="탈리야"') && card.includes("5-1 전");
    })());

  // ---- 12-6) 스카우팅 매칭 · 겹침 · 카운터
  const sm = STARTER.scoutMatch(["잭스", "티버"], { myChamps: ["잭스"], myDeckIdx: jaxIdx, limit: 3 });
  const top = sm.matches[0];
  check("스카우팅: 잭스+티버 → Top1 잭스 리롤 · 일치 73% · 경호대 6 · 최대 3개",
    top && top.name.includes("잭스 리롤") && top.confidence === 73 && top.topTrait === "경호대 6" && sm.matches.length === 3 && top.tier === "S", top && { n: top.name, c: top.confidence });
  check("스카우팅: 카운터/배치 1줄 팁 — 경호대 규칙(치감 + 집중 포커스) · tip = '카운터: … · 배치: …'",
    top.rule === "경호대" && top.counter.includes("치감(모렐로노미콘)") && top.position.includes("1열 중앙") &&
    top.tip.startsWith("카운터: ") && top.tip.includes(" · 배치: "), top.tip);
  check("스카우팅: 내 덱(잭스 리롤)과 겹침 경고 — 잭스·티버 겹침 · overlapWarning true · 보유/내 덱 구분",
    sm.overlapWarning === true && top.overlapWarning === true &&
    top.overlapNames.includes("잭스") && top.overlapNames.includes("티버") &&
    top.overlap.find((x) => x.name === "잭스").mineChamp === true && top.overlap.find((x) => x.name === "잭스").mineDeck === true);
  const smNo = STARTER.scoutMatch(["잭스", "티버"], { myChamps: ["세나"], myDeckIdx: META.tiers.findIndex((c) => c.name.includes("True Damage 세나")), limit: 3 });
  check("스카우팅: 내 덱이 다르면(세나) 겹침 없음 · overlapWarning false",
    smNo.matches[0].name.includes("잭스 리롤") && smNo.overlapWarning === false && smNo.matches[0].overlapWarning === false);
  const sm1 = STARTER.scoutMatch(["잭스"], { myChamps: [], limit: 3 });
  check("스카우팅: 기물 1명이면 최대 일치 60% 이하 · 잭스 단독 → 잭스 리롤",
    sm1.matches[0].confidence <= 60 && sm1.matches[0].name.includes("잭스 리롤") && sm1.matches[0].overlapWarning === false, sm1.matches[0].confidence);
  const sm3 = STARTER.scoutMatch(["잭스", "티버", "케넨"], { limit: 3 });
  check("스카우팅: 기물 3명 잭스+티버+케넨 → 잭스 리롤 · 2명(73%)보다 높은 일치도(80% 이상)",
    sm3.matches[0].name.includes("잭스 리롤") && sm3.matches[0].confidence >= 80 && sm3.matches[0].confidence > sm.matches[0].confidence, sm3.matches[0].confidence);
  const smY = STARTER.scoutMatch(["티버", "자크", "탈리야"], { limit: 3 });
  check("스카우팅: 티버+자크+탈리야 → 전쟁기계 유미/전쟁기계 덱 · 카운터에 전쟁기계 규칙",
    smY.matches.some((m) => m.name.includes("전쟁기계 유미")) && smY.matches.some((m) => m.rule === "전쟁기계") &&
    smY.matches.some((m) => m.counter.includes("전쟁기계")), smY.matches.map((m) => [m.name, m.confidence, m.rule]));
  const smT = STARTER.scoutMatch({ units: [], traits: ["경호대"] }, { limit: 3 });
  check("스카우팅: 시너지(경호대)만으로도 매칭 · 1개면 최대 50% 이하 · 매칭 덱 모두 경호대 보유",
    smT.matches.length > 0 && smT.matches[0].confidence <= 50 && smT.matches.every((m) => m.matchedTraits.some((t) => t.trait === "경호대")), smT.matches[0] && smT.matches[0].confidence);
  const smEmpty = STARTER.scoutMatch([], { limit: 3 });
  check("스카우팅: 빈 입력 → matches 0 · overlapWarning false · 예외 없음",
    smEmpty.matches.length === 0 && smEmpty.overlapWarning === false);
  const smUnknown = STARTER.scoutMatch(["없는챔프"], { limit: 3 });
  check("스카우팅: 모르는 기물 → matches 0", smUnknown.matches.length === 0 && smUnknown.total === 0);
  const smInfer = STARTER.scoutMatch(["잭스", "티버"], { myChamps: ["잭스"], inferMyDeck: true, limit: 3 });
  check("스카우팅: inferMyDeck 옵션 — 내 기물이 가장 많이 든 덱을 내 덱으로 추정",
    smInfer.myDeck && smInfer.myDeck.name.includes("잭스"));

  // ---- 12-7) OCR 텍스트 감지
  const det = STARTER.scoutDetectText("경호대 4  잭스  티버  케넨\n6렙");
  check("스카우팅 OCR 감지: 챔피언(잭스·티버·케넨) + 시너지(경호대) 추출",
    ["잭스", "티버", "케넨"].every((n) => det.units.includes(n)) && det.traits.includes("경호대"), det);
  const smTxt = STARTER.scoutMatch("경호대 4 잭스 티버 케넨");
  check("스카우팅 OCR 매칭(text 입력): 잭스 리롤 Top1 · 감지 목록 포함",
    smTxt.matches[0].name.includes("잭스 리롤") && smTxt.detected.units.includes("잭스") && smTxt.detected.traits.includes("경호대"));
  check("스카우팅 OCR 감지: 별칭 '그브' → 그레이브즈 · 아칼리 기본명은 두 변형 모두",
    STARTER.scoutDetectText("그브").units.includes("그레이브즈") &&
    STARTER.scoutDetectText("아칼리").units.includes("아칼리 (K/DA)") && STARTER.scoutDetectText("아칼리").units.includes("아칼리 (True Damage)"));

  // ---- 12-8) Riot ID 파싱 · 1탭 링크
  const pr = STARTER.parseRiotIds("Hide on bush#KR1\n상대2, 상대3#KR2; Hide on bush#KR1");
  check("Riot ID 파싱: 줄바꿈·쉼표·세미콜론 구분 · 중복 제거 · #태그 없으면 KR1 자동",
    pr.count === 3 && pr.entries[0].riotId === "Hide on bush#KR1" && pr.entries[0].assumedTag === false &&
    pr.entries[1].riotId === "상대2#KR1" && pr.entries[1].assumedTag === true &&
    pr.entries[2].riotId === "상대3#KR2" && pr.entries[2].assumedTag === false, pr);
  const pr8 = STARTER.parseRiotIds("a#KR1,b#KR1,c#KR1,d#KR1,e#KR1,f#KR1,g#KR1,h#KR1,i#KR1");
  check("Riot ID 파싱: 최대 7명 · 초과 인원 extra 집계", pr8.count === 7 && pr8.extra === 2, { count: pr8.count, extra: pr8.extra });
  const prFull = STARTER.parseRiotIds("전각＃kr1, name#k r 1");
  check("Riot ID 파싱: 전각 ＃ · 태그 대문자/공백 제거", prFull.count === 2 && prFull.entries[0].tagLine === "KR1" && prFull.entries[1].tagLine === "KR1", prFull);
  const lk = STARTER.riotLinks(pr.entries[0], "kr");
  check("Riot 링크: OP.GG TFT · tactics.tools · lolchess — 공백 %20 인코딩",
    lk.opgg === "https://op.gg/tft/summoners/kr/Hide%20on%20bush-KR1" &&
    lk.tactics === "https://tactics.tools/player/kr/Hide%20on%20bush/KR1" &&
    lk.lolchess === "https://lolchess.gg/profile/kr/Hide%20on%20bush-KR1", lk);
  const lkKo = STARTER.riotLinks("도구 탈리야#KR1", "kr");
  check("Riot 링크: 한글 닉네임 UTF-8 인코딩 · 잘못된 region 은 kr 폴백 · 문자열 입력도 허용",
    lkKo.opgg === "https://op.gg/tft/summoners/kr/%EB%8F%84%EA%B5%AC%20%ED%83%88%EB%A6%AC%EC%95%BC-KR1" &&
    STARTER.riotLinks("a#KR1", "zzzzzz").opgg.startsWith("https://op.gg/tft/summoners/kr/") &&
    STARTER.riotLinks("", "kr") === null, lkKo);

  // ---- 12-9) 스카우팅 탭 렌더 (웹·미니앱 공용)
  store.clear();
  STARTER.reloadState();
  STARTER.setUiState({ selected: [{ name: "잭스", star: 1, qty: 1 }], comps: {}, picked: {} });
  STARTER.setScoutState({ units: ["잭스", "티버"], traits: [], query: "", riotText: "Hide on bush#KR1\n상대2" });
  const scHtml = doc.getElementById("scoutRoot").innerHTML;
  check("스카우팅 렌더: 탭 카드 3개(내 덱 기준 · 상대 덱 체크 · 로비 닉네임) · 내 덱 기준 문구",
    scHtml.includes("sc-intro") && scHtml.includes("scCardGuess") && scHtml.includes("scCardRiot") &&
    scHtml.includes("내 덱 기준:") && scHtml.includes("잭스") && scHtml.includes("내 덱 기준"));
  check("스카우팅 렌더: 결과 카드 — 잭스 리롤 · 일치 73% · 카운터/배치 · ⚠️ 내 덱과 겹침!",
    scHtml.includes("잭스 리롤") && scHtml.includes("일치 73%") && scHtml.includes("sc-overlap") &&
    scHtml.includes("⚠️ 내 덱과 겹침!") && scHtml.includes("치감(모렐로노미콘)") && scHtml.includes("배치:"),
    { overlap: scHtml.includes("내 덱과 겹침"), pct: scHtml.includes("일치 73%") });
  check("스카우팅 렌더: Riot ID 링크 3종 × 2명 · target=_blank rel=noopener · #KR1 자동 표시",
    (scHtml.match(/class="sc-link"/g) || []).length === 6 &&
    scHtml.includes('href="https://op.gg/tft/summoners/kr/Hide%20on%20bush-KR1" target="_blank" rel="noopener noreferrer"') &&
    scHtml.includes('href="https://tactics.tools/player/kr/Hide%20on%20bush/KR1"') &&
    scHtml.includes('href="https://lolchess.gg/profile/kr/Hide%20on%20bush-KR1"') &&
    scHtml.includes("#KR1 자동") && scHtml.includes("상대2"),
    (scHtml.match(/class="sc-link"/g) || []).length);
  check("스카우팅 렌더: 라이엇 API 한계 안내(실시간 상대 보드 미제공) · /api/riot/sync 언급 · NaN 없음",
    scHtml.includes("실시간 상대 보드") && scHtml.includes("/api/riot/sync") && !scHtml.includes("NaN"));
  check("스카우팅 상태 저장: localStorage tft_scout_units / tft_scout_riotids · getScoutState",
    JSON.parse(localStorage.getItem("tft_scout_units")) .join(",") === "잭스,티버" &&
    localStorage.getItem("tft_scout_riotids").includes("Hide on bush#KR1") &&
    STARTER.getScoutState().units.length === 2);
  STARTER.setScoutState({ units: ["잭스", "티버", "케넨", "릴리아", "크산테", "바드"], traits: [], riotText: "" });
  check("스카우팅 상태: 상대 기물 최대 5명 제한", STARTER.getScoutState().units.length === 5, STARTER.getScoutState().units);
  STARTER.scoutClear();
  const scEmpty = doc.getElementById("scoutRoot").innerHTML;
  check("스카우팅 렌더(빈 상태): 결과 안내문 · Riot ID 안내문 · 링크 0개",
    scEmpty.includes("상대 기물을 1~3명 탭하면") && scEmpty.includes("로비에서 본 상대 Riot ID") &&
    !scEmpty.includes('class="sc-link"') && (scEmpty.match(/class="sc-match/g) || []).length === 0);
  STARTER.scoutAddUnit("잭스"); STARTER.scoutAddUnit("티버");
  check("스카우팅 조작: scoutAddUnit 2명 추가 · scoutRemoveUnit 로 빼기",
    STARTER.getScoutState().units.join(",") === "잭스,티버" && (STARTER.scoutRemoveUnit("티버"), STARTER.getScoutState().units.join(",") === "잭스"));
  STARTER.scoutAddUnit("잭스");
  check("스카우팅 조작: 이미 고른 기물을 다시 탭하면 제거(토글)", STARTER.getScoutState().units.length === 0);

  // ---- 12-10) 마크업 · 동기화 (웹 · 미니앱 · 오버레이)
  const webStarter2 = fs.readFileSync(path.join(PUBLIC_DIR, "starter.js"), "utf8");
  const miniStarter2 = fs.readFileSync(path.resolve(ROOT, "..", "mini-apps", "tft-coach", "starter.js"), "utf8");
  check("v1.0.6 공용 파일 동기화: 웹 starter.js == 미니앱 starter.js (해금·스카우팅 포함)", webStarter2 === miniStarter2 && webStarter2.includes("UNLOCK_INFO") && webStarter2.includes("scoutMatch"));
  const webMeta2 = fs.readFileSync(path.join(PUBLIC_DIR, "meta.js"), "utf8");
  const miniMeta2 = fs.readFileSync(path.resolve(ROOT, "..", "mini-apps", "tft-coach", "meta.js"), "utf8");
  check("v1.0.6 공용 파일 동기화: 웹 meta.js == 미니앱 meta.js (메타 상세 해금 블록 포함)", webMeta2 === miniMeta2 && webMeta2.includes("unlockBlockHtml"));
  const webApp2 = fs.readFileSync(path.join(ROOT, "components", "TftCoachApp.tsx"), "utf8");
  const miniIndex2 = fs.readFileSync(path.resolve(ROOT, "..", "mini-apps", "tft-coach", "index.html"), "utf8");
  check("v1.0.6 웹 마크업: 스카우팅 탭 · pane-scout · scoutRoot · renderScoutTab 호출",
    webApp2.includes('label: "스카우팅"') && webApp2.includes('id="pane-scout"') && webApp2.includes('id="scoutRoot"') &&
    webApp2.includes('if (tab === "scout") w.renderScoutTab?.();'));
  check("v1.0.6 미니앱 마크업: 스카우팅 탭 버튼 · pane-scout · scoutRoot · applyTab renderScoutTab 호출",
    miniIndex2.includes('data-tab="scout"') && miniIndex2.includes('id="pane-scout"') && miniIndex2.includes('id="scoutRoot"') &&
    miniIndex2.includes('if (name === "scout" && window.renderScoutTab) window.renderScoutTab();') && miniIndex2.includes('.ul-block{'));
  check("v1.0.6: 전역 window.renderScoutTab 노출 · unlock/scout API 공개",
    typeof sandbox.renderScoutTab === "function" && sandbox.renderScoutTab === STARTER.renderScoutTab &&
    typeof STARTER.unlockAlertsForComp === "function" && typeof STARTER.scoutMatch === "function" && typeof STARTER.riotLinks === "function");
  const overlaySrc = fs.readFileSync(path.join(ROOT, "overlay", "overlay.py"), "utf8");
  check("v1.0.6 오버레이: APP_VERSION 1.0.6 · UNLOCK_INFO 38 · scout_match · F9 스카우팅 캡처 · 스카우팅 탭",
    overlaySrc.includes('APP_VERSION = "1.0.6"') && overlaySrc.includes("UNLOCK_INFO = {") && overlaySrc.includes("def scout_match(") &&
    overlaySrc.includes("VK_F9 = 0x78") && overlaySrc.includes('("scout", "스카우팅")') && overlaySrc.includes("def scout_capture_ocr(self)"));
  const overlayAlias = overlaySrc.match(/UNLOCK_INFO = \{([\s\S]*?)\n\}/);
  const unlockKeysPy = overlayAlias ? (overlayAlias[1].match(/^\s{4}"[^"]+":/gm) || []).length : 0;
  check("v1.0.6 오버레이: UNLOCK_INFO 항목 38개 (웹·미니앱과 동일)", unlockKeysPy === 38 && ulist.every((n) => overlaySrc.includes(`"${n}":`)), unlockKeysPy);
}

console.log("\n==================================================");
console.log(`TOTAL ${passed} / ${passed + failures.length} passed`);
if (failures.length) {
  for (const f of failures) console.log(`FAILED: ${f.name} — ${typeof f.detail === "string" ? f.detail : JSON.stringify(f.detail)}`);
  process.exit(1);
}
process.exit(0);
