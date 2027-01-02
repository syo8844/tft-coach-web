"use client";

import { useEffect, useState } from "react";
import RiotSyncPanel from "@/components/RiotSyncPanel";

type TabId =
  | "meta"
  | "starter"
  | "scout"
  | "smeech"
  | "slam"
  | "champions"
  | "items"
  | "augments"
  | "riot";

const TABS: { id: TabId; label: string }[] = [
  { id: "meta", label: "메타" },
  { id: "starter", label: "초반추천" },
  { id: "scout", label: "스카우팅" },
  { id: "smeech", label: "스미치" },
  { id: "slam", label: "초반템" },
  { id: "champions", label: "챔피언" },
  { id: "items", label: "아이템" },
  { id: "augments", label: "증강체" },
  { id: "riot", label: "전적 연동" },
];

/**
 * 정적 데이터 스크립트 (순서 중요)
 * 1) data.js      — 챔피언 94기 · 아이템 28종 · 메타 조합 (app.py에서 추출)
 * 2) augments.js  — 증강체 359개
 * 3) slam.js      — 2~6재료 초반템 조합/순열 계산기 + 36종 티어표
 * 4) meta.js      — 19.2b 메타 티어표 + 스미치 9시너지 계산기 + 챔피언 꿀팁
 * 5) app.js       — 챔피언/아이템/증강체 도감 렌더링 (한글 · 초성 · 영타 검색)
 * 6) starter.js   — 초반 기물 + 템 → 시너지·덱 추천기 + 해금 경고 + 스카우팅 (50덱·36완성템 공용 엔진)
 */
const DATA_SCRIPTS = [
  "/tft-coach/data.js",
  "/tft-coach/augments.js",
  "/tft-coach/slam.js",
  "/tft-coach/meta.js",
  "/tft-coach/app.js",
  "/tft-coach/starter.js",
];

/** 항상 최신 GitHub Release의 Windows 오버레이 EXE로 리다이렉트되는 다운로드 주소 */
const OVERLAY_DOWNLOAD_URL =
  "https://github.com/syo8844/tft-coach-web/releases/latest/download/TFTCoachOverlay.exe";

type CoachWindow = Window & {
  __TFT_COACH_LOADING__?: boolean;
  __TFT_COACH_READY__?: boolean;
  renderSmeechTab?: () => void;
  renderTftGuide?: () => void;
  renderItemMatrix?: () => void;
  renderMetaTab?: () => void;
  renderStarterTab?: () => void;
  renderScoutTab?: () => void;
};

function loadScript(src: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(
      `script[data-tft-coach-src="${src}"]`
    );
    if (existing) {
      resolve();
      return;
    }
    const el = document.createElement("script");
    el.src = src;
    el.async = false;
    el.dataset.tftCoachSrc = src;
    el.onload = () => resolve();
    el.onerror = () => reject(new Error(`스크립트를 불러오지 못했어요: ${src}`));
    document.body.appendChild(el);
  });
}

