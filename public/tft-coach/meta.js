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
      posTip: "키아나(1열 왼쪽)·이블린(3열 측면)으로 뒷라인 진입, 가운데는 비워 적 앞라인을 갈라놓기. 오로라·그브는 4열.",
      board: [
        { r: 0, c: 0, name: "키아나", role: "carry" },
        { r: 0, c: 1, name: "그라가스", role: "tank" },
        { r: 0, c: 4, name: "크산테", role: "tank" },
        { r: 0, c: 5, name: "케넨", role: "tank" },
        { r: 1, c: 5, name: "에코", role: "tank" },
        { r: 2, c: 0, name: "이블린", role: "sub" },
        { r: 3, c: 4, name: "그브", role: "sub" },
        { r: 3, c: 6, name: "오로라", role: "carry" },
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
            { r: 2, c: 0, name: "이블린", role: "sub" },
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
            { r: 3, c: 6, name: "오로라", role: "carry" },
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
            { r: 3, c: 6, name: "오로라", role: "carry" },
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
            { r: 3, c: 6, name: "오로라", role: "carry" },
          ]
        },
      }
    },
    {
      tier: "OP", name: "잭스 리롤 (경호대)",
      desc: "정손 레넥톤 버그 픽스 수혜. 바이 못 찾으면 말릴 수 있음.",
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
        { r: 3, c: 3, name: "아리", role: "carry" },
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
            { r: 1, c: 5, name: "잭스", role: "carry" },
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
            { r: 1, c: 5, name: "잭스", role: "carry" },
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
            { r: 3, c: 3, name: "아리", role: "carry" },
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
            { r: 3, c: 3, name: "아리", role: "carry" },
          ]
        },
      }
    },
    {
      tier: "OP", name: "카이사 / 드레이븐 리롤",
      desc: "유물 뜰 때 OP! 히드라 > 도박꾼 > 손도끼 > 리치베인(쇼진+리치). 드븐은 여명+블루+무대.",
      posTip: "브라움은 1열 중앙 단독, 일라오이·스웨인·그라가스가 2열을 받치고 드레이븐·카이사는 4열에 분산(카이사 구인수).",
      board: [
        { r: 0, c: 3, name: "브라움", role: "tank" },
        { r: 1, c: 2, name: "일라오이", role: "tank" },
        { r: 1, c: 4, name: "스웨인", role: "tank" },
        { r: 1, c: 5, name: "그라가스", role: "tank" },
        { r: 3, c: 1, name: "드레이븐", role: "carry" },
        { r: 3, c: 3, name: "카이사", role: "carry" },
        { r: 3, c: 4, name: "베인", role: "sub" },
        { r: 3, c: 6, name: "미포", role: "sub" },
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
            { r: 3, c: 3, name: "카이사", role: "carry" },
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
            { r: 3, c: 4, name: "베인", role: "sub" },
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
            { r: 3, c: 6, name: "미포", role: "sub" },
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
            { r: 3, c: 6, name: "미포", role: "sub" },
          ]
        },
      }
    },
    {
      tier: "S", name: "베인 · 그레이브즈",
      desc: "연패 반등 최고! 그브 1열 오른쪽+자크, 자크 아래 2열 비우기.",
      posTip: "그브+자크는 1열 오른쪽에 붙이고 자크 아래 2열은 비워 적 앞라인을 갈라놓기. 베인은 4열 왼쪽 구석, 파이크는 측면.",
      empty: [[1, 5]],
      board: [
        { r: 0, c: 1, name: "올라프", role: "tank" },
        { r: 0, c: 2, name: "타릭", role: "tank" },
        { r: 0, c: 3, name: "요릭", role: "tank" },
        { r: 0, c: 5, name: "자크", role: "tank" },
        { r: 0, c: 6, name: "그브", role: "carry" },
        { r: 1, c: 0, name: "파이크", role: "sub" },
        { r: 1, c: 1, name: "나르", role: "sub" },
        { r: 3, c: 0, name: "베인", role: "carry" },
        { r: 3, c: 3, name: "트페", role: "sub" },
      ],
      levels: {
        "6": {
          tip: "6렙엔 그브+자크를 1열 오른쪽에 붙이고 자크 아래 2열을 비워 앞라인을 갈라놓은 뒤, 베인은 4열 왼쪽 구석에서 캐리합니다.",
          board: [
            { r: 0, c: 1, name: "올라프", role: "tank" },
            { r: 0, c: 2, name: "타릭", role: "tank" },
            { r: 0, c: 5, name: "자크", role: "tank" },
            { r: 0, c: 6, name: "그브", role: "carry" },
            { r: 1, c: 1, name: "나르", role: "sub" },
            { r: 3, c: 0, name: "베인", role: "carry" },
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
            { r: 3, c: 0, name: "베인", role: "carry" },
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
            { r: 3, c: 0, name: "베인", role: "carry" },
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
            { r: 3, c: 3, name: "트페", role: "sub" },
          ]
        },
      }
    },
    {
      tier: "S", name: "아이오닉 징크스",
      desc: "3-2~3-3 7아이오닉 보상 2회+ 시 S! 공속 소모품은 구인수 없는 그웬에게.",
      posTip: "그웬은 1열 오른쪽 끝(옆에 탱커 세우지 않기), 징크스·오로라는 4열, 엘리스는 3열에서 상대 딜러 CC.",
      empty: [[0, 5]],
      board: [
        { r: 0, c: 1, name: "레오나", role: "tank" },
        { r: 0, c: 2, name: "크산테", role: "tank" },
        { r: 0, c: 3, name: "쉬바나", role: "tank" },
        { r: 0, c: 4, name: "티버", role: "tank" },
        { r: 0, c: 6, name: "그웬", role: "sub" },
        { r: 1, c: 1, name: "애니", role: "tank" },
        { r: 2, c: 0, name: "엘리스", role: "sub" },
        { r: 3, c: 3, name: "오로라", role: "carry" },
        { r: 3, c: 5, name: "징크스", role: "carry" },
      ],
      levels: {
        "6": {
          tip: "6렙엔 그웬을 1열 오른쪽 끝(옆 칸 비움)에 두고 징크스·오로라를 4열에 깔아 아이오닉 코어를 먼저 맞춥니다.",
          board: [
            { r: 0, c: 1, name: "레오나", role: "tank" },
            { r: 0, c: 2, name: "크산테", role: "tank" },
            { r: 0, c: 4, name: "티버", role: "tank" },
            { r: 0, c: 6, name: "그웬", role: "sub" },
            { r: 3, c: 3, name: "오로라", role: "carry" },
            { r: 3, c: 5, name: "징크스", role: "carry" },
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
            { r: 3, c: 5, name: "징크스", role: "carry" },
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
            { r: 3, c: 5, name: "징크스", role: "carry" },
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
            { r: 3, c: 5, name: "징크스", role: "carry" },
          ]
        },
      }
    },
    {
      tier: "S", name: "케일 (신속타격대·AP)",
      desc: "멜 대신 징크스 기용. AP · 붉은 덩굴정령 · 공허 쪽.",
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
        { r: 3, c: 6, name: "케일", role: "carry" },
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
            { r: 3, c: 6, name: "케일", role: "carry" },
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
            { r: 3, c: 6, name: "케일", role: "carry" },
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
            { r: 3, c: 6, name: "케일", role: "carry" },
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
            { r: 3, c: 6, name: "케일", role: "carry" },
          ]
        },
      }
    },
    {
      tier: "S", name: "알리스타 · 오로라",
      desc: "연패 탈출용 최고(S 끝자리). 잭스·키아나 상대로 1등 파워는 약함.",
      posTip: "알리스타 1열 중앙에서 광역 띄우기, 로크·파이크는 측면, 오로라는 4열 정중앙·멜은 반대 코너.",
      board: [
        { r: 0, c: 2, name: "스웨인", role: "tank" },
        { r: 0, c: 3, name: "알리스타", role: "tank" },
        { r: 0, c: 4, name: "갈리오", role: "tank" },
        { r: 1, c: 1, name: "로크", role: "sub" },
        { r: 1, c: 6, name: "파이크", role: "sub" },
        { r: 3, c: 1, name: "바드", role: "sub" },
        { r: 3, c: 3, name: "오로라", role: "carry" },
        { r: 3, c: 5, name: "멜", role: "sub" },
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
            { r: 3, c: 5, name: "멜", role: "sub" },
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
            { r: 3, c: 5, name: "멜", role: "sub" },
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
            { r: 3, c: 5, name: "멜", role: "sub" },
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
            { r: 3, c: 5, name: "멜", role: "sub" },
          ]
        },
      }
    },
    {
      tier: "A", name: "세나 / 말자하 3코 리롤",
      desc: "고통을 열정으로(세나·아무무) / 2-1 말자하+신동 상징(아무무).",
      posTip: "아무무는 1열 중앙 단독(고유 패시브), 세나는 4열 왼쪽 코너, 키아나·야스오는 측면 진입.",
      board: [
        { r: 0, c: 0, name: "키아나", role: "sub" },
        { r: 0, c: 3, name: "아무무", role: "tank" },
        { r: 0, c: 5, name: "케넨", role: "tank" },
        { r: 1, c: 1, name: "스웨인", role: "tank" },
        { r: 1, c: 5, name: "갈리오", role: "tank" },
        { r: 1, c: 6, name: "에코", role: "tank" },
        { r: 3, c: 0, name: "세나", role: "carry" },
        { r: 3, c: 6, name: "야스오", role: "sub" },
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
            { r: 3, c: 0, name: "세나", role: "carry" },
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
            { r: 3, c: 0, name: "세나", role: "carry" },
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
            { r: 3, c: 6, name: "야스오", role: "sub" },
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
            { r: 3, c: 6, name: "야스오", role: "sub" },
          ]
        },
      }
    },
    {
      tier: "A", name: "자야 (고풍)",
      desc: "3-1 전 S / 3-2 A / 3-5 이후 F. 미래 집중 + 쇼진 각 필수.",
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
        { r: 3, c: 6, name: "자야", role: "carry" },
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
            { r: 3, c: 6, name: "자야", role: "carry" },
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
            { r: 3, c: 6, name: "자야", role: "carry" },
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
            { r: 3, c: 6, name: "자야", role: "carry" },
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
            { r: 3, c: 6, name: "자야", role: "carry" },
          ]
        },
      }
    },
    {
      tier: "A", name: "아리 · 유미",
      desc: "8렙 머무는 편. 라칸 열리면 1등 파워 급상승.",
      posTip: "가렌·레오나·일라오이 1열, 아리·유미는 4열 왼쪽에서 붙어 캐리, 루시안은 반대편에서 광역 딜.",
      board: [
        { r: 0, c: 1, name: "일라오이", role: "tank" },
        { r: 0, c: 2, name: "가렌", role: "tank" },
        { r: 0, c: 4, name: "레오나", role: "tank" },
        { r: 0, c: 5, name: "크산테", role: "tank" },
        { r: 1, c: 3, name: "갈리오", role: "tank" },
        { r: 3, c: 0, name: "아리", role: "carry" },
        { r: 3, c: 1, name: "유미", role: "sup" },
        { r: 3, c: 5, name: "루시안", role: "sub" },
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
            { r: 3, c: 1, name: "유미", role: "sup" },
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
            { r: 3, c: 1, name: "유미", role: "sup" },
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
            { r: 3, c: 5, name: "루시안", role: "sub" },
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
            { r: 3, c: 5, name: "루시안", role: "sub" },
          ]
        },
      }
    },
    {
      tier: "X", name: "애쉬 리롤 / 포획당한 악어",
      desc: "애쉬는 오로라(알리 CC) 밥. 레넥톤 안전 요원 근무 중은 B티어 순방용 OK.",
      posTip: "크산테를 1열 중앙에 단독 배치해 어그로를 받고 레넥톤은 2열에서 합류, 애쉬·바드는 양쪽 4열 코너.",
      board: [
        { r: 0, c: 3, name: "크산테", role: "tank" },
        { r: 1, c: 1, name: "갈리오", role: "tank" },
        { r: 1, c: 2, name: "레넥톤", role: "carry" },
        { r: 1, c: 4, name: "잭스", role: "tank" },
        { r: 1, c: 5, name: "타릭", role: "tank" },
        { r: 3, c: 0, name: "애쉬", role: "carry" },
        { r: 3, c: 6, name: "바드", role: "sub" },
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
            { r: 3, c: 6, name: "바드", role: "sub" },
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
            { r: 3, c: 6, name: "바드", role: "sub" },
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
            { r: 3, c: 6, name: "바드", role: "sub" },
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
            { r: 3, c: 6, name: "바드", role: "sub" },
          ]
        },
      }
    },
    {
      tier: "X", name: "하이퍼팝 / 엘리스 영증",
      desc: "하이퍼팝 상징 없으면 D(있으면 압도적 1티어!). 엘리스 영증은 4스테이지 급락.",
      posTip: "코부코·가렌·스웨인 1열, 직스·세라핀·티모 3AP 캐리를 4열에 나란히, 룰루·트리 옆 보조.",
      board: [
        { r: 0, c: 2, name: "코부코", role: "tank" },
        { r: 0, c: 3, name: "가렌", role: "tank" },
        { r: 0, c: 4, name: "스웨인", role: "tank" },
        { r: 3, c: 0, name: "직스", role: "carry" },
        { r: 3, c: 2, name: "룰루", role: "sub" },
        { r: 3, c: 3, name: "세라핀", role: "carry" },
        { r: 3, c: 5, name: "트리", role: "sub" },
        { r: 3, c: 6, name: "티모", role: "carry" },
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
            { r: 3, c: 3, name: "세라핀", role: "carry" },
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
            { r: 3, c: 6, name: "티모", role: "carry" },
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
            { r: 3, c: 6, name: "티모", role: "carry" },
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
            { r: 3, c: 6, name: "티모", role: "carry" },
          ]
        },
      }
    },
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
  let openTierIdx = null;
  const openTierLevels = {};
  const ROLE_LABEL = { tank: "탱커", carry: "메인캐리", sub: "서브딜", sup: "서포터" };

  try {
    const saved = JSON.parse(localStorage.getItem("tft_smeech_board") || "null");
    if (Array.isArray(saved)) smeechBoard = saved.slice(0, 9);
  } catch {}

  function saveSmeech() {
    try { localStorage.setItem("tft_smeech_board", JSON.stringify(smeechBoard)); } catch {}
  }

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
    const n = String((r.board || []).length);
    return keys.includes(n) ? n : keys[keys.length - 1];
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

    const rows = META_TIERS.filter((r) => metaFilter === "ALL" || r.tier === metaFilter);
    listEl.innerHTML = rows.map((r) => {
      const idx = META_TIERS.indexOf(r);
      const cls = r.tier === "OP" ? "S" : (r.tier === "S" ? "A" : (r.tier === "A" ? "B" : "C"));
      const open = openTierIdx === idx;
      return `<div class="tier-card${open ? " open" : ""}" data-tier-idx="${idx}">
        <button class="slam-trow tier-toggle" type="button" aria-expanded="${open ? "true" : "false"}" aria-controls="tierBoard-${idx}">
          <div style="min-width:0">
            <div class="slam-tname">${r.name}<span class="tier-cue">배치도 ${open ? "▲" : "▼"}</span></div>
            <div class="slam-tdesc">${r.desc}</div>
          </div>
          <span class="slam-badge ${cls}">${r.tier === "X" ? "주의" : r.tier}</span>
        </button>
        ${tierBoardHtml(r, idx)}
      </div>`;
    }).join("");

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

    tipEl.innerHTML = META_TIPS.map((x) => `
      <div class="slam-seq"><b>${x.t}</b> · ${x.d}</div>
    `).join("");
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
        document.querySelectorAll("#metaFilterBar .chip").forEach((x) => x.classList.remove("active"));
        ch.classList.add("active");
        metaFilter = ch.dataset.val;
        renderMeta();
      });
    });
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
  }

  window.renderSmeechTab = renderSmeech;
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
