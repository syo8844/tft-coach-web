# TFT 코치 · 롤체 롤토체스 (Next.js 웹 버전)

롤체(롤토체스) 시즌 19 · 패치 19.2b 기준 **메타 티어표, 스미치 9시너지 계산기, 초반템 조합/순열 계산기, 챔피언 94기·증강체 359개 도감**을 API 키 없이 바로 쓸 수 있는 Next.js (App Router) 웹 앱입니다. 서버 환경변수 `RIOT_API_KEY`를 설정하면 Riot ID로 최근 TFT 전적 연동까지 활성화됩니다.

- 프레임워크: Next.js 16 (App Router, Turbopack) · React 19 · TypeScript
- 스타일: 자체 CSS 변수 기반 라이트/다크 자동 테마 (`app/globals.css`)
- 데이터: API 키 없이 100% 동작하는 정적 데이터 (`public/tft-coach/*.js`)

## 주요 기능

| 탭 | 기능 | 데이터 |
| --- | --- | --- |
| 메타 | 19.2b 현메타 티어표 (전체 / OP / S / A / B / 주의 필터 · 검색 · 정렬 · Stats Explorer) + 실전 배치·아이템 꿀팁 | `public/tft-coach/meta.js` |
| 스미치 | Lv.9 고유 특성 제외 **9시너지 실시간 해금 계산기** + 가장 싼 연결 기물 추천 | `meta.js` + `data.js` |
| 초반템 | 초반 **2~6재료 초반템 조합·순열 계산기** (ₙC₂ / ₙP₂) + 36종 티어표·검색 | `public/tft-coach/slam.js` |
| 챔피언 | 챔피언 94기 도감 — 코스트·해금 필터, **한글·초성·영타(두벌식) 검색**, 삼신기·함정템 경고·꿀팁 | `data.js` + `meta.js` |
| 아이템 | 아이템 28종 티어표 — 조합법·추천 기물·순방률, 완성/상징/유물 필터 | `data.js` |
| 증강체 | 증강체 359개 도감 — 프리즘/골드/실버, S~C 티어, 시너지별 그룹, 한글·초성·영타 검색 | `public/tft-coach/augments.js` |
| 전적 연동 | 서버 라우트 `/api/riot/sync`로 계정(account-v1) · 소환사(tft-summoner-v1) · 랭크(tft-league-v1) · 최근 매치(tft-match-v1) 조회 | Riot API (`RIOT_API_KEY`) |

### SEO

- `app/layout.tsx` `metadata`: title · description · keywords · canonical · robots · Open Graph(`og:title`, `og:description`, `og:url`, `og:site_name`, `og:locale`, `og:type`) · Twitter Card
- `app/sitemap.ts` → `/sitemap.xml`
- `app/robots.ts` → `/robots.txt` (`/api/` 크롤링 제외, sitemap 연결)
- `app/icon.svg` → 파비콘

### Riot Games 면책 문구

푸터에 아래 공식 문구를 항상 표시합니다.

> TFT 코치 isn't endorsed by Riot Games and doesn't reflect the views or opinions of Riot Games or anyone officially involved in producing or managing Riot Games properties. Riot Games, and all associated properties are trademarks or registered trademarks of Riot Games, Inc.

## 프로젝트 구조