export default function TftCoachApp() {
  const [tab, setTab] = useState<TabId>("meta");
  const [ready, setReady] = useState(false);

  // 데이터 스크립트를 한 번만 순서대로 마운트 (iframe 없이 페이지에 직접 실행)
  useEffect(() => {
    const w = window as CoachWindow;
    if (w.__TFT_COACH_READY__) {
      setReady(true);
      return;
    }
    // React StrictMode(개발 모드)에서 effect가 두 번 실행될 때: 이미 로딩 중이면 완료를 기다림
    if (w.__TFT_COACH_LOADING__) {
      const timer = window.setInterval(() => {
        if (w.__TFT_COACH_READY__) {
          window.clearInterval(timer);
          setReady(true);
        }
      }, 100);
      return () => window.clearInterval(timer);
    }
    w.__TFT_COACH_LOADING__ = true;

    (async () => {
      try {
        for (const src of DATA_SCRIPTS) {
          await loadScript(src);
        }
      } catch (err) {
        console.error("[TFT 코치] 데이터 스크립트 로드 실패", err);
      } finally {
        w.__TFT_COACH_LOADING__ = false;
        w.__TFT_COACH_READY__ = true;
        setReady(true);
      }
    })();
  }, []);

  // 스미치 탭을 열 때마다 계산기 최신 상태로 다시 그림
  useEffect(() => {
    const w = window as CoachWindow;
    if (!ready) return;
    if (tab === "smeech") w.renderSmeechTab?.();
    if (tab === "meta") w.renderMetaTab?.();
    if (tab === "starter") w.renderStarterTab?.();
    if (tab === "scout") w.renderScoutTab?.();
    if (tab === "items") w.renderItemMatrix?.();
    if (tab === "champions" || tab === "items" || tab === "augments") {
      w.renderTftGuide?.();
    }
  }, [tab, ready]);

  return (
    <div>
      <div className="overlay-actions">
        <a
          className="overlay-download"
          href={OVERLAY_DOWNLOAD_URL}
          target="_blank"
          rel="noopener noreferrer"
          title="Windows용 TFT Coach 오버레이 EXE — 항상 최신 버전으로 다운로드 (한 번 받으면 앱 안에서 자동 업데이트)"
        >
          <span aria-hidden="true">🪟</span> 오버레이 다운로드
        </a>
      </div>

      <nav className="tabs" role="tablist" aria-label="TFT 코치 기능 탭">
        {TABS.map((t) => (
          <button
            key={t.id}
            className={`tab${tab === t.id ? " active" : ""}`}
            data-tab={t.id}
            id={`tab-${t.id}`}
            type="button"
            role="tab"
            aria-selected={tab === t.id}
            aria-controls={`pane-${t.id}`}
            onClick={() => setTab(t.id)}
          >
            {t.label}
          </button>
        ))}
      </nav>

      {/* ── 19.2b 현메타 티어표 · 실전 꿀팁 ── */}
      <main
        id="pane-meta"
        role="tabpanel"
        aria-labelledby="tab-meta"
        className={tab === "meta" ? undefined : "hidden"}
      >
        <section className="card">
          <h2 className="card-title">
            19.2b 현메타 티어표{" "}
            <span className="meta">OP.GG 28 + tftguides 43 · 50덱 · 1/1</span>
          </h2>
          <input
            className="search-input"
            id="metaSearch"
            type="text"
            inputMode="text"
            lang="ko"
            placeholder="덱·챔피언·시너지 검색 (예: 탈리야, 비치팝, xkffldi, ㅌㄹㅇ)"
            autoComplete="off"
          />
          <div
            className="meta-search-hint"
            id="metaSearchHint"
            style={{ display: "none" }}
          />
          <div className="filter-bar" id="metaSortBar">
            <button className="chip active" data-sort="tier" type="button">
              티어순
            </button>
            <button className="chip" data-sort="avg" type="button">
              평균등수순
            </button>
            <button className="chip" data-sort="top4" type="button">
              순방률순
            </button>
            <button
              className="chip"
              data-sort="bayes"
              type="button"
              title="베이지안 보정 점수순 — 소표본은 평균 4.50으로 수축"
            >
              보정순
            </button>
          </div>
          <div className="filter-bar" id="metaFilterBar">
            <button className="chip active" data-val="ALL" type="button">
              전체
            </button>
            <button className="chip" data-val="OP" type="button">
              OP
            </button>
            <button className="chip" data-val="S" type="button">
              S
            </button>
            <button className="chip" data-val="A" type="button">
              A
            </button>
            <button className="chip" data-val="B" type="button">
              B
            </button>
            <button className="chip" data-val="C" type="button">
              C
            </button>
            <button className="chip" data-val="X" type="button">
              주의
            </button>
          </div>
          <div className="filter-bar" id="metaQuickBar">
            <button
              className="chip"
              id="metaFavOnlyBtn"
              type="button"
              aria-pressed="false"
            >
              ★ 즐겨찾기만
            </button>
          </div>
          <div className="meta-recent-row" id="metaRecentRow" />
          <div className="explorer-box" id="statsExplorer">
            <div className="explorer-head">
              Stats Explorer{" "}
              <span className="explorer-head-sub">
                챔피언 · 시너지 · 티어 다중 필터 · 베이지안 보정 점수
              </span>
            </div>
            <div className="explorer-grid">
              <label className="explorer-field">
                <span>챔피언</span>
                <select id="statsChamp" defaultValue="">
                  <option value="">전체 챔피언</option>
                </select>
              </label>
              <label className="explorer-field">
                <span>시너지</span>
                <select id="statsSynergy" defaultValue="">
                  <option value="">전체 시너지</option>
                </select>
              </label>
              <label className="explorer-field">
                <span>티어</span>
                <select id="statsTier" defaultValue="ALL">
                  <option value="ALL">전체 티어</option>
                  <option value="OP">OP</option>
                  <option value="S">S</option>
                  <option value="A">A</option>
                  <option value="B">B</option>
                  <option value="C">C</option>
                  <option value="X">주의</option>
                </select>
              </label>
            </div>
            <div className="explorer-foot">
              <span id="statsExplorerInfo">
                50덱 표시 · 정렬 티어순 · 필터 없음
              </span>
              <button className="chip" id="statsResetBtn" type="button">
                필터 초기화
              </button>
            </div>
            <div className="explorer-note" id="statsExplorerNote">
              베이지안 보정 점수 = (n × 실측 평균등수 + 20,000 × 4.50) ÷ (n +
              20,000). n은 데이터의 실측 games(판 수)를 쓰고, 판 수가 없는 덱은
              10,000판으로 추정한 가정값을 씁니다. 소표본일수록 평균 4.50으로
              수축합니다.
            </div>
          </div>
          <div id="metaTierCards" />
        </section>
        <section className="card">
          <h2 className="card-title">
            실전 배치 · 아이템 꿀팁 <span className="meta">바로 써먹기</span>
          </h2>
          <div id="metaTipsList" />
        </section>
      </main>

      {/* ── 초반 기물 + 템 → 시너지·덱 추천기 ── */}
      <main
        id="pane-starter"
        role="tabpanel"
        aria-labelledby="tab-starter"
        className={tab === "starter" ? undefined : "hidden"}
      >
        <div id="starterRoot" />
      </main>

      {/* ── 스카우팅: 상대 덱 추정 · 겹침 · 카운터 · Riot ID 링크 ── */}
      <main
        id="pane-scout"
        role="tabpanel"
        aria-labelledby="tab-scout"
        className={tab === "scout" ? undefined : "hidden"}
      >
        <div id="scoutRoot" />
      </main>

      {/* ── 스미치 9시너지 실시간 해금 계산기 ── */}
      <main
        id="pane-smeech"
        role="tabpanel"
        aria-labelledby="tab-smeech"
        className={tab === "smeech" ? undefined : "hidden"}
      >
        <section className="card">
          <h2 className="card-title">
            스미치 9시너지 계산기{" "}
            <span style={{ display: "flex", gap: 6 }}>
              <button
                className="chip"
                id="smeechPresetBtn"
                type="button"
                style={{ minHeight: 34, padding: "0 10px" }}
              >
                예시 10시너지
              </button>
              <button
                className="chip"
                id="smeechResetBtn"
                type="button"
                style={{ minHeight: 34, padding: "0 10px" }}
              >
                초기화
              </button>
            </span>
          </h2>
          <div id="smeechStatus" style={{ marginBottom: 10 }} />
          <div
            id="smeechBoard"
            style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 8 }}
          />
          <div className="slam-warn" style={{ marginTop: 0 }}>
            Lv.9 + 고유 특성 제외 9시너지! 5코 바이 기다리지 말고 아래 저코스트 연결
            기물부터 보세요.
          </div>
        </section>
        <section className="card">
          <h2 className="card-title">
            실시간 추천 기물{" "}
            <span className="meta">가장 싼 기물 우선 · 눌러서 추가</span>
          </h2>
          <div id="smeechRecs" />
        </section>
        <section className="card">
          <h2 className="card-title">
            기물 직접 선택 <span className="meta">1~5코 일반 기물</span>
          </h2>
          <input
            className="search-input"
            id="smeechSearch"
            type="text"
            placeholder="기물 · 시너지 검색 (예: 루시안, 재즈)"
            autoComplete="off"
          />
          <div
            id="smeechPicker"
            style={{ display: "flex", flexWrap: "wrap", gap: 6 }}
          />
        </section>
      </main>

      {/* ── 초반 2~6재료 초반템 조합/순열 계산기 + 36종 티어표 ── */}
      <main
        id="pane-slam"
        role="tabpanel"
        aria-labelledby="tab-slam"
        className={tab === "slam" ? undefined : "hidden"}
      >
        <section className="card">
          <h2 className="card-title">
            <span id="slamPickerTitle">재료 3개 선택</span>{" "}
            <button
              className="chip"
              id="slamResetBtn"
              type="button"
              style={{ minHeight: 34, padding: "0 12px" }}
            >
              초기화
            </button>
          </h2>
          <div
            className="filter-bar"
            id="slamCountFilter"
            style={{ marginBottom: 10 }}
          >
            <button className="chip" data-count="2" type="button">
              2개
            </button>
            <button className="chip active" data-count="3" type="button">
              3개
            </button>
            <button className="chip" data-count="4" type="button">
              4개
            </button>
            <button className="chip" data-count="5" type="button">
              5개
            </button>
            <button className="chip" data-count="6" type="button">
              6개
            </button>
          </div>
          <div className="slam-slots" id="slamSlots" />
          <div className="slam-grid" id="slamGrid" />
          <div
            className="filter-bar"
            style={{ marginTop: 10, marginBottom: 0 }}
          >
            <button
              className="chip"
              data-slam-preset="vest,cloak,belt"
              type="button"
            >
              조끼·망토·허리띠
            </button>
            <button
              className="chip"
              data-slam-preset="sword,bow,rod"
              type="button"
            >
              대검·곡궁·지팡이
            </button>
            <button
              className="chip"
              data-slam-preset="vest,glove,belt"
              type="button"
            >
              조끼·장갑·허리띠
            </button>
            <button
              className="chip"
              data-slam-preset="rod,cloak,tear"
              type="button"
            >
              지팡이·망토·여눈
            </button>
            <button
              className="chip"
              data-slam-preset="sword,tear,glove"
              type="button"
            >
              대검·여눈·장갑
            </button>
          </div>
          <div className="slam-warn">
            뒤집개 · 프라이팬은 절대 초반템 금지! 상징·전략가 템용으로 무조건
            아끼세요.
          </div>
        </section>

        <section className="card">
          <h2 className="card-title">
            가능한 조합 순위 <span className="meta" id="slamResMeta" />
          </h2>
          <div id="slamResults" />
        </section>

        <section className="card">
          <h2 className="card-title">
            조합 · 순열 요약 <span className="meta">8재료 전체 36종</span>
          </h2>
          <div className="slam-math-grid" id="slamMathGrid">
            <div className="slam-mbox">
              <div className="slam-mnum">₃C₂ = 3가지</div>
              <div className="slam-mlbl">조합 (순서 무관)</div>
              <div className="slam-mdesc">
                A+B(C 킵) · A+C(B 킵) · B+C(A 킵). 같은 재료 2개면 2가지.
              </div>
            </div>
            <div className="slam-mbox">
              <div className="slam-mnum">₃P₂ = 6가지</div>
              <div className="slam-mlbl">순열 (순서 포함)</div>
              <div className="slam-mdesc">
                A+B와 B+A는 같아서 실전은 3가지. 먼저 만들 2개+킵 순서가 핵심.
              </div>
            </div>
          </div>
          <div id="slamMathLive" />
        </section>

        <section className="card">
          <h2 className="card-title">
            36종 초반템 티어표{" "}
            <span className="meta">세트 19 · 12/31</span>
          </h2>
          <input
            className="search-input"
            id="slamSearch"
            type="text"
            placeholder="아이템·재료 검색 (예: 이온, 조끼, 치감)"
            autoComplete="off"
          />
          <div className="filter-bar" id="slamTierFilter">
            <button className="chip active" data-val="ALL" type="button">
              전체 36
            </button>
            <button className="chip" data-val="S" type="button">
              S 바로
            </button>
            <button className="chip" data-val="A" type="button">
              A 유연
            </button>
            <button className="chip" data-val="B" type="button">
              B 상황
            </button>
            <button className="chip" data-val="C" type="button">
              C 놔두기
            </button>
          </div>
          <div id="slamTierBody" />
        </section>
      </main>

      {/* ── 챔피언 94기 도감 ── */}
      <main
        id="pane-champions"
        role="tabpanel"
        aria-labelledby="tab-champions"
        className={tab === "champions" ? undefined : "hidden"}
      >
        <section className="card">
          <h2 className="card-title">
            챔피언 도감{" "}
            <span className="meta" id="champMeta">
              시즌19 · 전체 94기
            </span>
          </h2>
          <div className="guide-search-row">
            <input
              className="search-input"
              id="champSearch"
              type="text"
              inputMode="text"
              lang="ko"
              style={{ marginBottom: 0, flex: 1 }}
              placeholder="검색 (한글 · 영타 tkalfk · 초성 ㅅㅁㄹ)"
              autoComplete="off"
            />
            <button
              className="chip"
              id="champClearBtn"
              type="button"
              style={{ minHeight: 44, padding: "0 12px", display: "none" }}
            >
              지우기
            </button>
          </div>
          <div
            id="champSearchHint"
            className="stat-sub"
            style={{ margin: "0 0 8px 2px", display: "none" }}
          />
          <div className="filter-bar" id="champFilter">
            <button className="chip active" data-val="all" type="button">
              전체
            </button>
            <button className="chip" data-val="unlock" type="button">
              해금
            </button>
            <button className="chip" data-val="7" type="button">
              7코
            </button>
            <button className="chip" data-val="5" type="button">
              5코
            </button>
            <button className="chip" data-val="4" type="button">
              4코
            </button>
            <button className="chip" data-val="3" type="button">
              3코
            </button>
            <button className="chip" data-val="2" type="button">
              2코
            </button>
            <button className="chip" data-val="1" type="button">
              1코
            </button>
          </div>
          <div className="guide-list" id="champList" />
        </section>
      </main>

      {/* ── 아이템 티어표 ── */}
      <main
        id="pane-items"
        role="tabpanel"
        aria-labelledby="tab-items"
        className={tab === "items" ? undefined : "hidden"}
      >
        <section className="card">
          <h2 className="card-title">
            기본 재료 8×8 조합 치트시트{" "}
            <span className="meta">8재료 × 8재료 · 36종 완성템</span>
          </h2>
          <div className="im-wrap" id="itemMatrix" />
          <div className="im-info" id="itemMatrixInfo">
            칸을 누르거나 마우스를 올리면 완성 아이템 이름 · 등급 · 효과가
            여기에 표시됩니다.
          </div>
        </section>
        <section className="card">
          <h2 className="card-title">
            아이템 티어표{" "}
            <span className="meta">조합법 · 에메랄드+ 기준</span>
          </h2>
          <div className="filter-bar" id="itemFilter">
            <button className="chip active" data-val="all" type="button">
              전체
            </button>
            <button className="chip" data-val="완성" type="button">
              완성
            </button>
            <button className="chip" data-val="상징" type="button">
              상징
            </button>
            <button className="chip" data-val="유물" type="button">
              유물
            </button>
          </div>
          <div className="guide-list" id="itemGuideList" />
        </section>
      </main>

      {/* ── 증강체 359개 도감 ── */}
      <main
        id="pane-augments"
        role="tabpanel"
        aria-labelledby="tab-augments"
        className={tab === "augments" ? undefined : "hidden"}
      >
        <section className="card">
          <h2 className="card-title">
            증강체 도감{" "}
            <span className="meta" id="augMeta">
              패치 19.2 · 전체 359개
            </span>
          </h2>
          <div className="guide-search-row">
            <input
              className="search-input"
              id="augSearch"
              type="text"
              inputMode="text"
              lang="ko"
              style={{ marginBottom: 0, flex: 1 }}
              placeholder="검색 (한글 · 영타 vmflwma · 초성 ㄱㄷㄹ)"
              autoComplete="off"
            />
            <button
              className="chip"
              id="augClearBtn"
              type="button"
              style={{ minHeight: 44, padding: "0 12px", display: "none" }}
            >
              지우기
            </button>
          </div>
          <div
            id="augSearchHint"
            className="stat-sub"
            style={{ margin: "0 0 8px 2px", display: "none" }}
          />
          <div className="filter-bar" id="augFilter">
            <button className="chip active" data-val="all" type="button">
              전체
            </button>
            <button className="chip" data-val="synergy" type="button">
              시너지별
            </button>
            <button className="chip" data-val="프리즘" type="button">
              프리즘
            </button>
            <button className="chip" data-val="골드" type="button">
              골드
            </button>
            <button className="chip" data-val="실버" type="button">
              실버
            </button>
          </div>
          <div
            className="filter-bar"
            id="augTierFilter"
            style={{ marginTop: -6 }}
          >
            <button className="chip active" data-val="all" type="button">
              전체 티어
            </button>
            <button className="chip" data-val="S" type="button">
              S
            </button>
            <button className="chip" data-val="A" type="button">
              A
            </button>
            <button className="chip" data-val="B" type="button">
              B
            </button>
            <button className="chip" data-val="C" type="button">
              C
            </button>
          </div>
          <div className="guide-list" id="augList" />
        </section>
      </main>

      {/* ── Riot 전적 연동 (서버 API 라우트) ── */}
      <main
        id="pane-riot"
        role="tabpanel"
        aria-labelledby="tab-riot"
        className={tab === "riot" ? undefined : "hidden"}
      >
        <RiotSyncPanel />
      </main>
    </div>
  );
}
