/* TFT 코치 도감 렌더러 · 챔피언 94기 / 아이템 28종 / 증강체 359개 (한글 · 초성 · 영타 검색)
 * 데이터: /tft-coach/data.js (window.TFT_DATA), /tft-coach/augments.js (window.AUGMENTS_DATA)
 * 꿀팁: /tft-coach/meta.js (window.CHAMP_TIPS)
 */
(function () {
  if (window.__TFT_COACH_GUIDE_READY__) return;
  window.__TFT_COACH_GUIDE_READY__ = true;

  const state = {
    champCost: "all",
    champQuery: "",
    itemCat: "all",
    augRarity: "all",
    augTier: "all",
    augQuery: "",
  };

  const $ = (id) => document.getElementById(id);

  function esc(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function getData() {
    if (window.TFT_DATA) return window.TFT_DATA;
    const init = window.initialData || {};
    return {
      champions: init.champion_guide || init.champions || [],
      item_guide: init.item_guide || [],
    };
  }

  // Dubeolsik English-to-Korean converter (for IME issues) & choseong extractor
  const CHO = ["ㄱ","ㄲ","ㄴ","ㄷ","ㄸ","ㄹ","ㅁ","ㅂ","ㅃ","ㅅ","ㅆ","ㅇ","ㅈ","ㅉ","ㅊ","ㅋ","ㅌ","ㅍ","ㅎ"];
  const JUNG = ["ㅏ","ㅐ","ㅑ","ㅒ","ㅓ","ㅔ","ㅕ","ㅖ","ㅗ","ㅘ","ㅙ","ㅚ","ㅛ","ㅜ","ㅝ","ㅞ","ㅟ","ㅠ","ㅡ","ㅢ","ㅣ"];
  const JONG = ["","ㄱ","ㄲ","ㄳ","ㄴ","ㄵ","ㄶ","ㄷ","ㄹ","ㄺ","ㄻ","ㄼ","ㄽ","ㄾ","ㄿ","ㅀ","ㅁ","ㅂ","ㅄ","ㅅ","ㅆ","ㅇ","ㅈ","ㅊ","ㅋ","ㅌ","ㅍ","ㅎ"];
  const ENG_MAP = {
    q:"ㅂ",Q:"ㅃ",w:"ㅈ",W:"ㅉ",e:"ㄷ",E:"ㄸ",r:"ㄱ",R:"ㄲ",t:"ㅅ",T:"ㅆ",
    y:"ㅛ",u:"ㅕ",i:"ㅑ",o:"ㅐ",O:"ㅒ",p:"ㅔ",P:"ㅖ",
    a:"ㅁ",s:"ㄴ",d:"ㅇ",f:"ㄹ",g:"ㅎ",h:"ㅗ",j:"ㅓ",k:"ㅏ",l:"ㅣ",
    z:"ㅋ",x:"ㅌ",c:"ㅊ",v:"ㅍ",b:"ㅠ",n:"ㅜ",m:"ㅡ"
  };
  const COMP_JUNG = {"ㅗㅏ":"ㅘ","ㅗㅐ":"ㅙ","ㅗㅣ":"ㅚ","ㅜㅓ":"ㅝ","ㅜㅔ":"ㅞ","ㅜㅣ":"ㅟ","ㅡㅣ":"ㅢ"};
  const COMP_JONG = {"ㄱㅅ":"ㄳ","ㄴㅈ":"ㄵ","ㄴㅎ":"ㄶ","ㄹㄱ":"ㄺ","ㄹㅁ":"ㄻ","ㄹㅂ":"ㄼ","ㄹㅅ":"ㄽ","ㄹㅌ":"ㄾ","ㄹㅍ":"ㄿ","ㄹㅎ":"ㅀ","ㅂㅅ":"ㅄ"};
  const isJamoV = (c) => JUNG.includes(c);
  const isJamoC = (c) => CHO.includes(c) || JONG.includes(c);

  function engToKo(raw) {
    if (!/[a-zA-Z]/.test(raw)) return "";
    const arr = [];
    for (const ch of raw) arr.push(ENG_MAP[ch] || ch);
    let out = "", i = 0;
    while (i < arr.length) {
      const c = arr[i];
      if (!isJamoC(c) || !isJamoV(arr[i + 1])) {
        out += c; i++; continue;
      }
      const choIdx = CHO.indexOf(c);
      if (choIdx < 0) { out += c; i++; continue; }
      let v = arr[i + 1]; i += 2;
      if (i < arr.length && isJamoV(arr[i]) && COMP_JUNG[v + arr[i]]) {
        v = COMP_JUNG[v + arr[i]]; i++;
      }
      const jungIdx = JUNG.indexOf(v);
      let jongIdx = 0;
      if (i < arr.length && isJamoC(arr[i])) {
        const nextIsV = i + 1 < arr.length && isJamoV(arr[i + 1]);
        if (!nextIsV) {
          let j = arr[i];
          if (i + 1 < arr.length && isJamoC(arr[i + 1]) && !(i + 2 < arr.length && isJamoV(arr[i + 2])) && COMP_JONG[j + arr[i + 1]]) {
            const cand = COMP_JONG[j + arr[i + 1]];
            if (JONG.includes(cand)) { j = cand; i += 2; } else { i++; }
          } else {
            i++;
          }
          const idx = JONG.indexOf(j);
          if (idx > 0) jongIdx = idx;
        }
      }
      out += String.fromCharCode(0xAC00 + choIdx * 588 + jungIdx * 28 + jongIdx);
    }
    return out;
  }

  function getChoseong(str) {
    let out = "";
    for (const ch of str) {
      const code = ch.charCodeAt(0) - 0xAC00;
      if (code >= 0 && code < 11172) out += CHO[Math.floor(code / 588)];
      else out += ch;
    }
    return out;
  }

  function renderChampions() {
    const listEl = $("champList");
    if (!listEl) return;
    const rawQ = state.champQuery.trim();
    const q = rawQ.toLowerCase();
    const koFromEng = rawQ && /^[a-zA-Z\s]+$/.test(rawQ) ? engToKo(rawQ) : "";
    const isChoseong = rawQ && /^[ㄱ-ㅎ\s]+$/.test(rawQ);
    const clearBtn = $("champClearBtn");
    const hintEl = $("champSearchHint");
    if (clearBtn) clearBtn.style.display = rawQ ? "inline-flex" : "none";
    if (hintEl) {
      if (koFromEng) {
        hintEl.style.display = "block";
        hintEl.textContent = `영타 자동 변환: "${koFromEng}"로 검색 중`;
      } else {
        hintEl.style.display = "none";
        hintEl.textContent = "";
      }
    }

    const champions = getData().champions || [];
    const list = champions.filter((c) => {
      if (state.champCost === "unlock") {
        if (!c.note || !c.note.includes("해금")) return false;
      } else if (state.champCost !== "all" && String(c.cost) !== state.champCost) {
        return false;
      }
      if (q) {
        const hay = `${c.name} ${c.traits} ${c.role} ${c.note}`.toLowerCase();
        const matchRaw = hay.includes(q);
        const matchEngKo = koFromEng && hay.includes(koFromEng.toLowerCase());
        const matchCho = isChoseong && getChoseong(`${c.name} ${c.traits}`).includes(rawQ.replace(/\s+/g, ""));
        if (!matchRaw && !matchEngKo && !matchCho) return false;
      }
      return true;
    });
    const metaEl = $("champMeta");
    if (metaEl) metaEl.textContent = `${list.length}기`;
    listEl.innerHTML = list.length ? list.map((c) => {
      const extra = (window.CHAMP_TIPS && window.CHAMP_TIPS[c.name]) || null;
      const bisHtml = extra && extra.bis ? `<div class="mini-tag" style="display:inline-block;background:var(--good-bg);color:var(--good);font-weight:700;margin-top:4px">삼신기: ${esc(extra.bis)}</div>` : "";
      const warnHtml = extra && extra.warn ? `<div class="mini-tag" style="display:inline-block;background:var(--bad-bg);color:var(--bad);font-weight:700;margin-top:4px">주의: ${esc(extra.warn)}</div>` : "";
      const tipHtml = extra && extra.tip ? `<div class="guide-sub" style="margin-top:4px;color:var(--text)">${esc(extra.tip)}</div>` : "";
      return `
        <div class="guide-item">
          <div class="guide-top">
            <div class="guide-name">
              <span class="cost-dot cost-${c.cost}">${c.cost}코</span>
              <span>${esc(c.name)}</span>
            </div>
            <span class="guide-sub">${esc(c.role)}</span>
          </div>
          <div class="guide-sub">${esc(c.traits)}${c.note ? " · " + esc(c.note) : ""}</div>
          <div class="guide-items">${(c.items || []).map((it) => `<span class="mini-tag">${esc(it)}</span>`).join("")}</div>
          ${bisHtml}${warnHtml}${tipHtml}
        </div>
      `;
    }).join("") : `<div class="empty">조건에 맞는 챔피언이 없어요.</div>`;
  }

  function renderItemGuide() {
    const listEl = $("itemGuideList");
    if (!listEl) return;
    const list = (getData().item_guide || []).filter((it) =>
      state.itemCat === "all" || it.cat === state.itemCat
    );
    listEl.innerHTML = list.length ? list.map((it) => {
      const cls = it.tier === "S" ? "tS" : (it.tier === "A" ? "tA" : "");
      return `
        <div class="meta-row" style="background:var(--fill);border-radius:14px;padding:10px 12px">
          <div class="tier-badge ${cls}">${esc(it.tier)}</div>
          <div class="meta-main">
            <div class="meta-name">${esc(it.name)} <span class="stat-sub">${esc(it.cat)}</span></div>
            <div class="meta-core">${esc(it.recipe)} · 추천: ${esc(it.holder)}</div>
          </div>
          <div class="meta-right">
            <div class="meta-avg">${Number(it.avg).toFixed(2)}등</div>
            <div class="meta-sub">TOP4 ${it.top4}%</div>
          </div>
        </div>
      `;
    }).join("") : `<div class="empty">아이템 정보가 없어요.</div>`;
  }

  const TRAIT_AUGMENTS = [
    { trait: "True Damage", augs: ["고통을 열정으로", "True Damage 왕관", "True Damage 머리띠", "True Damage 프리즘 투어"] },
    { trait: "무법자", augs: ["간 큰 도박", "무법자 왕관", "무법자 머리띠"] },
    { trait: "신속타격대", augs: ["신속타격대 왕관", "난도질", "신속타격대 머리띠"] },
    { trait: "Ionic Spark", augs: ["하늘을 수놓는 불꽃", "하나된 마음으로", "Ionic Spark 왕관", "Ionic Spark 머리띠", "Ionic Spark 프리즘 투어", "Ionic Spark 프리즘 투어+", "영원히 불타는 빛"] },
    { trait: "매니저", augs: ["매니지먼트의 길", "매니지먼트의 길+", "투자자 관리", "투자자 관리+"] },
    { trait: "HEARTSTEEL", augs: ["HEARTSTEEL 왕관", "위대한 솔로", "HEARTSTEEL 머리띠", "HEARTSTEEL 프리즘 투어", "HEARTSTEEL 프리즘 투어+", "소규모 팀"] },
    { trait: "K/DA", augs: ["거친 질주", "별의 힘", "K/DA 머리띠", "K/DA 왕관", "K/DA 프리즘 투어", "K/DA 프리즘 투어+"] },
    { trait: "펜타킬", augs: ["펜타킬 왕관", "폭풍의 결집", "펜타킬 머리띠", "펜타킬 프리즘 투어", "펜타킬 프리즘 투어+"] },
    { trait: "클래식", augs: ["클래식 왕관", "불멸로 남을 무대", "클래식 머리띠"] },
    { trait: "재즈", augs: ["재즈 왕관", "이거나 들어봐", "재즈 머리띠"] },
    { trait: "일류 비트", augs: ["일류 비트 왕관", "일류 비트 머리띠"] },
    { trait: "스타 제조기", augs: ["스타 제조기 왕관", "스타 제조기 머리띠"] },
    { trait: "안무가", augs: ["안무가 머리띠", "안무가 왕관", "댄스 파티"] },
    { trait: "비치 팝", augs: ["비치 팝 왕관", "비치 팝 머리띠", "발굴된 보물"] },
    { trait: "락", augs: ["락 머리띠", "락 왕관", "사신", "밤새도록 락"] },
    { trait: "비전 마법사", augs: ["비전 마법사 머리띠", "비전 마법사 왕관"] },
    { trait: "학살자", augs: ["학살자 머리띠", "학살자 왕관"] },
    { trait: "신동", augs: ["투자자 관리", "투자자 관리+"] },
    { trait: "하이퍼팝", augs: ["새로고침.exe"] },
  ];

  function renderAugments() {
    const listEl = $("augList");
    if (!listEl) return;
    const rawQ = state.augQuery.trim();
    const q = rawQ.toLowerCase();
    const koFromEng = rawQ && /^[a-zA-Z\s]+$/.test(rawQ) ? engToKo(rawQ) : "";
    const isChoseong = rawQ && /^[ㄱ-ㅎ\s]+$/.test(rawQ);
    const clearBtn = $("augClearBtn");
    const hintEl = $("augSearchHint");
    if (clearBtn) clearBtn.style.display = rawQ ? "inline-flex" : "none";
    if (hintEl) {
      if (koFromEng) {
        hintEl.style.display = "block";
        hintEl.textContent = `영타 자동 변환: "${koFromEng}"로 검색 중`;
      } else {
        hintEl.style.display = "none";
        hintEl.textContent = "";
      }
    }

    const source = (window.AUGMENTS_DATA && window.AUGMENTS_DATA.length) ? window.AUGMENTS_DATA : [];
    const metaEl = $("augMeta");

    if (state.augRarity === "synergy") {
      const byName = Object.fromEntries(source.map((a) => [a.name, a]));
      const tierOrd = { S: 0, A: 1, B: 2, C: 3 };
      const groups = TRAIT_AUGMENTS.map((g) => {
        const items = g.augs
          .map((nm) => byName[nm] || { name: nm, tier: "-", rarity: "-", effect: "" })
          .filter((a) => state.augTier === "all" || a.tier === state.augTier)
          .sort((x, y) => (tierOrd[x.tier] ?? 9) - (tierOrd[y.tier] ?? 9));
        return { trait: g.trait, items };
      }).filter((g) => {
        if (!g.items.length) return false;
        if (!q) return true;
        const hay = `${g.trait} ${g.items.map((x) => x.name).join(" ")}`.toLowerCase();
        return hay.includes(q)
          || (koFromEng && hay.includes(koFromEng.toLowerCase()))
          || (isChoseong && getChoseong(hay).includes(rawQ.replace(/\s+/g, "")));
      });
      if (metaEl) metaEl.textContent = `${groups.length}개 시너지`;
      listEl.innerHTML = groups.length ? groups.map((g) => `
        <div class="guide-item">
          <div class="guide-top" style="margin-bottom:6px">
            <div class="guide-name">${esc(g.trait)}</div>
            <span class="guide-sub">${g.items.length}개</span>
          </div>
          <div class="guide-items" style="margin-top:0">
            ${g.items.map((a) => {
              const bg = a.tier === "S" ? "var(--bad-bg)" : (a.tier === "A" ? "var(--warn-bg)" : (a.tier === "B" ? "rgb(59 130 246 / .14)" : "var(--card)"));
              const fg = a.tier === "S" ? "var(--bad)" : (a.tier === "A" ? "var(--warn)" : (a.tier === "B" ? "#2563EB" : "var(--quiet)"));
              return `<span class="mini-tag" style="background:${bg};color:${fg}">${esc(a.tier)} · ${esc(a.name)}</span>`;
            }).join("")}
          </div>
        </div>
      `).join("") : `<div class="empty">조건에 맞는 시너지 증강이 없어요.</div>`;
      return;
    }

    const list = source.filter((a) => {
      if (state.augRarity !== "all" && a.rarity !== state.augRarity) return false;
      if (state.augTier !== "all" && a.tier !== state.augTier) return false;
      if (q) {
        const hay = `${a.name} ${a.effect} ${a.fit} ${a.rarity} ${a.tier}`.toLowerCase();
        const matchRaw = hay.includes(q);
        const matchEngKo = koFromEng && hay.includes(koFromEng.toLowerCase());
        const matchCho = isChoseong && getChoseong(`${a.name} ${a.fit}`).includes(rawQ.replace(/\s+/g, ""));
        if (!matchRaw && !matchEngKo && !matchCho) return false;
      }
      return true;
    });
    if (metaEl) metaEl.textContent = `${list.length}개`;
    listEl.innerHTML = list.length ? list.map((a) => {
      const cls = a.tier === "S" ? "tSp" : (a.tier === "A" ? "tS" : (a.tier === "B" ? "tA" : ""));
      return `
        <div class="guide-item">
          <div class="guide-top">
            <div class="guide-name">
              <span class="tier-badge ${cls}" style="width:26px;height:26px;font-size:11px;border-radius:8px">${esc(a.tier)}</span>
              <span>${esc(a.name)}</span>
            </div>
            <span class="pill ${a.rarity === "프리즘" ? "bad" : (a.rarity === "골드" ? "warn" : "good")}">${esc(a.rarity)}</span>
          </div>
          <div class="guide-sub" style="margin-bottom:4px">${esc(a.effect)}</div>
          <div class="mini-tag" style="display:inline-block">${esc(a.fit)}</div>
        </div>
      `;
    }).join("") : `<div class="empty">조건에 맞는 증강체가 없어요.</div>`;
  }

  function init() {
    const champSearch = $("champSearch");
    if (!champSearch) return;

    const syncChampSearch = () => {
      state.champQuery = champSearch.value || "";
      renderChampions();
    };
    ["input", "compositionend", "keyup", "change"].forEach((evt) => {
      champSearch.addEventListener(evt, syncChampSearch);
    });
    const champClear = $("champClearBtn");
    if (champClear) {
      champClear.addEventListener("click", () => {
        champSearch.value = "";
        state.champQuery = "";
        renderChampions();
        champSearch.focus();
      });
    }
    document.querySelectorAll("#champFilter .chip").forEach((b) => {
      b.addEventListener("click", () => {
        document.querySelectorAll("#champFilter .chip").forEach((x) => x.classList.toggle("active", x === b));
        state.champCost = b.dataset.val || "all";
        renderChampions();
      });
    });

    document.querySelectorAll("#itemFilter .chip").forEach((b) => {
      b.addEventListener("click", () => {
        document.querySelectorAll("#itemFilter .chip").forEach((x) => x.classList.toggle("active", x === b));
        state.itemCat = b.dataset.val || "all";
        renderItemGuide();
      });
    });

    document.querySelectorAll("#augFilter .chip").forEach((b) => {
      b.addEventListener("click", () => {
        document.querySelectorAll("#augFilter .chip").forEach((x) => x.classList.toggle("active", x === b));
        state.augRarity = b.dataset.val || "all";
        renderAugments();
      });
    });
    document.querySelectorAll("#augTierFilter .chip").forEach((b) => {
      b.addEventListener("click", () => {
        document.querySelectorAll("#augTierFilter .chip").forEach((x) => x.classList.toggle("active", x === b));
        state.augTier = b.dataset.val || "all";
        renderAugments();
      });
    });
    const augSearch = $("augSearch");
    if (augSearch) {
      const syncAugSearch = () => {
        state.augQuery = augSearch.value || "";
        renderAugments();
      };
      ["input", "compositionend", "keyup", "change"].forEach((evt) => {
        augSearch.addEventListener(evt, syncAugSearch);
      });
      const augClear = $("augClearBtn");
      if (augClear) {
        augClear.addEventListener("click", () => {
          augSearch.value = "";
          state.augQuery = "";
          renderAugments();
          augSearch.focus();
        });
      }
    }

    renderChampions();
    renderItemGuide();
    renderAugments();
  }

  window.renderTftGuide = function () {
    renderChampions();
    renderItemGuide();
    renderAugments();
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
