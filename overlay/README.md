# 🪟 TFT Coach Overlay (무료 파이썬 투명 오버레이 · 19.2b)

오버울프(Overwolf) 없이 **내 Windows PC에서 무료로 바로 실행**되는 TFT 코치 오버레이입니다.
Python 3 표준 라이브러리(`tkinter`, `urllib.request`, `ssl`, `json`, `threading`, `re`)만 사용하므로 **`pip install`이 필요 없습니다.**

- **크기 조절**: 헤더 2줄의 **`소` / `중` / `대`** 프리셋 · **`−` / `+`** · **`Ctrl + 마우스 휠`** · 테두리/`◢` 그립 드래그 (마지막 크기·위치 기억)
- **자동 업데이트 확인**: 새 버전이 있으면 헤더 아래 **`⬆ 업데이트`** 배너 표시
- **게임 자동 감지**: Riot Live Client Data(2999) + LCU `lockfile` 보조 감지 (실패 원인을 1줄로 표시)

---

## ⬇️ 가장 쉬운 방법 — EXE 하나만 받아 실행 (Python 설치 불필요)

**👉 다운로드: [TFTCoachOverlay.exe (overlay-v1.0.0)](https://github.com/syo8844/tft-coach-web/releases/download/overlay-v1.0.0/TFTCoachOverlay.exe)**
(릴리스 페이지: <https://github.com/syo8844/tft-coach-web/releases/latest> · Windows 10/11 64비트용 단일 실행 파일 · 약 12~15MB)

1. 위 링크에서 **`TFTCoachOverlay.exe`** 를 내려받아 원하는 폴더에 둡니다. (설치 과정 없음 · Python 설치 불필요)
2. **더블클릭**하면 화면 오른쪽 위에 반투명 오버레이가 뜹니다.
3. Windows SmartScreen 경고창이 뜨면 **`추가 정보` → `실행`** 을 누르세요. (무료·비공식 빌드라 유료 코드 서명 인증서가 없어 나타나는 경고입니다)
4. 게임 중이 아니면 **`▶ 데모 데이터 보기`** 로 화면을 미리 볼 수 있고, TFT를 시작하면 2초마다 자동으로 연결됩니다.
5. **`F8`** 키로 오버레이를 표시/숨김할 수 있습니다.

> EXE는 GitHub Actions(`windows-latest` · Python 3.12 · PyInstaller `--onefile --windowed`)에서 `overlay/overlay.py`와 `overlay/tft_data.json`을 그대로 묶어 자동 빌드한 것입니다. 소스가 궁금하거나 직접 고치고 싶다면 아래 **ZIP 실행법**을 쓰세요.
> exe 옆에 최신 `tft_data.json`을 두면 번들 데이터 대신 그 파일을 우선 읽습니다.

---

## ⚡ ZIP · 소스로 1분 실행법 (Python 3 설치 시)

1. 이 ZIP을 원하는 폴더에 **압축 해제**합니다. (예: `C:\tft-coach-overlay-pc`)
2. 폴더 안의 **`run_overlay.bat`을 더블클릭**합니다.
   - `pythonw` → `pyw -3` → `python` → `py -3` 순서로 자동 실행합니다.
   - 검은 콘솔 창 없이 오버레이가 화면 오른쪽 위에 뜹니다.
3. TFT(롤토체스)를 하면 **2초마다 자동으로** 라이엇 공식 로컬 Live Client Data에 연결되어 게임 시간·레벨·골드·챔피언이 표시됩니다.
4. 게임을 안 할 때는 **`▶ 데모 데이터 보기`** 버튼으로 연결된 화면을 미리 볼 수 있습니다.

> ⚠️ Python 3가 없다면 [python.org](https://www.python.org/downloads/)에서 설치하고 **"Add python.exe to PATH"**에 체크하세요. (Windows용 Python 3에는 tkinter가 기본 포함)

---

## 🎮 사용법 · 단축키

| 동작 | 방법 |
|---|---|
| 이동 | 상단 헤더 **1줄(제목 `TFT Coach`)** 또는 **2줄 빈 곳**을 마우스로 **드래그** |
| 크기 — 프리셋 | 헤더 **2줄 왼쪽 `소` / `중` / `대`** 버튼 클릭 (소 340×500 · 중 420×660 · 대 540×820, 화면 95%로 자동 제한 · 선택된 버튼 파란색 강조) |
| 크기 — 미세 조절 | 헤더 **2줄 `−` / `+`** 버튼 또는 **`Ctrl + 마우스 휠`** (위 = 확대, 아래 = 축소, 최소 300×360 ~ 화면 95%) |
| 크기 — 자유 리사이즈 | **오른쪽 아래 `◢` 그립(22×22)**, **왼쪽/오른쪽/아래쪽 테두리**, **왼쪽 아래 모서리**를 드래그 (모서리·가장자리에 가면 커서 모양이 바뀝니다) |
| 크기·위치 기억 | 창을 옮기거나 크기를 바꾸면 **마지막 크기·위치를 자동 저장**해 다시 켰을 때 복원 (`~/.tft_coach_overlay_settings.json` · Windows `C:\Users\<사용자>\.tft_coach_overlay_settings.json`) |
| 투명도 | 헤더 **2줄 오른쪽 슬라이더** (20% ~ 100%) |
| 표시/숨김 | **`F8` 키** (게임 화면에서도 동작하는 전역 단축키 · Windows) 또는 헤더 1줄 **`F8 숨김`** 버튼 |
| 숨긴 상태에서 다시 표시 | **`F8`** 또는 화면 오른쪽 아래 미니 바 **`TFT Coach · F8 로 표시`** 클릭 |
| 업데이트 | 새 버전이 있으면 헤더 아래 배너 **`새 버전 overlay-vX.Y.Z 있음`** → **`⬆ 업데이트`** 클릭 시 브라우저에서 새 `TFTCoachOverlay.exe` 다운로드(또는 릴리스 페이지) 열기 · **다운로드 후 이 창을 닫고 새 EXE를 실행**하면 됩니다 (`✕`로 배너 닫기 가능) |
| 종료 | 헤더 1줄 오른쪽 **`✕`** |

> 🖥 **고DPI 선명 표시**: Windows 125%/150% 배율에서 글자가 흐릿·뭉개지지 않도록 창 생성 전에 `SetProcessDpiAwareness(1)`(실패 시 `SetProcessDPIAware()`)를 호출하고 **Malgun Gothic(맑은 고딕)** 글꼴을 우선 사용합니다. 헤더는 2줄(1줄: `TFT Coach` · `F8 숨김` · `✕` / 2줄: `소` `중` `대` `−` `+` · 투명도)로 나뉘어 최소 폭 300px에서도 제목이 잘리지 않습니다.

---

## 📐 크기 조절 빠른 안내

- **`소` 340×500 · `중` 420×660 · `대` 540×820** — 버튼을 누르면 바로 그 크기로 바뀌고, 현재 크기와 같은 프리셋 버튼이 파란색으로 강조됩니다. 화면이 작으면(예: 1366×768) 높이는 화면의 95%까지만 커집니다.
- 자유 리사이즈: 오른쪽 아래 **`◢` 그립**을 잡고 드래그하거나, **왼쪽/오른쪽/아래쪽 테두리**·**왼쪽 아래 모서리**를 드래그합니다. 크기는 최소 **300×360**, 최대 **화면의 95%** 로 제한됩니다.
- **`−` / `+`** 버튼과 **`Ctrl + 휠`** 은 6%씩 비율을 유지하며 확대/축소합니다.
- 메타 탭에서 펼친 **4×7 육각형 배치도**는 창 폭이 바뀌면 캔버스 폭·높이·글자 크기가 자동으로 다시 맞춰집니다(리사이즈 멈춤 후 약 0.14초 뒤 부드럽게 갱신).
- 마지막 창 크기·위치는 로컬 설정 파일에 저장되어 다음 실행 때 그대로 복원됩니다.

---

## 🗂 3개 탭

### 1) 실시간 · 스미치
- **게임 연결 상태 카드**
  - **Riot Live Client Data(1차)**: `https://127.0.0.1:2999/liveclientdata/allgamedata`를 2초마다 자동 확인. 연결되면 게임 시간·레벨·골드·챔피언·모드를 표시합니다.
  - **LCU lockfile 보조 감지(2차)**: 2999가 응답하지 않아도 Windows에 `LeagueClientUx.exe`가 떠 있으면 대표 경로(`C:\Riot Games\League of Legends\lockfile`, `D:\Riot Games\League of Legends\lockfile`, `C:\Program Files\Riot Games\...` 등)의 `lockfile`을 읽어 `127.0.0.1:<port>`의 `/lol-gameflow/v1/gameflow-phase`·`/lol-gameflow/v1/session`만 **읽기 전용**으로 조회해 **로비/매칭/준비 확인/챔피언 선택/게임 진행 중** 상태와 TFT 큐(`TFT 랭크` 등)를 감지합니다. 설치 경로가 다르면 환경변수 `TFT_COACH_LCU_LOCKFILE`에 lockfile 전체 경로를 지정하세요.
  - 2999와 LCU가 모두 감지되면 **2999 게임 데이터를 우선 표시**하고 LCU 큐 이름을 합쳐 보여줍니다. 2999가 비어 있으면 **`롤 클라이언트 연결됨 · 게임 진행 중(TFT)`** 처럼 LCU 상태만 솔직하게 표시합니다.
  - 둘 다 없으면 **`게임 대기 중`**과 함께 마지막 원인을 한 줄로 표시합니다: `2999: 2999 응답 없음 (게임 미실행·포트 닫힘)`, `2999: HTTP 404 — TFT는 Live Client API 미지원`, `2999: SSL/연결 오류`, `2999 응답 시간 초과`, `롤 클라이언트 감지 안 됨 (lockfile 미발견)` 등.
  - ⚠️ **정직한 한계**: TFT(롤토체스)에서는 2999 Live Client Data API가 404·빈 응답이거나 보드·상점 정보를 제공하지 않는 경우가 많습니다. LCU 보조 감지로 **TFT 실행/진행 여부**는 확실히 감지되지만, **상점·보드 기물·골드의 실시간 자동 인식은 라이엇 정책상 이 읽기 전용 오버레이가 할 수 없는 범위**입니다. 아래의 스미치 계산기는 기물을 직접 눌러 추가하는 방식으로 그 한계를 보완합니다.
- **데모 버튼 / 지금 새로고침**: 게임 없이 데모 화면 확인, 즉시 재폴링.
- **스미치 9시너지 간이 계산기**
  - 내 보드 기물을 눌러 **최대 9명**까지 추가(칩 클릭 시 제거, 검색창으로 기물 찾기).
  - 고유(1명 전용) 특성(작곡가·인디·프로듀서 등)을 제외한 **활성 시너지 `X / 9`**를 실시간 계산. 9개 이상이면 **"해금 가능!"** 배지.
  - 보드에 추가했을 때 시너지가 오르는 **저코스트 기물을 최대 8개 자동 추천** (5코 이하, 해금 전용 기물 제외 · 같은 조건이면 저코스트 우선).
  - `예시 보드` 버튼: 스미치 9시너지 예시(케넨·니코·세트·애니·루시안·에코·갈리오·세나·멜) / `초기화` 버튼.

### 2) 메타 19.2b
- **전체 / OP / S / A / 함정** 필터.
- 19.2b 메타 티어 12종 (키아나·잭스·카이사/드레이븐 리롤, 베인·그브, 아이오닉 징크스, 케일, 알리스타/오로라, 세나/말자하, 자야, 아리/유미, 애쉬/포획당한 악어, 하이퍼팝/엘리스 영증).
- **핵심 꿀팁 6종**: 그레이브즈 배치 · 그웬 배치 · 루시안 전용 증강 · 6전쟁기계 유미 · 스미치 해금·템 · 이즈리얼 함정.

### 3) 삼신기 · 경고
- 검색창으로 챔피언·템·키워드 검색 (예: `스미치`, `구인수`, `쇼진`).
- `tft_data.json`의 **CHAMP_TIPS 29종** 전체:
  - 🟩 **삼신기** (초록) — 추천 템 조합
  - 🟥 **금지** (빨강) — 금지/함정 템·주의점
  - 🔎 **TIP** — 배치·운영 한 줄 꿀팁

---

## 🔒 보안 · 개인정보

- **읽기 전용**: 로컬 주소 `https://127.0.0.1:2999`의 라이엇 Live Client Data와, 실행 중인 롤 클라이언트(LCU `127.0.0.1:<port>`)의 `gameflow-phase`/`session` 만 GET으로 읽습니다. 게임 클라이언트를 수정·조작·입력하는 기능은 없습니다.
- **LCU lockfile 비밀번호 보호**: `lockfile`의 비밀번호는 **메모리 안 HTTP Basic 헤더에만** 사용하며 화면·로그·파일·네트워크로 출력/저장/전송하지 않습니다. 잠금 파일 내용은 외부로 나가지 않습니다.
- **인증서 무시는 로컬 API용으로만**: 라이엇 로컬 API가 자체 서명(self-signed) 인증서를 쓰기 때문에, `overlay.py`는 SSL 인증서 검증을 끈 컨텍스트를 **로컬 주소 요청에만** 사용합니다.
- **업데이트 확인 1회(공개 API 읽기)**: 실행 후 약 1.5초 뒤 **`https://api.github.com/repos/syo8844/tft-coach-web/releases/latest`** 를 백그라운드에서 **딱 한 번** GET합니다(타임아웃 5초, `User-Agent: TFTCoachOverlay/<버전>`). 공개 릴리스 정보만 읽으며 **계정·비밀번호·이메일·전화번호·API 키 등 개인정보를 전송하지 않습니다.** 오류·레이트리밋은 조용히 무시하며, `TFT_COACH_NO_UPDATE_CHECK=1` 환경변수로 끌 수 있습니다.
- **로컬 설정 파일**: 마지막 창 **크기·위치(숫자 4개)만** `~/.tft_coach_overlay_settings.json`(Windows `C:\Users\<사용자>\.tft_coach_overlay_settings.json`)에 저장합니다. 개인정보는 담지 않으며 쓰기 실패는 조용히 무시합니다.
- **수집하는 개인정보 없음**: 계정, 라이엇 API 키, 비밀번호, 이메일, 전화번호를 일절 사용하지 않습니다.
- **오프라인 동작**: 인터넷이 없어도 실행됩니다(업데이트 확인만 선택적 1회 GET).
- 게임 데이터 파일은 같은 폴더의 `tft_data.json` 하나뿐입니다.

---

## ⚖️ 면책 (Riot Games 비공식)

> TFT Coach Overlay isn't endorsed by Riot Games and doesn't reflect the views or opinions of Riot Games or anyone officially involved in producing or managing Riot Games properties. Riot Games and all associated properties are trademarks or registered trademarks of Riot Games, Inc.

- 라이엇 게임즈의 공식 제품이 아닌 **개인 학습·비상업용 비공식 도구**입니다.
- Riot Live Client Data는 로컬에서 공식 제공되는 읽기 전용 API이며, 게임 클라이언트를 수정·자동화하지 않습니다.
- 메타·삼신기 데이터는 12/31 기준 19.2b 공략(정동글 × 고헬클 × 실력과운)을 미니앱 `tft-coach`에서 추출한 참고용 정보입니다. 실제 게임 결과는 다를 수 있습니다.

---

## 🛠 문제 해결

| 증상 | 해결 |
|---|---|
| `TFTCoachOverlay.exe` 더블클릭 시 "Windows의 PC 보호" 창이 뜸 | `추가 정보` → `실행` 클릭 (디지털 서명이 없는 무료 빌드라서 나오는 경고) |
| `TFTCoachOverlay.exe`를 눌러도 아무 일이 없음 | Windows 10/11 64비트인지 확인 · 다운로드가 끝났는지 확인 후 다시 실행 |
| `run_overlay.bat`을 눌러도 아무 일이 없음 | 명령 프롬프트에서 `python --version` 확인 → Python 3 설치/PATH 추가 후 재실행 |
| "tft_data.json 파일을 읽을 수 없습니다" | ZIP을 **압축 해제한 폴더에서** 실행했는지 확인 (`overlay.py`와 같은 폴더에 `tft_data.json`이 있어야 함) |
| F8이 다른 프로그램과 겹침 | 헤더 1줄의 `F8 숨김` 버튼 또는 우하단 미니 바 클릭 사용 |
| 게임 중인데 "게임 대기 중" | 상세 줄에 원인이 표시됩니다. `HTTP 404 — TFT는 Live Client API 미지원`이면 TFT에서는 2999 게임 데이터를 쓸 수 없는 정상적인 제한입니다(LCU 보조 감지가 `롤 클라이언트 연결됨 · 게임 진행 중(TFT)`로 표시). `lockfile 미발견`이면 롤 클라이언트를 실행 중인지 확인하고, 설치 경로가 다르면 `TFT_COACH_LCU_LOCKFILE`에 lockfile 경로를 지정하세요 |
| 상점·보드 기물이 자동으로 안 뜸 | 라이엇 정책상 TFT는 로컬 읽기 전용 API로 상점·보드를 제공하지 않습니다. 스미치 계산기에 기물을 직접 눌러 추가하세요 |
| 새 버전 알림 배너가 안 뜸 | 릴리스 태그(`overlay-v1.0.1` 등)가 `APP_VERSION`(현재 `1.0.0`)보다 높을 때만 표시됩니다. 인터넷·방화벽 차단 시 조용히 생략됩니다 |
| 글자가 흐리거나 창이 큼 | 헤더 2줄의 **`소` / `중` / `대`** 프리셋 또는 `Ctrl + 휠`로 조절하세요. Windows 배율(125%/150%)에서도 선명하도록 DPI 인식 + Malgun Gothic을 적용했습니다 |

---

## 📁 파일 구성

| 파일 | 설명 |
|---|---|
| `overlay.py` | 오버레이 본체 (Python 3 + tkinter, 표준 라이브러리만 사용) |
| `tft_data.json` | 19.2b 데이터: CHAMP_TIPS 29 · META_TIERS 12 · META_TIPS 6 · 고유/일반 시너지 정의 · 챔피언 도감 94 |
| `run_overlay.bat` | 더블클릭 실행기 (UTF-8, `pythonw` 우선 후 `python`) |
| `README.md` | 이 안내서 |

---

## 📦 EXE 배포 (유지보수자용)

- 워크플로: `.github/workflows/build-overlay-exe.yml` (트리거: `overlay/**` 변경 push · 태그 `overlay-v*` push · 수동 실행 `workflow_dispatch`)
- 릴리스: <https://github.com/syo8844/tft-coach-web/releases/tag/overlay-v1.0.0> (에셋 `TFTCoachOverlay.exe`, `TFTCoachOverlay.exe.sha256`)
- 새 버전 배포:
  1. `overlay/overlay.py`의 **`APP_VERSION = "1.0.0"`** 을 새 버전 숫자로 올립니다(예: `1.0.1`).
  2. `overlay/` 수정을 `main`에 push → 자동 재빌드(기본 태그 `overlay-v1.0.0` 갱신).
  3. **새 버전 알림을 띄우려면** 같은 커밋에 새 태그를 push 합니다:
     `git tag overlay-v1.0.1 && git push origin overlay-v1.0.1` (또는 Actions 탭에서 **Build TFT Coach Overlay EXE**를 수동 실행하며 `tag` 입력에 `overlay-v1.0.1`).
  4. 실행 중인 앱은 `releases/latest`의 `tag_name`을 `APP_VERSION`과 semver로 비교(`overlay-v` 접두사 제거 후 숫자 튜플 비교)해 더 높을 때만 **`새 버전 overlay-v1.0.1 있음`** 배너와 **`⬆ 업데이트`** 버튼을 띄웁니다. 버튼은 `TFTCoachOverlay.exe` 에셋의 `browser_download_url`(없으면 릴리스 페이지)을 기본 브라우저로 엽니다.
- 빌드 점검: `TFTCoachOverlay.exe --self-test 결과.txt` → 번들된 `tft_data.json`을 실제로 읽어 `OK ... champ_tips=29 ... tier_boards=12` 를 기록하고 종료 코드 0을 반환합니다 (CI에서 자동 실행).
