(function(){
const C = window.STORY_COLORS, INK = "#15131F", PAPER = "#F3F1FB";
const esc = s => String(s == null ? "" : s).replace(/[&<>"]/g, c => ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;" })[c]);
const fmt = n => Number(n || 0).toLocaleString("en-US");

const THEMES = ["classic", "pop", "aura"];
const NAMES = { en: { classic: "Classic", pop: "Pop", aura: "Aura" }, id: { classic: "Klasik", pop: "Pop", aura: "Aura" } };
const PAL = {
  classic: [{ bg: C.good }, { bg: C.hard }, { bg: C.easy }, { bg: C.plum }],
  pop: [
    { bg: "#FF4FA3", fg: INK, s1: "#FFD23F", s2: "#3D5AFE", s3: "#2DE38E" },
    { bg: "#3D5AFE", fg: PAPER, s1: "#C6F432", s2: "#FF4FA3", s3: "#FFC53D" },
    { bg: "#C6F432", fg: INK, s1: "#FF4F6D", s2: "#7B61FF", s3: "#3D5AFE" },
    { bg: "#FF7A2F", fg: INK, s1: "#9B6BFF", s2: "#FFD23F", s3: "#2DE38E" }
  ],
  aura: [
    { bg: "#0E0B1A", fg: PAPER, s1: "#FF4FA3", s2: "#7B61FF", s3: "#FFB43A" },
    { bg: "#0E0B1A", fg: PAPER, s1: "#2DE38E", s2: "#3D5AFE", s3: "#C6F432" },
    { bg: "#0E0B1A", fg: PAPER, s1: "#FF7A2F", s2: "#FF4FA3", s3: "#FFD23F" },
    { bg: "#0E0B1A", fg: PAPER, s1: "#7B61FF", s2: "#3DD9EB", s3: "#FF4FA3" }
  ]
};

const L = {
  en: { reviews: "Reviews", hours: "Hours", active: "Active days", streak: "Best streak", retention: "Retention",
        bestM: m => m === "year" ? "Best month" : "Best week", newCards: "New cards", topDecks: "Most reviewed decks",
        foot: "Made with Anki Wrapped · add-on", leagueT: n => `${n} league`, board: "Leaderboard", d31: "Rank · 31 days" },
  id: { reviews: "Review", hours: "Jam", active: "Hari aktif", streak: "Streak maks", retention: "Retensi",
        bestM: m => m === "year" ? "Bulan top" : "Minggu top", newCards: "Kartu baru", topDecks: "Deck paling sering",
        foot: "Dibuat dengan add-on Anki Wrapped", leagueT: n => `Liga ${n}`, board: "Leaderboard", d31: "Rank · 31 hari" }
};

function renderCard(o){
  const theme = PAL[o.theme] ? o.theme : "classic", p = PAL[theme][(o.style || 0) % 4];
  const d = o.d, mode = d.mode, t = L[o.lang] || L.en;
  const lg = d.league && o.league !== false ? leagueStanding(d.league) : null;
  const scope = d.league ? (d.league.scope || "league") : null;
  const per = (PERSONA[(d.persona || {}).key] || PERSONA.steady)[o.lang === "id" ? "id" : "en"][0];
  const ret = d.retention && d.retention.true != null ? d.retention.true + "%" : "—";
  const best = mode === "year" ? d.best.name.slice(0, 3) : d.best.name.split(" ")[0];
  const deckName = (k, i) => o.hideDecks ? `Deck ${i + 1}` : esc(k.name.split("::").pop());
  const tile = (label, long, short, cls = "") => `<div class="${cls}"><small>${label}</small><b><span class="long">${long}</span><span class="short">${short == null ? long : short}</span></b></div>`;
  const hm = mode === "year" ? (d.heat || []).map(v => `<i class="${v === -1 ? "nx" : v === -2 ? "fu" : "l" + v}"></i>`).join("") : "";
  const top3 = (d.decks || []).slice(0, 3), topPct = top3.length ? Math.max(1, top3[0].pct) : 1;
  const basis31 = d.league && d.league.basis === "31d";
  const chip = lg
    ? `<div class="rk${lg.exact && lg.rank >= 1000 ? " wide" : ""}"><b>${lg.exact ? "#" + lg.rank : "Top " + lg.top + "%"}</b><small>${esc(String(d.league.name).toUpperCase())}</small></div>`
    : "";
  const leagueTile = lg
    ? tile(scope === "league" ? t.leagueT(d.league.name) : basis31 ? t.d31 : t.board,
           lg.exact ? "#" + fmt(lg.rank) + (scope === "league" ? "/" + lg.total : "") : "Top " + lg.top + "%", null, "x")
    : tile("Again", d.buttons.again + "%", null, "x");
  const vars = theme === "classic" ? `background:${p.bg}` : `background:${p.bg};--bg:${p.bg};--fg:${p.fg};--s1:${p.s1};--s2:${p.s2};--s3:${p.s3}`;
  const decor = theme === "classic" ? "" : `<div class="pz" aria-hidden="true"><i class="z1"></i><i class="z2"></i><i class="z3"></i><i class="z4"></i></div>`;
  return `<div class="card ${theme === "classic" ? "" : theme + " "}${o.size}" id="card" style="${vars}">
    ${decor}
    <div class="hd">${o.avatar("av")}<div class="nm">${esc(d.profile)}<small>Anki Wrapped · ${esc(d.period.label)}</small></div>${chip}</div>
    <div class="g">
      ${tile(t.reviews, fmt(d.reviews), d.reviews >= 10000 ? (d.reviews / 1000).toFixed(1) + "k" : null)}
      ${tile(t.hours, `${d.time.h}h ${d.time.m}m`, `${d.time.h + (d.time.m >= 30 ? 1 : 0)}h`)}
      ${tile(t.active, d.activeDays)}
      ${tile(t.streak, d.streak.longest + "d")}
      ${tile(t.retention, ret)}
      ${tile(t.bestM(mode), esc(best))}
      ${tile(t.newCards, fmt(d.learned.newCards), null, "x")}
      ${leagueTile}
    </div>
    <div class="per">${esc(per)}</div>
    ${top3.length ? `<div class="dk"><small>${t.topDecks}</small>${top3.map((k, i) => `<div class="dr"><span><em>#${i + 1}</em>${deckName(k, i)}</span><b>${k.pct}%</b><i><u style="width:${Math.round(k.pct / topPct * 100)}%"></u></i></div>`).join("")}</div>` : ""}
    ${hm ? `<div class="hm">${hm}</div>` : ""}
    <div class="ft"><span>${t.foot}</span><span>#AnkiWrapped</span></div>
  </div>`;
}

window.AWThemes = {
  list: THEMES,
  name: (theme, lang) => (NAMES[lang] || NAMES.en)[theme] || theme,
  swatches(theme){
    return (PAL[theme] || PAL.classic).map(p => theme === "aura" ? `linear-gradient(135deg, ${p.s1}, ${p.s2})` : p.bg);
  },
  renderCard
};

const POP_BG = { [C.ink]: INK, [C.paper]: "#FFF4E2", [C.again]: "#FF4F6D", [C.hard]: "#FFC53D", [C.good]: "#2DE38E", [C.easy]: "#3D5AFE", [C.plum]: "#9B6BFF" };
const POP_ACC = ["#FF4FA3", "#FFD23F", "#3D5AFE", "#C6F432", "#FF7A2F", "#9B6BFF", "#2DE38E"];

window.storyLook = function(theme, s, i){
  if (theme === "pop") {
    const bg = POP_BG[s.bg] || s.bg, acc = POP_ACC.filter(x => x !== bg);
    const c1 = acc[i % acc.length], c2 = acc[(i + 2) % acc.length], c3 = acc[(i + 4) % acc.length];
    return { bg, dark: !!s.dark, cls: "th-pop",
      decor: `<div class="sdecor pop v${i % 2}" aria-hidden="true" style="--c1:${c1};--c2:${c2};--c3:${c3}"><i class="d1"></i><i class="d2"></i><i class="d3"></i><i class="gr"></i></div>` };
  }
  if (theme === "aura") {
    const tint = { [C.ink]: "#7B61FF", [C.paper]: "#3DD9EB" };
    const c1 = tint[s.bg] || s.bg, c2 = POP_ACC[(i + 3) % POP_ACC.length];
    return { bg: "#0E0B1A", dark: true, cls: "th-aura",
      decor: `<div class="sdecor aura v${i % 2}" aria-hidden="true" style="--c1:${c1};--c2:${c2}"><i class="b1"></i><i class="b2"></i><i class="gr"></i></div>` };
  }
  return { bg: s.bg, dark: !!s.dark, cls: "", decor: "" };
};
})();
