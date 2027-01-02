import TftCoachApp from "@/components/TftCoachApp";
import {
  DATA_COUNTS,
  DATA_PATCH,
  RIOT_DISCLAIMER,
  SITE_DESCRIPTION,
  SITE_TITLE,
} from "@/lib/site";

const FEATURES: { title: string; body: string }[] = [
  {
    title: "초반 기물 + 템 → 시너지·덱 추천기 (초반추천) · 해금 데드라인 경고",
    body: "초반 기물 1~5종(★ 1성~3성 · 같은 기물 다시 탭하거나 +로 최대 9장 중복·페어)과 재료·완성템(완성템도 탭=+1로 최대 4장 중복)을 골라 보면 지금 켜지는 시너지와 1명 부족한 시너지의 다음 기물, 바로 만들 수 있는 초반템과 최적 장착자, 50덱 메타 기준 기물·시너지·템 궁합 Top 5와 1줄 전환 팁을 실시간으로 계산합니다. 중복 기물은 시너지를 중복 계산하지 않고 리롤·성급 가산점에만 반영합니다. 추천 덱과 메타 상세에는 해금 기물의 해금 조건·마감 라운드(예: 세라핀 2-7 전 · 자크 3-5~4-2 전 · 탈리야 5-1 전)와 스테이지별 주의 경고(자동·2·3·4·5스테이지+)를 함께 보여 줍니다.",
  },
  {
    title: "스카우팅 — 상대 덱 추정 · 겹침 경고 · 카운터/배치 · 로비 닉네임 링크",
    body: "상대 보드에서 본 기물 1~3명을 탭하면 50덱 메타에서 상대 덱 Top 3(일치도), 1줄 카운터·배치 팁, 내 덱/보유 기물과의 겹침 경고(⚠️ 내 덱과 겹침!)를 바로 보여 줍니다. 로비에서 본 상대 Riot ID(닉네임#KR1)를 최대 7명 입력하면 OP.GG TFT · tactics.tools · lolchess 프로필 1탭 링크를 만들어 줍니다. 라이엇 공식 API는 실시간 상대 보드를 제공하지 않아 로컬·공개 페이지 기반으로 동작하며, Windows 오버레이는 F9 화면 캡처 OCR로 상대 보드·시너지를 읽어 자동 분석합니다.",
  },
  {
    title: "19.2b 현메타 티어표 · 50덱 (OP / S / A / B / C / 주의)",
    body: "OP.GG 실측 통계(평균 등수 · 순방률 · 승률 · 픽률) 28덱과 tftguides 43덱(신규 22덱)을 합친 50덱을 보여 주고, 덱·챔피언·시너지 검색(한글 · 영타 · 초성)과 티어 필터·티어순/평균등수순/순방률순 정렬을 지원합니다. 카드를 펼치면 6·7·8·9렙 레벨별 4×7 배치도와 배치 핵심을 함께 정리합니다.",
  },
  {
    title: "스미치 9시너지 실시간 해금 계산기",
    body: "보드 기물을 누르면 고유 특성 제외 9시너지 활성 여부를 실시간으로 계산하고, 가장 싼 연결 기물을 자동 추천합니다.",
  },
  {
    title: "초반 2~6재료 초반템 조합·순열 티어표",
    body: "8재료 36종 조합의 초반템 티어(S/A/B/C)를 보여 주고, 재료 2~6개를 고르면 가능한 조합 순위와 남은 재료 킵 순서를 계산합니다.",
  },
  {
    title: `챔피언 ${DATA_COUNTS.champions}기 도감`,
    body: "코스트·해금 필터와 한글·초성·영타(두벌식) 검색을 지원하며, 챔피언별 삼신기·함정템 경고·운영 꿀팁을 함께 확인할 수 있습니다.",
  },
  {
    title: `증강체 ${DATA_COUNTS.augments}개 도감`,
    body: "증강체 359개의 등급(프리즘·골드·실버)과 티어(S~C), 시너지별 증강을 검색하고 필터링합니다.",
  },
  {
    title: "아이템 티어표 · Riot 전적 연동",
    body: "조합법과 추천 기물이 담긴 아이템 티어표를 제공하고, 서버 환경변수 RIOT_API_KEY가 있으면 Riot ID로 최근 TFT 전적까지 불러옵니다.",
  },
];

export default function HomePage() {
  return (
    <div className="wrap">
      <header className="topbar">
        <div className="brand">
          <span className="brand-icon" aria-hidden="true">
            T
          </span>
          <div style={{ minWidth: 0 }}>
            <p className="brand-title">TFT 코치</p>
            <div className="sub">롤체 롤토체스 시즌 19 · 패치 {DATA_PATCH}</div>
          </div>
        </div>
        <span className="mini-tag">API 키 없이 100% 동작</span>
      </header>

      <section className="hero">
        <div className="hero-tag">
          <span className="hero-dot live" />
          <span>시즌 19 · 패치 {DATA_PATCH} · 마스터+ 메타</span>
        </div>
        <h1 className="hero-title">{SITE_TITLE}</h1>
        <p className="hero-lead">{SITE_DESCRIPTION}를 API 키 없이 바로 확인하세요.</p>
        <div className="hero-stats">
          <span className="hero-stat">
            메타 <b>{DATA_COUNTS.metaDecks}덱</b>
          </span>
          <span className="hero-stat">
            챔피언 <b>{DATA_COUNTS.champions}기</b>
          </span>
          <span className="hero-stat">
            증강체 <b>{DATA_COUNTS.augments}개</b>
          </span>
          <span className="hero-stat">
            초반템 <b>{DATA_COUNTS.slamItems}종</b>
          </span>
          <span className="hero-stat">
            스미치 <b>9시너지 계산기</b>
          </span>
          <span className="hero-stat">
            도감 검색 <b>한글 · 초성 · 영타</b>
          </span>
          <span className="hero-stat">
            초반추천 <b>기물+템 → 덱 Top 5</b>
          </span>
          <span className="hero-stat">
            해금 경고 <b>조건 · 데드라인</b>
          </span>
          <span className="hero-stat">
            스카우팅 <b>상대 덱 · 겹침 · 카운터</b>
          </span>
        </div>
      </section>

      <TftCoachApp />

      <section className="info-section" aria-labelledby="features-title">
        <h2 id="features-title">TFT 코치로 할 수 있는 것</h2>
        <div className="info-grid">
          {FEATURES.map((f) => (
            <article className="info-item" key={f.title}>
              <h3>{f.title}</h3>
              <p>{f.body}</p>
            </article>
          ))}
        </div>
      </section>

      <footer className="footer">
        <p className="riot-disclaimer">{RIOT_DISCLAIMER}</p>
        <p className="footer-meta">
          데이터 기준: 시즌 19 · 패치 {DATA_PATCH} · 챔피언 {DATA_COUNTS.champions}기 ·
          증강체 {DATA_COUNTS.augments}개 · 초반템 {DATA_COUNTS.slamItems}종 · 비공식 팬
          도구
        </p>
      </footer>
    </div>
  );
}
