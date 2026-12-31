(function () {
  // 1) 챔피언별 삼신기 + 함정/금지 템 + 배치/운영 한 줄 꿀팁 (19.2b + 12/31 정동글 영상 기준)
  window.CHAMP_TIPS = {
    "그레이브즈": { bis: "피바 · 스테락 · 거결", tip: "베인 조합 S티어 반등! 1열 오른쪽에 그브+자크 붙이고 자크 아래 2열 비워야 앞라인 갈라짐." },
    "그웬": { bis: "AP 딜/생존템", tip: "평타 어그로 안 끌림 → 항상 1열 오른쪽 끝! 아이오닉 공속 소모품 1순위(징크스 구인수 있을 때)." },
    "드레이븐": { bis: "은빛 여명 + 블루 + 무대", warn: "여명 쓸 때 쇼진 비추 · 생선대가리 비추", tip: "은빛 여명은 공속 0.5 고정이라 마나템(블루) 필수. 무대 > 죽검." },
    "레넥톤": { bis: "정손 · 무대 · 스테락", warn: "포획당한 악어(영증) 거르기", tip: "안전 요원 근무 중은 B티어 순방용 OK. 1열 탱커 혼자 두고 옆/뒤 배치." },
    "루시안": { bis: "크라켄(필수) · 3크라켄 OK / 여명+쇼진+쇼진", warn: "전용 증강 시 쇼진·무대 금지", tip: "앙코르 4발 스킬로 크라켄 스택 폭주! 6렙 리롤 강력." },
    "말자하": { tip: "2-1 등장 + 프라이팬(신동 상징) 각일 때만. 신동 상징은 아무무에게!" },
    "멜": { bis: "공허 + 모렐로 + 블루/쇼진", warn: "보석 건틀릿 효율 낮음", tip: "3템 필수(순방 73.5%)! 렐과 같이 나오면 바로 2 R&B → 패스트 8/9." },
    "렐": { bis: "크라운가드 + 가고일 + 굳심/저녁갑주", tip: "도적의 장갑 남으면 렐 최고(순방 75%). 멜과 2 R&B." },
    "바드": { bis: "모렐로 · AP템", tip: "4코 AP 중 최고 효율. 블라디 덱에서도 2성 바드가 딜 1등 찍음." },
    "베인": { bis: "구인수 · AD/공속템", warn: "재즈 베인은 약함", tip: "그레이브즈 조합 S티어 반등용." },
    "브라움": { bis: "크라운가드 + 가고일 + 수맹", tip: "굳건한 심장(평균 3.92등)도 최상위라 바로 줘도 OK." },
    "블라디미르": { tip: "안정성 높은 9렙 밸류(구 소나 덱). 잭스랑 겹쳐 바이 못 찾으면 말릴 수 있음." },
    "세나": { bis: "여명+쇼진+쇼진 (또는 블루+쇼진)", tip: "고통을 열정으로(True Damage) 뜰 때 세나·아무무 3성 리롤." },
    "스미치": { bis: "피바 · 스테락 · 거결 / 은빛 여명", warn: "구인수 절대 금지 (스킬 중 공속 고정)", tip: "Lv.9 + 고유 제외 9시너지! 바이 기다리지 말고 루시안·갈리오·크산테·에코로 열기." },
    "아펠리오스": { warn: "하트스틸 140% 버프 실제 120%만 적용 중", tip: "5코 체감도 잘 안 떠서 티어 하락 중." },
    "아리": { tip: "유미 조합은 8렙 머무는 편. 라칸 해금되면 1등 파워 급상승." },
    "애쉬": { warn: "일반 애쉬 리롤 거르기(트래시)", tip: "오로라(알리 CC) 배치 상성에 완전히 잡힘. 안전 요원 레넥톤 짝일 때만 OK." },
    "엘리스": { warn: "엘리스 영증 4스테이지부터 급락", tip: "일반 덱에선 3열 배치로 상대 딜러 CC기용." },
    "오로라": { tip: "알리 조합 S 끝자리. 연패 반등 최고지만 잭스·키아나한테 뒷라인 터지기 쉬움." },
    "유미": { bis: "쇼진 + 내셔 + 철퇴/보건", warn: "6전쟁기계 유미 블루 금지(마나 잠김)", tip: "디스크 빨리 터뜨려야 해서 쇼진 필수!" },
    "이즈리얼": { bis: "블루 + 무대 + 타격대의 철퇴", warn: "구인수 절대 금지 (평균 7.48등)", tip: "최대 마나 35 스킬 캐스터! 루시안 짝일 땐 광역 라위 담당. 은빛 여명+블루+무대 최강." },
    "자야": { bis: "쇼진 · 무대 · 철퇴", tip: "3-1 전 등장 S / 3-2 A / 3-5 이후 F! 미래 집중 집을 땐 쇼진 각 필수." },
    "잭스": { bis: "거결 · 피바 · 쇼진", tip: "OP티어! 정손 레넥톤 버그 픽스 수혜. 바이 잘 안 나오면 말릴 수 있음." },
    "징크스": { bis: "구인수 · 무대 · 라위", tip: "3-2~3-3 7아이오닉 보상 2회+ 먹으면 S티어. 구인수 없으면 공속 소모품 징크스에게." },
    "카이사": { bis: "거대한 히드라 > 도박꾼의 칼날 > 손도끼 > 리치베인", tip: "유물 뜰 때 OP! 리치베인 뜰 땐 쇼진+리치베인 예외 조합 강력." },
    "케일": { bis: "AP · 붉은 덩굴정령 · 공허", tip: "S티어! 멜 대신 징크스 섞고 구인수 외 AP/유틸 쪽 추천." },
    "키아나": { bis: "정손 · 밤끝 · 무대/도리깨", tip: "압도적 OP 1위! 간 큰 도박·AD템 각 보이면 무조건." },
    "티모": { warn: "2-1 하이퍼팝 상징 없으면 D티어", tip: "하이퍼팝 상징 1개만 뜨면 전 상징 압도적 1티어!" },
    "나서스": { bis: "크라운가드 + 정령의 형상 + 워모그", tip: "기다림의 미학 나서스덱: 경호대 잭스 6렙 리롤 / 클래식 진 루트." }
  };

  // 2) 19.2b 메타 티어 & 꿀팁 (12/31 정동글 × 고헬클 × 실력과운)
  const META_TIERS = [
    {
      tier: "OP", name: "키아나 리롤 (무법자·K/DA)",
      desc: "압도적 1위! 간 큰 도박 · AD템 각 보이면 무조건.",
      avg: 4.13, top4: 57.6, win: 13.9, play: 0.52, games: 358071,
      style: "리롤", defaultLevel: "8",
      source: "OP.GG 19.2b (플래티넘+ · 12/31)",
      keys: ["키아나", "이블린", "그브", "그레이브즈", "오로라", "무법자", "K/DA", "Qiyana", "Renegade"],
      posTip: "키아나(1열 왼쪽)·이블린(3열 측면)으로 뒷라인 진입, 가운데는 비워 적 앞라인을 갈라놓기. 오로라·그브는 4열.",
      board: [
        { r: 0, c: 0, name: "키아나", role: "carry" },
        { r: 0, c: 1, name: "그라가스", role: "tank" },
        { r: 0, c: 4, name: "크산테", role: "tank" },
        { r: 0, c: 5, name: "케넨", role: "tank" },
        { r: 1, c: 5, name: "에코", role: "tank" },
        { r: 2, c: 0, name: "이블린", role: "sub" },
        { r: 3, c: 4, name: "그브", role: "sub" },
        { r: 3, c: 6, name: "오로라", role: "carry" }
      ],
      levels: {
        "6": {
          tip: "6렙엔 키아나(1열 왼쪽)·이블린(3열 측면) 측면 2명과 그라가스·크산테·케넨·에코 앞라인 4명으로 버티며 키아나 2성을 노립니다.",
          board: [
            { r: 0, c: 0, name: "키아나", role: "carry" },
            { r: 0, c: 1, name: "그라가스", role: "tank" },
            { r: 0, c: 4, name: "크산테", role: "tank" },
            { r: 0, c: 5, name: "케넨", role: "tank" },
            { r: 1, c: 5, name: "에코", role: "tank" },
            { r: 2, c: 0, name: "이블린", role: "sub" }
          ]
        },
        "7": {
          tip: "7렙엔 오로라를 4열 오른쪽에 추가해 캐리를 더하고, 키아나·이블린은 그대로 측면에서 뒷라인을 노립니다.",
          board: [
            { r: 0, c: 0, name: "키아나", role: "carry" },
            { r: 0, c: 1, name: "그라가스", role: "tank" },
            { r: 0, c: 4, name: "크산테", role: "tank" },
            { r: 0, c: 5, name: "케넨", role: "tank" },
            { r: 1, c: 5, name: "에코", role: "tank" },
            { r: 2, c: 0, name: "이블린", role: "sub" },
            { r: 3, c: 6, name: "오로라", role: "carry" }
          ]
        },
        "8": {
          tip: "키아나(1열 왼쪽)·이블린(3열 측면)으로 뒷라인 진입, 가운데는 비워 적 앞라인을 갈라놓기. 오로라·그브는 4열.",
          board: [
            { r: 0, c: 0, name: "키아나", role: "carry" },
            { r: 0, c: 1, name: "그라가스", role: "tank" },
            { r: 0, c: 4, name: "크산테", role: "tank" },
            { r: 0, c: 5, name: "케넨", role: "tank" },
            { r: 1, c: 5, name: "에코", role: "tank" },
            { r: 2, c: 0, name: "이블린", role: "sub" },
            { r: 3, c: 4, name: "그브", role: "sub" },
            { r: 3, c: 6, name: "오로라", role: "carry" }
          ]
        },
        "9": {
          tip: "9렙엔 아칼리(K/DA)를 오른쪽 측면에 추가해 키아나·이블린과 함께 여러 방향에서 뒷라인을 찌릅니다.",
          board: [
            { r: 0, c: 0, name: "키아나", role: "carry" },
            { r: 0, c: 1, name: "그라가스", role: "tank" },
            { r: 0, c: 4, name: "크산테", role: "tank" },
            { r: 0, c: 5, name: "케넨", role: "tank" },
            { r: 1, c: 5, name: "에코", role: "tank" },
            { r: 2, c: 0, name: "이블린", role: "sub" },
            { r: 2, c: 6, name: "아칼리", role: "sub" },
            { r: 3, c: 4, name: "그브", role: "sub" },
            { r: 3, c: 6, name: "오로라", role: "carry" }
          ]
        }
      }
    },
    {
      tier: "OP", name: "전쟁기계 애쉬 리롤 (Juggernaut Ashe)",
      desc: "전쟁기계 4 + 비치 팝 4 6렙 리롤. 애쉬 구인수 캐리, 애니·자크·타릭 앞라인.",
      avg: 4.16, top4: 58.3, win: 9.5, play: 0.21, games: 142311,
      style: "리롤", defaultLevel: "6",
      source: "OP.GG 19.2b (플래티넘+ · 12/31)",
      keys: ["전쟁기계", "애쉬", "Ashe", "Juggernaut", "애니", "룰루", "타릭", "요릭", "자크", "신드라", "직스", "브라움"],
      posTip: "애니·타릭·자크·요릭이 1열을 받치고, 애쉬는 4열 오른쪽 구석에서 프리딜. 룰루·신드라·직스는 옆 보조.",
      board: [
        { r: 0, c: 1, name: "애니", role: "tank" },
        { r: 0, c: 3, name: "타릭", role: "tank" },
        { r: 0, c: 5, name: "자크", role: "tank" },
        { r: 1, c: 2, name: "신드라", role: "sub" },
        { r: 2, c: 5, name: "룰루", role: "sup" },
        { r: 3, c: 4, name: "애쉬", role: "carry" }
      ],
      levels: {
        "6": {
          tip: "6렙엔 애니·타릭·자크·신드라·룰루·애쉬로 전쟁기계 4와 비치 팝 3~4를 챙겨 애쉬 3성을 노립니다.",
          board: [
            { r: 0, c: 1, name: "애니", role: "tank" },
            { r: 0, c: 3, name: "타릭", role: "tank" },
            { r: 0, c: 5, name: "자크", role: "tank" },
            { r: 1, c: 2, name: "신드라", role: "sub" },
            { r: 2, c: 5, name: "룰루", role: "sup" },
            { r: 3, c: 4, name: "애쉬", role: "carry" }
          ]
        },
        "7": {
          tip: "7렙엔 요릭을 2열 오른쪽에 추가해 전쟁기계 4를 확실히 맞춥니다.",
          board: [
            { r: 0, c: 1, name: "애니", role: "tank" },
            { r: 0, c: 3, name: "타릭", role: "tank" },
            { r: 0, c: 5, name: "자크", role: "tank" },
            { r: 1, c: 2, name: "신드라", role: "sub" },
            { r: 1, c: 5, name: "요릭", role: "tank" },
            { r: 2, c: 5, name: "룰루", role: "sup" },
            { r: 3, c: 4, name: "애쉬", role: "carry" }
          ]
        },
        "8": {
          tip: "8렙엔 직스를 4열 왼쪽에 넣어 비전 마법사 2와 하이퍼팝 2를 채웁니다.",
          board: [
            { r: 0, c: 1, name: "애니", role: "tank" },
            { r: 0, c: 3, name: "타릭", role: "tank" },
            { r: 0, c: 5, name: "자크", role: "tank" },
            { r: 1, c: 2, name: "신드라", role: "sub" },
            { r: 1, c: 5, name: "요릭", role: "tank" },
            { r: 2, c: 5, name: "룰루", role: "sup" },
            { r: 3, c: 1, name: "직스", role: "sub" },
            { r: 3, c: 4, name: "애쉬", role: "carry" }
          ]
        },
        "9": {
          tip: "9렙엔 브라움을 추가해 전쟁기계 5와 앞라인을 보강합니다.",
          board: [
            { r: 0, c: 1, name: "애니", role: "tank" },
            { r: 0, c: 3, name: "타릭", role: "tank" },
            { r: 0, c: 5, name: "자크", role: "tank" },
            { r: 1, c: 0, name: "브라움", role: "tank" },
            { r: 1, c: 2, name: "신드라", role: "sub" },
            { r: 1, c: 5, name: "요릭", role: "tank" },
            { r: 2, c: 5, name: "룰루", role: "sup" },
            { r: 3, c: 1, name: "직스", role: "sub" },
            { r: 3, c: 4, name: "애쉬", role: "carry" }
          ]
        }
      }
    },
    {
      tier: "S", name: "드레이븐 · 카이사 리롤 (일류 비트·재주꾼)",
      desc: "유물 뜰 때 OP! 히드라 > 도박꾼 > 손도끼 > 리치베인(쇼진+리치). 드븐은 여명+블루+무대.",
      avg: 4.22, top4: 54.2, win: 16, play: 0.6, games: 414726,
      style: "리롤", defaultLevel: "8",
      source: "OP.GG 19.2b (플래티넘+ · 12/31 · Illbeats Draven/Kai'Sa)",
      keys: ["드레이븐", "드븐", "카이사", "일류 비트", "재주꾼", "브라움", "스웨인", "베인", "Draven", "Kai'Sa", "Illbeats"],
      posTip: "브라움은 1열 중앙 단독, 일라오이·스웨인·그라가스가 2열을 받치고 드레이븐·카이사는 4열에 분산(카이사 구인수).",
      board: [
        { r: 0, c: 3, name: "브라움", role: "tank" },
        { r: 1, c: 2, name: "일라오이", role: "tank" },
        { r: 1, c: 4, name: "스웨인", role: "tank" },
        { r: 1, c: 5, name: "그라가스", role: "tank" },
        { r: 3, c: 1, name: "드레이븐", role: "carry" },
        { r: 3, c: 3, name: "카이사", role: "carry" },
        { r: 3, c: 4, name: "베인", role: "sub" },
        { r: 3, c: 6, name: "미포", role: "sub" }
      ],
      levels: {
        "6": {
          tip: "6렙엔 브라움을 1열 중앙 단독으로 두고 일라오이·스웨인·그라가스가 2열을 받치며 드레이븐·카이사 2성을 리롤합니다.",
          board: [
            { r: 0, c: 3, name: "브라움", role: "tank" },
            { r: 1, c: 2, name: "일라오이", role: "tank" },
            { r: 1, c: 4, name: "스웨인", role: "tank" },
            { r: 1, c: 5, name: "그라가스", role: "tank" },
            { r: 3, c: 1, name: "드레이븐", role: "carry" },
            { r: 3, c: 3, name: "카이사", role: "carry" }
          ]
        },
        "7": {
          tip: "7렙엔 베인을 4열에 추가해 재주꾼 딜을 보태며 3코 리롤을 이어 갑니다.",
          board: [
            { r: 0, c: 3, name: "브라움", role: "tank" },
            { r: 1, c: 2, name: "일라오이", role: "tank" },
            { r: 1, c: 4, name: "스웨인", role: "tank" },
            { r: 1, c: 5, name: "그라가스", role: "tank" },
            { r: 3, c: 1, name: "드레이븐", role: "carry" },
            { r: 3, c: 3, name: "카이사", role: "carry" },
            { r: 3, c: 4, name: "베인", role: "sub" }
          ]
        },
        "8": {
          tip: "브라움은 1열 중앙 단독, 일라오이·스웨인·그라가스가 2열을 받치고 드레이븐·카이사는 4열에 분산(카이사 구인수).",
          board: [
            { r: 0, c: 3, name: "브라움", role: "tank" },
            { r: 1, c: 2, name: "일라오이", role: "tank" },
            { r: 1, c: 4, name: "스웨인", role: "tank" },
            { r: 1, c: 5, name: "그라가스", role: "tank" },
            { r: 3, c: 1, name: "드레이븐", role: "carry" },
            { r: 3, c: 3, name: "카이사", role: "carry" },
            { r: 3, c: 4, name: "베인", role: "sub" },
            { r: 3, c: 6, name: "미포", role: "sub" }
          ]
        },
        "9": {
          tip: "9렙엔 아칼리(K/DA)를 왼쪽 측면에 넣어 카이사와 함께 K/DA·뒷라인 압박을 더합니다.",
          board: [
            { r: 0, c: 3, name: "브라움", role: "tank" },
            { r: 1, c: 2, name: "일라오이", role: "tank" },
            { r: 1, c: 4, name: "스웨인", role: "tank" },
            { r: 1, c: 5, name: "그라가스", role: "tank" },
            { r: 2, c: 0, name: "아칼리", role: "sub" },
            { r: 3, c: 1, name: "드레이븐", role: "carry" },
            { r: 3, c: 3, name: "카이사", role: "carry" },
            { r: 3, c: 4, name: "베인", role: "sub" },
            { r: 3, c: 6, name: "미포", role: "sub" }
          ]
        }
      }
    },
    {
      tier: "S", name: "펜타킬 케일 (Pentakill Kayle)",
      desc: "펜타킬 7 패스트 8. 케일 AP 캐리(구인수·붉은 덩굴·공허), 모데카이저·요릭·올라프 앞라인.",
      avg: 4.29, top4: 54.6, win: 10.7, play: 0.04, games: 30124,
      style: "패스트8", defaultLevel: "8",
      source: "OP.GG 19.2b (플래티넘+ · 12/31)",
      keys: ["펜타킬", "케일", "Kayle", "Pentakill", "올라프", "요릭", "모데카이저", "비에고", "나르", "로크", "스웨인", "카서스"],
      posTip: "올라프·요릭·모데카이저·비에고·나르가 1열을 받치고, 케일은 4열 왼쪽 구석에서 AP 딜. 로크·스웨인·카서스는 후방 보조.",
      board: [
        { r: 0, c: 1, name: "올라프", role: "tank" },
        { r: 0, c: 3, name: "요릭", role: "tank" },
        { r: 1, c: 2, name: "비에고", role: "sub" },
        { r: 1, c: 4, name: "나르", role: "tank" },
        { r: 2, c: 1, name: "로크", role: "sub" },
        { r: 2, c: 3, name: "스웨인", role: "sub" },
        { r: 3, c: 1, name: "케일", role: "carry" },
        { r: 3, c: 5, name: "카서스", role: "carry" }
      ],
      levels: {
        "6": {
          tip: "6렙엔 올라프·요릭·나르·로크·스웨인·카서스로 펜타킬 4와 락 3을 챙겨 버팁니다.",
          board: [
            { r: 0, c: 1, name: "올라프", role: "tank" },
            { r: 0, c: 3, name: "요릭", role: "tank" },
            { r: 1, c: 4, name: "나르", role: "tank" },
            { r: 2, c: 1, name: "로크", role: "sub" },
            { r: 2, c: 3, name: "스웨인", role: "sub" },
            { r: 3, c: 5, name: "카서스", role: "carry" }
          ]
        },
        "7": {
          tip: "7렙엔 비에고를 2열 왼쪽에 추가해 펜타킬 5와 안무가 2를 맞춥니다.",
          board: [
            { r: 0, c: 1, name: "올라프", role: "tank" },
            { r: 0, c: 3, name: "요릭", role: "tank" },
            { r: 1, c: 2, name: "비에고", role: "sub" },
            { r: 1, c: 4, name: "나르", role: "tank" },
            { r: 2, c: 1, name: "로크", role: "sub" },
            { r: 2, c: 3, name: "스웨인", role: "sub" },
            { r: 3, c: 5, name: "카서스", role: "carry" }
          ]
        },
        "8": {
          tip: "8렙엔 케일을 4열 왼쪽에 세워 구인수·붉은 덩굴정령·공허의 지팡이로 캐리합니다.",
          board: [
            { r: 0, c: 1, name: "올라프", role: "tank" },
            { r: 0, c: 3, name: "요릭", role: "tank" },
            { r: 1, c: 2, name: "비에고", role: "sub" },
            { r: 1, c: 4, name: "나르", role: "tank" },
            { r: 2, c: 1, name: "로크", role: "sub" },
            { r: 2, c: 3, name: "스웨인", role: "sub" },
            { r: 3, c: 1, name: "케일", role: "carry" },
            { r: 3, c: 5, name: "카서스", role: "carry" }
          ]
        },
        "9": {
          tip: "9렙엔 모데카이저를 1열 오른쪽에 넣어 펜타킬 7과 앞라인을 완성합니다.",
          board: [
            { r: 0, c: 1, name: "올라프", role: "tank" },
            { r: 0, c: 3, name: "요릭", role: "tank" },
            { r: 0, c: 5, name: "모데카이저", role: "tank" },
            { r: 1, c: 2, name: "비에고", role: "sub" },
            { r: 1, c: 4, name: "나르", role: "tank" },
            { r: 2, c: 1, name: "로크", role: "sub" },
            { r: 2, c: 3, name: "스웨인", role: "sub" },
            { r: 3, c: 1, name: "케일", role: "carry" },
            { r: 3, c: 5, name: "카서스", role: "carry" }
          ]
        }
      }
    },
    {
      tier: "S", name: "나서스 리롤 (기다림의 미학 · 경호대)",
      desc: "기다림의 미학 II로 나서스 3성 → 경호대 6 6렙 리롤(잭스·세라핀 캐리와 같은 보드).",
      avg: 4.3, top4: 53.5, win: 17.3, play: 0.45, games: 309406,
      style: "리롤", defaultLevel: "6",
      source: "OP.GG 19.2b (플래티넘+ · 12/31 · 경호대 잭스와 동일 6렙 리롤 보드)",
      keys: ["나서스", "Nasus", "기다림의 미학", "경호대", "잭스", "세라핀", "릴리아", "케넨", "레오나", "크산테", "바이", "티버"],
      posTip: "나서스는 1열 중앙에서 크라운가드·정령의 형상으로 버티고, 잭스는 2열 오른쪽 측면에서 합류. 세라핀·케넨·릴리아는 후방.",
      board: [
        { r: 0, c: 3, name: "나서스", role: "tank" },
        { r: 0, c: 5, name: "케넨", role: "tank" },
        { r: 1, c: 1, name: "레오나", role: "tank" },
        { r: 1, c: 5, name: "릴리아", role: "sub" },
        { r: 2, c: 4, name: "잭스", role: "carry" },
        { r: 3, c: 2, name: "세라핀", role: "carry" }
      ],
      levels: {
        "6": {
          tip: "6렙엔 나서스·케넨·레오나·릴리아·잭스·세라핀으로 경호대 5~6을 챙겨 나서스·잭스 3성을 노립니다.",
          board: [
            { r: 0, c: 3, name: "나서스", role: "tank" },
            { r: 0, c: 5, name: "케넨", role: "tank" },
            { r: 1, c: 1, name: "레오나", role: "tank" },
            { r: 1, c: 5, name: "릴리아", role: "sub" },
            { r: 2, c: 4, name: "잭스", role: "carry" },
            { r: 3, c: 2, name: "세라핀", role: "carry" }
          ]
        },
        "7": {
          tip: "7렙엔 크산테를 1열 왼쪽에 넣어 경호대 6을 완성합니다.",
          board: [
            { r: 0, c: 3, name: "나서스", role: "tank" },
            { r: 0, c: 1, name: "크산테", role: "tank" },
            { r: 0, c: 5, name: "케넨", role: "tank" },
            { r: 1, c: 1, name: "레오나", role: "tank" },
            { r: 1, c: 5, name: "릴리아", role: "sub" },
            { r: 2, c: 4, name: "잭스", role: "carry" },
            { r: 3, c: 2, name: "세라핀", role: "carry" }
          ]
        },
        "8": {
          tip: "8렙엔 바이를 2열 중앙에 추가해 EDM 2와 앞라인을 보강합니다.",
          board: [
            { r: 0, c: 3, name: "나서스", role: "tank" },
            { r: 0, c: 1, name: "크산테", role: "tank" },
            { r: 0, c: 5, name: "케넨", role: "tank" },
            { r: 1, c: 1, name: "레오나", role: "tank" },
            { r: 1, c: 3, name: "바이", role: "sub" },
            { r: 1, c: 5, name: "릴리아", role: "sub" },
            { r: 2, c: 4, name: "잭스", role: "carry" },
            { r: 3, c: 2, name: "세라핀", role: "carry" }
          ]
        },
        "9": {
          tip: "9렙엔 티버를 3열 왼쪽에 넣어 후방 화력과 경호대 유대를 더합니다.",
          board: [
            { r: 0, c: 3, name: "나서스", role: "tank" },
            { r: 0, c: 1, name: "크산테", role: "tank" },
            { r: 0, c: 5, name: "케넨", role: "tank" },
            { r: 1, c: 1, name: "레오나", role: "tank" },
            { r: 1, c: 3, name: "바이", role: "sub" },
            { r: 1, c: 5, name: "릴리아", role: "sub" },
            { r: 2, c: 0, name: "티버", role: "sub" },
            { r: 2, c: 4, name: "잭스", role: "carry" },
            { r: 3, c: 2, name: "세라핀", role: "carry" }
          ]
        }
      }
    },
    {
      tier: "S", name: "잭스 리롤 (경호대)",
      desc: "정손 레넥톤 버그 픽스 수혜. 바이 못 찾으면 말릴 수 있음.",
      avg: 4.3, top4: 53.5, win: 17.3, play: 0.45, games: 309406,
      style: "리롤", defaultLevel: "9",
      source: "OP.GG 19.2b (플래티넘+ · 12/31)",
      keys: ["잭스", "세라핀", "나서스", "릴리아", "케넨", "레오나", "크산테", "경호대", "Jax", "Bodyguard"],
      posTip: "잭스는 2열 오른쪽 측면에서 합류, 앞라인 경호대 6명이 어그로를 받는 사이 캐리. 아리·아칼리는 4열에 분산.",
      board: [
        { r: 0, c: 1, name: "그라가스", role: "tank" },
        { r: 0, c: 2, name: "크산테", role: "tank" },
        { r: 0, c: 3, name: "레오나", role: "tank" },
        { r: 0, c: 4, name: "티버", role: "tank" },
        { r: 1, c: 1, name: "케넨", role: "sub" },
        { r: 1, c: 4, name: "릴리아", role: "tank" },
        { r: 1, c: 5, name: "잭스", role: "carry" },
        { r: 3, c: 0, name: "아칼리", role: "sub" },
        { r: 3, c: 3, name: "아리", role: "carry" }
      ],
      levels: {
        "6": {
          tip: "6렙엔 경호대 4명(그라가스·크산테·레오나·티버)이 1열에서 어그로를 받고, 잭스는 2열 오른쪽 측면에서 합류합니다.",
          board: [
            { r: 0, c: 1, name: "그라가스", role: "tank" },
            { r: 0, c: 2, name: "크산테", role: "tank" },
            { r: 0, c: 3, name: "레오나", role: "tank" },
            { r: 0, c: 4, name: "티버", role: "tank" },
            { r: 1, c: 1, name: "케넨", role: "sub" },
            { r: 1, c: 5, name: "잭스", role: "carry" }
          ]
        },
        "7": {
          tip: "7렙엔 릴리아를 2열에 붙여 경호대 앞라인을 완성하고, 잭스 2성과 정손·피바 각을 봅니다.",
          board: [
            { r: 0, c: 1, name: "그라가스", role: "tank" },
            { r: 0, c: 2, name: "크산테", role: "tank" },
            { r: 0, c: 3, name: "레오나", role: "tank" },
            { r: 0, c: 4, name: "티버", role: "tank" },
            { r: 1, c: 1, name: "케넨", role: "sub" },
            { r: 1, c: 4, name: "릴리아", role: "tank" },
            { r: 1, c: 5, name: "잭스", role: "carry" }
          ]
        },
        "8": {
          tip: "8렙엔 아리를 4열 중앙에 세워 잭스가 버는 동안 광역 딜을 넣고, 아칼리는 9렙에 붙입니다.",
          board: [
            { r: 0, c: 1, name: "그라가스", role: "tank" },
            { r: 0, c: 2, name: "크산테", role: "tank" },
            { r: 0, c: 3, name: "레오나", role: "tank" },
            { r: 0, c: 4, name: "티버", role: "tank" },
            { r: 1, c: 1, name: "케넨", role: "sub" },
            { r: 1, c: 4, name: "릴리아", role: "tank" },
            { r: 1, c: 5, name: "잭스", role: "carry" },
            { r: 3, c: 3, name: "아리", role: "carry" }
          ]
        },
        "9": {
          tip: "잭스는 2열 오른쪽 측면에서 합류, 앞라인 경호대 6명이 어그로를 받는 사이 캐리. 아리·아칼리는 4열에 분산.",
          board: [
            { r: 0, c: 1, name: "그라가스", role: "tank" },
            { r: 0, c: 2, name: "크산테", role: "tank" },
            { r: 0, c: 3, name: "레오나", role: "tank" },
            { r: 0, c: 4, name: "티버", role: "tank" },
            { r: 1, c: 1, name: "케넨", role: "sub" },
            { r: 1, c: 4, name: "릴리아", role: "tank" },
            { r: 1, c: 5, name: "잭스", role: "carry" },
            { r: 3, c: 0, name: "아칼리", role: "sub" },
            { r: 3, c: 3, name: "아리", role: "carry" }
          ]
        }
      }
    },
    {
      tier: "S", name: "신속타격대 케일 (Swiftstriker·AP)",
      desc: "멜 대신 징크스 기용. AP · 붉은 덩굴정령 · 공허 쪽.",
      avg: 4.31, top4: 55.1, win: 8.7, play: 0.36, games: 250343,
      style: "패스트8", defaultLevel: "9",
      source: "OP.GG 19.2b (플래티넘+ · 12/31)",
      keys: ["케일", "신속타격대", "스미치", "바드", "로크", "갈리오", "스웨인", "Kayle", "Swiftstriker"],
      posTip: "케일은 4열 오른쪽 구석에서 AP 딜, 바드는 대각선 관통 자리, 스미치는 2열 측면에서 합류.",
      board: [
        { r: 0, c: 1, name: "올라프", role: "tank" },
        { r: 0, c: 2, name: "요릭", role: "tank" },
        { r: 0, c: 3, name: "갈리오", role: "tank" },
        { r: 0, c: 4, name: "스웨인", role: "tank" },
        { r: 1, c: 0, name: "로크", role: "sub" },
        { r: 1, c: 5, name: "스미치", role: "carry" },
        { r: 3, c: 0, name: "징크스", role: "sub" },
        { r: 3, c: 3, name: "바드", role: "sub" },
        { r: 3, c: 6, name: "케일", role: "carry" }
      ],
      levels: {
        "6": {
          tip: "6렙엔 올라프·요릭·갈리오·스웨인 앞라인 4명을 깔고 케일·바드를 4열에 세워 AP 캐리를 준비합니다.",
          board: [
            { r: 0, c: 1, name: "올라프", role: "tank" },
            { r: 0, c: 2, name: "요릭", role: "tank" },
            { r: 0, c: 3, name: "갈리오", role: "tank" },
            { r: 0, c: 4, name: "스웨인", role: "tank" },
            { r: 3, c: 3, name: "바드", role: "sub" },
            { r: 3, c: 6, name: "케일", role: "carry" }
          ]
        },
        "7": {
          tip: "7렙엔 징크스를 4열 왼쪽에 붙여 케일과 함께 신속타격대 딜을 나눕니다.",
          board: [
            { r: 0, c: 1, name: "올라프", role: "tank" },
            { r: 0, c: 2, name: "요릭", role: "tank" },
            { r: 0, c: 3, name: "갈리오", role: "tank" },
            { r: 0, c: 4, name: "스웨인", role: "tank" },
            { r: 3, c: 0, name: "징크스", role: "sub" },
            { r: 3, c: 3, name: "바드", role: "sub" },
            { r: 3, c: 6, name: "케일", role: "carry" }
          ]
        },
        "8": {
          tip: "8렙엔 로크를 2열 왼쪽 측면에 넣어 신속타격대 합류를 더하고 케일 2성을 노립니다.",
          board: [
            { r: 0, c: 1, name: "올라프", role: "tank" },
            { r: 0, c: 2, name: "요릭", role: "tank" },
            { r: 0, c: 3, name: "갈리오", role: "tank" },
            { r: 0, c: 4, name: "스웨인", role: "tank" },
            { r: 1, c: 0, name: "로크", role: "sub" },
            { r: 3, c: 0, name: "징크스", role: "sub" },
            { r: 3, c: 3, name: "바드", role: "sub" },
            { r: 3, c: 6, name: "케일", role: "carry" }
          ]
        },
        "9": {
          tip: "케일은 4열 오른쪽 구석에서 AP 딜, 바드는 대각선 관통 자리, 스미치는 2열 측면에서 합류.",
          board: [
            { r: 0, c: 1, name: "올라프", role: "tank" },
            { r: 0, c: 2, name: "요릭", role: "tank" },
            { r: 0, c: 3, name: "갈리오", role: "tank" },
            { r: 0, c: 4, name: "스웨인", role: "tank" },
            { r: 1, c: 0, name: "로크", role: "sub" },
            { r: 1, c: 5, name: "스미치", role: "carry" },
            { r: 3, c: 0, name: "징크스", role: "sub" },
            { r: 3, c: 3, name: "바드", role: "sub" },
            { r: 3, c: 6, name: "케일", role: "carry" }
          ]
        }
      }
    },
    {
      tier: "S", name: "학살자 비에고 · 브라이어 (Slayer)",
      desc: "학살자 6 7렙 리롤. 비에고·브라이어 쌍캐리, 아무무 앞라인.",
      avg: 4.34, top4: 53.1, win: 10.9, play: 0.11, games: 79269,
      style: "리롤", defaultLevel: "7",
      source: "OP.GG 19.2b (플래티넘+ · 12/31 · Slayer Viego)",
      keys: ["학살자", "비에고", "브라이어", "요네", "야스오", "Viego", "Briar", "Slayer", "아무무", "가렌", "카밀", "케인", "카타리나"],
      posTip: "아무무 1열 중앙 단독, 가렌·카밀·케인이 옆을 받치고, 비에고·브라이어는 3열에서 합류. 야스오·요네는 측면.",
      board: [
        { r: 0, c: 3, name: "아무무", role: "tank" },
        { r: 1, c: 2, name: "카밀", role: "sub" },
        { r: 1, c: 4, name: "케인", role: "sub" },
        { r: 2, c: 1, name: "야스오", role: "sub" },
        { r: 2, c: 5, name: "요네", role: "sub" },
        { r: 3, c: 2, name: "브라이어", role: "carry" },
        { r: 3, c: 4, name: "비에고", role: "carry" }
      ],
      levels: {
        "6": {
          tip: "6렙엔 아무무·가렌·카밀·야스오·브라이어·비에고로 학살자 4를 챙겨 7렙 리롤을 준비합니다.",
          board: [
            { r: 0, c: 3, name: "아무무", role: "tank" },
            { r: 0, c: 1, name: "가렌", role: "tank" },
            { r: 1, c: 2, name: "카밀", role: "sub" },
            { r: 2, c: 1, name: "야스오", role: "sub" },
            { r: 3, c: 2, name: "브라이어", role: "carry" },
            { r: 3, c: 4, name: "비에고", role: "carry" }
          ]
        },
        "7": {
          tip: "7렙엔 케인·요네를 추가해 학살자 6을 맞추고 비에고·브라이어 3성을 노립니다.",
          board: [
            { r: 0, c: 3, name: "아무무", role: "tank" },
            { r: 1, c: 2, name: "카밀", role: "sub" },
            { r: 1, c: 4, name: "케인", role: "sub" },
            { r: 2, c: 1, name: "야스오", role: "sub" },
            { r: 2, c: 5, name: "요네", role: "sub" },
            { r: 3, c: 2, name: "브라이어", role: "carry" },
            { r: 3, c: 4, name: "비에고", role: "carry" }
          ]
        },
        "8": {
          tip: "8렙엔 가렌을 1열에 다시 넣어 안무가 2와 앞라인을 보강합니다.",
          board: [
            { r: 0, c: 3, name: "아무무", role: "tank" },
            { r: 0, c: 1, name: "가렌", role: "tank" },
            { r: 1, c: 2, name: "카밀", role: "sub" },
            { r: 1, c: 4, name: "케인", role: "sub" },
            { r: 2, c: 1, name: "야스오", role: "sub" },
            { r: 2, c: 5, name: "요네", role: "sub" },
            { r: 3, c: 2, name: "브라이어", role: "carry" },
            { r: 3, c: 4, name: "비에고", role: "carry" }
          ]
        },
        "9": {
          tip: "9렙엔 카타리나를 측면에 넣어 학살자 7을 완성합니다.",
          board: [
            { r: 0, c: 3, name: "아무무", role: "tank" },
            { r: 0, c: 1, name: "가렌", role: "tank" },
            { r: 1, c: 2, name: "카밀", role: "sub" },
            { r: 1, c: 4, name: "케인", role: "sub" },
            { r: 2, c: 1, name: "야스오", role: "sub" },
            { r: 2, c: 5, name: "요네", role: "sub" },
            { r: 3, c: 2, name: "브라이어", role: "carry" },
            { r: 3, c: 4, name: "비에고", role: "carry" },
            { r: 2, c: 6, name: "카타리나", role: "sub" }
          ]
        }
      }
    },
    {
      tier: "A", name: "신동 말자하 리롤 (Prodigy Malzahar)",
      desc: "신동 5 7렙 리롤. 말자하 구인수 캐리, 아무무·에코 앞라인, 9렙 내셔 남작 해금.",
      avg: 4.37, top4: 52.1, win: 12.6, play: 0.17, games: 118467,
      style: "리롤", defaultLevel: "7",
      source: "OP.GG 19.2b (플래티넘+ · 12/31)",
      keys: ["신동", "말자하", "Malzahar", "Prodigy", "아무무", "에코", "브라움", "럭스", "니코", "레오나", "알룬", "내셔 남작"],
      posTip: "아무무를 1열 중앙에 단독으로 두고 에코·브라움·레오나가 앞라인을 받칩니다. 말자하·럭스·알룬·니코는 4열 후방.",
      board: [
        { r: 0, c: 1, name: "에코", role: "tank" },
        { r: 0, c: 3, name: "아무무", role: "tank" },
        { r: 0, c: 5, name: "브라움", role: "tank" },
        { r: 1, c: 2, name: "레오나", role: "tank" },
        { r: 3, c: 1, name: "말자하", role: "carry" },
        { r: 3, c: 3, name: "럭스", role: "sub" },
        { r: 3, c: 5, name: "알룬", role: "sup" }
      ],
      levels: {
        "6": {
          tip: "6렙엔 아무무·브라움·레오나·에코 앞라인과 말자하·럭스로 버티며 7렙 리롤을 준비합니다.",
          board: [
            { r: 0, c: 1, name: "에코", role: "tank" },
            { r: 0, c: 3, name: "아무무", role: "tank" },
            { r: 0, c: 5, name: "브라움", role: "tank" },
            { r: 1, c: 2, name: "레오나", role: "tank" },
            { r: 3, c: 1, name: "말자하", role: "carry" },
            { r: 3, c: 3, name: "럭스", role: "sub" }
          ]
        },
        "7": {
          tip: "7렙엔 알룬을 4열 오른쪽에 추가해 신동 3~4와 서포트를 채우고 말자하 3성을 노립니다.",
          board: [
            { r: 0, c: 1, name: "에코", role: "tank" },
            { r: 0, c: 3, name: "아무무", role: "tank" },
            { r: 0, c: 5, name: "브라움", role: "tank" },
            { r: 1, c: 2, name: "레오나", role: "tank" },
            { r: 3, c: 1, name: "말자하", role: "carry" },
            { r: 3, c: 3, name: "럭스", role: "sub" },
            { r: 3, c: 5, name: "알룬", role: "sup" }
          ]
        },
        "8": {
          tip: "8렙엔 니코를 3열 오른쪽에 넣어 신동 5와 앙코르 2를 맞춥니다.",
          board: [
            { r: 0, c: 1, name: "에코", role: "tank" },
            { r: 0, c: 3, name: "아무무", role: "tank" },
            { r: 0, c: 5, name: "브라움", role: "tank" },
            { r: 1, c: 2, name: "레오나", role: "tank" },
            { r: 2, c: 5, name: "니코", role: "sub" },
            { r: 3, c: 1, name: "말자하", role: "carry" },
            { r: 3, c: 3, name: "럭스", role: "sub" },
            { r: 3, c: 5, name: "알룬", role: "sup" }
          ]
        },
        "9": {
          tip: "9렙엔 앙상블 5 + 말자하 피해 60000으로 해금한 내셔 남작을 2열 중앙에 세웁니다.",
          board: [
            { r: 0, c: 1, name: "에코", role: "tank" },
            { r: 0, c: 3, name: "아무무", role: "tank" },
            { r: 0, c: 5, name: "브라움", role: "tank" },
            { r: 1, c: 2, name: "레오나", role: "tank" },
            { r: 1, c: 4, name: "내셔 남작", role: "carry" },
            { r: 2, c: 5, name: "니코", role: "sub" },
            { r: 3, c: 1, name: "말자하", role: "carry" },
            { r: 3, c: 3, name: "럭스", role: "sub" },
            { r: 3, c: 5, name: "알룬", role: "sup" }
          ]
        }
      }
    },
    {
      tier: "A", name: "클래식 진 (Classical Jhin)",
      desc: "클래식 4 + 재즈 3 패스트 8. 진·멜 쌍캐리, 나서스 앞라인.",
      avg: 4.39, top4: 51.8, win: 13.6, play: 0.49, games: 338391,
      style: "패스트8", defaultLevel: "8",
      source: "OP.GG 19.2b (플래티넘+ · 12/31)",
      keys: ["클래식", "진", "Jhin", "Classical", "쓰레쉬", "블라디미르", "멜", "갈리오", "크산테", "나서스", "루시안", "스미치"],
      posTip: "쓰레쉬·갈리오·크산테가 1열을 받치고 나서스·블라디미르는 2열, 진·멜·루시안은 4열 후방에서 딜합니다.",
      board: [
        { r: 0, c: 1, name: "쓰레쉬", role: "tank" },
        { r: 0, c: 3, name: "갈리오", role: "tank" },
        { r: 0, c: 5, name: "크산테", role: "tank" },
        { r: 1, c: 2, name: "나서스", role: "tank" },
        { r: 1, c: 4, name: "블라디미르", role: "sub" },
        { r: 3, c: 2, name: "멜", role: "carry" },
        { r: 3, c: 4, name: "진", role: "carry" },
        { r: 3, c: 5, name: "루시안", role: "sub" }
      ],
      levels: {
        "6": {
          tip: "6렙엔 쓰레쉬·갈리오·크산테·나서스 앞라인과 블라디미르·루시안으로 버티며 8렙까지 골드를 모읍니다.",
          board: [
            { r: 0, c: 1, name: "쓰레쉬", role: "tank" },
            { r: 0, c: 3, name: "갈리오", role: "tank" },
            { r: 0, c: 5, name: "크산테", role: "tank" },
            { r: 1, c: 2, name: "나서스", role: "tank" },
            { r: 1, c: 4, name: "블라디미르", role: "sub" },
            { r: 3, c: 5, name: "루시안", role: "sub" }
          ]
        },
        "7": {
          tip: "7렙엔 멜을 4열 왼쪽에 추가해 쇼진·붉은 덩굴정령으로 서브 딜을 맡깁니다.",
          board: [
            { r: 0, c: 1, name: "쓰레쉬", role: "tank" },
            { r: 0, c: 3, name: "갈리오", role: "tank" },
            { r: 0, c: 5, name: "크산테", role: "tank" },
            { r: 1, c: 2, name: "나서스", role: "tank" },
            { r: 1, c: 4, name: "블라디미르", role: "sub" },
            { r: 3, c: 2, name: "멜", role: "carry" },
            { r: 3, c: 5, name: "루시안", role: "sub" }
          ]
        },
        "8": {
          tip: "8렙엔 진을 4열 오른쪽에 세워 무한의 대검·최후의 속삭임 캐리로 완성합니다.",
          board: [
            { r: 0, c: 1, name: "쓰레쉬", role: "tank" },
            { r: 0, c: 3, name: "갈리오", role: "tank" },
            { r: 0, c: 5, name: "크산테", role: "tank" },
            { r: 1, c: 2, name: "나서스", role: "tank" },
            { r: 1, c: 4, name: "블라디미르", role: "sub" },
            { r: 3, c: 2, name: "멜", role: "carry" },
            { r: 3, c: 4, name: "진", role: "carry" },
            { r: 3, c: 5, name: "루시안", role: "sub" }
          ]
        },
        "9": {
          tip: "9렙엔 스미치를 2열 측면에 넣어 재즈 3과 학살자 2를 맞춥니다.",
          board: [
            { r: 0, c: 1, name: "쓰레쉬", role: "tank" },
            { r: 0, c: 3, name: "갈리오", role: "tank" },
            { r: 0, c: 5, name: "크산테", role: "tank" },
            { r: 1, c: 2, name: "나서스", role: "tank" },
            { r: 1, c: 4, name: "블라디미르", role: "sub" },
            { r: 2, c: 0, name: "스미치", role: "sub" },
            { r: 3, c: 2, name: "멜", role: "carry" },
            { r: 3, c: 4, name: "진", role: "carry" },
            { r: 3, c: 5, name: "루시안", role: "sub" }
          ]
        }
      }
    },
    {
      tier: "A", name: "재즈 징크스 (Jazz Jinx)",
      desc: "재즈 3 + 아이오닉 3 패스트 8. 징크스 구인수 캐리, 갈리오·쉬바나 앞라인.",
      avg: 4.4, top4: 52.7, win: 9.4, play: 0.22, games: 152461,
      style: "패스트8", defaultLevel: "8",
      source: "OP.GG 19.2b (플래티넘+ · 12/31)",
      keys: ["재즈", "징크스", "Jinx", "Jazz", "갈리오", "쉬바나", "브라움", "애니", "루시안", "멜", "유미", "스미치"],
      posTip: "갈리오·쉬바나·브라움이 1열을 받치고, 징크스는 4열 오른쪽에서 프리딜. 루시안·멜·유미·스미치·애니는 후방 보조.",
      board: [
        { r: 0, c: 1, name: "갈리오", role: "tank" },
        { r: 0, c: 3, name: "쉬바나", role: "tank" },
        { r: 0, c: 5, name: "브라움", role: "tank" },
        { r: 1, c: 2, name: "애니", role: "tank" },
        { r: 2, c: 5, name: "루시안", role: "sub" },
        { r: 3, c: 1, name: "멜", role: "carry" },
        { r: 3, c: 4, name: "징크스", role: "carry" },
        { r: 3, c: 6, name: "유미", role: "sup" }
      ],
      levels: {
        "6": {
          tip: "6렙엔 갈리오·쉬바나·브라움·애니·루시안·징크스로 아이오닉 3과 재즈 2를 챙겨 버팁니다.",
          board: [
            { r: 0, c: 1, name: "갈리오", role: "tank" },
            { r: 0, c: 3, name: "쉬바나", role: "tank" },
            { r: 0, c: 5, name: "브라움", role: "tank" },
            { r: 1, c: 2, name: "애니", role: "tank" },
            { r: 2, c: 5, name: "루시안", role: "sub" },
            { r: 3, c: 4, name: "징크스", role: "carry" }
          ]
        },
        "7": {
          tip: "7렙엔 멜을 4열 왼쪽에 추가해 재즈 3과 비전 마법사 2를 맞춥니다.",
          board: [
            { r: 0, c: 1, name: "갈리오", role: "tank" },
            { r: 0, c: 3, name: "쉬바나", role: "tank" },
            { r: 0, c: 5, name: "브라움", role: "tank" },
            { r: 1, c: 2, name: "애니", role: "tank" },
            { r: 2, c: 5, name: "루시안", role: "sub" },
            { r: 3, c: 1, name: "멜", role: "carry" },
            { r: 3, c: 4, name: "징크스", role: "carry" }
          ]
        },
        "8": {
          tip: "8렙엔 유미를 4열 오른쪽에 붙여 앙코르 2와 징크스 보호를 더합니다.",
          board: [
            { r: 0, c: 1, name: "갈리오", role: "tank" },
            { r: 0, c: 3, name: "쉬바나", role: "tank" },
            { r: 0, c: 5, name: "브라움", role: "tank" },
            { r: 1, c: 2, name: "애니", role: "tank" },
            { r: 2, c: 5, name: "루시안", role: "sub" },
            { r: 3, c: 1, name: "멜", role: "carry" },
            { r: 3, c: 4, name: "징크스", role: "carry" },
            { r: 3, c: 6, name: "유미", role: "sup" }
          ]
        },
        "9": {
          tip: "9렙엔 스미치를 3열 중앙에 넣어 재즈 3과 후방 화력을 보강합니다.",
          board: [
            { r: 0, c: 1, name: "갈리오", role: "tank" },
            { r: 0, c: 3, name: "쉬바나", role: "tank" },
            { r: 0, c: 5, name: "브라움", role: "tank" },
            { r: 1, c: 2, name: "애니", role: "tank" },
            { r: 2, c: 2, name: "스미치", role: "sub" },
            { r: 2, c: 5, name: "루시안", role: "sub" },
            { r: 3, c: 1, name: "멜", role: "carry" },
            { r: 3, c: 4, name: "징크스", role: "carry" },
            { r: 3, c: 6, name: "유미", role: "sup" }
          ]
        }
      }
    },
    {
      tier: "A", name: "아이오닉 징크스 (Ionic Spark)",
      desc: "3-2~3-3 7아이오닉 보상 2회+ 시 S! 공속 소모품은 구인수 없는 그웬에게.",
      avg: 4.41, top4: 51, win: 12.2, play: 0.44, games: 300196,
      style: "패스트8", defaultLevel: "9",
      source: "OP.GG 19.2b (플래티넘+ · 12/31)",
      keys: ["징크스", "그웬", "쉬바나", "오로라", "엘리스", "애니", "아이오닉", "Ionic Spark", "Jinx", "Ionic"],
      posTip: "그웬은 1열 오른쪽 끝(옆에 탱커 세우지 않기), 징크스·오로라는 4열, 엘리스는 3열에서 상대 딜러 CC.",
      board: [
        { r: 0, c: 1, name: "레오나", role: "tank" },
        { r: 0, c: 2, name: "크산테", role: "tank" },
        { r: 0, c: 3, name: "쉬바나", role: "tank" },
        { r: 0, c: 4, name: "티버", role: "tank" },
        { r: 0, c: 6, name: "그웬", role: "sub" },
        { r: 1, c: 1, name: "애니", role: "tank" },
        { r: 2, c: 0, name: "엘리스", role: "sub" },
        { r: 3, c: 3, name: "오로라", role: "carry" },
        { r: 3, c: 5, name: "징크스", role: "carry" }
      ],
      empty: [[0, 5]],
      levels: {
        "6": {
          tip: "6렙엔 그웬을 1열 오른쪽 끝(옆 칸 비움)에 두고 징크스·오로라를 4열에 깔아 아이오닉 코어를 먼저 맞춥니다.",
          board: [
            { r: 0, c: 1, name: "레오나", role: "tank" },
            { r: 0, c: 2, name: "크산테", role: "tank" },
            { r: 0, c: 4, name: "티버", role: "tank" },
            { r: 0, c: 6, name: "그웬", role: "sub" },
            { r: 3, c: 3, name: "오로라", role: "carry" },
            { r: 3, c: 5, name: "징크스", role: "carry" }
          ]
        },
        "7": {
          tip: "7렙엔 애니를 2열에 추가해 앞라인을 보강하며 7아이오닉 보상을 기다립니다.",
          board: [
            { r: 0, c: 1, name: "레오나", role: "tank" },
            { r: 0, c: 2, name: "크산테", role: "tank" },
            { r: 0, c: 4, name: "티버", role: "tank" },
            { r: 0, c: 6, name: "그웬", role: "sub" },
            { r: 1, c: 1, name: "애니", role: "tank" },
            { r: 3, c: 3, name: "오로라", role: "carry" },
            { r: 3, c: 5, name: "징크스", role: "carry" }
          ]
        },
        "8": {
          tip: "8렙엔 쉬바나를 1열 가운데에 넣어 그웬 옆 칸을 비운 채 앞라인을 최대로 받칩니다.",
          board: [
            { r: 0, c: 1, name: "레오나", role: "tank" },
            { r: 0, c: 2, name: "크산테", role: "tank" },
            { r: 0, c: 3, name: "쉬바나", role: "tank" },
            { r: 0, c: 4, name: "티버", role: "tank" },
            { r: 0, c: 6, name: "그웬", role: "sub" },
            { r: 1, c: 1, name: "애니", role: "tank" },
            { r: 3, c: 3, name: "오로라", role: "carry" },
            { r: 3, c: 5, name: "징크스", role: "carry" }
          ]
        },
        "9": {
          tip: "그웬은 1열 오른쪽 끝(옆에 탱커 세우지 않기), 징크스·오로라는 4열, 엘리스는 3열에서 상대 딜러 CC.",
          board: [
            { r: 0, c: 1, name: "레오나", role: "tank" },
            { r: 0, c: 2, name: "크산테", role: "tank" },
            { r: 0, c: 3, name: "쉬바나", role: "tank" },
            { r: 0, c: 4, name: "티버", role: "tank" },
            { r: 0, c: 6, name: "그웬", role: "sub" },
            { r: 1, c: 1, name: "애니", role: "tank" },
            { r: 2, c: 0, name: "엘리스", role: "sub" },
            { r: 3, c: 3, name: "오로라", role: "carry" },
            { r: 3, c: 5, name: "징크스", role: "carry" }
          ]
        }
      }
    },
    {
      tier: "A", name: "펜타킬 모데카이저 (Pentakill)",
      desc: "펜타킬 5·안무가 3 패스트 9. 모데카이저·멜·카서스 3AP 캐리.",
      avg: 4.42, top4: 50.9, win: 12.3, play: 0.31, games: 214307,
      style: "패스트9", defaultLevel: "9",
      source: "OP.GG 19.2b (플래티넘+ · 12/31)",
      keys: ["펜타킬", "모데카이저", "모데", "Mordekaiser", "Pentakill", "요릭", "가렌", "멜", "니달리", "비에고", "카서스", "올라프", "케일"],
      posTip: "올라프·요릭·가렌·비에고가 1열을 받치고 모데카이저는 2열 중앙에서 합류. 멜·니달리·케일·카서스는 후방.",
      board: [
        { r: 0, c: 0, name: "올라프", role: "tank" },
        { r: 0, c: 2, name: "요릭", role: "tank" },
        { r: 0, c: 4, name: "가렌", role: "tank" },
        { r: 1, c: 1, name: "비에고", role: "sub" },
        { r: 1, c: 3, name: "모데카이저", role: "carry" },
        { r: 2, c: 5, name: "니달리", role: "sub" },
        { r: 3, c: 1, name: "멜", role: "carry" },
        { r: 3, c: 3, name: "카서스", role: "carry" },
        { r: 3, c: 5, name: "케일", role: "sub" }
      ],
      levels: {
        "6": {
          tip: "6렙엔 올라프·요릭·가렌·비에고와 니달리·카서스로 펜타킬 4와 전쟁기계 2를 챙겨 버팁니다.",
          board: [
            { r: 0, c: 0, name: "올라프", role: "tank" },
            { r: 0, c: 2, name: "요릭", role: "tank" },
            { r: 0, c: 4, name: "가렌", role: "tank" },
            { r: 1, c: 1, name: "비에고", role: "sub" },
            { r: 2, c: 5, name: "니달리", role: "sub" },
            { r: 3, c: 3, name: "카서스", role: "carry" }
          ]
        },
        "7": {
          tip: "7렙엔 멜을 4열 왼쪽에 추가해 쇼진·공허의 지팡이로 서브 딜을 더합니다.",
          board: [
            { r: 0, c: 0, name: "올라프", role: "tank" },
            { r: 0, c: 2, name: "요릭", role: "tank" },
            { r: 0, c: 4, name: "가렌", role: "tank" },
            { r: 1, c: 1, name: "비에고", role: "sub" },
            { r: 2, c: 5, name: "니달리", role: "sub" },
            { r: 3, c: 1, name: "멜", role: "carry" },
            { r: 3, c: 3, name: "카서스", role: "carry" }
          ]
        },
        "8": {
          tip: "8렙엔 케일을 4열 오른쪽에 넣어 펜타킬 6을 완성합니다.",
          board: [
            { r: 0, c: 0, name: "올라프", role: "tank" },
            { r: 0, c: 2, name: "요릭", role: "tank" },
            { r: 0, c: 4, name: "가렌", role: "tank" },
            { r: 1, c: 1, name: "비에고", role: "sub" },
            { r: 2, c: 5, name: "니달리", role: "sub" },
            { r: 3, c: 1, name: "멜", role: "carry" },
            { r: 3, c: 3, name: "카서스", role: "carry" },
            { r: 3, c: 5, name: "케일", role: "sub" }
          ]
        },
        "9": {
          tip: "9렙 최종: 모데카이저를 2열 중앙에 세워 구인수·거인의 결의로 메인 캐리, 멜·카서스 2성을 노립니다.",
          board: [
            { r: 0, c: 0, name: "올라프", role: "tank" },
            { r: 0, c: 2, name: "요릭", role: "tank" },
            { r: 0, c: 4, name: "가렌", role: "tank" },
            { r: 1, c: 1, name: "비에고", role: "sub" },
            { r: 1, c: 3, name: "모데카이저", role: "carry" },
            { r: 2, c: 5, name: "니달리", role: "sub" },
            { r: 3, c: 1, name: "멜", role: "carry" },
            { r: 3, c: 3, name: "카서스", role: "carry" },
            { r: 3, c: 5, name: "케일", role: "sub" }
          ]
        }
      }
    },
    {
      tier: "A", name: "True Damage 아칼리 (Akali)",
      desc: "True Damage 5 패스트 9. 아칼리(True Damage)·야스오 측면 진입, 에코 앞라인.",
      avg: 4.46, top4: 50, win: 15, play: 0.22, games: 320457,
      style: "패스트9", defaultLevel: "9",
      source: "PivotTFT 19.2b (전 랭크 32.0만판) · 픽률 MID.GG 2.7%",
      keys: ["True Damage", "트루 데미지", "아칼리", "Akali", "야스오", "야수오", "에코", "케넨", "브라움", "레오나", "문도", "미스 포츈", "세나", "키아나", "나서스"],
      posTip: "에코가 레오나·문도 박사 사이 1열 중앙을 받치고, 아칼리(True Damage)·야스오는 같은 측면에서 합류. 미스 포츈·세나는 4열 양 코너.",
      board: [
        { r: 0, c: 1, name: "문도 박사", role: "tank" },
        { r: 0, c: 3, name: "레오나", role: "tank" },
        { r: 0, c: 5, name: "브라움", role: "tank" },
        { r: 1, c: 2, name: "케넨", role: "tank" },
        { r: 1, c: 4, name: "에코", role: "tank" },
        { r: 2, c: 1, name: "아칼리 (True Damage)", role: "carry" },
        { r: 2, c: 2, name: "야스오", role: "sub" },
        { r: 3, c: 0, name: "세나", role: "sub" },
        { r: 3, c: 6, name: "미스 포츈", role: "carry" }
      ],
      levels: {
        "6": {
          tip: "6렙엔 케넨·키아나·세나·나서스·에코·브라움으로 True Damage 3(블링)을 쌓으며 50골드 이자를 지킵니다.",
          board: [
            { r: 0, c: 3, name: "나서스", role: "tank" },
            { r: 0, c: 5, name: "브라움", role: "tank" },
            { r: 1, c: 2, name: "케넨", role: "tank" },
            { r: 1, c: 4, name: "에코", role: "tank" },
            { r: 2, c: 1, name: "키아나", role: "carry" },
            { r: 3, c: 0, name: "세나", role: "sub" }
          ]
        },
        "7": {
          tip: "7렙엔 야스오를 해금해 세나 옆에 붙이고, 레오나로 나서스를 교체합니다.",
          board: [
            { r: 0, c: 3, name: "레오나", role: "tank" },
            { r: 0, c: 5, name: "브라움", role: "tank" },
            { r: 1, c: 2, name: "케넨", role: "tank" },
            { r: 1, c: 4, name: "에코", role: "tank" },
            { r: 2, c: 1, name: "키아나", role: "carry" },
            { r: 2, c: 2, name: "야스오", role: "sub" },
            { r: 3, c: 0, name: "세나", role: "sub" }
          ]
        },
        "8": {
          tip: "8렙엔 320 블링으로 아칼리(True Damage)를 키아나 자리에 넣고 미스 포츈을 4열 오른쪽에 추가합니다.",
          board: [
            { r: 0, c: 3, name: "레오나", role: "tank" },
            { r: 0, c: 5, name: "브라움", role: "tank" },
            { r: 1, c: 2, name: "케넨", role: "tank" },
            { r: 1, c: 4, name: "에코", role: "tank" },
            { r: 2, c: 1, name: "아칼리 (True Damage)", role: "carry" },
            { r: 2, c: 2, name: "야스오", role: "sub" },
            { r: 3, c: 0, name: "세나", role: "sub" },
            { r: 3, c: 6, name: "미스 포츈", role: "carry" }
          ]
        },
        "9": {
          tip: "9렙 최종: 문도 박사까지 넣고 아칼리(True Damage)·미스 포츈 2성을 굴립니다.",
          board: [
            { r: 0, c: 1, name: "문도 박사", role: "tank" },
            { r: 0, c: 3, name: "레오나", role: "tank" },
            { r: 0, c: 5, name: "브라움", role: "tank" },
            { r: 1, c: 2, name: "케넨", role: "tank" },
            { r: 1, c: 4, name: "에코", role: "tank" },
            { r: 2, c: 1, name: "아칼리 (True Damage)", role: "carry" },
            { r: 2, c: 2, name: "야스오", role: "sub" },
            { r: 3, c: 0, name: "세나", role: "sub" },
            { r: 3, c: 6, name: "미스 포츈", role: "carry" }
          ]
        }
      }
    },
    {
      tier: "A", name: "전쟁기계 베인 · 그레이브즈 (Juggernaut Vayne)",
      desc: "연패 반등 최고! 그브 1열 오른쪽+자크, 자크 아래 2열 비우기.",
      avg: 4.46, top4: 52.2, win: 9.1, play: 0.46, games: 320479,
      style: "패스트8", defaultLevel: "9",
      source: "OP.GG 19.2b (플래티넘+ · 12/31)",
      keys: ["베인", "그브", "그레이브즈", "자크", "요릭", "파이크", "나르", "트페", "전쟁기계", "Vayne", "Juggernaut"],
      posTip: "그브+자크는 1열 오른쪽에 붙이고 자크 아래 2열은 비워 적 앞라인을 갈라놓기. 베인은 4열 왼쪽 구석, 파이크는 측면.",
      board: [
        { r: 0, c: 1, name: "올라프", role: "tank" },
        { r: 0, c: 2, name: "타릭", role: "tank" },
        { r: 0, c: 3, name: "요릭", role: "tank" },
        { r: 0, c: 5, name: "자크", role: "tank" },
        { r: 0, c: 6, name: "그브", role: "carry" },
        { r: 1, c: 0, name: "파이크", role: "sub" },
        { r: 1, c: 1, name: "나르", role: "sub" },
        { r: 3, c: 0, name: "베인", role: "carry" },
        { r: 3, c: 3, name: "트페", role: "sub" }
      ],
      empty: [[1, 5]],
      levels: {
        "6": {
          tip: "6렙엔 그브+자크를 1열 오른쪽에 붙이고 자크 아래 2열을 비워 앞라인을 갈라놓은 뒤, 베인은 4열 왼쪽 구석에서 캐리합니다.",
          board: [
            { r: 0, c: 1, name: "올라프", role: "tank" },
            { r: 0, c: 2, name: "타릭", role: "tank" },
            { r: 0, c: 5, name: "자크", role: "tank" },
            { r: 0, c: 6, name: "그브", role: "carry" },
            { r: 1, c: 1, name: "나르", role: "sub" },
            { r: 3, c: 0, name: "베인", role: "carry" }
          ]
        },
        "7": {
          tip: "7렙엔 파이크를 왼쪽 측면에 넣어 뒷라인 진입을 늘리고, 그브·자크 1열 오른쪽과 2열 빈칸은 그대로 유지합니다.",
          board: [
            { r: 0, c: 1, name: "올라프", role: "tank" },
            { r: 0, c: 2, name: "타릭", role: "tank" },
            { r: 0, c: 5, name: "자크", role: "tank" },
            { r: 0, c: 6, name: "그브", role: "carry" },
            { r: 1, c: 0, name: "파이크", role: "sub" },
            { r: 1, c: 1, name: "나르", role: "sub" },
            { r: 3, c: 0, name: "베인", role: "carry" }
          ]
        },
        "8": {
          tip: "8렙엔 요릭을 1열에 추가해 그브 앞을 단단히 받치고, 트페 합류 전까지 버팁니다.",
          board: [
            { r: 0, c: 1, name: "올라프", role: "tank" },
            { r: 0, c: 2, name: "타릭", role: "tank" },
            { r: 0, c: 3, name: "요릭", role: "tank" },
            { r: 0, c: 5, name: "자크", role: "tank" },
            { r: 0, c: 6, name: "그브", role: "carry" },
            { r: 1, c: 0, name: "파이크", role: "sub" },
            { r: 1, c: 1, name: "나르", role: "sub" },
            { r: 3, c: 0, name: "베인", role: "carry" }
          ]
        },
        "9": {
          tip: "그브+자크는 1열 오른쪽에 붙이고 자크 아래 2열은 비워 적 앞라인을 갈라놓기. 베인은 4열 왼쪽 구석, 파이크는 측면.",
          board: [
            { r: 0, c: 1, name: "올라프", role: "tank" },
            { r: 0, c: 2, name: "타릭", role: "tank" },
            { r: 0, c: 3, name: "요릭", role: "tank" },
            { r: 0, c: 5, name: "자크", role: "tank" },
            { r: 0, c: 6, name: "그브", role: "carry" },
            { r: 1, c: 0, name: "파이크", role: "sub" },
            { r: 1, c: 1, name: "나르", role: "sub" },
            { r: 3, c: 0, name: "베인", role: "carry" },
            { r: 3, c: 3, name: "트페", role: "sub" }
          ]
        }
      }
    },
    {
      tier: "B", name: "경호대 아리 · 유미 (Bodyguard Ahri)",
      desc: "8렙 머무는 편. 라칸 열리면 1등 파워 급상승.",
      avg: 4.54, top4: 48.8, win: 13.4, play: 0.5, games: 348396,
      style: "패스트8", defaultLevel: "8",
      source: "OP.GG 19.2b (플래티넘+ · 12/31)",
      keys: ["아리", "유미", "경호대", "가렌", "레오나", "일라오이", "갈리오", "크산테", "루시안", "Ahri", "Bodyguard"],
      posTip: "가렌·레오나·일라오이 1열, 아리·유미는 4열 왼쪽에서 붙어 캐리, 루시안은 반대편에서 광역 딜.",
      board: [
        { r: 0, c: 1, name: "일라오이", role: "tank" },
        { r: 0, c: 2, name: "가렌", role: "tank" },
        { r: 0, c: 4, name: "레오나", role: "tank" },
        { r: 0, c: 5, name: "크산테", role: "tank" },
        { r: 1, c: 3, name: "갈리오", role: "tank" },
        { r: 3, c: 0, name: "아리", role: "carry" },
        { r: 3, c: 1, name: "유미", role: "sup" },
        { r: 3, c: 5, name: "루시안", role: "sub" }
      ],
      levels: {
        "6": {
          tip: "6렙엔 일라오이·가렌·레오나·크산테 4탱커를 1열에 깔고 아리·유미를 4열 왼쪽에 붙입니다.",
          board: [
            { r: 0, c: 1, name: "일라오이", role: "tank" },
            { r: 0, c: 2, name: "가렌", role: "tank" },
            { r: 0, c: 4, name: "레오나", role: "tank" },
            { r: 0, c: 5, name: "크산테", role: "tank" },
            { r: 3, c: 0, name: "아리", role: "carry" },
            { r: 3, c: 1, name: "유미", role: "sup" }
          ]
        },
        "7": {
          tip: "7렙엔 갈리오를 2열 중앙에 넣어 앞라인을 두껍게 하고 아리 2성을 노립니다.",
          board: [
            { r: 0, c: 1, name: "일라오이", role: "tank" },
            { r: 0, c: 2, name: "가렌", role: "tank" },
            { r: 0, c: 4, name: "레오나", role: "tank" },
            { r: 0, c: 5, name: "크산테", role: "tank" },
            { r: 1, c: 3, name: "갈리오", role: "tank" },
            { r: 3, c: 0, name: "아리", role: "carry" },
            { r: 3, c: 1, name: "유미", role: "sup" }
          ]
        },
        "8": {
          tip: "가렌·레오나·일라오이 1열, 아리·유미는 4열 왼쪽에서 붙어 캐리, 루시안은 반대편에서 광역 딜.",
          board: [
            { r: 0, c: 1, name: "일라오이", role: "tank" },
            { r: 0, c: 2, name: "가렌", role: "tank" },
            { r: 0, c: 4, name: "레오나", role: "tank" },
            { r: 0, c: 5, name: "크산테", role: "tank" },
            { r: 1, c: 3, name: "갈리오", role: "tank" },
            { r: 3, c: 0, name: "아리", role: "carry" },
            { r: 3, c: 1, name: "유미", role: "sup" },
            { r: 3, c: 5, name: "루시안", role: "sub" }
          ]
        },
        "9": {
          tip: "9렙엔 라칸을 아리·유미 옆에 붙여 라칸 해금 시 1등 파워 급상승을 노립니다.",
          board: [
            { r: 0, c: 1, name: "일라오이", role: "tank" },
            { r: 0, c: 2, name: "가렌", role: "tank" },
            { r: 0, c: 4, name: "레오나", role: "tank" },
            { r: 0, c: 5, name: "크산테", role: "tank" },
            { r: 1, c: 3, name: "갈리오", role: "tank" },
            { r: 3, c: 0, name: "아리", role: "carry" },
            { r: 3, c: 1, name: "유미", role: "sup" },
            { r: 3, c: 2, name: "라칸", role: "sup" },
            { r: 3, c: 5, name: "루시안", role: "sub" }
          ]
        }
      }
    },
    {
      tier: "B", name: "비치 팝 탈리야 · 그레이브즈 (Beach Pop)",
      desc: "비치 팝 6 쌍캐리. 자크 1열 단독 어그로, 탈리야·그브 9렙 완성형.",
      avg: 4.56, top4: 49.4, win: 9.2, play: 0.09, games: 61939,
      style: "패스트9", defaultLevel: "9",
      source: "OP.GG 19.2b (플래티넘+ · 12/31)",
      keys: ["비치팝", "비치 팝", "탈리야", "그브", "그레이브즈", "자크", "유미", "파이크", "신드라", "레넥톤", "일라오이", "타릭", "Beach Pop", "Taliyah", "Graves"],
      posTip: "자크를 1열 중앙에 단독으로 두고, 탈리야·유미는 3열, 그브·파이크는 2열 측면에서 합류. 신드라·레넥톤·일라오이·타릭이 앞라인 보조.",
      board: [
        { r: 0, c: 3, name: "자크", role: "tank" },
        { r: 0, c: 1, name: "레넥톤", role: "tank" },
        { r: 0, c: 5, name: "타릭", role: "tank" },
        { r: 1, c: 0, name: "일라오이", role: "tank" },
        { r: 1, c: 2, name: "신드라", role: "sub" },
        { r: 2, c: 4, name: "그레이브즈", role: "carry" },
        { r: 2, c: 6, name: "파이크", role: "sub" },
        { r: 3, c: 3, name: "탈리야", role: "carry" },
        { r: 3, c: 5, name: "유미", role: "sup" }
      ],
      levels: {
        "6": {
          tip: "6렙엔 탈리야·그브 2캐리와 자크·레넥톤·타릭·신드라 비치 팝 5명으로 버티며 9렙 성장을 준비합니다.",
          board: [
            { r: 0, c: 3, name: "자크", role: "tank" },
            { r: 0, c: 1, name: "레넥톤", role: "tank" },
            { r: 0, c: 5, name: "타릭", role: "tank" },
            { r: 1, c: 2, name: "신드라", role: "sub" },
            { r: 2, c: 4, name: "그레이브즈", role: "carry" },
            { r: 3, c: 3, name: "탈리야", role: "carry" }
          ]
        },
        "7": {
          tip: "7렙엔 유미를 4열 오른쪽에 붙여 앙코르 2와 보호막을 더합니다.",
          board: [
            { r: 0, c: 3, name: "자크", role: "tank" },
            { r: 0, c: 1, name: "레넥톤", role: "tank" },
            { r: 0, c: 5, name: "타릭", role: "tank" },
            { r: 1, c: 2, name: "신드라", role: "sub" },
            { r: 2, c: 4, name: "그레이브즈", role: "carry" },
            { r: 3, c: 3, name: "탈리야", role: "carry" },
            { r: 3, c: 5, name: "유미", role: "sup" }
          ]
        },
        "8": {
          tip: "8렙엔 일라오이를 2열 왼쪽에 추가해 일류 비트 2와 프론트맨 2를 채웁니다.",
          board: [
            { r: 0, c: 3, name: "자크", role: "tank" },
            { r: 0, c: 1, name: "레넥톤", role: "tank" },
            { r: 0, c: 5, name: "타릭", role: "tank" },
            { r: 1, c: 0, name: "일라오이", role: "tank" },
            { r: 1, c: 2, name: "신드라", role: "sub" },
            { r: 2, c: 4, name: "그레이브즈", role: "carry" },
            { r: 3, c: 3, name: "탈리야", role: "carry" },
            { r: 3, c: 5, name: "유미", role: "sup" }
          ]
        },
        "9": {
          tip: "9렙 최종 완성: 파이크를 3열 측면에 넣어 무법자 2와 마무리 딜을 보탭니다.",
          board: [
            { r: 0, c: 3, name: "자크", role: "tank" },
            { r: 0, c: 1, name: "레넥톤", role: "tank" },
            { r: 0, c: 5, name: "타릭", role: "tank" },
            { r: 1, c: 0, name: "일라오이", role: "tank" },
            { r: 1, c: 2, name: "신드라", role: "sub" },
            { r: 2, c: 4, name: "그레이브즈", role: "carry" },
            { r: 2, c: 6, name: "파이크", role: "sub" },
            { r: 3, c: 3, name: "탈리야", role: "carry" },
            { r: 3, c: 5, name: "유미", role: "sup" }
          ]
        }
      }
    },
    {
      tier: "B", name: "안무가 아리 (Choreographer Ahri)",
      desc: "안무가 3·HEARTSTEEL 3 패스트 8. 아리·말자하 AP 캐리, 가렌 앞라인.",
      avg: 4.6, top4: 48.1, win: 11.2, play: 0.08, games: 53921,
      style: "패스트8", defaultLevel: "8",
      source: "OP.GG 19.2b (플래티넘+ · 12/31)",
      keys: ["안무가", "아리", "Ahri", "Choreographer", "가렌", "레오나", "크산테", "요네", "비에고", "알룬", "말자하", "니달리"],
      posTip: "가렌·레오나·크산테가 1열을 받치고, 아리·말자하·알룬·비에고는 후방에서 스킬을 연계합니다.",
      board: [
        { r: 0, c: 2, name: "가렌", role: "tank" },
        { r: 0, c: 4, name: "레오나", role: "tank" },
        { r: 1, c: 2, name: "크산테", role: "tank" },
        { r: 1, c: 5, name: "요네", role: "sub" },
        { r: 2, c: 1, name: "비에고", role: "sub" },
        { r: 2, c: 6, name: "알룬", role: "sub" },
        { r: 3, c: 1, name: "말자하", role: "carry" },
        { r: 3, c: 4, name: "아리", role: "carry" }
      ],
      levels: {
        "6": {
          tip: "6렙엔 가렌·레오나·크산테 앞라인과 아리·말자하·알룬으로 버티며 8렙을 준비합니다.",
          board: [
            { r: 0, c: 2, name: "가렌", role: "tank" },
            { r: 0, c: 4, name: "레오나", role: "tank" },
            { r: 1, c: 2, name: "크산테", role: "tank" },
            { r: 2, c: 6, name: "알룬", role: "sub" },
            { r: 3, c: 1, name: "말자하", role: "carry" },
            { r: 3, c: 4, name: "아리", role: "carry" }
          ]
        },
        "7": {
          tip: "7렙엔 비에고를 3열 왼쪽에 추가해 안무가 2와 학살자 2를 채웁니다.",
          board: [
            { r: 0, c: 2, name: "가렌", role: "tank" },
            { r: 0, c: 4, name: "레오나", role: "tank" },
            { r: 1, c: 2, name: "크산테", role: "tank" },
            { r: 2, c: 1, name: "비에고", role: "sub" },
            { r: 2, c: 6, name: "알룬", role: "sub" },
            { r: 3, c: 1, name: "말자하", role: "carry" },
            { r: 3, c: 4, name: "아리", role: "carry" }
          ]
        },
        "8": {
          tip: "8렙엔 요네를 2열 오른쪽에 넣어 HEARTSTEEL 3을 맞추고 아리·말자하 2성을 노립니다.",
          board: [
            { r: 0, c: 2, name: "가렌", role: "tank" },
            { r: 0, c: 4, name: "레오나", role: "tank" },
            { r: 1, c: 2, name: "크산테", role: "tank" },
            { r: 1, c: 5, name: "요네", role: "sub" },
            { r: 2, c: 1, name: "비에고", role: "sub" },
            { r: 2, c: 6, name: "알룬", role: "sub" },
            { r: 3, c: 1, name: "말자하", role: "carry" },
            { r: 3, c: 4, name: "아리", role: "carry" }
          ]
        },
        "9": {
          tip: "9렙엔 니달리를 중앙에 추가해 안무가 3과 후방 딜을 보강합니다.",
          board: [
            { r: 0, c: 2, name: "가렌", role: "tank" },
            { r: 0, c: 4, name: "레오나", role: "tank" },
            { r: 1, c: 2, name: "크산테", role: "tank" },
            { r: 1, c: 5, name: "요네", role: "sub" },
            { r: 2, c: 1, name: "비에고", role: "sub" },
            { r: 2, c: 3, name: "니달리", role: "sub" },
            { r: 2, c: 6, name: "알룬", role: "sub" },
            { r: 3, c: 1, name: "말자하", role: "carry" },
            { r: 3, c: 4, name: "아리", role: "carry" }
          ]
        }
      }
    },
    {
      tier: "B", name: "하이퍼팝 세라핀 리롤 (Hyperpop)",
      desc: "하이퍼팝 상징 없으면 D, 있으면 압도적 1티어. 세라핀·직스·티모 3AP 캐리.",
      avg: 4.62, top4: 47.3, win: 14.4, play: 0.2, games: 136409,
      style: "리롤", defaultLevel: "8",
      source: "OP.GG 19.2b (플래티넘+ · 12/31 · Hyperpop Seraphine)",
      keys: ["하이퍼팝", "세라핀", "직스", "티모", "룰루", "트리", "트리스타나", "코부코", "Seraphine", "Hyperpop"],
      posTip: "코부코·가렌·스웨인 1열, 직스·세라핀·티모 3AP 캐리를 4열에 나란히, 룰루·트리 옆 보조.",
      board: [
        { r: 0, c: 2, name: "코부코", role: "tank" },
        { r: 0, c: 3, name: "가렌", role: "tank" },
        { r: 0, c: 4, name: "스웨인", role: "tank" },
        { r: 3, c: 0, name: "직스", role: "carry" },
        { r: 3, c: 2, name: "룰루", role: "sub" },
        { r: 3, c: 3, name: "세라핀", role: "carry" },
        { r: 3, c: 5, name: "트리", role: "sub" },
        { r: 3, c: 6, name: "티모", role: "carry" }
      ],
      levels: {
        "6": {
          tip: "6렙엔 코부코·가렌·스웨인을 1열에 세우고 직스·룰루·세라핀을 4열에 나란히 깔아 하이퍼팝 코어를 맞춥니다.",
          board: [
            { r: 0, c: 2, name: "코부코", role: "tank" },
            { r: 0, c: 3, name: "가렌", role: "tank" },
            { r: 0, c: 4, name: "스웨인", role: "tank" },
            { r: 3, c: 0, name: "직스", role: "carry" },
            { r: 3, c: 2, name: "룰루", role: "sub" },
            { r: 3, c: 3, name: "세라핀", role: "carry" }
          ]
        },
        "7": {
          tip: "7렙엔 티모를 4열 오른쪽 구석에 넣어 하이퍼팝 상징이 있으면 화력을 확 늘립니다.",
          board: [
            { r: 0, c: 2, name: "코부코", role: "tank" },
            { r: 0, c: 3, name: "가렌", role: "tank" },
            { r: 0, c: 4, name: "스웨인", role: "tank" },
            { r: 3, c: 0, name: "직스", role: "carry" },
            { r: 3, c: 2, name: "룰루", role: "sub" },
            { r: 3, c: 3, name: "세라핀", role: "carry" },
            { r: 3, c: 6, name: "티모", role: "carry" }
          ]
        },
        "8": {
          tip: "코부코·가렌·스웨인 1열, 직스·세라핀·티모 3AP 캐리를 4열에 나란히, 룰루·트리 옆 보조.",
          board: [
            { r: 0, c: 2, name: "코부코", role: "tank" },
            { r: 0, c: 3, name: "가렌", role: "tank" },
            { r: 0, c: 4, name: "스웨인", role: "tank" },
            { r: 3, c: 0, name: "직스", role: "carry" },
            { r: 3, c: 2, name: "룰루", role: "sub" },
            { r: 3, c: 3, name: "세라핀", role: "carry" },
            { r: 3, c: 5, name: "트리", role: "sub" },
            { r: 3, c: 6, name: "티모", role: "carry" }
          ]
        },
        "9": {
          tip: "9렙엔 애니를 2열 중앙에 넣어 앞라인과 전쟁기계 시너지를 보강합니다.",
          board: [
            { r: 0, c: 2, name: "코부코", role: "tank" },
            { r: 0, c: 3, name: "가렌", role: "tank" },
            { r: 0, c: 4, name: "스웨인", role: "tank" },
            { r: 1, c: 3, name: "애니", role: "tank" },
            { r: 3, c: 0, name: "직스", role: "carry" },
            { r: 3, c: 2, name: "룰루", role: "sub" },
            { r: 3, c: 3, name: "세라핀", role: "carry" },
            { r: 3, c: 5, name: "트리", role: "sub" },
            { r: 3, c: 6, name: "티모", role: "carry" }
          ]
        }
      }
    },
    {
      tier: "B", name: "하트스틸 아펠리오스 (Heartsteel)",
      desc: "HEARTSTEEL 7 패스트 9. 아펠리오스 구인수 캐리, 크산테·레오나 앞라인.",
      avg: 4.64, top4: 47.1, win: 11.4, play: 0.45, games: 307340,
      style: "패스트9", defaultLevel: "9",
      source: "OP.GG 19.2b (플래티넘+ · 12/31)",
      keys: ["하트스틸", "HEARTSTEEL", "아펠리오스", "Aphelios", "크산테", "세트", "레오나", "문도", "알룬", "이즈리얼", "케인", "요네"],
      posTip: "크산테·세트·레오나·문도 박사가 1열을 받치고, 아펠리오스는 4열 왼쪽 구석에서 프리딜. 알룬·이즈리얼·요네·케인은 후방 보조.",
      board: [
        { r: 0, c: 1, name: "크산테", role: "tank" },
        { r: 0, c: 3, name: "세트", role: "tank" },
        { r: 0, c: 5, name: "레오나", role: "tank" },
        { r: 1, c: 1, name: "요네", role: "sub" },
        { r: 1, c: 3, name: "문도 박사", role: "tank" },
        { r: 1, c: 5, name: "케인", role: "sub" },
        { r: 2, c: 3, name: "알룬", role: "sup" },
        { r: 3, c: 0, name: "아펠리오스", role: "carry" },
        { r: 3, c: 6, name: "이즈리얼", role: "sub" }
      ],
      levels: {
        "6": {
          tip: "6렙엔 크산테·세트·레오나·문도 박사 앞라인과 알룬·이즈리얼로 HEARTSTEEL을 쌓으며 9렙을 준비합니다.",
          board: [
            { r: 0, c: 1, name: "크산테", role: "tank" },
            { r: 0, c: 3, name: "세트", role: "tank" },
            { r: 0, c: 5, name: "레오나", role: "tank" },
            { r: 1, c: 3, name: "문도 박사", role: "tank" },
            { r: 2, c: 3, name: "알룬", role: "sup" },
            { r: 3, c: 6, name: "이즈리얼", role: "sub" }
          ]
        },
        "7": {
          tip: "7렙엔 아펠리오스를 4열 왼쪽 구석에 세워 구인수의 격노검을 넘겨줍니다.",
          board: [
            { r: 0, c: 1, name: "크산테", role: "tank" },
            { r: 0, c: 3, name: "세트", role: "tank" },
            { r: 0, c: 5, name: "레오나", role: "tank" },
            { r: 1, c: 3, name: "문도 박사", role: "tank" },
            { r: 2, c: 3, name: "알룬", role: "sup" },
            { r: 3, c: 0, name: "아펠리오스", role: "carry" },
            { r: 3, c: 6, name: "이즈리얼", role: "sub" }
          ]
        },
        "8": {
          tip: "8렙엔 케인을 2열 오른쪽에 넣어 HEARTSTEEL 6과 학살자 2를 맞춥니다.",
          board: [
            { r: 0, c: 1, name: "크산테", role: "tank" },
            { r: 0, c: 3, name: "세트", role: "tank" },
            { r: 0, c: 5, name: "레오나", role: "tank" },
            { r: 1, c: 5, name: "케인", role: "sub" },
            { r: 1, c: 3, name: "문도 박사", role: "tank" },
            { r: 2, c: 3, name: "알룬", role: "sup" },
            { r: 3, c: 0, name: "아펠리오스", role: "carry" },
            { r: 3, c: 6, name: "이즈리얼", role: "sub" }
          ]
        },
        "9": {
          tip: "9렙 최종: 요네까지 넣어 HEARTSTEEL 7을 완성하고 아펠리오스 2성을 노립니다.",
          board: [
            { r: 0, c: 1, name: "크산테", role: "tank" },
            { r: 0, c: 3, name: "세트", role: "tank" },
            { r: 0, c: 5, name: "레오나", role: "tank" },
            { r: 1, c: 1, name: "요네", role: "sub" },
            { r: 1, c: 3, name: "문도 박사", role: "tank" },
            { r: 1, c: 5, name: "케인", role: "sub" },
            { r: 2, c: 3, name: "알룬", role: "sup" },
            { r: 3, c: 0, name: "아펠리오스", role: "carry" },
            { r: 3, c: 6, name: "이즈리얼", role: "sub" }
          ]
        }
      }
    },
    {
      tier: "B", name: "알리스타 · 오로라 (비전 마법사)",
      desc: "연패 탈출용 최고(S 끝자리). 잭스·키아나 상대로 1등 파워는 약함.",
      avg: 4.66, top4: 48.7, win: 9.4, play: 0.2, games: 135850,
      style: "패스트8", defaultLevel: "8",
      source: "OP.GG 19.2b (플래티넘+ · 12/31 · Arcanist Aurora)",
      keys: ["알리스타", "알리", "오로라", "멜", "바드", "파이크", "로크", "비전 마법사", "Aurora", "Arcanist", "Alistar"],
      posTip: "알리스타 1열 중앙에서 광역 띄우기, 로크·파이크는 측면, 오로라는 4열 정중앙·멜은 반대 코너.",
      board: [
        { r: 0, c: 2, name: "스웨인", role: "tank" },
        { r: 0, c: 3, name: "알리스타", role: "tank" },
        { r: 0, c: 4, name: "갈리오", role: "tank" },
        { r: 1, c: 1, name: "로크", role: "sub" },
        { r: 1, c: 6, name: "파이크", role: "sub" },
        { r: 3, c: 1, name: "바드", role: "sub" },
        { r: 3, c: 3, name: "오로라", role: "carry" },
        { r: 3, c: 5, name: "멜", role: "sub" }
      ],
      levels: {
        "6": {
          tip: "6렙엔 알리스타를 1열 중앙에 세워 광역 띄우기를 준비하고, 오로라를 4열 정중앙에 고정합니다.",
          board: [
            { r: 0, c: 2, name: "스웨인", role: "tank" },
            { r: 0, c: 3, name: "알리스타", role: "tank" },
            { r: 0, c: 4, name: "갈리오", role: "tank" },
            { r: 1, c: 1, name: "로크", role: "sub" },
            { r: 3, c: 3, name: "오로라", role: "carry" },
            { r: 3, c: 5, name: "멜", role: "sub" }
          ]
        },
        "7": {
          tip: "7렙엔 바드를 4열 왼쪽에 넣어 오로라·멜과 함께 뒤에서 딜을 보탭니다.",
          board: [
            { r: 0, c: 2, name: "스웨인", role: "tank" },
            { r: 0, c: 3, name: "알리스타", role: "tank" },
            { r: 0, c: 4, name: "갈리오", role: "tank" },
            { r: 1, c: 1, name: "로크", role: "sub" },
            { r: 3, c: 1, name: "바드", role: "sub" },
            { r: 3, c: 3, name: "오로라", role: "carry" },
            { r: 3, c: 5, name: "멜", role: "sub" }
          ]
        },
        "8": {
          tip: "알리스타 1열 중앙에서 광역 띄우기, 로크·파이크는 측면, 오로라는 4열 정중앙·멜은 반대 코너.",
          board: [
            { r: 0, c: 2, name: "스웨인", role: "tank" },
            { r: 0, c: 3, name: "알리스타", role: "tank" },
            { r: 0, c: 4, name: "갈리오", role: "tank" },
            { r: 1, c: 1, name: "로크", role: "sub" },
            { r: 1, c: 6, name: "파이크", role: "sub" },
            { r: 3, c: 1, name: "바드", role: "sub" },
            { r: 3, c: 3, name: "오로라", role: "carry" },
            { r: 3, c: 5, name: "멜", role: "sub" }
          ]
        },
        "9": {
          tip: "9렙엔 유미를 오로라 옆에 붙여 보호하며 연패 탈출 후 1등 파워를 노립니다.",
          board: [
            { r: 0, c: 2, name: "스웨인", role: "tank" },
            { r: 0, c: 3, name: "알리스타", role: "tank" },
            { r: 0, c: 4, name: "갈리오", role: "tank" },
            { r: 1, c: 1, name: "로크", role: "sub" },
            { r: 1, c: 6, name: "파이크", role: "sub" },
            { r: 3, c: 1, name: "바드", role: "sub" },
            { r: 3, c: 3, name: "오로라", role: "carry" },
            { r: 3, c: 4, name: "유미", role: "sup" },
            { r: 3, c: 5, name: "멜", role: "sub" }
          ]
        }
      }
    },
    {
      tier: "B", name: "전쟁기계 유미 (Juggernaut Yuumi)",
      desc: "전쟁기계 6 패스트 8. 유미 쇼진·내셔·철퇴 캐리, 자크 앞라인(블루 금지).",
      avg: 4.7, top4: 47, win: 10.4, play: 0.03, games: 22645,
      style: "패스트8", defaultLevel: "8",
      source: "OP.GG 19.2b (플래티넘+ · 12/31)",
      keys: ["전쟁기계", "유미", "Yuumi", "Juggernaut", "자크", "요릭", "바이", "브라움", "애니", "타릭", "탈리야", "멜"],
      posTip: "자크·요릭·바이·브라움·애니·타릭 6전쟁기계가 1~2열을 받치고, 유미·탈리야·멜은 4열에서 프리딜.",
      board: [
        { r: 0, c: 1, name: "요릭", role: "tank" },
        { r: 0, c: 3, name: "자크", role: "tank" },
        { r: 0, c: 5, name: "브라움", role: "tank" },
        { r: 1, c: 1, name: "바이", role: "sub" },
        { r: 1, c: 4, name: "애니", role: "tank" },
        { r: 1, c: 6, name: "타릭", role: "tank" },
        { r: 3, c: 2, name: "유미", role: "sup" },
        { r: 3, c: 4, name: "탈리야", role: "carry" }
      ],
      levels: {
        "6": {
          tip: "6렙엔 자크·요릭·바이·브라움·애니·타릭 6전쟁기계로 앞라인을 채워 버팁니다.",
          board: [
            { r: 0, c: 1, name: "요릭", role: "tank" },
            { r: 0, c: 3, name: "자크", role: "tank" },
            { r: 0, c: 5, name: "브라움", role: "tank" },
            { r: 1, c: 1, name: "바이", role: "sub" },
            { r: 1, c: 4, name: "애니", role: "tank" },
            { r: 1, c: 6, name: "타릭", role: "tank" }
          ]
        },
        "7": {
          tip: "7렙엔 유미를 4열 왼쪽에 세워 쇼진의 창·내셔의 이빨을 달아줍니다.",
          board: [
            { r: 0, c: 1, name: "요릭", role: "tank" },
            { r: 0, c: 3, name: "자크", role: "tank" },
            { r: 0, c: 5, name: "브라움", role: "tank" },
            { r: 1, c: 1, name: "바이", role: "sub" },
            { r: 1, c: 4, name: "애니", role: "tank" },
            { r: 1, c: 6, name: "타릭", role: "tank" },
            { r: 3, c: 2, name: "유미", role: "sup" }
          ]
        },
        "8": {
          tip: "8렙엔 탈리야를 4열 오른쪽에 추가해 앙코르 2와 서브 딜을 보탭니다.",
          board: [
            { r: 0, c: 1, name: "요릭", role: "tank" },
            { r: 0, c: 3, name: "자크", role: "tank" },
            { r: 0, c: 5, name: "브라움", role: "tank" },
            { r: 1, c: 1, name: "바이", role: "sub" },
            { r: 1, c: 4, name: "애니", role: "tank" },
            { r: 1, c: 6, name: "타릭", role: "tank" },
            { r: 3, c: 2, name: "유미", role: "sup" },
            { r: 3, c: 4, name: "탈리야", role: "carry" }
          ]
        },
        "9": {
          tip: "9렙엔 멜을 4열 끝에 넣어 비전 마법사 2와 후방 딜을 보강합니다.",
          board: [
            { r: 0, c: 1, name: "요릭", role: "tank" },
            { r: 0, c: 3, name: "자크", role: "tank" },
            { r: 0, c: 5, name: "브라움", role: "tank" },
            { r: 1, c: 1, name: "바이", role: "sub" },
            { r: 1, c: 4, name: "애니", role: "tank" },
            { r: 1, c: 6, name: "타릭", role: "tank" },
            { r: 3, c: 2, name: "유미", role: "sup" },
            { r: 3, c: 4, name: "탈리야", role: "carry" },
            { r: 3, c: 6, name: "멜", role: "carry" }
          ]
        }
      }
    },
    {
      tier: "B", name: "고풍 자야 (Gu Feng Xayah)",
      desc: "3-1 전 S / 3-2 A / 3-5 이후 F. 미래 집중 + 쇼진 각 필수.",
      avg: 4.73, top4: 44.2, win: 13.6, play: 0.25, games: 173957,
      style: "패스트8", defaultLevel: "9",
      source: "OP.GG 19.2b (플래티넘+ · 12/31)",
      keys: ["자야", "고풍", "오공", "리 신", "잔나", "문도", "미포", "Xayah", "Gu Feng"],
      posTip: "자야는 4열 오른쪽 구석 프리딜, 잔나·알룬을 옆에 붙여 보호하고 리 신은 2열 측면에서 합류.",
      board: [
        { r: 0, c: 1, name: "크산테", role: "tank" },
        { r: 0, c: 2, name: "레오나", role: "tank" },
        { r: 0, c: 3, name: "문도", role: "tank" },
        { r: 0, c: 4, name: "오공", role: "tank" },
        { r: 1, c: 5, name: "리 신", role: "carry" },
        { r: 3, c: 1, name: "미포", role: "sub" },
        { r: 3, c: 3, name: "알룬", role: "sup" },
        { r: 3, c: 4, name: "잔나", role: "sup" },
        { r: 3, c: 6, name: "자야", role: "carry" }
      ],
      levels: {
        "6": {
          tip: "6렙엔 크산테·레오나·오공 앞라인과 리 신 2열 측면 합류, 자야는 4열 오른쪽 구석에서 잔나와 붙어 캐리합니다.",
          board: [
            { r: 0, c: 1, name: "크산테", role: "tank" },
            { r: 0, c: 2, name: "레오나", role: "tank" },
            { r: 0, c: 4, name: "오공", role: "tank" },
            { r: 1, c: 5, name: "리 신", role: "carry" },
            { r: 3, c: 4, name: "잔나", role: "sup" },
            { r: 3, c: 6, name: "자야", role: "carry" }
          ]
        },
        "7": {
          tip: "7렙엔 알룬을 잔나 옆에 붙여 자야를 이중으로 보호하며 쇼진 각을 봅니다.",
          board: [
            { r: 0, c: 1, name: "크산테", role: "tank" },
            { r: 0, c: 2, name: "레오나", role: "tank" },
            { r: 0, c: 4, name: "오공", role: "tank" },
            { r: 1, c: 5, name: "리 신", role: "carry" },
            { r: 3, c: 3, name: "알룬", role: "sup" },
            { r: 3, c: 4, name: "잔나", role: "sup" },
            { r: 3, c: 6, name: "자야", role: "carry" }
          ]
        },
        "8": {
          tip: "8렙엔 문도를 1열 중앙에 세워 고풍 앞라인을 완성하고 자야 2성을 노립니다.",
          board: [
            { r: 0, c: 1, name: "크산테", role: "tank" },
            { r: 0, c: 2, name: "레오나", role: "tank" },
            { r: 0, c: 3, name: "문도", role: "tank" },
            { r: 0, c: 4, name: "오공", role: "tank" },
            { r: 1, c: 5, name: "리 신", role: "carry" },
            { r: 3, c: 3, name: "알룬", role: "sup" },
            { r: 3, c: 4, name: "잔나", role: "sup" },
            { r: 3, c: 6, name: "자야", role: "carry" }
          ]
        },
        "9": {
          tip: "자야는 4열 오른쪽 구석 프리딜, 잔나·알룬을 옆에 붙여 보호하고 리 신은 2열 측면에서 합류.",
          board: [
            { r: 0, c: 1, name: "크산테", role: "tank" },
            { r: 0, c: 2, name: "레오나", role: "tank" },
            { r: 0, c: 3, name: "문도", role: "tank" },
            { r: 0, c: 4, name: "오공", role: "tank" },
            { r: 1, c: 5, name: "리 신", role: "carry" },
            { r: 3, c: 1, name: "미포", role: "sub" },
            { r: 3, c: 3, name: "알룬", role: "sup" },
            { r: 3, c: 4, name: "잔나", role: "sup" },
            { r: 3, c: 6, name: "자야", role: "carry" }
          ]
        }
      }
    },
    {
      tier: "B", name: "True Damage 세나 리롤 (3코)",
      desc: "고통을 열정으로(세나·아무무) 각이면 3코 리롤. 세나 4열 코너에서 프리딜.",
      avg: 4.74, top4: 45.1, win: 12.8, play: 0.15, games: 102329,
      style: "리롤", defaultLevel: "8",
      source: "OP.GG 19.2b (플래티넘+ · 12/31 · True Damage Senna)",
      keys: ["세나", "True Damage", "트루 데미지", "아무무", "에코", "야스오", "키아나", "케넨", "Senna"],
      posTip: "아무무는 1열 중앙 단독(고유 패시브), 세나는 4열 왼쪽 코너, 키아나·야스오는 측면 진입.",
      board: [
        { r: 0, c: 0, name: "키아나", role: "sub" },
        { r: 0, c: 3, name: "아무무", role: "tank" },
        { r: 0, c: 5, name: "케넨", role: "tank" },
        { r: 1, c: 1, name: "스웨인", role: "tank" },
        { r: 1, c: 5, name: "갈리오", role: "tank" },
        { r: 1, c: 6, name: "에코", role: "tank" },
        { r: 3, c: 0, name: "세나", role: "carry" },
        { r: 3, c: 6, name: "야스오", role: "sub" }
      ],
      levels: {
        "6": {
          tip: "6렙엔 아무무를 1열 중앙 단독으로 두고, 세나는 4열 왼쪽 코너·키아나는 왼쪽 측면에서 뒷라인을 노립니다.",
          board: [
            { r: 0, c: 0, name: "키아나", role: "sub" },
            { r: 0, c: 3, name: "아무무", role: "tank" },
            { r: 0, c: 5, name: "케넨", role: "tank" },
            { r: 1, c: 1, name: "스웨인", role: "tank" },
            { r: 1, c: 5, name: "갈리오", role: "tank" },
            { r: 3, c: 0, name: "세나", role: "carry" }
          ]
        },
        "7": {
          tip: "7렙엔 에코를 2열 오른쪽에 넣어 앞라인을 늘리고 세나·아무무 3성 리롤을 시작합니다.",
          board: [
            { r: 0, c: 0, name: "키아나", role: "sub" },
            { r: 0, c: 3, name: "아무무", role: "tank" },
            { r: 0, c: 5, name: "케넨", role: "tank" },
            { r: 1, c: 1, name: "스웨인", role: "tank" },
            { r: 1, c: 5, name: "갈리오", role: "tank" },
            { r: 1, c: 6, name: "에코", role: "tank" },
            { r: 3, c: 0, name: "세나", role: "carry" }
          ]
        },
        "8": {
          tip: "아무무는 1열 중앙 단독(고유 패시브), 세나는 4열 왼쪽 코너, 키아나·야스오는 측면 진입.",
          board: [
            { r: 0, c: 0, name: "키아나", role: "sub" },
            { r: 0, c: 3, name: "아무무", role: "tank" },
            { r: 0, c: 5, name: "케넨", role: "tank" },
            { r: 1, c: 1, name: "스웨인", role: "tank" },
            { r: 1, c: 5, name: "갈리오", role: "tank" },
            { r: 1, c: 6, name: "에코", role: "tank" },
            { r: 3, c: 0, name: "세나", role: "carry" },
            { r: 3, c: 6, name: "야스오", role: "sub" }
          ]
        },
        "9": {
          tip: "9렙엔 아칼리(True Damage)를 오른쪽 측면에 추가해 세나·야스오와 함께 뒷라인을 정리합니다.",
          board: [
            { r: 0, c: 0, name: "키아나", role: "sub" },
            { r: 0, c: 3, name: "아무무", role: "tank" },
            { r: 0, c: 5, name: "케넨", role: "tank" },
            { r: 1, c: 1, name: "스웨인", role: "tank" },
            { r: 1, c: 5, name: "갈리오", role: "tank" },
            { r: 1, c: 6, name: "에코", role: "tank" },
            { r: 2, c: 6, name: "아칼리", role: "sub" },
            { r: 3, c: 0, name: "세나", role: "carry" },
            { r: 3, c: 6, name: "야스오", role: "sub" }
          ]
        }
      }
    },
    {
      tier: "X", name: "아이오닉 엘리스 리롤 (영증)",
      desc: "아이오닉 7 5~8렙 리롤. 영웅 증강 'Bite Marks(물어뜯는 상처)' 있을 때만 A급, 없으면 주의.",
      avg: 4.15, top4: 58, win: 8, games: 89033,
      style: "리롤", defaultLevel: "8",
      source: "PivotTFT 19.2b (전 랭크 8.9만판 · Ionic Spark Elise Reroll · 영증 필요)",
      keys: ["아이오닉", "엘리스", "Elise", "Ionic Spark", "영증", "쉬바나", "티버", "스웨인", "그웬", "애니", "오로라", "징크스", "럭스", "유나라", "누누"],
      posTip: "쉬바나·티버·스웨인 1열, 엘리스는 2열 측면에서 암살 합류, 징크스·오로라 4열 양 코너.",
      board: [
        { r: 0, c: 1, name: "티버", role: "tank" },
        { r: 0, c: 3, name: "애니", role: "tank" },
        { r: 0, c: 5, name: "쉬바나", role: "tank" },
        { r: 1, c: 4, name: "스웨인", role: "tank" },
        { r: 2, c: 1, name: "엘리스", role: "carry" },
        { r: 2, c: 5, name: "그웬", role: "sub" },
        { r: 3, c: 1, name: "오로라", role: "carry" },
        { r: 3, c: 6, name: "징크스", role: "carry" }
      ],
      levels: {
        "6": {
          tip: "6렙엔 엘리스·애니·럭스·유나라·티버·스웨인으로 아이오닉 5와 프론트맨 2를 챙겨 엘리스 3성을 노립니다.",
          board: [
            { r: 0, c: 1, name: "티버", role: "tank" },
            { r: 0, c: 3, name: "애니", role: "tank" },
            { r: 0, c: 5, name: "스웨인", role: "tank" },
            { r: 2, c: 1, name: "엘리스", role: "carry" },
            { r: 3, c: 1, name: "럭스", role: "sub" },
            { r: 3, c: 5, name: "유나라", role: "sub" }
          ]
        },
        "7": {
          tip: "7렙엔 쉬바나·그웬·오로라로 교체해 아이오닉 7과 프론트맨 3을 맞춥니다.",
          board: [
            { r: 0, c: 1, name: "티버", role: "tank" },
            { r: 0, c: 3, name: "애니", role: "tank" },
            { r: 0, c: 5, name: "쉬바나", role: "tank" },
            { r: 1, c: 4, name: "스웨인", role: "tank" },
            { r: 2, c: 1, name: "엘리스", role: "carry" },
            { r: 2, c: 5, name: "그웬", role: "sub" },
            { r: 3, c: 1, name: "오로라", role: "carry" }
          ]
        },
        "8": {
          tip: "8렙엔 징크스를 4열 오른쪽에 세워 구인수 캐리로 완성합니다.",
          board: [
            { r: 0, c: 1, name: "티버", role: "tank" },
            { r: 0, c: 3, name: "애니", role: "tank" },
            { r: 0, c: 5, name: "쉬바나", role: "tank" },
            { r: 1, c: 4, name: "스웨인", role: "tank" },
            { r: 2, c: 1, name: "엘리스", role: "carry" },
            { r: 2, c: 5, name: "그웬", role: "sub" },
            { r: 3, c: 1, name: "오로라", role: "carry" },
            { r: 3, c: 6, name: "징크스", role: "carry" }
          ]
        },
        "9": {
          tip: "9렙엔 누누와 윌럼프를 넣어 프론트맨 4와 앞라인을 보강합니다.",
          board: [
            { r: 0, c: 1, name: "티버", role: "tank" },
            { r: 0, c: 3, name: "애니", role: "tank" },
            { r: 0, c: 5, name: "쉬바나", role: "tank" },
            { r: 1, c: 0, name: "누누와 윌럼프", role: "tank" },
            { r: 1, c: 4, name: "스웨인", role: "tank" },
            { r: 2, c: 1, name: "엘리스", role: "carry" },
            { r: 2, c: 5, name: "그웬", role: "sub" },
            { r: 3, c: 1, name: "오로라", role: "carry" },
            { r: 3, c: 6, name: "징크스", role: "carry" }
          ]
        }
      }
    },
    {
      tier: "X", name: "안전 요원 레넥톤 · 애쉬 리롤 (영웅 증강)",
      desc: "영웅 증강 '안전 요원 근무 중' 전용 6렙 리롤. 레넥톤·애쉬 3성으로 순방, 없으면 주의.",
      avg: 4.56, top4: 49.8, win: 3.7, games: 2234,
      style: "리롤", defaultLevel: "7",
      source: "TFT Desk 19.2b (Swiftstriker Renekton · 영웅 증강 필요)",
      keys: ["레넥톤", "애쉬", "안전 요원", "안전 요원 근무 중", "영증", "Lifeguard", "Renekton", "Beach Pop", "신속타격대"],
      posTip: "크산테를 1열 중앙에 단독 배치해 어그로를 받고 레넥톤은 2열에서 합류, 애쉬·바드는 양쪽 4열 코너.",
      board: [
        { r: 0, c: 3, name: "크산테", role: "tank" },
        { r: 1, c: 1, name: "갈리오", role: "tank" },
        { r: 1, c: 2, name: "레넥톤", role: "carry" },
        { r: 1, c: 4, name: "잭스", role: "tank" },
        { r: 1, c: 5, name: "타릭", role: "tank" },
        { r: 3, c: 0, name: "애쉬", role: "carry" },
        { r: 3, c: 6, name: "바드", role: "sub" }
      ],
      levels: {
        "6": {
          tip: "6렙엔 크산테를 1열 중앙 단독으로 두고 레넥톤을 2열에서 합류시켜 애쉬·바드를 양쪽 4열 코너에 세웁니다.",
          board: [
            { r: 0, c: 3, name: "크산테", role: "tank" },
            { r: 1, c: 1, name: "갈리오", role: "tank" },
            { r: 1, c: 2, name: "레넥톤", role: "carry" },
            { r: 1, c: 4, name: "잭스", role: "tank" },
            { r: 3, c: 0, name: "애쉬", role: "carry" },
            { r: 3, c: 6, name: "바드", role: "sub" }
          ]
        },
        "7": {
          tip: "크산테를 1열 중앙에 단독 배치해 어그로를 받고 레넥톤은 2열에서 합류, 애쉬·바드는 양쪽 4열 코너.",
          board: [
            { r: 0, c: 3, name: "크산테", role: "tank" },
            { r: 1, c: 1, name: "갈리오", role: "tank" },
            { r: 1, c: 2, name: "레넥톤", role: "carry" },
            { r: 1, c: 4, name: "잭스", role: "tank" },
            { r: 1, c: 5, name: "타릭", role: "tank" },
            { r: 3, c: 0, name: "애쉬", role: "carry" },
            { r: 3, c: 6, name: "바드", role: "sub" }
          ]
        },
        "8": {
          tip: "8렙엔 케넨을 2열 왼쪽에 넣어 경호대·True Damage 시너지와 앞라인 CC를 보탭니다.",
          board: [
            { r: 0, c: 3, name: "크산테", role: "tank" },
            { r: 1, c: 0, name: "케넨", role: "tank" },
            { r: 1, c: 1, name: "갈리오", role: "tank" },
            { r: 1, c: 2, name: "레넥톤", role: "carry" },
            { r: 1, c: 4, name: "잭스", role: "tank" },
            { r: 1, c: 5, name: "타릭", role: "tank" },
            { r: 3, c: 0, name: "애쉬", role: "carry" },
            { r: 3, c: 6, name: "바드", role: "sub" }
          ]
        },
        "9": {
          tip: "9렙엔 바이를 1열 오른쪽에 추가해 잭스와 EDM·전쟁기계 시너지를 완성합니다.",
          board: [
            { r: 0, c: 3, name: "크산테", role: "tank" },
            { r: 0, c: 5, name: "바이", role: "tank" },
            { r: 1, c: 0, name: "케넨", role: "tank" },
            { r: 1, c: 1, name: "갈리오", role: "tank" },
            { r: 1, c: 2, name: "레넥톤", role: "carry" },
            { r: 1, c: 4, name: "잭스", role: "tank" },
            { r: 1, c: 5, name: "타릭", role: "tank" },
            { r: 3, c: 0, name: "애쉬", role: "carry" },
            { r: 3, c: 6, name: "바드", role: "sub" }
          ]
        }
      }
    },
    {
      tier: "X", name: "프론트맨 레나타 · 레넥톤 (Frontman)",
      desc: "프론트맨 4 + 비치 팝 3 6렙 리롤. 레넥톤·레나타 글라스크 쌍캐리, 표본은 크지만 평균 4.80등 주의.",
      avg: 4.8, top4: 46, win: 11, games: 345651,
      style: "리롤", defaultLevel: "6",
      source: "PivotTFT 19.2b (전 랭크 34.5만판 · Frontman Renekton Reroll)",
      keys: ["프론트맨", "레나타", "레나타 글라스크", "레넥톤", "신드라", "쓰레쉬", "브라움", "일라오이", "누누", "타릭", "갈리오", "Frontman", "Renata"],
      posTip: "레넥톤·쓰레쉬·브라움·일라오이·누누와 윌럼프가 1열을 받치고, 레나타 글라스크·신드라·타릭은 3~4열 후방.",
      board: [
        { r: 0, c: 3, name: "쓰레쉬", role: "tank" },
        { r: 0, c: 1, name: "레넥톤", role: "tank" },
        { r: 0, c: 5, name: "브라움", role: "tank" },
        { r: 2, c: 2, name: "레나타 글라스크", role: "carry" },
        { r: 2, c: 5, name: "타릭", role: "tank" },
        { r: 3, c: 4, name: "신드라", role: "carry" }
      ],
      levels: {
        "6": {
          tip: "6렙엔 레넥톤·쓰레쉬·브라움·타릭과 레나타·신드라로 프론트맨 4를 챙겨 리롤합니다.",
          board: [
            { r: 0, c: 3, name: "쓰레쉬", role: "tank" },
            { r: 0, c: 1, name: "레넥톤", role: "tank" },
            { r: 0, c: 5, name: "브라움", role: "tank" },
            { r: 2, c: 2, name: "레나타 글라스크", role: "carry" },
            { r: 2, c: 5, name: "타릭", role: "tank" },
            { r: 3, c: 4, name: "신드라", role: "carry" }
          ]
        },
        "7": {
          tip: "7렙엔 일라오이를 2열 왼쪽에 넣어 일류 비트 2를 채웁니다.",
          board: [
            { r: 0, c: 3, name: "쓰레쉬", role: "tank" },
            { r: 0, c: 1, name: "레넥톤", role: "tank" },
            { r: 0, c: 5, name: "브라움", role: "tank" },
            { r: 1, c: 2, name: "일라오이", role: "tank" },
            { r: 2, c: 2, name: "레나타 글라스크", role: "carry" },
            { r: 2, c: 5, name: "타릭", role: "tank" },
            { r: 3, c: 4, name: "신드라", role: "carry" }
          ]
        },
        "8": {
          tip: "8렙엔 누누와 윌럼프를 2열 오른쪽에 추가해 비치 팝 3을 완성합니다.",
          board: [
            { r: 0, c: 3, name: "쓰레쉬", role: "tank" },
            { r: 0, c: 1, name: "레넥톤", role: "tank" },
            { r: 0, c: 5, name: "브라움", role: "tank" },
            { r: 1, c: 2, name: "일라오이", role: "tank" },
            { r: 1, c: 4, name: "누누와 윌럼프", role: "tank" },
            { r: 2, c: 2, name: "레나타 글라스크", role: "carry" },
            { r: 2, c: 5, name: "타릭", role: "tank" },
            { r: 3, c: 4, name: "신드라", role: "carry" }
          ]
        },
        "9": {
          tip: "9렙엔 갈리오를 추가해 프론트맨 5와 앞라인을 보강합니다.",
          board: [
            { r: 0, c: 3, name: "쓰레쉬", role: "tank" },
            { r: 0, c: 1, name: "레넥톤", role: "tank" },
            { r: 0, c: 5, name: "브라움", role: "tank" },
            { r: 1, c: 0, name: "갈리오", role: "tank" },
            { r: 1, c: 2, name: "일라오이", role: "tank" },
            { r: 1, c: 4, name: "누누와 윌럼프", role: "tank" },
            { r: 2, c: 2, name: "레나타 글라스크", role: "carry" },
            { r: 2, c: 5, name: "타릭", role: "tank" },
            { r: 3, c: 4, name: "신드라", role: "carry" }
          ]
        }
      }
    },
    {
      tier: "X", name: "K/DA 아리 · 아칼리 리롤 (K/DA Ahri)",
      desc: "K/DA 7~8 7렙 리롤. 아리·아칼리(K/DA) 캐리지만 평균 5.74등 약세 — 조합 각이 강할 때만.",
      avg: 5.74, top4: 25.6, win: 3.5, play: 0.03, games: 21152,
      style: "리롤", defaultLevel: "7",
      source: "OP.GG 19.2b (플래티넘+ · 12/31)",
      keys: ["K/DA", "KDA", "아리", "아칼리", "카이사", "니코", "릴리아", "그라가스", "이블린", "유미", "Akali", "Ahri"],
      posTip: "그라가스·레오나·릴리아가 1열을 받치고, 아칼리(K/DA)·이블린은 측면 진입. 아리·카이사·니코·유미는 4열.",
      board: [
        { r: 0, c: 1, name: "레오나", role: "tank" },
        { r: 0, c: 3, name: "그라가스", role: "tank" },
        { r: 0, c: 5, name: "릴리아", role: "tank" },
        { r: 2, c: 1, name: "이블린", role: "sub" },
        { r: 2, c: 5, name: "니코", role: "sub" },
        { r: 3, c: 2, name: "아리", role: "carry" },
        { r: 3, c: 4, name: "카이사", role: "carry" }
      ],
      levels: {
        "6": {
          tip: "6렙엔 그라가스·레오나·릴리아와 이블린·니코·아리로 K/DA 4~5를 챙겨 버팁니다.",
          board: [
            { r: 0, c: 1, name: "레오나", role: "tank" },
            { r: 0, c: 3, name: "그라가스", role: "tank" },
            { r: 0, c: 5, name: "릴리아", role: "tank" },
            { r: 2, c: 1, name: "이블린", role: "sub" },
            { r: 2, c: 5, name: "니코", role: "sub" },
            { r: 3, c: 2, name: "아리", role: "carry" }
          ]
        },
        "7": {
          tip: "7렙엔 카이사를 4열 오른쪽에 추가하고 아리·릴리아 3성을 노립니다.",
          board: [
            { r: 0, c: 1, name: "레오나", role: "tank" },
            { r: 0, c: 3, name: "그라가스", role: "tank" },
            { r: 0, c: 5, name: "릴리아", role: "tank" },
            { r: 2, c: 1, name: "이블린", role: "sub" },
            { r: 2, c: 5, name: "니코", role: "sub" },
            { r: 3, c: 2, name: "아리", role: "carry" },
            { r: 3, c: 4, name: "카이사", role: "carry" }
          ]
        },
        "8": {
          tip: "8렙엔 아칼리(K/DA)를 2열 측면에 넣어 K/DA 7 이상을 맞춥니다.",
          board: [
            { r: 0, c: 1, name: "레오나", role: "tank" },
            { r: 0, c: 3, name: "그라가스", role: "tank" },
            { r: 0, c: 5, name: "릴리아", role: "tank" },
            { r: 1, c: 2, name: "아칼리 (K/DA)", role: "sub" },
            { r: 2, c: 1, name: "이블린", role: "sub" },
            { r: 2, c: 5, name: "니코", role: "sub" },
            { r: 3, c: 2, name: "아리", role: "carry" },
            { r: 3, c: 4, name: "카이사", role: "carry" }
          ]
        },
        "9": {
          tip: "9렙엔 유미를 4열 끝에 붙여 아리 캐리 지속력을 보강합니다.",
          board: [
            { r: 0, c: 1, name: "레오나", role: "tank" },
            { r: 0, c: 3, name: "그라가스", role: "tank" },
            { r: 0, c: 5, name: "릴리아", role: "tank" },
            { r: 1, c: 2, name: "아칼리 (K/DA)", role: "sub" },
            { r: 2, c: 1, name: "이블린", role: "sub" },
            { r: 2, c: 5, name: "니코", role: "sub" },
            { r: 3, c: 2, name: "아리", role: "carry" },
            { r: 3, c: 4, name: "카이사", role: "carry" },
            { r: 3, c: 6, name: "유미", role: "sup" }
          ]
        }
      }
    }
  ];
  const META_TIPS = [
    { t: "그레이브즈 배치", d: "1열 오른쪽에 그브+자크 붙이고, 자크 바로 아래 2열은 비워야 적 앞라인이 갈라짐." },
    { t: "그웬 배치", d: "평타 어그로 안 끌림 → 항상 1열 오른쪽 끝! 잭스 상대 시 옆 탱커 빼기." },
    { t: "루시안 전용 증강", d: "쇼진·무대 금지 → 크라켄 필수(앙코르 4발 폭주). 여명 뜨면 여명+쇼진+쇼진." },
    { t: "6전쟁기계 유미", d: "블루 금지(마나 잠김) → 쇼진 + 내셔 + 철퇴/보건." },
    { t: "스미치 해금·템", d: "구인수 금지(공속 고정) → 은빛 여명 최고. 5코 바이 기다리지 말고 루시안·갈리오·크산테·에코로 9시너지 열기." },
    { t: "이즈리얼 함정", d: "구인수 절대 금지(평균 7.48등) → 블루 + 무대 + 철퇴 (여명 뜨면 여명+블루+무대)." }
  ];

  // 고유(1명 전용) 특성 제외 목록 — 스미치 해금 시 카운트 안 되는 것들
  const UNIQUE_TRAITS = new Set([
    "원 몬스터 밴드", "작곡가", "인디", "전설", "프로듀서", "싱어송라이터", "천재",
    "비트의 대가", "레코드 거물", "음반 거물", "라이벌", "슈퍼스타", "솔리스트", "독주",
    "마에스트로", "오케스트라", "히트메이커", "일인 밴드"
  ]);
  // 2명 이상 활성화가 필요한 일반 시너지(브론즈 최소 인원)
  const TRAIT_MIN = {
    "HEARTSTEEL": 1, "R&B": 1, "콜라보": 1,
    "경호대": 2, "매니저": 2, "무법자": 2, "비전 마법사": 2, "스타 제조기": 2,
    "신동": 2, "신속타격대": 2, "안무가": 2, "앙코르": 2, "일류 비트": 2,
    "재주꾼": 2, "재즈": 2, "전쟁기계": 2, "클래식": 2, "프론트맨": 2,
    "학살자": 2, "EDM": 2, "K/DA": 3, "True Damage": 2,
    "Ionic Spark": 3, "락": 3, "비치 팝": 3, "펜타킬": 3, "고풍": 2, "하이퍼팝": 2
  };
  const KNOWN_NON_UNIQUE = new Set(Object.keys(TRAIT_MIN));

  let smeechBoard = [];
  let smeechSearch = "";
  let metaFilter = "ALL";
  let metaSort = "tier"; // tier | avg | top4 | bayes
  let metaQuery = "";
  let openTierIdx = null;
  let metaFavOnly = false;
  let statsChamp = "";
  let statsSynergy = "";
  let metaRecent = [];
  let toastTimer = null;
  const openTierLevels = {};
  const ROLE_LABEL = { tank: "탱커", carry: "메인캐리", sub: "서브딜", sup: "서포터" };

  // ---- Stats Explorer · 베이지안 보정 상수 ----
  // 표본 수(n)는 메타 데이터의 실측 games(판 수)를 사용한다. games가 없으면 10,000판으로 추정 가정.
  // 보정 점수 = (n × 실측 평균등수 + 20,000 × 4.50) ÷ (n + 20,000)  → 소표본은 4.50으로 수축
  const BAYES_PRIOR_MEAN = 4.50;
  const BAYES_PRIOR_GAMES = 20000;
  const BAYES_FALLBACK_GAMES = 10000;
  const TRAIT_ALIASES = {
    "HEARTSTEEL": ["하트스틸", "Heartsteel"],
    "K/DA": ["KDA"],
    "True Damage": ["트루 데미지"],
    "Ionic Spark": ["아이오닉", "Ionic"],
    "비치 팝": ["비치팝", "Beach Pop"],
    "전쟁기계": ["Juggernaut"],
    "경호대": ["Bodyguard"],
    "무법자": ["Renegade"],
    "학살자": ["Slayer"],
    "신동": ["Prodigy"],
    "클래식": ["Classical"],
    "재즈": ["Jazz"],
    "안무가": ["Choreographer"],
    "하이퍼팝": ["Hyperpop"],
    "고풍": ["Gu Feng"],
    "프론트맨": ["Frontman"],
    "신속타격대": ["Swiftstriker"],
    "일류 비트": ["Illbeats"],
    "펜타킬": ["Pentakill"],
    "비전 마법사": ["Arcanist"],
    "재주꾼": ["Trickshot"]
  };

  try {
    const saved = JSON.parse(localStorage.getItem("tft_smeech_board") || "null");
    if (Array.isArray(saved)) smeechBoard = saved.slice(0, 9);
  } catch {}

  function saveSmeech() {
    try { localStorage.setItem("tft_smeech_board", JSON.stringify(smeechBoard)); } catch {}
  }

  // ---- 즐겨찾기 (덱별 개별 키로 저장: tft_meta_fav_<idx> = "1") ----
  const FAV_PREFIX = "tft_meta_fav_";
  function favKey(idx) { return FAV_PREFIX + idx; }
  function isFav(idx) {
    try { return localStorage.getItem(favKey(idx)) === "1"; } catch { return false; }
  }
  function setFav(idx, on) {
    try {
      if (on) localStorage.setItem(favKey(idx), "1");
      else localStorage.removeItem(favKey(idx));
    } catch {}
  }
  function favIndices() {
    const out = [];
    for (let i = 0; i < META_TIERS.length; i++) if (isFav(i)) out.push(i);
    return out;
  }

  // ---- 최근 본 덱 (localStorage tft_meta_recent · 최대 6개) ----
  const RECENT_KEY = "tft_meta_recent";
  function loadRecent() {
    try {
      const a = JSON.parse(localStorage.getItem(RECENT_KEY) || "[]");
      if (Array.isArray(a)) {
        const seen = {};
        return a.filter((n) => Number.isInteger(n) && n >= 0 && n < META_TIERS.length && !seen[n] && (seen[n] = 1))
          .slice(0, 6);
      }
    } catch {}
    return [];
  }
  function saveRecent() {
    try { localStorage.setItem(RECENT_KEY, JSON.stringify(metaRecent)); } catch {}
  }
  function pushRecent(idx) {
    if (!Number.isInteger(idx) || idx < 0 || idx >= META_TIERS.length) return;
    metaRecent = [idx].concat(metaRecent.filter((x) => x !== idx)).slice(0, 6);
    saveRecent();
    renderRecentRow();
  }

  // ---- 베이지안 보정 점수 ----
  function metaBayes(r) {
    const avg = Number(r && r.avg);
    const rawN = Number(r && r.games);
    const hasN = isFinite(rawN) && rawN > 0;
    const n = hasN ? rawN : BAYES_FALLBACK_GAMES;
    if (!isFinite(avg)) {
      return { score: BAYES_PRIOR_MEAN, avg: BAYES_PRIOR_MEAN, n, estimated: true };
    }
    const score = (n * avg + BAYES_PRIOR_GAMES * BAYES_PRIOR_MEAN) / (n + BAYES_PRIOR_GAMES);
    return { score, avg, n, estimated: !hasN };
  }
  function metaBayesScore(r) {
    return metaBayes(r).score;
  }
  function metaBayesHtml(r) {
    const b = metaBayes(r);
    const nTxt = b.estimated ? `표본 추정 ${metaGameLabel(b.n)}` : `실측 ${metaGameLabel(b.n)}`;
    return `<span class="tier-m bayes" title="사전 평균 ${BAYES_PRIOR_MEAN.toFixed(2)} · 사전 강도 ${BAYES_PRIOR_GAMES.toLocaleString()}판 · ${nTxt}">보정 <b>${b.score.toFixed(2)}</b></span>`;
  }

  // ---- Stats Explorer 필터 도우미 ----
  function baseUnitName(name) {
    return String(name || "").replace(/\s*\([^)]*\)\s*$/, "").trim();
  }
  function deckUnits(r) {
    const seen = {};
    const out = [];
    const boards = [r.board].concat(Object.values(r.levels || {}).map((x) => x && x.board));
    boards.forEach((b) => (b || []).forEach((u) => {
      if (!u || !u.name) return;
      const n = baseUnitName(u.name);
      if (n && !seen[n]) { seen[n] = 1; out.push(n); }
    }));
    return out;
  }
  function allDeckChampions() {
    const seen = {};
    const out = [];
    META_TIERS.forEach((r) => deckUnits(r).forEach((n) => {
      if (!seen[n]) { seen[n] = 1; out.push(n); }
    }));
    return out.sort((a, b) => a.localeCompare(b, "ko"));
  }
  function traitAliases(t) {
    return [t].concat(TRAIT_ALIASES[t] || []);
  }
  function deckHasTrait(r, trait) {
    if (!trait) return true;
    const hay = metaHaystack(r);
    return traitAliases(trait).some((a) => a && hay.includes(String(a).toLowerCase()));
  }
  function deckHasChampion(r, champ) {
    if (!champ) return true;
    const c = baseUnitName(champ);
    if (deckUnits(r).some((n) => n === c || n.includes(c) || c.includes(n))) return true;
    return metaHaystack(r).includes(c.toLowerCase());
  }
  function allDeckTraits() {
    const out = [];
    Object.keys(TRAIT_MIN).forEach((t) => {
      if (META_TIERS.some((r) => deckHasTrait(r, t))) out.push(t);
    });
    return out;
  }
  function filterMetaDecks(opts) {
    const o = opts || {};
    const rawQ = String(o.query || "").trim();
    const q = rawQ.toLowerCase();
    const koFromEng = rawQ && /^[a-zA-Z\s]+$/.test(rawQ) ? metaEngToKo(rawQ) : "";
    const isCho = rawQ && /^[ㄱ-ㅎ\s]+$/.test(rawQ);
    const out = [];
    META_TIERS.forEach((r, idx) => {
      if (o.tier && o.tier !== "ALL" && r.tier !== o.tier) return;
      if (o.favOnly && !isFav(idx)) return;
      if (o.champion && !deckHasChampion(r, o.champion)) return;
      if (o.synergy && !deckHasTrait(r, o.synergy)) return;
      if (!metaMatches(r, rawQ, q, koFromEng, isCho)) return;
      out.push({ r, idx, koFromEng });
    });
    return out;
  }

  // ---- 공유용 팀 구성 요약 / 덱 링크 (라이엇 공식 팀 플래너 코드가 아닌 읽기용 텍스트) ----
  function buildTeamSummary(r) {
    const lvl = defaultTierLevel(r);
    const data = tierLevelData(r, lvl);
    const board = data.board || [];
    const parts = [];
    if (typeof r.avg === "number") parts.push(`평균 ${Number(r.avg).toFixed(2)}등`);
    if (typeof r.top4 === "number") parts.push(`순방 ${r.top4}%`);
    if (typeof r.win === "number") parts.push(`승률 ${r.win}%`);
    if (r.games) parts.push(metaGameLabel(r.games));
    if (r.style) parts.push(`${r.style}${lvl ? " " + lvl + "렙" : ""}`);
    const lines = [];
    lines.push(`[TFT 코치 19.2b] ${r.tier === "X" ? "주의" : r.tier} · ${r.name}`);
    if (parts.length) lines.push(parts.join(" · "));
    if (board.length) {
      lines.push(`기물(${lvl ? lvl + "렙" : "최종"}): ` + board.map((u) => `${u.name}(${ROLE_LABEL[u.role] || u.role || ""})`).join(" · "));
    }
    const tip = data.tip || r.posTip || "";
    if (tip) lines.push(`배치 핵심: ${tip}`);
    if (r.posTip && r.posTip !== tip) lines.push(`운영: ${r.posTip}`);
    lines.push("※ 읽기용 구성 요약 — 라이엇 공식 TFT 팀 플래너 코드가 아닙니다.");
    return lines.join("\n");
  }

  function buildDeckLink(r) {
    let base = "";
    try {
      const loc = window.location || {};
      const origin = loc.origin && loc.origin !== "null" ? loc.origin : "";
      if (origin) base = origin + (loc.pathname || "/") + (loc.search || "");
      else if (loc.href) base = String(loc.href).split("#")[0];
    } catch {}
    if (!base) base = "https://tft-coach-kr.vercel.app/";
    return base.replace(/#.*$/, "") + "#deck=" + encodeURIComponent(r.name);
  }

  function showToast(msg, isError) {
    try {
      let el = document.getElementById("tftToast");
      if (!el) {
        el = document.createElement("div");
        el.id = "tftToast";
        el.className = "tft-toast";
        document.body.appendChild(el);
      }
      el.textContent = msg;
      el.className = "tft-toast show" + (isError ? " err" : "");
      if (toastTimer) clearTimeout(toastTimer);
      toastTimer = setTimeout(() => { try { el.className = "tft-toast"; } catch {} }, 2200);
    } catch {}
  }

  // 반환: Promise<"clipboard" | "exec" | ""> — 어떤 방식으로 복사됐는지까지 알려 준다
  function copyTextDetailed(text) {
    const fallback = () => new Promise((resolve) => {
      try {
        const ta = document.createElement("textarea");
        ta.value = text;
        ta.setAttribute("readonly", "readonly");
        if (ta.style) { ta.style.position = "fixed"; ta.style.opacity = "0"; ta.style.left = "-9999px"; }
        document.body.appendChild(ta);
        try { ta.focus(); } catch {}
        try { ta.select(); } catch {}
        try { if (ta.setSelectionRange) ta.setSelectionRange(0, String(text).length); } catch {}
        let ok = false;
        try { ok = document.execCommand("copy"); } catch { ok = false; }
        try { document.body.removeChild(ta); } catch {}
        resolve(ok ? "exec" : "");
      } catch { resolve(""); }
    });
    try {
      const clip = (typeof navigator !== "undefined" && navigator.clipboard) ? navigator.clipboard : null;
      if (clip && typeof clip.writeText === "function") {
        return Promise.resolve(clip.writeText(text)).then(() => "clipboard").catch(() => fallback());
      }
    } catch {}
    return fallback();
  }

  function copyText(text) {
    return copyTextDetailed(text).then((mode) => mode === "clipboard" || mode === "exec");
  }

  function hideShareFallback() {
    try {
      const el = document.getElementById("tierSharePanel");
      if (!el) return;
      try { el.classList.remove("show"); el.style.display = "none"; } catch {}
      if (el.parentNode && el.parentNode.removeChild) el.parentNode.removeChild(el);
      else if (document.body && document.body.removeChild) document.body.removeChild(el);
    } catch {}
  }

  // 미니앱 화면처럼 navigator.clipboard 가 막힌 곳에서는
  // 글자를 직접 고를 수 있는 패널을 띄워 길게 눌러 복사할 수 있게 한다.
  function showShareFallback(text, label) {
    try {
      let panel = document.getElementById("tierSharePanel");
      if (!panel) {
        panel = document.createElement("div");
        panel.id = "tierSharePanel";
        panel.className = "tft-share-panel";
        document.body.appendChild(panel);
      }
      panel.innerHTML = "";
      const head = document.createElement("div");
      head.className = "tft-share-head";
      const title = document.createElement("strong");
      title.textContent = (label || "공유 텍스트") + " · 길게 눌러 전체 선택 → 복사";
      head.appendChild(title);
      const closeBtn = document.createElement("button");
      closeBtn.type = "button";
      closeBtn.className = "chip tft-share-close";
      closeBtn.textContent = "닫기";
      closeBtn.addEventListener("click", hideShareFallback);
      head.appendChild(closeBtn);
      panel.appendChild(head);
      const area = document.createElement("textarea");
      area.className = "tft-share-text";
      area.setAttribute("readonly", "readonly");
      area.rows = Math.min(12, Math.max(4, String(text).split("\n").length + 1));
      area.value = String(text);
      panel.appendChild(area);
      const note = document.createElement("div");
      note.className = "tft-share-note";
      note.textContent = "이 화면에서는 자동 복사가 막혀 있어요. 위 글자를 길게 눌러 전체 선택한 뒤 복사해 주세요.";
      panel.appendChild(note);
      try { area.focus(); area.select(); } catch {}
      panel.style.display = "block";
      panel.classList.add("show");
    } catch {}
  }

  function copyDeckSummary(idx) {
    const r = META_TIERS[idx];
    if (!r) return Promise.resolve(false);
    const text = buildTeamSummary(r);
    return copyTextDetailed(text).then((mode) => {
      if (mode === "clipboard") {
        hideShareFallback();
        showToast("팀 구성 요약을 복사했어요 · 읽기용 텍스트(공식 코드 아님)", false);
        return true;
      }
      // 미니앱 화면처럼 클립보드가 막힌 곳: 고를 수 있는 글자를 항상 함께 띄운다
      showShareFallback(text, "팀 구성 요약");
      if (mode === "exec") {
        showToast("복사했어요 · 안 되면 아래 글자를 길게 눌러 복사하세요", false);
        return true;
      }
      showToast("자동 복사가 안 돼요 — 아래 글자를 길게 눌러 복사해 주세요", true);
      return false;
    });
  }

  function copyDeckLink(idx) {
    const r = META_TIERS[idx];
    if (!r) return Promise.resolve(false);
    const link = buildDeckLink(r);
    return copyTextDetailed(link).then((mode) => {
      if (mode === "clipboard") {
        hideShareFallback();
        showToast("덱 바로가기 해시 링크를 복사했어요", false);
        return true;
      }
      showShareFallback(link, "덱 해시 링크");
      if (mode === "exec") {
        showToast("링크를 복사했어요 · 안 되면 아래 글자를 길게 눌러 복사하세요", false);
        return true;
      }
      showToast("자동 복사가 안 돼요 — 아래 링크를 길게 눌러 복사해 주세요", true);
      return false;
    });
  }

  metaRecent = loadRecent();


  function getChamps() {
    return (window.initialData && window.initialData.champion_guide) || [];
  }

  function parseTraits(str) {
    if (!str) return [];
    return str.split(/[·,/]/).map((s) => s.trim()).filter(Boolean);
  }

  function calcTraits(names) {
    const map = {};
    const champByName = Object.fromEntries(getChamps().map((c) => [c.name, c]));
    names.forEach((n) => {
      const c = champByName[n];
      if (!c) return;
      parseTraits(c.traits).forEach((t) => {
        if (!KNOWN_NON_UNIQUE.has(t) || UNIQUE_TRAITS.has(t)) return;
        map[t] = (map[t] || 0) + 1;
      });
    });
    const active = [];
    const almost = [];
    Object.entries(map).forEach(([t, cnt]) => {
      const need = TRAIT_MIN[t] || 2;
      if (cnt >= need) active.push({ t, cnt, need });
      else almost.push({ t, cnt, need });
    });
    return { active, almost, map };
  }

  function tierLevelKeys(r) {
    const lv = (r && r.levels && typeof r.levels === "object") ? r.levels : {};
    return Object.keys(lv)
      .filter((k) => lv[k] && Array.isArray(lv[k].board) && lv[k].board.length)
      .sort((a, b) => Number(a) - Number(b));
  }

  function defaultTierLevel(r) {
    const keys = tierLevelKeys(r);
    if (!keys.length) return null;
    if (r && r.defaultLevel && keys.includes(String(r.defaultLevel))) return String(r.defaultLevel);
    const n = String((r.board || []).length);
    return keys.includes(n) ? n : keys[keys.length - 1];
  }

  // ---- 메타 검색 유틸 (두벌식 영타→한글 · 초성) ----
  const META_CHO = ["ㄱ","ㄲ","ㄴ","ㄷ","ㄸ","ㄹ","ㅁ","ㅂ","ㅃ","ㅅ","ㅆ","ㅇ","ㅈ","ㅉ","ㅊ","ㅋ","ㅌ","ㅍ","ㅎ"];
  const META_JUNG = ["ㅏ","ㅐ","ㅑ","ㅒ","ㅓ","ㅔ","ㅕ","ㅖ","ㅗ","ㅘ","ㅙ","ㅚ","ㅛ","ㅜ","ㅝ","ㅞ","ㅟ","ㅠ","ㅡ","ㅢ","ㅣ"];
  const META_JONG = ["","ㄱ","ㄲ","ㄳ","ㄴ","ㄵ","ㄶ","ㄷ","ㄹ","ㄺ","ㄻ","ㄼ","ㄽ","ㄾ","ㄿ","ㅀ","ㅁ","ㅂ","ㅄ","ㅅ","ㅆ","ㅇ","ㅈ","ㅊ","ㅋ","ㅌ","ㅍ","ㅎ"];
  const META_ENG_MAP = {
    q:"ㅂ",Q:"ㅃ",w:"ㅈ",W:"ㅉ",e:"ㄷ",E:"ㄸ",r:"ㄱ",R:"ㄲ",t:"ㅅ",T:"ㅆ",
    y:"ㅛ",u:"ㅕ",i:"ㅑ",o:"ㅐ",O:"ㅒ",p:"ㅔ",P:"ㅖ",
    a:"ㅁ",s:"ㄴ",d:"ㅇ",f:"ㄹ",g:"ㅎ",h:"ㅗ",j:"ㅓ",k:"ㅏ",l:"ㅣ",
    z:"ㅋ",x:"ㅌ",c:"ㅊ",v:"ㅍ",b:"ㅠ",n:"ㅜ",m:"ㅡ"
  };
  const META_COMP_JUNG = {"ㅗㅏ":"ㅘ","ㅗㅐ":"ㅙ","ㅗㅣ":"ㅚ","ㅜㅓ":"ㅝ","ㅜㅔ":"ㅞ","ㅜㅣ":"ㅟ","ㅡㅣ":"ㅢ"};
  const META_COMP_JONG = {"ㄱㅅ":"ㄳ","ㄴㅈ":"ㄵ","ㄴㅎ":"ㄶ","ㄹㄱ":"ㄺ","ㄹㅁ":"ㄻ","ㄹㅂ":"ㄼ","ㄹㅅ":"ㄽ","ㄹㅌ":"ㄾ","ㄹㅍ":"ㄿ","ㄹㅎ":"ㅀ","ㅂㅅ":"ㅄ"};

  function metaEngToKo(raw) {
    if (!/[a-zA-Z]/.test(raw)) return "";
    const isV = (c) => META_JUNG.includes(c);
    const isC = (c) => META_CHO.includes(c) || META_JONG.includes(c);
    const arr = [];
    for (const ch of raw) arr.push(META_ENG_MAP[ch] || ch);
    let out = "", i = 0;
    while (i < arr.length) {
      const c = arr[i];
      if (!isC(c) || !isV(arr[i + 1])) { out += c; i++; continue; }
      const choIdx = META_CHO.indexOf(c);
      if (choIdx < 0) { out += c; i++; continue; }
      let v = arr[i + 1]; i += 2;
      if (i < arr.length && isV(arr[i]) && META_COMP_JUNG[v + arr[i]]) { v = META_COMP_JUNG[v + arr[i]]; i++; }
      const jungIdx = META_JUNG.indexOf(v);
      let jongIdx = 0;
      if (i < arr.length && isC(arr[i])) {
        const nextIsV = i + 1 < arr.length && isV(arr[i + 1]);
        if (!nextIsV) {
          let j = arr[i];
          if (i + 1 < arr.length && isC(arr[i + 1]) && !(i + 2 < arr.length && isV(arr[i + 2])) && META_COMP_JONG[j + arr[i + 1]]) {
            const cand = META_COMP_JONG[j + arr[i + 1]];
            if (META_JONG.includes(cand)) { j = cand; i += 2; } else { i++; }
          } else { i++; }
          const idx = META_JONG.indexOf(j);
          if (idx > 0) jongIdx = idx;
        }
      }
      out += String.fromCharCode(0xAC00 + choIdx * 588 + jungIdx * 28 + jongIdx);
    }
    return out;
  }

  function metaChoseong(str) {
    let out = "";
    for (const ch of str) {
      const code = ch.charCodeAt(0) - 0xAC00;
      if (code >= 0 && code < 11172) out += META_CHO[Math.floor(code / 588)];
      else out += ch;
    }
    return out;
  }

  function metaEsc(s) {
    return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  const META_TIER_ORDER = { OP: 0, S: 1, A: 2, B: 3, X: 4 };
  const META_TIER_CLS = { OP: "S", S: "A", A: "B", B: "C", X: "C" };

  function metaHaystack(r) {
    const parts = [r.name || "", r.desc || "", r.style || "", r.tier || "", r.source || ""];
    if (Array.isArray(r.keys)) parts.push(r.keys.join(" "));
    const seen = {};
    const boards = [r.board].concat(Object.values(r.levels || {}).map((x) => x && x.board));
    boards.forEach((b) => (b || []).forEach((u) => {
      if (u && u.name && !seen[u.name]) { seen[u.name] = 1; parts.push(u.name); }
    }));
    return parts.join(" ").toLowerCase();
  }

  function metaMatches(r, rawQ, q, koFromEng, isCho) {
    if (!rawQ) return true;
    const hay = metaHaystack(r);
    const compact = hay.replace(/\s+/g, "");
    const qc = rawQ.toLowerCase().replace(/\s+/g, "");
    if (hay.includes(q) || (qc && compact.includes(qc))) return true;
    if (koFromEng) {
      const k = koFromEng.toLowerCase();
      if (hay.includes(k) || compact.includes(k.replace(/\s+/g, ""))) return true;
    }
    if (isCho) {
      const src = `${r.name || ""} ${(r.keys || []).join(" ")} ${r.desc || ""}`;
      if (metaChoseong(src).replace(/\s+/g, "").includes(rawQ.replace(/\s+/g, ""))) return true;
    }
    return false;
  }

  function metaRelScore(r, rawQ, q, koFromEng, isCho) {
    if (!rawQ) return 0;
    const nameCore = String(r.name || "").toLowerCase();
    const keysCore = (r.keys || []).join(" ").toLowerCase();
    const tests = [q];
    if (koFromEng) tests.push(koFromEng.toLowerCase());
    const hit = (src, t) => {
      if (!t) return false;
      const tc = t.replace(/\s+/g, "");
      const sc = src.replace(/\s+/g, "");
      return src.includes(t) || (tc && sc.includes(tc));
    };
    if (tests.some((t) => hit(nameCore, t))) return 0;
    if (isCho && metaChoseong(String(r.name || "")).replace(/\s+/g, "").includes(rawQ.replace(/\s+/g, ""))) return 0;
    if (tests.some((t) => hit(keysCore, t))) return 1;
    if (isCho && metaChoseong(keysCore).replace(/\s+/g, "").includes(rawQ.replace(/\s+/g, ""))) return 1;
    const metaHay = `${r.name || ""} ${r.desc || ""} ${r.style || ""} ${r.source || ""}`.toLowerCase();
    if (tests.some((t) => hit(metaHay, t))) return 2;
    return 3;
  }

  function metaGameLabel(n) {
    const v = Number(n) || 0;
    if (v >= 10000) return (v / 10000).toFixed(1) + "만판";
    if (v >= 1000) return Math.round(v / 1000) + "천판";
    return v + "판";
  }

  function metaMetricsHtml(r) {
    const parts = [];
    if (typeof r.avg === "number") parts.push(`<span class="tier-m avg"><b>${Number(r.avg).toFixed(2)}</b>등</span>`);
    if (typeof r.top4 === "number") parts.push(`<span class="tier-m top4">순방 <b>${r.top4}%</b></span>`);
    if (typeof r.win === "number") parts.push(`<span class="tier-m win">승률 <b>${r.win}%</b></span>`);
    if (r.style) {
      const lv = r.defaultLevel ? `·${r.defaultLevel}렙` : "";
      parts.push(`<span class="tier-style">${metaEsc(r.style)}${lv}</span>`);
    }
    if (metaSort === "bayes") parts.push(metaBayesHtml(r));
    let tail = "";
    if (r.play !== undefined && r.play !== null) tail += `픽률 ${r.play}/8`;
    if (r.games) tail += (tail ? " · " : "") + metaGameLabel(r.games);
    if (tail) parts.push(`<span class="tier-m play">${tail}</span>`);
    return `<div class="tier-metrics">${parts.join("")}</div>`;
  }

  function tierLevelData(r, levelKey) {
    const lv = r && r.levels ? r.levels[levelKey] : null;
    if (lv && Array.isArray(lv.board) && lv.board.length) {
      return { board: lv.board, tip: lv.tip || r.posTip || "" };
    }
    return { board: Array.isArray(r.board) ? r.board : [], tip: r.posTip || "" };
  }

  function tierLevelBodyHtml(r, idx, levelKey) {
    const { board, tip } = tierLevelData(r, levelKey);
    if (!board.length) return "";
    const unitAt = {};
    board.forEach((u) => { unitAt[u.r + "," + u.c] = u; });
    const emptyAt = {};
    (r.empty || []).forEach(([er, ec]) => { emptyAt[er + "," + ec] = true; });
    let rowsHtml = "";
    for (let row = 0; row < 4; row++) {
      let cells = "";
      for (let col = 0; col < 7; col++) {
        const key = row + "," + col;
        const u = unitAt[key];
        if (u) {
          cells += `<div class="tb-cell tb-${u.role}" title="${u.name} · ${ROLE_LABEL[u.role] || ""}"><span>${u.name}</span></div>`;
        } else if (emptyAt[key]) {
          cells += `<div class="tb-cell tb-empty" title="비움"><span>비움</span></div>`;
        } else {
          cells += `<div class="tb-cell tb-none" aria-hidden="true"></div>`;
        }
      }
      rowsHtml += `<div class="tb-row${row % 2 === 1 ? " tb-row-odd" : ""}">${cells}</div>`;
    }
    const lvlLabel = levelKey ? `${levelKey}렙` : "최종";
    return `<div class="tier-board-head"><span>4×7 배치도 · ${lvlLabel} (${board.length}기물)</span><span class="tier-board-sub">위가 1열 · 상대 진영</span></div>
      <div class="tier-board" role="img" aria-label="${r.name} ${lvlLabel} 배치도">${rowsHtml}</div>
      <div class="tier-legend">
        <span><i class="tb-dot tb-tank"></i>탱커</span>
        <span><i class="tb-dot tb-carry"></i>메인캐리</span>
        <span><i class="tb-dot tb-sub"></i>서브딜</span>
        <span><i class="tb-dot tb-sup"></i>서포터</span>
      </div>
      ${tip ? `<div class="tier-postip"><b>배치 핵심</b> · ${tip}</div>` : ""}`;
  }

  function tierBoardHtml(r, idx) {
    const keys = tierLevelKeys(r);
    const levelKey = (openTierLevels[idx] && keys.includes(openTierLevels[idx]))
      ? openTierLevels[idx] : defaultTierLevel(r);
    if (!keys.length && !(Array.isArray(r.board) && r.board.length)) return "";
    const chips = keys.length
      ? `<div class="tier-lvl-row" role="tablist" aria-label="${r.name} 레벨별 배치도">${keys.map((k) => `<button class="tier-lvl-chip${k === levelKey ? " active" : ""}" type="button" role="tab" aria-selected="${k === levelKey ? "true" : "false"}" data-lvl="${k}" title="${k}렙 배치도 보기">${k}렙</button>`).join("")}</div>`
      : "";
    return `<div class="tier-board-wrap" id="tierBoard-${idx}">
      <div class="tier-board-inner">
        <div class="tier-board-body">
          ${chips}
          <div class="tier-level-body" id="tierLevelBody-${idx}">${tierLevelBodyHtml(r, idx, levelKey)}</div>
        </div>
      </div>
    </div>`;
  }

  function renderMeta() {
    const listEl = document.getElementById("metaTierCards");
    const tipEl = document.getElementById("metaTipsList");
    if (!listEl || !tipEl) return;

    const rawQ = metaQuery.trim();
    const q = rawQ.toLowerCase();
    const koFromEng = rawQ && /^[a-zA-Z\s]+$/.test(rawQ) ? metaEngToKo(rawQ) : "";
    const isCho = rawQ && /^[ㄱ-ㅎ\s]+$/.test(rawQ);
    const hintEl = document.getElementById("metaSearchHint");
    if (hintEl) {
      if (koFromEng) { hintEl.style.display = "block"; hintEl.textContent = `영타 자동 변환: "${koFromEng}"로 검색 중`; }
      else { hintEl.style.display = "none"; hintEl.textContent = ""; }
    }

    const items = filterMetaDecks({
      tier: metaFilter,
      query: metaQuery,
      favOnly: metaFavOnly,
      champion: statsChamp,
      synergy: statsSynergy,
    });
    const rel = {};
    items.forEach(({ r, idx }) => { rel[idx] = metaRelScore(r, rawQ, q, koFromEng, isCho); });
    const tierCmp = (a, b) => ((META_TIER_ORDER[a.tier] ?? 9) - (META_TIER_ORDER[b.tier] ?? 9)) || (a.avg - b.avg);
    let cmp;
    if (metaSort === "avg") cmp = (a, b) => (a.avg - b.avg) || tierCmp(a, b);
    else if (metaSort === "top4") cmp = (a, b) => (b.top4 - a.top4) || (a.avg - b.avg);
    else if (metaSort === "bayes") cmp = (a, b) => (metaBayesScore(a) - metaBayesScore(b)) || (a.avg - b.avg);
    else cmp = tierCmp;
    items.sort((A, B) => {
      const ra = rel[A.idx], rb = rel[B.idx];
      if (ra !== rb) return ra - rb;
      return cmp(A.r, B.r);
    });

    const countHtml = `<div class="meta-count" id="metaCount">${items.length}덱 표시 <span>· 전체 ${META_TIERS.length}덱</span>${metaFavOnly ? " · ★ 즐겨찾기만" : ""}${koFromEng ? ` · 영타→한글 "${metaEsc(koFromEng)}"` : ""}</div>`;
    const cardsHtml = items.map(({ r, idx }) => {
      const cls = META_TIER_CLS[r.tier] || "C";
      const open = openTierIdx === idx;
      const fav = isFav(idx);
      return `<div class="tier-card${open ? " open" : ""}" data-tier-idx="${idx}" id="deck-${idx}">
        <div class="tier-main">
          <button class="slam-trow tier-toggle" type="button" aria-expanded="${open ? "true" : "false"}" aria-controls="tierBoard-${idx}">
            <div style="min-width:0;flex:1">
              <div class="slam-tname">${r.name}<span class="tier-cue">배치도 ${open ? "▲" : "▼"}</span></div>
              <div class="slam-tdesc">${r.desc}</div>
              ${metaMetricsHtml(r)}
            </div>
            <span class="slam-badge ${cls}">${r.tier === "X" ? "주의" : r.tier}</span>
          </button>
          <button class="tier-star${fav ? " on" : ""}" type="button" data-fav-idx="${idx}" aria-pressed="${fav ? "true" : "false"}" aria-label="${metaEsc(r.name)} 즐겨찾기" title="${fav ? "즐겨찾기 해제" : "즐겨찾기"}">${fav ? "★" : "☆"}</button>
        </div>
        <div class="tier-actions">
          <button class="chip tier-act" type="button" data-share-idx="${idx}">📋 팀 구성 요약 복사</button>
          <button class="chip tier-act" type="button" data-link-idx="${idx}">🔗 덱 해시 링크 복사</button>
          <span class="tier-act-note">Riot 공식 팀 코드 아님 · 읽기용 요약 텍스트</span>
        </div>
        ${tierBoardHtml(r, idx)}
      </div>`;
    }).join("");
    listEl.innerHTML = countHtml + (cardsHtml || `<div class="empty" style="padding:14px">조건에 맞는 덱이 없어요. 다른 챔피언·시너지로 검색하거나 필터를 풀어 보세요.</div>`);

    listEl.querySelectorAll(".tier-toggle").forEach((btn) => {
      btn.addEventListener("click", () => {
        const card = btn.closest(".tier-card");
        if (!card) return;
        const idx = Number(card.dataset.tierIdx);
        const willOpen = openTierIdx !== idx;
        listEl.querySelectorAll(".tier-card").forEach((c) => {
          const on = willOpen && Number(c.dataset.tierIdx) === idx;
          c.classList.toggle("open", on);
          const t = c.querySelector(".tier-toggle");
          if (t) t.setAttribute("aria-expanded", on ? "true" : "false");
          const cue = c.querySelector(".tier-cue");
          if (cue) cue.textContent = on ? "배치도 ▲" : "배치도 ▼";
        });
        openTierIdx = willOpen ? idx : null;
        if (willOpen) pushRecent(idx);
      });
    });

    // ★ 즐겨찾기 토글 (per-deck localStorage 키)
    listEl.querySelectorAll(".tier-star").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        e.preventDefault();
        toggleFav(Number(btn.dataset.favIdx), btn);
      });
    });

    // 공유용 요약/링크 복사
    listEl.querySelectorAll("[data-share-idx]").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        copyDeckSummary(Number(btn.dataset.shareIdx));
      });
    });
    listEl.querySelectorAll("[data-link-idx]").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        copyDeckLink(Number(btn.dataset.linkIdx));
      });
    });

    // 레벨 칩(6렙/7렙/8렙/9렙) — 카드 토글과 분리해 배치도만 즉시 전환
    listEl.querySelectorAll(".tier-lvl-chip").forEach((chip) => {
      chip.addEventListener("click", (e) => {
        e.stopPropagation();
        e.preventDefault();
        const card = chip.closest(".tier-card");
        if (!card) return;
        const idx = Number(card.dataset.tierIdx);
        const r = META_TIERS[idx];
        const lvl = chip.dataset.lvl;
        if (!r || !tierLevelKeys(r).includes(lvl)) return;
        openTierLevels[idx] = lvl;
        card.querySelectorAll(".tier-lvl-chip").forEach((c) => {
          const on = c.dataset.lvl === lvl;
          c.classList.toggle("active", on);
          c.setAttribute("aria-selected", on ? "true" : "false");
        });
        const body = card.querySelector(".tier-level-body");
        if (body) body.innerHTML = tierLevelBodyHtml(r, idx, lvl);
      });
    });

    populateExplorerOptions();
    syncQuickUI();
    renderRecentRow();
    updateExplorerInfo(items.length);

    tipEl.innerHTML = META_TIPS.map((x) => `
      <div class="slam-seq"><b>${x.t}</b> · ${x.d}</div>
    `).join("");
  }

  // ---- 즐겨찾기 토글 ----
  function toggleFav(idx, btn) {
    if (!META_TIERS[idx]) return;
    const on = !isFav(idx);
    setFav(idx, on);
    if (btn) {
      btn.classList.toggle("on", on);
      btn.textContent = on ? "★" : "☆";
      btn.setAttribute("aria-pressed", on ? "true" : "false");
      btn.setAttribute("title", on ? "즐겨찾기 해제" : "즐겨찾기");
    }
    showToast(on ? "즐겨찾기에 추가했어요" : "즐겨찾기에서 뺐어요", false);
    if (metaFavOnly) {
      renderMeta();
    } else {
      const n = filterMetaDecks({ tier: metaFilter, query: metaQuery, favOnly: metaFavOnly, champion: statsChamp, synergy: statsSynergy }).length;
      updateExplorerInfo(n);
    }
  }

  // ---- Stats Explorer UI 도우미 ----
  function setTierFilter(val) {
    metaFilter = val || "ALL";
    document.querySelectorAll("#metaFilterBar .chip").forEach((x) => {
      x.classList.toggle("active", (x.dataset.val || "ALL") === metaFilter);
    });
    const sel = document.getElementById("statsTier");
    if (sel) sel.value = metaFilter;
  }

  function syncQuickUI() {
    const favBtn = document.getElementById("metaFavOnlyBtn");
    if (favBtn) {
      favBtn.classList.toggle("active", !!metaFavOnly);
      favBtn.setAttribute("aria-pressed", metaFavOnly ? "true" : "false");
    }
    const cb = document.getElementById("statsChamp");
    if (cb) cb.value = statsChamp || "";
    const sb = document.getElementById("statsSynergy");
    if (sb) sb.value = statsSynergy || "";
    const st = document.getElementById("statsTier");
    if (st) st.value = metaFilter || "ALL";
  }

  function populateExplorerOptions() {
    const champSel = document.getElementById("statsChamp");
    if (champSel && !champSel.dataset.populated) {
      champSel.innerHTML = `<option value="">전체 챔피언</option>` +
        allDeckChampions().map((n) => `<option value="${metaEsc(n)}">${metaEsc(n)}</option>`).join("");
      champSel.dataset.populated = "1";
    }
    const synSel = document.getElementById("statsSynergy");
    if (synSel && !synSel.dataset.populated) {
      synSel.innerHTML = `<option value="">전체 시너지</option>` +
        allDeckTraits().map((n) => `<option value="${metaEsc(n)}">${metaEsc(n)}</option>`).join("");
      synSel.dataset.populated = "1";
    }
  }

  function updateExplorerInfo(shown) {
    const el = document.getElementById("statsExplorerInfo");
    if (!el) return;
    const active = [];
    if (metaFilter !== "ALL") active.push(`티어 ${metaFilter === "X" ? "주의" : metaFilter}`);
    if (statsChamp) active.push(`챔피언 ${statsChamp}`);
    if (statsSynergy) active.push(`시너지 ${statsSynergy}`);
    if (metaFavOnly) active.push("즐겨찾기만");
    if (metaQuery.trim()) active.push(`검색 "${metaQuery.trim()}"`);
    const sortTxt = metaSort === "bayes" ? "베이즈 보정순" : (metaSort === "avg" ? "평균등수순" : (metaSort === "top4" ? "순방률순" : "티어순"));
    el.textContent = `${shown}덱 표시 · 정렬 ${sortTxt}` + (active.length ? ` · 필터: ${active.join(" / ")}` : " · 필터 없음");
  }

  function renderRecentRow() {
    const el = document.getElementById("metaRecentRow");
    if (!el) return;
    if (!metaRecent.length) {
      el.innerHTML = `<span class="meta-recent-empty">최근 본 덱 없음 — 카드를 눌러 배치도를 열면 여기에 쌓여요.</span>`;
      return;
    }
    el.innerHTML = `<span class="meta-recent-lbl">최근 본 덱</span>` + metaRecent.map((idx) => {
      const r = META_TIERS[idx];
      if (!r) return "";
      const short = String(r.name).replace(/\s*\(.*\)\s*$/, "");
      return `<button type="button" class="chip meta-recent-chip" data-recent-idx="${idx}">${metaEsc(short)}</button>`;
    }).join("");
    el.querySelectorAll("[data-recent-idx]").forEach((b) => {
      b.addEventListener("click", () => openDeck(Number(b.dataset.recentIdx)));
    });
  }

  function resetMetaFilters() {
    metaFilter = "ALL";
    statsChamp = "";
    statsSynergy = "";
    metaFavOnly = false;
    metaQuery = "";
    const inp = document.getElementById("metaSearch");
    if (inp) inp.value = "";
    setTierFilter("ALL");
    syncQuickUI();
  }

  function openDeck(idx) {
    const r = META_TIERS[idx];
    if (!r) return;
    const visible = filterMetaDecks({
      tier: metaFilter, query: metaQuery, favOnly: metaFavOnly,
      champion: statsChamp, synergy: statsSynergy,
    }).some((x) => x.idx === idx);
    if (!visible) resetMetaFilters();
    openTierIdx = idx;
    renderMeta();
    pushRecent(idx);
    try {
      const card = document.querySelector(`.tier-card[data-tier-idx="${idx}"]`);
      if (card && card.scrollIntoView) card.scrollIntoView({ block: "nearest", behavior: "smooth" });
    } catch {}
  }

  function applyHashDeck() {
    try {
      const h = String((window.location && window.location.hash) || "");
      const m = h.match(/deck=([^&]+)/);
      if (!m) return false;
      const name = decodeURIComponent(m[1]);
      const idx = META_TIERS.findIndex((r) => r.name === name);
      if (idx < 0) return false;
      resetMetaFilters();
      openTierIdx = idx;
      renderMeta();
      pushRecent(idx);
      return true;
    } catch { return false; }
  }

  function renderSmeech() {
    const boardEl = document.getElementById("smeechBoard");
    const statEl = document.getElementById("smeechStatus");
    const recEl = document.getElementById("smeechRecs");
    const pickEl = document.getElementById("smeechPicker");
    if (!boardEl || !statEl || !recEl || !pickEl) return;

    const allChamps = getChamps();
    const champByName = Object.fromEntries(allChamps.map((c) => [c.name, c]));

    // Board slots
    boardEl.innerHTML = smeechBoard.length
      ? smeechBoard.map((n) => {
          const c = champByName[n];
          const cost = c ? c.cost : "";
          return `<button class="chip active" data-sm-rm="${n}" type="button" style="min-height:36px">${cost ? cost + "코 " : ""}${n} ×</button>`;
        }).join("")
      : `<div class="empty" style="width:100%;padding:10px">아래에서 내 보드 기물을 톡톡 눌러 추가해 주세요. (최대 9명)</div>`;
    boardEl.querySelectorAll("[data-sm-rm]").forEach((b) => {
      b.addEventListener("click", () => {
        smeechBoard = smeechBoard.filter((x) => x !== b.dataset.smRm);
        saveSmeech();
        renderSmeech();
      });
    });

    // Active trait status
    const { active, almost } = calcTraits(smeechBoard);
    const done = active.length >= 9;
    statEl.innerHTML = `
      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px">
        <span style="font-size:18px;font-weight:800">활성 시너지 <span style="color:${done ? "var(--good)" : "var(--text)"}">${active.length} / 9</span></span>
        <span class="slam-badge ${done ? "S" : "B"}">${done ? "해금 가능!" : `${9 - active.length}개 더 필요`}</span>
      </div>
      <div style="display:flex;flex-wrap:wrap;gap:5px;margin-bottom:6px">
        ${active.map((a) => `<span class="mini-tag" style="background:var(--good-bg);color:var(--good);font-weight:700">${a.t} ${a.cnt}</span>`).join("")}
        ${almost.map((a) => `<span class="mini-tag">${a.t} ${a.cnt}/${a.need}</span>`).join("")}
      </div>`;

    // Realtime cheapest recommendations (no 5-cost trap!)
    const curSet = new Set(smeechBoard);
    const recs = allChamps
      .filter((c) => !curSet.has(c.name) && (!c.note || !c.note.includes("해금")) && c.cost <= 5)
      .map((c) => {
        const res = calcTraits([...smeechBoard, c.name]);
        const gain = res.active.length - active.length;
        const almostGain = res.almost.filter((a) => a.cnt === a.need - 1).length - almost.filter((a) => a.cnt === a.need - 1).length;
        return { c, gain, almostGain };
      })
      .filter((x) => x.gain > 0 || x.almostGain > 0)
      .sort((a, b) => {
        if (b.gain !== a.gain) return b.gain - a.gain;
        if (a.c.cost !== b.c.cost) return a.c.cost - b.c.cost; // 싼 기물 우선!
        return b.almostGain - a.almostGain;
      })
      .slice(0, 8);

    recEl.innerHTML = recs.length
      ? recs.map((r) => `
          <button class="slam-trow" data-sm-add="${r.c.name}" type="button" style="width:100%;border:0;text-align:left;cursor:pointer;font:inherit;color:inherit">
            <div style="min-width:0">
              <div class="slam-tname">${r.c.cost}코 ${r.c.name} <span style="font-size:12px;color:var(--quiet);font-weight:500">${r.c.traits}</span></div>
              <div class="slam-tdesc">${r.gain > 0 ? `추가 즉시 시너지 +${r.gain}개 활성` : "다음 기물과 연결 준비 (+1 진행)"}</div>
            </div>
            <span class="slam-badge ${r.gain >= 2 ? "S" : (r.gain === 1 ? "A" : "B")}">${r.gain > 0 ? `+${r.gain}` : "연결"}</span>
          </button>
        `).join("")
      : `<div class="empty" style="padding:10px">기물을 추가하면 제일 싼 연결 기물을 자동 추천해 드려요.</div>`;
    recEl.querySelectorAll("[data-sm-add]").forEach((b) => {
      b.addEventListener("click", () => {
        if (smeechBoard.length >= 9) return;
        smeechBoard.push(b.dataset.smAdd);
        saveSmeech();
        renderSmeech();
      });
    });

    // Picker grid
    const q = smeechSearch.trim().toLowerCase();
    const filtered = allChamps
      .filter((c) => c.cost <= 5 && (!c.note || !c.note.includes("해금")))
      .filter((c) => !q || `${c.name} ${c.traits}`.toLowerCase().includes(q))
      .sort((a, b) => a.cost - b.cost || a.name.localeCompare(b.name, "ko"));

    pickEl.innerHTML = filtered.slice(0, 48).map((c) => {
      const on = curSet.has(c.name);
      return `<button class="chip ${on ? "active" : ""}" data-sm-tog="${c.name}" type="button" style="min-height:36px;padding:0 10px;font-size:12.5px">${c.cost}·${c.name}</button>`;
    }).join("");
    pickEl.querySelectorAll("[data-sm-tog]").forEach((b) => {
      b.addEventListener("click", () => {
        const n = b.dataset.smTog;
        if (smeechBoard.includes(n)) smeechBoard = smeechBoard.filter((x) => x !== n);
        else if (smeechBoard.length < 9) smeechBoard.push(n);
        saveSmeech();
        renderSmeech();
      });
    });
  }

  function init() {
    document.querySelectorAll("#metaFilterBar .chip").forEach((ch) => {
      ch.addEventListener("click", () => {
        setTierFilter(ch.dataset.val || "ALL");
        renderMeta();
      });
    });
    document.querySelectorAll("#metaSortBar .chip").forEach((ch) => {
      ch.addEventListener("click", () => {
        document.querySelectorAll("#metaSortBar .chip").forEach((x) => x.classList.remove("active"));
        ch.classList.add("active");
        metaSort = ch.dataset.sort || "tier";
        renderMeta();
      });
    });
    const metaSearch = document.getElementById("metaSearch");
    if (metaSearch) {
      metaSearch.addEventListener("input", () => {
        metaQuery = metaSearch.value;
        renderMeta();
      });
    }
    // ---- Stats Explorer 컨트롤 ----
    const statsChampEl = document.getElementById("statsChamp");
    if (statsChampEl) {
      statsChampEl.addEventListener("change", () => {
        statsChamp = statsChampEl.value || "";
        renderMeta();
      });
    }
    const statsSynergyEl = document.getElementById("statsSynergy");
    if (statsSynergyEl) {
      statsSynergyEl.addEventListener("change", () => {
        statsSynergy = statsSynergyEl.value || "";
        renderMeta();
      });
    }
    const statsTierEl = document.getElementById("statsTier");
    if (statsTierEl) {
      statsTierEl.addEventListener("change", () => {
        setTierFilter(statsTierEl.value || "ALL");
        renderMeta();
      });
    }
    const statsReset = document.getElementById("statsResetBtn");
    if (statsReset) {
      statsReset.addEventListener("click", () => {
        resetMetaFilters();
        renderMeta();
      });
    }
    const favOnlyBtn = document.getElementById("metaFavOnlyBtn");
    if (favOnlyBtn) {
      favOnlyBtn.addEventListener("click", () => {
        metaFavOnly = !metaFavOnly;
        syncQuickUI();
        renderMeta();
      });
    }
    try { window.addEventListener("hashchange", () => { applyHashDeck(); }); } catch {}
    const smSearch = document.getElementById("smeechSearch");
    if (smSearch) {
      smSearch.addEventListener("input", () => {
        smeechSearch = smSearch.value;
        renderSmeech();
      });
    }
    const smReset = document.getElementById("smeechResetBtn");
    if (smReset) {
      smReset.addEventListener("click", () => {
        smeechBoard = [];
        saveSmeech();
        renderSmeech();
      });
    }
    const smPreset = document.getElementById("smeechPresetBtn");
    if (smPreset) {
      smPreset.addEventListener("click", () => {
        smeechBoard = ["케넨", "니코", "세트", "애니", "루시안", "에코", "갈리오", "세나", "멜"];
        saveSmeech();
        renderSmeech();
      });
    }
    renderMeta();
    renderSmeech();
    applyHashDeck();
  }

  window.renderSmeechTab = renderSmeech;
  window.renderMetaTab = renderMeta;
  window.TFT_META_API = {
    tiers: META_TIERS,
    BAYES_PRIOR_MEAN: BAYES_PRIOR_MEAN,
    BAYES_PRIOR_GAMES: BAYES_PRIOR_GAMES,
    BAYES_FALLBACK_GAMES: BAYES_FALLBACK_GAMES,
    metaBayes: metaBayes,
    metaBayesScore: metaBayesScore,
    filterMetaDecks: filterMetaDecks,
    buildTeamSummary: buildTeamSummary,
    buildDeckLink: buildDeckLink,
    copyText: copyText,
    copyDeckSummary: copyDeckSummary,
    copyDeckLink: copyDeckLink,
    showShareFallback: showShareFallback,
    hideShareFallback: hideShareFallback,
    showToast: showToast,
    isFav: isFav,
    setFav: setFav,
    toggleFav: toggleFav,
    favIndices: favIndices,
    pushRecent: pushRecent,
    loadRecent: loadRecent,
    allDeckChampions: allDeckChampions,
    allDeckTraits: allDeckTraits,
    deckHasTrait: deckHasTrait,
    deckHasChampion: deckHasChampion,
    openDeck: openDeck,
    applyHashDeck: applyHashDeck,
    renderMeta: renderMeta,
    getState: () => ({ metaFilter, metaSort, metaQuery, metaFavOnly, statsChamp, statsSynergy, openTierIdx, metaRecent: metaRecent.slice() }),
    setState: (o) => {
      if (!o) return;
      if (o.metaFilter !== undefined) metaFilter = o.metaFilter;
      if (o.metaSort !== undefined) metaSort = o.metaSort;
      if (o.metaQuery !== undefined) metaQuery = o.metaQuery;
      if (o.metaFavOnly !== undefined) metaFavOnly = o.metaFavOnly;
      if (o.statsChamp !== undefined) statsChamp = o.statsChamp;
      if (o.statsSynergy !== undefined) statsSynergy = o.statsSynergy;
    },
  };
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