```text
tft-coach-web/
├─ app/
│  ├─ layout.tsx              # 루트 레이아웃 · SEO metadata · Open Graph
│  ├─ page.tsx                # 메인 화면 (히어로 · 기능 안내 · 푸터 면책 문구)
│  ├─ globals.css             # 라이트/다크 자동 테마 CSS
│  ├─ icon.svg                # 파비콘
│  ├─ sitemap.ts              # /sitemap.xml
│  ├─ robots.ts               # /robots.txt
│  └─ api/riot/sync/route.ts  # Riot 전적 동기화 API (서버 전용 RIOT_API_KEY)
├─ components/
│  ├─ TftCoachApp.tsx         # 탭 UI · 데이터 스크립트 마운트 (iframe 없이 직접 실행)
│  └─ RiotSyncPanel.tsx       # 전적 연동 폼 · 결과 표시
├─ lib/site.ts                # SEO 상수 · 면책 문구 · RIOT_API_KEY 안내 문구
├─ public/tft-coach/
│  ├─ data.js                 # 챔피언 94기 · 아이템 28종 · 메타 조합 (정적)
│  ├─ meta.js                 # 19.2b 메타 티어 · 스미치 계산기 · 챔피언 꿀팁
│  ├─ slam.js                 # 2~6재료 초반템 계산기 · 36종 티어표
│  ├─ augments.js             # 증강체 359개 데이터
│  └─ app.js                  # 챔피언/아이템/증강체 도감 렌더러 (한글·초성·영타 검색)
├─ .env.example               # 환경변수 예시
└─ next.config.ts / tsconfig.json / package.json
```

## 로컬 실행

Node.js 20.9 이상이 필요합니다.

```bash
npm install
npm run dev      # http://localhost:3000
npm run build    # 프로덕션 빌드 검증
npm start        # 빌드 결과 실행
```

`RIOT_API_KEY` 없이도 메타·스미치·초반템·챔피언·아이템·증강체 탭은 모두 정상 동작합니다.

## 환경변수

`.env.example`를 복사해 `.env.local`로 만들고 값을 채우세요.

| 이름 | 필수 | 설명 |
| --- | --- | --- |
| `RIOT_API_KEY` | 선택 | Riot Games 개발자 API 키. **서버(API 라우트)에서만 읽으며 브라우저에 노출되지 않습니다.** 없으면 전적 연동 요청 시 `503`과 안내 문구를 반환합니다. |
| `NEXT_PUBLIC_SITE_URL` | 선택 | 배포 도메인. `sitemap.xml` · `robots.txt` · canonical · Open Graph URL에 사용합니다. 기본값 `https://tft-coach-web.vercel.app` |

