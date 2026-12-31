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
    { tier: "OP", name: "키아나 리롤 (무법자·K/DA)", desc: "압도적 1위! 간 큰 도박 · AD템 각 보이면 무조건." },
    { tier: "OP", name: "잭스 리롤 (경호대)", desc: "정손 레넥톤 버그 픽스 수혜. 바이 못 찾으면 말릴 수 있음." },
    { tier: "OP", name: "카이사 / 드레이븐 리롤", desc: "유물 뜰 때 OP! 히드라 > 도박꾼 > 손도끼 > 리치베인(쇼진+리치). 드븐은 여명+블루+무대." },
    { tier: "S", name: "베인 · 그레이브즈", desc: "연패 반등 최고! 그브 1열 오른쪽+자크, 자크 아래 2열 비우기." },
    { tier: "S", name: "아이오닉 징크스", desc: "3-2~3-3 7아이오닉 보상 2회+ 시 S! 공속 소모품은 구인수 없는 그웬에게." },
    { tier: "S", name: "케일 (신속타격대·AP)", desc: "멜 대신 징크스 기용. AP · 붉은 덩굴정령 · 공허 쪽." },
    { tier: "S", name: "알리스타 · 오로라", desc: "연패 탈출용 최고(S 끝자리). 잭스·키아나 상대로 1등 파워는 약함." },
    { tier: "A", name: "세나 / 말자하 3코 리롤", desc: "고통을 열정으로(세나·아무무) / 2-1 말자하+신동 상징(아무무)." },
    { tier: "A", name: "자야 (고풍)", desc: "3-1 전 S / 3-2 A / 3-5 이후 F. 미래 집중 + 쇼진 각 필수." },
    { tier: "A", name: "아리 · 유미", desc: "8렙 머무는 편. 라칸 열리면 1등 파워 급상승." },
    { tier: "X", name: "애쉬 리롤 / 포획당한 악어", desc: "애쉬는 오로라(알리 CC) 밥. 레넥톤 안전 요원 근무 중은 B티어 순방용 OK." },
    { tier: "X", name: "하이퍼팝 / 엘리스 영증", desc: "하이퍼팝 상징 없으면 D(있으면 압도적 1티어!). 엘리스 영증은 4스테이지 급락." }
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

  function renderMeta() {
    const listEl = document.getElementById("metaTierCards");
    const tipEl = document.getElementById("metaTipsList");
    if (!listEl || !tipEl) return;

    const rows = META_TIERS.filter((r) => metaFilter === "ALL" || r.tier === metaFilter);
    listEl.innerHTML = rows.map((r) => {
      const cls = r.tier === "OP" ? "S" : (r.tier === "S" ? "A" : (r.tier === "A" ? "B" : "C"));
      return `<div class="slam-trow">
        <div style="min-width:0">
          <div class="slam-tname">${r.name}</div>
          <div class="slam-tdesc">${r.desc}</div>
        </div>
        <span class="slam-badge ${cls}">${r.tier === "X" ? "주의" : r.tier}</span>
      </div>`;
    }).join("");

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
