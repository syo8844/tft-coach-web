(function () {
  const COMPS = [
    { id: "sword", name: "대검", full: "B.F. 대검", role: "AD" },
    { id: "bow", name: "곡궁", full: "곡궁", role: "공속" },
    { id: "rod", name: "지팡이", full: "쓸데없이 큰 지팡이", role: "AP" },
    { id: "tear", name: "여눈", full: "여신의 눈물", role: "마나" },
    { id: "vest", name: "조끼", full: "쇠사슬 조끼", role: "방어" },
    { id: "cloak", name: "망토", full: "음전자 망토", role: "마저" },
    { id: "belt", name: "허리띠", full: "거인의 허리띠", role: "체력" },
    { id: "glove", name: "장갑", full: "연습용 장갑", role: "치명" }
  ];
  const COMP_MAP = Object.fromEntries(COMPS.map((c) => [c.id, c]));

  const LEFT_TIP = {
    sword: "초밥에서 <b>장갑(무대)·여눈(쇼진)·조끼(밤끝)·허리띠(스테락)</b> 노리기",
    bow: "초밥에서 <b>지팡이(구인수)·여눈(공허)·허리띠(내셔)·장갑(라위)</b> 노리기",
    rod: "초밥에서 <b>망토(이온)·허리띠(모렐로)·조끼(크라운가드)·곡궁(구인수)</b> 노리기",
    tear: "초밥에서 <b>허리띠(정령)·조끼(수맹)·망토(적응형)·대검(쇼진)</b> 노리기",
    vest: "초밥에서 <b>장갑(굳심)·허리띠(태불망)·망토(가고일)·지팡이(크라운가드)</b> 노리기",
    cloak: "초밥에서 <b>지팡이(이온)·허리띠(저녁갑주)·여눈(적응형)·장갑(수은)</b> 노리기",
    belt: "초밥에서 <b>망토(저녁갑주)·조끼(태불망)·지팡이(모렐로)·대검(스테락)</b> 노리기",
    glove: "초밥에서 <b>장갑(도장)·조끼(굳심)·대검(무대)·지팡이(보건)</b> 노리기"
  };

  // metabot.gg 세트 19 (2026-12-31 기준) 순방률·평균 등수 + 초반템 티어
  const ITEMS = [
    { a: "glove", b: "glove", name: "도적의 장갑", tier: "S", act: "바로 만들기", top4: 63.0, avg: 3.81, tag: "만능", note: "어느 덱 2성 기물에 줘도 초반 캐리! 장갑 2개면 고민 없이 초반템." },
    { a: "rod", b: "cloak", name: "이온 충격기", tier: "S", act: "바로 만들기", top4: 63.0, avg: 3.82, tag: "AP 마저깎", note: "초반 최강 마저깎+딜. 스킬 마저깎 보유 덱과 중복만 주의." },
    { a: "vest", b: "glove", name: "굳건한 심장", tier: "S", act: "바로 만들기", top4: 62.1, avg: 3.89, tag: "탱커 만능", note: "보호막/체력 탱커 모두 최상급! 초반 탱템 1순위 초반템." },
    { a: "belt", b: "cloak", name: "저녁갑주", tier: "S", act: "바로 만들기", top4: 61.9, avg: 3.88, tag: "AD 방깎", note: "초반 앞라인+방깎 1티어. 나중에 라위 만들면 중복 주의." },
    { a: "vest", b: "vest", name: "덤불 조끼", tier: "S", act: "바로 만들기", top4: 61.8, avg: 3.92, tag: "물리 탱커", note: "AD 많은 로비에서 앞라인 체력 방어 최고." },
    { a: "cloak", b: "tear", name: "적응형 투구", tier: "S", act: "바로 만들기", top4: 61.5, avg: 3.91, tag: "탱커/마나", note: "앞라인·뒷라인 둘 다 줄 수 있는 숨은 유연성 1티어!" },
    { a: "vest", b: "belt", name: "태양불꽃 망토", tier: "S", act: "바로 만들기", top4: 60.0, avg: 3.99, tag: "치감/연승", note: "2-1 연승 치트키! 모렐로/붉은 덩굴정령과 치감 중복 주의." },

    { a: "sword", b: "belt", name: "스테락의 도전", tier: "A", act: "바로 만들기", top4: 61.2, avg: 3.93, tag: "근접/브루저", note: "근접 딜탱·앞라인 전환 최고. 대검+허리띠면 바로 가도 무난." },
    { a: "bow", b: "bow", name: "붉은 덩굴정령", tier: "A", act: "바로 만들기", top4: 60.9, avg: 3.94, tag: "공속/치감", note: "치감+공속. 태불망/모렐로가 없을 때 아주 강함." },
    { a: "rod", b: "belt", name: "모렐로노미콘", tier: "A", act: "바로 만들기", top4: 60.8, avg: 3.92, tag: "광역 치감", note: "세라핀·멜 등 광역 AP 기물에 최고. 치감 중복만 체크." },
    { a: "bow", b: "tear", name: "공허의 지팡이", tier: "A", act: "바로 만들기", top4: 60.8, avg: 3.92, tag: "AP 마저깎", note: "이온 없는 AP 덱에서 후반까지 쭉 쓰는 핵심 유틸." },
    { a: "bow", b: "belt", name: "내셔의 이빨", tier: "A", act: "바로 만들기", top4: 60.4, avg: 3.97, tag: "AP/하이브리드", note: "주문력+공속+체력 모두 챙겨 임시 캐리 효율 좋음." },
    { a: "sword", b: "rod", name: "마법공학 총검", tier: "A", act: "바로 만들기", top4: 60.0, avg: 3.99, tag: "유지력", note: "앞라인 힐+딜. 싸움 긴 덱 초반 체력 방어에 딱." },
    { a: "vest", b: "tear", name: "수호자의 맹세", tier: "A", act: "바로 만들기", top4: 59.7, avg: 4.01, tag: "보호막 탱커", note: "브라움·나서스·아무무 등 스킬 탱커 핵심템!" },
    { a: "vest", b: "rod", name: "크라운가드", tier: "A", act: "바로 만들기", top4: 59.3, avg: 4.01, tag: "보호막/AP 탱", note: "브라움·나서스·그라가스 1순위급. 초반 앞라인 단단함." },
    { a: "belt", b: "glove", name: "타격대의 철퇴", tier: "A", act: "바로 만들기", top4: 59.6, avg: 4.00, tag: "치명 범용", note: "AD/AP 치명 캐리 어디나 들어가는 유연한 3번째 딜템." },
    { a: "vest", b: "cloak", name: "가고일 돌갑옷", tier: "A", act: "바로 만들기", top4: 54.0, avg: 4.09, tag: "단독 탱커", note: "가장 많이 만드는 국민 초반 탱템! 후반엔 단독 앞라인용." },

    { a: "cloak", b: "glove", name: "수은", tier: "B", act: "상황 보고", top4: 62.9, avg: 3.85, tag: "CC 면역", note: "통계는 S급이지만 초반 화력 부족. 근접 캐리·후반 2템 이상일 때 추천." },
    { a: "sword", b: "bow", name: "거인 학살자", tier: "B", act: "상황 보고", top4: 59.7, avg: 4.00, tag: "탱커 카운터", note: "AD/AP 공용이라 괜찮지만 2스테이지 체감 약함. 3스테이지부터 빛남." },
    { a: "sword", b: "vest", name: "밤의 끝자락", tier: "B", act: "상황 보고", top4: 59.6, avg: 4.01, tag: "근접 생존", note: "키아나·비에고·아칼리 갈 거면 바로, 원거리 덱이면 아끼기." },
    { a: "rod", b: "tear", name: "대천사의 지팡이", tier: "B", act: "상황 보고", top4: 59.3, avg: 4.03, tag: "장기전 AP", note: "탱커 단단할 때만 강함. 초반 짧은 싸움엔 아쉬울 수 있음." },
    { a: "cloak", b: "cloak", name: "용의 발톱", tier: "B", act: "상황 보고", top4: 58.9, avg: 4.06, tag: "마저 탱커", note: "AP 많은 로비면 OK. 그 외엔 망토를 이온/저녁갑주에 아끼기." },
    { a: "bow", b: "cloak", name: "크라켄의 분노", tier: "B", act: "상황 보고", top4: 58.9, avg: 4.04, tag: "평타 AD", note: "카이사·애쉬·베인 등 평타 AD 방향 잡혔을 때만." },
    { a: "sword", b: "sword", name: "죽음의 검", tier: "B", act: "상황 보고", top4: 58.8, avg: 4.05, tag: "순수 AD", note: "AD 캐리 확정 시 좋음. 대검 2개라 무대/쇼진 기회비용 체크." },
    { a: "rod", b: "rod", name: "라바돈의 죽음모자", tier: "B", act: "상황 보고", top4: 58.8, avg: 4.05, tag: "순수 AP", note: "AP 덱 확정 시 강력. 지팡이 2개 써서 유연성 떨어짐." },
    { a: "bow", b: "vest", name: "거인의 결의", tier: "B", act: "상황 보고", top4: 58.8, avg: 4.04, tag: "브루저", note: "잭스·그레이브즈·야스오 등 근접 전사 확정 시." },
    { a: "bow", b: "glove", name: "최후의 속삭임", tier: "B", act: "상황 보고", top4: 58.6, avg: 4.05, tag: "AD 방깎", note: "AD 덱 핵심이지만 저녁갑주와 방깎 중복 주의!" },
    { a: "belt", b: "belt", name: "워모그의 갑옷", tier: "B", act: "상황 보고", top4: 56.3, avg: 4.17, tag: "체력 탱커", note: "초반엔 무난하지만 허리띠 2개를 태불망·저녁갑주로 쓰는 게 더 좋음." },
    { a: "belt", b: "tear", name: "정령의 형상", tier: "B", act: "상황 보고", top4: 56.2, avg: 4.18, tag: "체력 회복", note: "나서스·탱커 덱엔 좋지만 초반 단일 초반템은 저녁갑주/수맹보다 약함." },
    { a: "sword", b: "tear", name: "쇼진의 창", tier: "B", act: "상황 보고", top4: 55.3, avg: 4.21, tag: "마나 캐리", note: "아리·세라핀·자야 등 범용성 최고! 단독 1템 캐리력은 보통." },
    { a: "rod", b: "bow", name: "구인수의 격노검", tier: "B", act: "상황 보고", top4: 53.7, avg: 4.26, tag: "공속 캐리", note: "징크스·케일·카이사·직스 핵심! 방향 못 잡으면 순방률 급락." },

    { a: "tear", b: "glove", name: "정의의 손길", tier: "C", act: "놔두기", top4: 58.1, avg: 4.09, tag: "근접/보조", note: "키아나 등 근접 캐리용. 장갑·여눈을 굳심/도장/쇼진으로 아끼는 게 나음." },
    { a: "tear", b: "tear", name: "푸른 파수꾼", tier: "C", act: "놔두기", top4: 57.9, avg: 4.08, tag: "저마나 전용", note: "드레이븐(여명)·이즈·세나 전용급. 초반엔 여눈 2개 묶지 말기." },
    { a: "sword", b: "cloak", name: "피바라기", tier: "C", act: "놔두기", top4: 57.7, avg: 4.10, tag: "근접 흡혈", note: "원거리 덱으로 피벗 불가! 근접 캐리 확실히 뜰 때까지 대기." },
    { a: "rod", b: "glove", name: "보석 건틀릿", tier: "C", act: "놔두기", top4: 55.1, avg: 4.23, tag: "AP 치명", note: "AP 확정 전엔 비추. 지팡이+장갑은 이온·도장·굳심 조합이 더 안전." },
    { a: "sword", b: "glove", name: "무한의 대검", tier: "C", act: "놔두기", top4: 55.1, avg: 4.23, tag: "AD 치명", note: "AD 확정 전엔 비추. 초반엔 굳심·도장·스테락보다 체력 방어 약함." }
  ];

  const TIER_ORDER = { S: 0, A: 1, B: 2, C: 3 };
  const TIER_META = {
    S: { name: "S · 바로 만들기", sub: "초반 체력 방어·범용성 최상급" },
    A: { name: "A · 유연한 초반템", sub: "여러 S/A티어 덱으로 피벗 가능" },
    B: { name: "B · 상황 보고", sub: "덱 방향/로비/중복 체크 후 제작" },
    C: { name: "C · 놔두기·비추", sub: "덱 고정 심함 · 초반 2템 이하 비추" }
  };

  function pairKey(a, b) {
    return [a, b].sort().join("+");
  }
  const LOOKUP = Object.fromEntries(ITEMS.map((it) => [pairKey(it.a, it.b), it]));

  const SUB_MAP = { "0": "₀", "1": "₁", "2": "₂", "3": "₃", "4": "₄", "5": "₅", "6": "₆", "7": "₇", "8": "₈", "9": "₉" };
  function toSub(n) {
    return String(n).split("").map((d) => SUB_MAP[d] || d).join("");
  }

  let maxSlots = 3;
  let picked = ["vest", "cloak", "belt"];
  let tierFilter = "ALL";
  let tierQuery = "";

  try {
    const savedMax = Number(localStorage.getItem("tft_slam_max"));
    if ([2, 3, 4, 5, 6].includes(savedMax)) maxSlots = savedMax;
    const saved = JSON.parse(localStorage.getItem("tft_slam_picked") || "null");
    if (Array.isArray(saved) && saved.length <= 6 && saved.every((x) => COMP_MAP[x])) picked = saved.slice(0, maxSlots);
  } catch {}

  function saveState() {
    try {
      localStorage.setItem("tft_slam_max", String(maxSlots));
      localStorage.setItem("tft_slam_picked", JSON.stringify(picked));
    } catch {}
  }

  function getCombos(arr) {
    if (arr.length < 2) return [];
    const seen = new Set();
    const out = [];
    for (let i = 0; i < arr.length; i++) {
      for (let j = i + 1; j < arr.length; j++) {
        const k = pairKey(arr[i], arr[j]);
        if (seen.has(k)) continue;
        seen.add(k);
        const left = arr.filter((_, idx) => idx !== i && idx !== j);
        out.push({ item: LOOKUP[k], left });
      }
    }
    out.sort((x, y) => {
      const td = TIER_ORDER[x.item.tier] - TIER_ORDER[y.item.tier];
      return td !== 0 ? td : y.item.top4 - x.item.top4;
    });
    return out;
  }

  function renderCountChips() {
    document.querySelectorAll("#slamCountFilter .chip").forEach((ch) => {
      ch.classList.toggle("active", Number(ch.dataset.count) === maxSlots);
    });
    const titleEl = document.getElementById("slamPickerTitle");
    if (titleEl) titleEl.textContent = `재료 ${maxSlots}개 선택`;
  }

  function renderSlots() {
    const el = document.getElementById("slamSlots");
    if (!el) return;
    el.style.gridTemplateColumns = maxSlots <= 3 ? `repeat(${maxSlots}, 1fr)` : "repeat(3, 1fr)";
    el.innerHTML = Array.from({ length: maxSlots }, (_, i) => {
      const id = picked[i];
      if (!id) {
        return `<button class="slam-slot" data-rm="${i}" type="button"><span class="slam-sk">재료 ${i + 1}</span><span class="slam-sv">선택</span></button>`;
      }
      return `<button class="slam-slot filled" data-rm="${i}" type="button"><span class="slam-sk">재료 ${i + 1} · 삭제</span><span class="slam-sv">${COMP_MAP[id].name}</span></button>`;
    }).join("");
    el.querySelectorAll(".slam-slot").forEach((b) => {
      b.addEventListener("click", () => {
        const idx = Number(b.dataset.rm);
        if (picked[idx] !== undefined) {
          picked.splice(idx, 1);
          saveState();
          render();
        }
      });
    });
  }

  function renderPicker() {
    const el = document.getElementById("slamGrid");
    if (!el) return;
    const counts = {};
    picked.forEach((p) => { counts[p] = (counts[p] || 0) + 1; });
    el.innerHTML = COMPS.map((c) => {
      const n = counts[c.id] || 0;
      return `<button class="slam-comp" data-add="${c.id}" type="button">
        ${n ? `<span class="slam-cbadge">${n}</span>` : ""}
        <span class="slam-cname">${c.name}</span>
        <span class="slam-crole">${c.role}</span>
      </button>`;
    }).join("");
    el.querySelectorAll(".slam-comp").forEach((b) => {
      b.addEventListener("click", () => {
        if (picked.length >= maxSlots) picked.shift();
        picked.push(b.dataset.add);
        saveState();
        render();
      });
    });
  }

  function renderResults() {
    const list = document.getElementById("slamResults");
    const meta = document.getElementById("slamResMeta");
    const mathEl = document.getElementById("slamMathLive");
    const mathGrid = document.getElementById("slamMathGrid");
    if (!list || !meta || !mathEl) return;

    const n = picked.length;
    const theoreticalC = n >= 2 ? (n * (n - 1)) / 2 : 0;
    const theoreticalP = n >= 2 ? n * (n - 1) : 0;

    if (mathGrid) {
      const displayN = Math.max(n, maxSlots);
      const dispC = (displayN * (displayN - 1)) / 2;
      const dispP = displayN * (displayN - 1);
      mathGrid.innerHTML = `
        <div class="slam-mbox">
          <div class="slam-mnum">${toSub(displayN)}C₂ = ${dispC}가지</div>
          <div class="slam-mlbl">조합 (순서 무관)</div>
          <div class="slam-mdesc">${displayN}개 중 2개 합치는 최대 조합 수. 같은 재료가 있으면 중복이 빠져 줄어요.</div>
        </div>
        <div class="slam-mbox">
          <div class="slam-mnum">${toSub(displayN)}P₂ = ${dispP}가지</div>
          <div class="slam-mlbl">순열 (순서 포함)</div>
          <div class="slam-mdesc">A+B와 B+A는 같아서 실전은 ${dispC}가지. 먼저 만들 2개+킵 순서가 핵심.</div>
        </div>`;
    }

    const combos = getCombos(picked);
    if (n < 2) {
      meta.textContent = "재료 2개 이상 선택";
      list.innerHTML = `<div class="empty">위에서 재료 2~${maxSlots}개를 누르면 조합 순위와 킵 순서가 바로 떠요.</div>`;
      mathEl.innerHTML = `<div class="empty" style="padding:12px">재료를 2개 이상 고르면 조합(${toSub(maxSlots)}C₂)과 킵 순서를 보여 드려요.</div>`;
      return;
    }

    const dedupNote = combos.length < theoreticalC ? ` (중복 제외, 이론 ${theoreticalC})` : "";
    meta.textContent = `${combos.length}가지${dedupNote}`;

    list.innerHTML = combos.map((c, idx) => {
      const it = c.item;
      const rank = idx === 0 && (it.tier === "S" || it.tier === "A") ? "1순위 · " : "";
      let leftHtml = "";
      if (c.left.length === 1) {
        const lid = c.left[0];
        leftHtml = `<div class="slam-left">남는 1개: <b>${COMP_MAP[lid].name}</b> → ${LEFT_TIP[lid]}</div>`;
      } else if (c.left.length >= 2) {
        const leftNames = c.left.map((id) => COMP_MAP[id].name).join(" · ");
        const subBest = getCombos(c.left)[0];
        const nextTxt = subBest
          ? ` → 다음 후보: <b>${subBest.item.name}</b> (${subBest.item.tier})`
          : "";
        leftHtml = `<div class="slam-left">남는 ${c.left.length}개: <b>${leftNames}</b>${nextTxt}</div>`;
      }
      return `<div class="slam-res">
        <div class="slam-res-top">
          <div>
            <div class="slam-res-name">${rank}${it.name}</div>
            <div class="slam-res-sub">${COMP_MAP[it.a].name} + ${COMP_MAP[it.b].name} · ${it.tag} · 순방 <b>${it.top4.toFixed(1)}%</b> (${it.avg.toFixed(2)}등)</div>
          </div>
          <span class="slam-badge ${it.tier}">${it.tier} · ${it.act}</span>
        </div>
        <div class="slam-note">${it.note}</div>
        ${leftHtml}
      </div>`;
    }).join("");

    mathEl.innerHTML = combos.slice(0, 8).map((c, idx) => {
      const it = c.item;
      const leftStr = c.left.length ? c.left.map((id) => COMP_MAP[id].name).join("·") : "없음";
      return `<div class="slam-seq"><b>${idx + 1}순위.</b> [${COMP_MAP[it.a].name}+${COMP_MAP[it.b].name} → <b>${it.name}</b>] 만들고 <b>${leftStr}</b> 킵 <span style="color:var(--quiet)">· ${it.tier} (${it.act}, ${it.top4.toFixed(1)}%)</span></div>`;
    }).join("");
  }

  function renderTierList() {
    const body = document.getElementById("slamTierBody");
    if (!body) return;
    const q = tierQuery.trim().toLowerCase();
    const tiers = tierFilter === "ALL" ? ["S", "A", "B", "C"] : [tierFilter];
    const html = tiers.map((t) => {
      const rows = ITEMS
        .filter((it) => it.tier === t)
        .filter((it) => {
          if (!q) return true;
          const hay = `${it.name} ${it.tag} ${it.note} ${COMP_MAP[it.a].name} ${COMP_MAP[it.b].name} ${COMP_MAP[it.a].full} ${COMP_MAP[it.b].full}`.toLowerCase();
          return hay.includes(q);
        })
        .sort((a, b) => b.top4 - a.top4);
      if (!rows.length) return "";
      return `<div class="slam-tgroup">
        <div class="slam-tlabel"><span class="slam-badge ${t}">${TIER_META[t].name}</span><span class="slam-tsub">${TIER_META[t].sub} (${rows.length})</span></div>
        ${rows.map((it) => `<div class="slam-trow">
          <div style="min-width:0">
            <div class="slam-tname">${it.name}</div>
            <div class="slam-tdesc">${COMP_MAP[it.a].name}+${COMP_MAP[it.b].name} · ${it.tag} · ${it.note}</div>
          </div>
          <div class="slam-tstat">${it.top4.toFixed(1)}%<span>${it.avg.toFixed(2)}등</span></div>
        </div>`).join("")}
      </div>`;
    }).join("");
    body.innerHTML = html || `<div class="empty">조건에 맞는 조합이 없어요.</div>`;
  }

  // ------------------------------------------------------------------
  // 8×8 기본 재료 조합 치트시트 (아이템 탭) — 같은 데이터(ITEMS/COMPS) 재사용
  // ------------------------------------------------------------------
  let matrixPinnedKey = null;

  function matrixCellItem(a, b) {
    if (!COMP_MAP[a] || !COMP_MAP[b]) return null;
    return LOOKUP[pairKey(a, b)] || null;
  }

  function buildMatrixCells() {
    const cells = [];
    COMPS.forEach((rc) => {
      COMPS.forEach((cc) => {
        const item = matrixCellItem(rc.id, cc.id) || null;
        cells.push({
          a: rc.id,
          b: cc.id,
          aName: rc.name,
          bName: cc.name,
          item,
        });
      });
    });
    return cells;
  }

  function matrixItemDetailHtml(item, aName, bName) {
    if (!item) {
      return `<div class="im-info-empty">${escHtml(aName)} + ${escHtml(bName)} 조합 정보가 없습니다.</div>`;
    }
    const tierLabel = item.tier === "S" ? "S · 바로 만들기" : (item.tier === "A" ? "A · 유연한 초반템" : (item.tier === "B" ? "B · 상황 보고" : "C · 놔두기"));
    return `
      <div class="im-info-head">
        <span class="im-info-name">${escHtml(item.name)}</span>
        <span class="slam-badge ${item.tier}">${tierLabel}</span>
      </div>
      <div class="im-info-sub">${escHtml(aName)} + ${escHtml(bName)} · ${escHtml(item.tag)} · 순방 <b>${Number(item.top4).toFixed(1)}%</b> (${Number(item.avg).toFixed(2)}등)</div>
      <div class="im-info-note">${escHtml(item.note)}</div>`;
  }

  function escHtml(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function buildMatrixHtml() {
    const head = `<tr><th class="im-corner" scope="col">재료</th>${COMPS.map((c) => `<th class="im-colhead" scope="col">${escHtml(c.name)}</th>`).join("")}</tr>`;
    const rows = COMPS.map((rc) => {
      const cells = COMPS.map((cc) => {
        const it = matrixCellItem(rc.id, cc.id);
        const cls = it ? `im-t${escHtml(it.tier)}` : "im-none";
        const label = it ? `${escHtml(it.name)} · ${escHtml(it.tier)}` : "조합 없음";
        return `<td class="im-td"><button type="button" class="im-cell ${cls}" data-im-a="${rc.id}" data-im-b="${cc.id}" title="${escHtml(rc.name)} + ${escHtml(cc.name)} → ${label}" aria-label="${escHtml(rc.name)} + ${escHtml(cc.name)} → ${label}"><span>${it ? escHtml(it.name) : "-"}</span></button></td>`;
      }).join("");
      return `<tr><th class="im-rowhead" scope="row">${escHtml(rc.name)}</th>${cells}</tr>`;
    }).join("");
    return `<table class="im-table" role="grid" aria-label="기본 재료 8×8 조합 치트시트"><thead>${head}</thead><tbody>${rows}</tbody></table>`;
  }

  function showMatrixCell(cell) {
    const info = document.getElementById("itemMatrixInfo");
    if (!info || !cell) return;
    const a = cell.dataset.imA;
    const b = cell.dataset.imB;
    const item = matrixCellItem(a, b);
    const ca = COMP_MAP[a] || { name: a };
    const cb = COMP_MAP[b] || { name: b };
    info.innerHTML = matrixItemDetailHtml(item, ca.name, cb.name);
    info.classList.add("has-item");
  }

  function renderItemMatrix() {
    const host = document.getElementById("itemMatrix");
    if (!host) return;
    host.innerHTML = buildMatrixHtml();
    const info = document.getElementById("itemMatrixInfo");
    if (info && !info.dataset.ready) {
      info.dataset.ready = "1";
      info.innerHTML = `<div class="im-info-empty">칸을 누르거나 마우스를 올리면 완성 아이템 이름 · 등급 · 효과가 여기에 표시됩니다.</div>`;
    }
    host.querySelectorAll(".im-cell").forEach((cell) => {
      const show = () => {
        host.querySelectorAll(".im-cell.selected").forEach((x) => x.classList.remove("selected"));
        cell.classList.add("selected");
        showMatrixCell(cell);
      };
      cell.addEventListener("mouseenter", () => {
        if (!matrixPinnedKey) showMatrixCell(cell);
      });
      cell.addEventListener("focus", () => showMatrixCell(cell));
      cell.addEventListener("click", () => {
        matrixPinnedKey = pairKey(cell.dataset.imA, cell.dataset.imB);
        show();
      });
    });
  }

  function render() {
    renderCountChips();
    renderSlots();
    renderPicker();
    renderResults();
    renderTierList();
  }

  function init() {
    document.querySelectorAll("#slamCountFilter .chip").forEach((ch) => {
      ch.addEventListener("click", () => {
        maxSlots = Number(ch.dataset.count);
        if (picked.length > maxSlots) picked = picked.slice(0, maxSlots);
        saveState();
        render();
      });
    });
    const resetBtn = document.getElementById("slamResetBtn");
    if (resetBtn) {
      resetBtn.addEventListener("click", () => {
        picked = [];
        saveState();
        render();
      });
    }
    document.querySelectorAll("[data-slam-preset]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const arr = btn.dataset.slamPreset.split(",");
        if (arr.length > maxSlots) maxSlots = arr.length;
        picked = arr;
        saveState();
        render();
      });
    });
    document.querySelectorAll("#slamTierFilter .chip").forEach((ch) => {
      ch.addEventListener("click", () => {
        document.querySelectorAll("#slamTierFilter .chip").forEach((x) => x.classList.remove("active"));
        ch.classList.add("active");
        tierFilter = ch.dataset.val;
        renderTierList();
      });
    });
    const search = document.getElementById("slamSearch");
    if (search) {
      search.addEventListener("input", () => {
        tierQuery = search.value;
        renderTierList();
      });
    }
    render();
    renderItemMatrix();
  }

  // 테스트/다른 스크립트에서 재사용할 수 있게 공개 (8×8 조합표 · 36종 데이터)
  window.TFT_SLAM_API = {
    components: COMPS,
    items: ITEMS,
    tierMeta: TIER_META,
    pairKey: pairKey,
    matrixCellItem: matrixCellItem,
    buildMatrixCells: buildMatrixCells,
    buildMatrixHtml: buildMatrixHtml,
    renderItemMatrix: renderItemMatrix,
  };
  window.renderItemMatrix = renderItemMatrix;

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