> Riot 개발 키는 24시간마다 만료됩니다. [developer.riotgames.com](https://developer.riotgames.com/) 에서 새 키를 발급받아 갱신하세요.

## Vercel 1분 배포 가이드

1. **GitHub 저장소를 Vercel에 연결** — Vercel → *Add New… → Project* → `tft-coach-web` 저장소 Import (Framework Preset은 **Next.js**로 자동 인식, Build Command `next build`).
2. **(선택) 환경변수 `RIOT_API_KEY` 추가** — Project → *Settings → Environment Variables* → Key `RIOT_API_KEY`, Value에 라이엇 개발자 키 입력 (없어도 도감·메타·계산기는 그대로 동작).
3. **Deploy** — 배포가 끝나면 도메인 확인. 도메인이 기본값과 다르면 `NEXT_PUBLIC_SITE_URL`에 배포 도메인을 추가하고 **Redeploy**.

CLI로 배포하려면:

```bash
npm i -g vercel
vercel            # 프로젝트 연결 및 Preview 배포
vercel env add RIOT_API_KEY    # 환경변수 추가 (Production/Preview 선택)
vercel --prod     # 프로덕션 배포
```

### Vercel에서 `RIOT_API_KEY` 설정하는 법

1. Vercel 대시보드 → 해당 프로젝트 → **Settings** → **Environment Variables**
2. **Key**: `RIOT_API_KEY` / **Value**: 라이엇 개발자 포털에서 발급받은 키
3. Environments: Production(+ Preview) 체크 → **Save**
4. **Deployments** → 최신 배포의 ⋯ → **Redeploy** (환경변수는 재배포 후 반영)

## Riot 전적 연동 API

`app/api/riot/sync/route.ts` — Node.js 런타임, `dynamic = "force-dynamic"`.

### `GET /api/riot/sync`

서버에 `RIOT_API_KEY`가 설정되어 있는지만 반환합니다(키 값은 내려주지 않음).

```json
{ "ok": true, "configured": false, "service": "riot-tft-sync", "message": "Vercel 환경변수 RIOT_API_KEY 설정 시 전적 연동 활성" }
```

### `POST /api/riot/sync`

요청 본문: `{ "riotId": "Hide on bush#KR1", "region": "kr" }` (`region`: `kr` | `jp1` | `na1` | `euw1` | `sg2`)

호출 순서:

1. `account-v1` — `https://{asia|americas|europe|sea}.api.riotgames.com/riot/account/v1/accounts/by-riot-id/{gameName}/{tagLine}` → PUUID
2. `tft-summoner-v1` — `https://{region}.api.riotgames.com/tft/summoner/v1/summoners/by-puuid/{puuid}`
3. `tft-league-v1` — `https://{region}.api.riotgames.com/tft/league/v1/by-puuid/{puuid}` → 랭크 티어·LP·승패
4. `tft-match-v1` — `https://{routing}.api.riotgames.com/tft/match/v1/matches/by-puuid/{puuid}/ids` + 최근 4판 상세

| 상황 | HTTP | 응답 |
| --- | --- | --- |
| `RIOT_API_KEY` 미설정 | **503** | `{ "ok": false, "code": "RIOT_API_KEY_MISSING", "error": "Vercel 환경변수 RIOT_API_KEY 설정 시 전적 연동 활성", "hint": "…" }` |
| Riot ID 형식 오류 · 미지원 서버 | 400 | `{ "ok": false, "error": "…" }` |
| Riot ID 없음 | 404 | `{ "ok": false, "code": "RIOT_ID_NOT_FOUND", "error": "…" }` |
| 키 만료/무효 | 502 | `{ "ok": false, "code": "RIOT_KEY_INVALID", "error": "…" }` |
| 호출 한도 초과 | 429 | `{ "ok": false, "code": "RIOT_RATE_LIMITED", "error": "…" }` |
| 성공 | 200 | `{ "ok": true, "account": {...}, "summoner": {...}, "tierText": "…", "league": {...}, "matchIds": [...], "recentMatches": [...] }` |

예시:

```bash
curl -X POST http://localhost:3000/api/riot/sync \
  -H "Content-Type: application/json" \
  -d '{"riotId":"Hide on bush#KR1","region":"kr"}'
```

> `RIOT_API_KEY`는 `process.env`에서만 읽고 응답·클라이언트 번들에 포함하지 않습니다. API 키를 입력받는 UI는 제공하지 않습니다.

## 정적 데이터 갱신

- `public/tft-coach/data.js` — 챔피언 94기 · 아이템 28종 · 메타 조합 (JSON 형태의 `window.TFT_DATA`)
- `public/tft-coach/meta.js` — `window.CHAMP_TIPS`(챔피언 삼신기/주의/꿀팁), `META_TIERS`, `META_TIPS`, 스미치 계산기
- `public/tft-coach/slam.js` — 초반템 36종 `ITEMS`, 재료 `COMPS`, 조합/순열 계산기
- `public/tft-coach/augments.js` — `window.AUGMENTS_DATA` 359개
- `public/tft-coach/app.js` — 도감 렌더러. 두벌식 영타→한글 변환(`engToKo`)과 초성 추출(`getChoseong`)로 검색을 처리합니다.

수정 후 `npm run build`로 정적 페이지와 타입을 다시 검증하세요.

## 데이터 기준

시즌 19 · 패치 19.2b · 메타 2027-01-01 (OP.GG 28덱 + tftguides.net 43덱 = 50덱) · 초반템 `metabot.gg` 12/31 · 챔피언 94기 · 증강체 359개. 비공식 팬 도구입니다.

---

TFT 코치 isn't endorsed by Riot Games and doesn't reflect the views or opinions of Riot Games or anyone officially involved in producing or managing Riot Games properties. Riot Games, and all associated properties are trademarks or registered trademarks of Riot Games, Inc.
