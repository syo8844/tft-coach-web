/**
 * 사이트 공통 상수 — SEO 메타데이터 · Open Graph · Riot Games 면책 문구
 * (같은 값이 app/layout.tsx, app/sitemap.ts, app/robots.ts, app/page.tsx 에서 쓰입니다.)
 */

export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL || "https://tft-coach-web.vercel.app"
).replace(/\/+$/, "");

export const SITE_NAME = "TFT 코치 · 롤체 롤토체스";

export const SITE_TITLE =
  "TFT 코치 · 롤체 롤토체스 메타 티어표 & 스미치·초반템 계산기";

export const SITE_DESCRIPTION =
  "롤체(롤토체스) 시즌19 패치 19.2b 현메타 티어표, 스미치 9시너지 실시간 해금 계산기, 초반 2~6재료 초반템 조합/순열 티어표, 챔피언 94기·증강체 359개 도감 및 함정템 경고";

export const SITE_KEYWORDS = [
  "TFT",
  "롤체",
  "롤토체스",
  "TFT 코치",
  "롤체 메타",
  "롤체 티어표",
  "스미치 해금",
  "초반템",
  "롤체 도감",
  "롤체 증강체",
];

/** 데이터 기준 (시즌 19 · 패치 19.2b) */
export const DATA_PATCH = "19.2b";
export const DATA_COUNTS = {
  metaDecks: 28,
  champions: 94,
  augments: 359,
  slamItems: 36,
  traits: 19,
};

/** Riot Games 공식 정책 면책 문구 (게시 필수) */
export const RIOT_DISCLAIMER =
  "TFT 코치 isn't endorsed by Riot Games and doesn't reflect the views or opinions of Riot Games or anyone officially involved in producing or managing Riot Games properties. Riot Games, and all associated properties are trademarks or registered trademarks of Riot Games, Inc.";

/** RIOT_API_KEY 미설정 시 안내 (API 503 응답과 UI 공통 문구) */
export const RIOT_KEY_INACTIVE_MESSAGE =
  "Vercel 환경변수 RIOT_API_KEY 설정 시 전적 연동 활성";
