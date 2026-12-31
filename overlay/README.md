# 🪟 TFT Coach Overlay (무료 파이썬 투명 오버레이 · 19.2b)

오버울프(Overwolf) 없이 **내 Windows PC에서 무료로 바로 실행**되는 TFT 코치 오버레이입니다.
Python 3 표준 라이브러리(`tkinter`, `urllib.request`, `ssl`, `json`, `threading`, `re`)만 사용하므로 **`pip install`이 필요 없습니다.**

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
| 이동 | 상단 헤더(제목 부분)를 마우스로 **드래그** |
| 투명도 | 헤더 오른쪽 **슬라이더** (20% ~ 100%) |
| 표시/숨김 | **`F8` 키** (게임 화면에서도 동작하는 전역 단축키 · Windows) 또는 **`숨김 F8`** 버튼 |
| 숨긴 상태에서 다시 표시 | **`F8`** 또는 화면 오른쪽 아래 미니 바 **`TFT Coach · F8 로 표시`** 클릭 |
| 크기 조절 | 오른쪽 아래 **`◢`** 모서리를 드래그 |
| 종료 | 헤더 오른쪽 **`✕`** |

---

## 🗂 3개 탭

### 1) 실시간 · 스미치
- **게임 연결 상태 카드**: Riot 공식 로컬 API(`https://127.0.0.1:2999/liveclientdata/allgamedata`)를 2초마다 자동 감지. 게임이 없으면 조용히 "게임 대기 중"으로 표시하고 계속 재시도합니다.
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

- **읽기 전용**: 로컬 주소 `https://127.0.0.1:2999`의 라이엇 Live Client Data만 GET으로 읽습니다. 입력·조작·전송 기능이 없습니다.
- **인증서 무시는 로컬 API용으로만**: 라이엇 로컬 API가 자체 서명(self-signed) 인증서를 쓰기 때문에, `overlay.py`는 SSL 인증서 검증을 끈 컨텍스트를 **이 로컬 주소 요청에만** 사용합니다.
- **외부로 아무것도 보내지 않음**: 인터넷 서버, 계정, 라이엇 API 키, 비밀번호, 이메일, 전화번호를 **일절 사용하지 않습니다.** 수집·저장하는 개인정보가 없으며, 이 오버레이는 디스크에 아무 파일도 쓰지 않습니다.
- **오프라인 동작**: 인터넷 연결 없이 실행됩니다.
- 데이터 파일은 같은 폴더의 `tft_data.json` 하나뿐입니다.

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
| F8이 다른 프로그램과 겹침 | 헤더의 `숨김 F8` 버튼 또는 우하단 미니 바 클릭 사용 |
| 게임 중인데 "게임 대기 중" | TFT가 창/전체화면으로 실행 중인지 확인, `지금 새로고침` 클릭. 라이엇 로컬 API는 게임이 진행 중일 때만 열립니다 |
| 글자가 흐리거나 창이 큼 | 우하단 `◢` 모서리로 크기 조절, 헤더 드래그로 위치 이동 |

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
- 새 버전 배포: `overlay/` 수정 후 push → 자동 재빌드·릴리스 갱신, 또는 Actions 탭에서 **Build TFT Coach Overlay EXE**를 실행하고 태그를 입력(`overlay-v1.0.1` 등)
- 빌드 점검: `TFTCoachOverlay.exe --self-test 결과.txt` → 번들된 `tft_data.json`을 실제로 읽어 `OK ... champ_tips=29 ...` 를 기록하고 종료 코드 0을 반환합니다 (CI에서 자동 실행).
