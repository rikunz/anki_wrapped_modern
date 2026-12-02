(function(){
const $ = s => document.querySelector(s);
const C = () => window.STORY_COLORS;
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
const send = msg => { if (window.pycmd) window.pycmd(msg); else setTimeout(() => send(msg), 60); };
const esc = s => String(s == null ? "" : s).replace(/[&<>"]/g, c => ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;" })[c]);
const fmt = n => Number(n || 0).toLocaleString("en-US");

const UI = {
  en: { launch: l => `Unwrap ${l}`, period:"Period", yearly:"Yearly", monthly:"Monthly", decks:"Decks to include", all:"All decks", cards:"cards",
    league:"Show my Leaderboard league", leagueSub: u => `Leaderboard add-on found${u ? ` (${u})` : ""}. Sends your username once to its server. Top % is an estimate.`,
    leagueMissing:"Install Anki Leaderboard (Fix by Shige), AnkiWeb code 175794613, to show your league.",
    hide:"Hide deck names on the share card", hideSub:"Shows “Deck 1, Deck 2…” instead",
    sfx:"Sound effects", sfxSub:"Card flip and reveal sounds on the last screen", test:"Test",
    blocked:"Sound is blocked. Click once anywhere, then press Replay.",
    leagueNA:"No Leaderboard rank yet: the Leaderboard server did not answer, so its last sync failed. Sync the Leaderboard later, then open Anki Wrapped again.",
    music:"Music", musicSub:"Generated live inside Anki. Put your own mp3/ogg in the add-on's user_files/music folder to add tracks.", off:"Music off",
    go:"Unwrap", pp:"Profile picture", ppName:"Display name", ppUpload:"Upload photo", ppChange:"Change photo", ppColor:"Initials color",
    ppHint:"Saved in the add-on folder. Pick a color to switch back to initials.",
    data: p => `Data · ${p}`, sumT: (n, p) => `${n}'s Anki Wrapped ${p}`, save:"Save PNG", copy:"Copy image", replay:"Replay", settings:"Settings",
    style:"Style", size:"Size", saved:"Saved ✓", copied:"Image copied ✓", failed:"Could not save the image", errT:"Something went wrong", back:"Back",
    reviews:"Reviews", hours:"Hours", active:"Active days", streak:"Best streak", retention:"Retention", bestM: m => m === "year" ? "Best month" : "Best week",
    leagueT: n => `${n} league`, newCards:"New cards", topDecks:"Most reviewed decks", foot:"Made with Anki Wrapped · add-on", noData:"No reviews in this period yet." },
  id: { launch: l => `Buka rekap ${l}`, period:"Periode", yearly:"Tahunan", monthly:"Bulanan", decks:"Deck yang dihitung", all:"Semua deck", cards:"kartu",
    league:"Tampilkan liga Leaderboard", leagueSub: u => `Add-on Leaderboard terdeteksi${u ? ` (${u})` : ""}. Username dikirim sekali ke servernya. Top % adalah perkiraan.`,
    leagueMissing:"Pasang Anki Leaderboard (Fix by Shige), kode AnkiWeb 175794613, untuk menampilkan liga.",
    hide:"Sembunyikan nama deck di kartu share", hideSub:"Ditulis “Deck 1, Deck 2…”",
    sfx:"Efek suara", sfxSub:"Suara kartu dibalik dan efek reveal di layar terakhir", test:"Tes",
    blocked:"Suara diblokir. Klik sekali di mana saja, lalu tekan Ulangi.",
    leagueNA:"Rank Leaderboard belum ada: server Leaderboard tidak merespons, jadi sync terakhirnya gagal. Sync Leaderboard nanti, lalu buka Anki Wrapped lagi.",
    music:"Musik", musicSub:"Dibuat langsung di dalam Anki. Taruh mp3/ogg sendiri di folder user_files/music add-on untuk menambah lagu.", off:"Tanpa musik",
    go:"Buka", pp:"Foto profil", ppName:"Nama tampilan", ppUpload:"Unggah foto", ppChange:"Ganti foto", ppColor:"Warna inisial",
    ppHint:"Disimpan di folder add-on. Pilih warna untuk kembali ke inisial.",
    data: p => `Data · ${p}`, sumT: (n, p) => `Anki Wrapped ${p} milik ${n}`, save:"Simpan PNG", copy:"Salin gambar", replay:"Ulangi", settings:"Pengaturan",
    style:"Gaya", size:"Ukuran", saved:"Tersimpan ✓", copied:"Gambar tersalin ✓", failed:"Gambar gagal disimpan", errT:"Ada yang error", back:"Kembali",
    reviews:"Review", hours:"Jam", active:"Hari aktif", streak:"Streak maks", retention:"Retensi", bestM: m => m === "year" ? "Bulan top" : "Minggu top",
    leagueT: n => `Liga ${n}`, newCards:"Kartu baru", topDecks:"Deck paling sering", foot:"Dibuat dengan add-on Anki Wrapped", noData:"Belum ada review di periode ini." }
};

const S = { init:null, lang:"en", mode:"year", year:null, month:null, deckIds:null, opts:{}, profile:{}, stories:[], i:-1, t:0,
            paused:false, launcher:true, data:null, card:{ style:0, size:"r916" }, loadingAt:0 };
let stage, box, raf = 0, last = 0;
const U = () => UI[S.lang] || UI.en;

const PP = () => [C().ink, C().again, C().good, C().easy, C().plum];
function initialsOf(n){ const w = String(n || "?").trim().split(/\s+/).filter(Boolean); if (!w.length) return "?"; return (w[0][0] + (w.length > 1 ? w[w.length-1][0] : (w[0][1] || ""))).toUpperCase(); }
const hasPhoto = () => S.profile.mode === "photo" && !!S.profile.img;
const ppHTML = cls => `<div class="${cls}" style="background:${hasPhoto() ? C().ink : PP()[S.profile.color] || C().ink};color:${hasPhoto() || !S.profile.color ? "#F3F1FB" : "#15131F"}">${hasPhoto() ? `<img src="${S.profile.img}" alt="">` : esc(initialsOf(S.profile.name))}</div>`;
const saveProfile = () => send("profile:" + JSON.stringify({ name: S.profile.name, mode: S.profile.mode, color: S.profile.color }));
const saveOpts = () => send("options:" + JSON.stringify(S.opts));

function tracks(){ return [...AWMusic.tracks(), ...(S.init.customMusic || []), { id:"off", label: U().off }]; }
function musicLabel(){ const t = tracks().find(x => x.id === S.opts.music); return t ? t.label : U().off; }

function fit(){ const s = Math.min(innerWidth / 390, innerHeight / 844); box.style.width = 390*s + "px"; box.style.height = 844*s + "px"; stage.style.transform = `scale(${s})`; }

function periodLabel(){ return S.mode === "year" ? String(S.year) : (S.init.months.find(m => m.y === S.month.y && m.m === S.month.m) || S.init.defaultMonth).label; }
function openLauncher(){
  stopClock(); AWMusic.stop(); S.launcher = true; S.i = -1;
  const u = U(), I = S.init;
  stage.className = "stage"; stage.style.background = C().paper;
  const months = I.months.some(m => m.y === I.defaultMonth.y && m.m === I.defaultMonth.m) ? I.months : [I.defaultMonth, ...I.months];
  const periodOpts = S.mode === "year"
    ? I.years.map(y => `<option value="${y}" ${y === S.year ? "selected" : ""}>${y}</option>`).join("")
    : months.map(m => `<option value="${m.y}-${m.m}" ${m.y === S.month.y && m.m === S.month.m ? "selected" : ""}>${esc(m.label)}</option>`).join("");
  const sel = id => S.deckIds === null || S.deckIds.includes(id);
  stage.innerHTML = `<div class="launch live">
    <div class="eyebrow" style="padding:0">Anki Wrapped</div>
    <h2>${esc(u.launch(periodLabel()))}</h2>
    <div><div class="lbl">${u.pp}</div>
      <div class="pprow"><div id="pp-prev">${ppHTML("ppv")}</div>
        <div class="ppcol"><input type="text" id="pp-name" value="${esc(S.profile.name)}" maxlength="24" aria-label="${u.ppName}" placeholder="${u.ppName}">
          <div class="pprow" style="gap:6px"><button class="ppbtn" id="pp-photo">${hasPhoto() ? u.ppChange : u.ppUpload}</button>
            ${PP().map((c,k) => `<button class="ppre" data-ppc="${k}" style="background:${c};color:${k ? "#15131F" : "#F3F1FB"}" aria-pressed="${!hasPhoto() && S.profile.color === k}" aria-label="${u.ppColor} ${k+1}">${esc(initialsOf(S.profile.name))}</button>`).join("")}</div></div></div>
      <div class="pphint">${u.ppHint}</div></div>
    <div><div class="lbl">${u.period}</div><div class="segl"><button id="l-year" aria-pressed="${S.mode === "year"}">${u.yearly}</button><button id="l-month" aria-pressed="${S.mode === "month"}">${u.monthly}</button></div>
      <select id="l-period" style="margin-top:8px" aria-label="${u.period}">${periodOpts}</select></div>
    <div><div class="lbl">${u.decks}</div><div class="tree">
      <label><input type="checkbox" id="d-all" ${S.deckIds === null ? "checked" : ""}> <b>${u.all}</b></label>
      ${I.decks.map(d => `<label class="i${Math.min(d.depth, 1) + 1}" style="padding-left:${20 + d.depth * 18}px"><input type="checkbox" data-deck="${d.id}" data-name="${esc(d.name)}" ${sel(d.id) ? "checked" : ""}> ${esc(d.short)}<span>${fmt(d.cards)}</span></label>`).join("")}
    </div></div>
    <label class="opt"><input type="checkbox" id="o-league" ${S.opts.league && I.leaderboard.detected ? "checked" : ""} ${I.leaderboard.detected ? "" : "disabled"}><span>${u.league}<small>${I.leaderboard.detected ? esc(u.leagueSub(I.leaderboard.username)) : u.leagueMissing}</small></span></label>
    <label class="opt"><input type="checkbox" id="o-hide" ${S.opts.hideDecks ? "checked" : ""}><span>${u.hide}<small>${u.hideSub}</small></span></label>
    <div class="pprow" style="gap:8px;flex-wrap:nowrap"><label class="opt" style="flex:1"><input type="checkbox" id="o-sfx" ${S.opts.sfx !== false ? "checked" : ""}><span>${u.sfx}<small>${u.sfxSub}</small></span></label><button class="ppbtn" id="o-sfx-test" type="button">▶ ${u.test}</button></div>
    <div><div class="lbl">${u.music}</div><select id="o-music">${tracks().map(t => `<option value="${esc(t.id)}" ${t.id === S.opts.music ? "selected" : ""}>${esc(t.label)}</option>`).join("")}</select><div class="pphint">${u.musicSub}</div></div>
    <button class="go" id="l-go">${u.go} →</button>
    <div class="pphint" style="text-align:center;margin-top:-4px">Anki Wrapped ${esc(I.version || "")}</div>
  </div>`;
  $("#l-year").onclick = () => { S.mode = "year"; openLauncher(); };
  $("#l-month").onclick = () => { S.mode = "month"; openLauncher(); };
  $("#l-period").onchange = e => { if (S.mode === "year") S.year = +e.target.value; else { const [y, m] = e.target.value.split("-").map(Number); S.month = { y, m }; } $(".launch h2").textContent = U().launch(periodLabel()); };
  const boxes = () => [...stage.querySelectorAll("[data-deck]")];
  const syncDecks = () => { const on = boxes().filter(b => b.checked); $("#d-all").checked = on.length === boxes().length; S.deckIds = $("#d-all").checked ? null : on.map(b => +b.dataset.deck); };
  $("#d-all").onchange = e => { boxes().forEach(b => b.checked = e.target.checked); syncDecks(); };
  boxes().forEach(b => b.onchange = () => { boxes().filter(x => x.dataset.name.startsWith(b.dataset.name + "::")).forEach(x => x.checked = b.checked); syncDecks(); });
  $("#o-league").onchange = e => { S.opts.league = e.target.checked; saveOpts(); };
  $("#o-hide").onchange = e => { S.opts.hideDecks = e.target.checked; saveOpts(); };
  $("#o-sfx").onchange = e => { S.opts.sfx = e.target.checked; saveOpts(); };
  $("#o-sfx-test").onclick = () => {
    const st = AWMusic.test();
    send("log:" + JSON.stringify({ event: "test", result: st, audio: AWMusic.state() }));
    toast(String(st).startsWith("error") ? st : "♪ audio: " + AWMusic.state());
  };
  $("#o-music").onchange = e => { S.opts.music = e.target.value; saveOpts(); };
  $("#pp-name").oninput = e => { S.profile.name = e.target.value; $("#pp-prev").innerHTML = ppHTML("ppv"); stage.querySelectorAll(".ppre").forEach(b => b.textContent = initialsOf(S.profile.name)); };
  $("#pp-name").onchange = saveProfile;
  $("#pp-photo").onclick = () => send("pickPhoto");
  stage.querySelectorAll("[data-ppc]").forEach(b => b.onclick = () => { S.profile.mode = "initials"; S.profile.color = +b.dataset.ppc; saveProfile(); openLauncher(); });
  $("#l-go").onclick = unwrap;
}

function unwrap(){
  if (S.deckIds && !S.deckIds.length) return;
  S.launcher = false; S.data = null; S.paused = false;
  S.stories = buildStories({ mode: S.mode, period: { label: periodLabel() }, profile: S.profile.name, reviews: 0 }, S.lang, {}).filter(s => s.id === "loading");
  S.stories[0].dur = Infinity;
  S.loadingAt = performance.now();
  AWMusic.play(S.opts.music);
  if (S.opts.sfx !== false) AWMusic.prepare();
  go(0);
  send("unwrap:" + JSON.stringify({ mode: S.mode, year: S.mode === "year" ? S.year : S.month.y, month: S.mode === "month" ? S.month.m : null,
    deckIds: S.deckIds, league: S.opts.league && S.init.leaderboard.detected, hideDecks: S.opts.hideDecks, music: S.opts.music, lang: S.lang }));
}
function start(data){
  const wait = Math.max(0, 2600 - (performance.now() - S.loadingAt));
  setTimeout(() => {
    S.data = { ...data, profile: S.profile.name || "Anki", initials: initialsOf(S.profile.name) };
    S.stories = buildStories(S.data, S.lang, { league: !!data.league, avatarHTML: ppHTML("pp"), hideContent: false }).filter(s => s.id !== "loading");
    go(0);
  }, wait);
}
function showError(msg){
  stopClock(); AWMusic.stop();
  stage.className = "stage"; stage.style.background = C().paper;
  stage.innerHTML = `<div class="launch live"><div class="eyebrow" style="padding:0">Anki Wrapped</div><h2>${U().errT}</h2><p style="font-size:14px;line-height:1.45">${esc(msg)}</p><button class="go" id="e-back">← ${U().back}</button></div>`;
  $("#e-back").onclick = openLauncher;
}

function go(i){
  i = Math.max(0, Math.min(i, S.stories.length - 1));
  if (i === S.i && S.stories[i].summary && stage.querySelector(".sum")) return;
  S.i = i; S.t = 0;
  const s = S.stories[i];
  stage.className = "stage" + (s.dark ? " dark" : "") + (S.paused ? " paused" : "");
  stage.style.setProperty("--bg-s", s.bg); stage.style.background = s.bg;
  const bars = S.stories.filter(x => x.inBar !== false);
  const label = S.data ? S.data.period.label : periodLabel();
  stage.innerHTML = (s.inBar === false ? "" : `<div class="bars">${bars.map(b => `<i><b></b></i>`).join("")}</div>
    <div class="s-top"><span>Anki Wrapped · ${esc(label)}</span><span class="ic"><button class="live" id="s-music" title="${esc(musicLabel())}" aria-label="Music: ${esc(musicLabel())}">${S.opts.music !== "off" ? "♪" : "–"}</button><button class="live" id="s-pause" aria-label="Pause">${S.paused ? "▶" : "❚❚"}</button><button class="live" id="s-set" title="${U().settings}" aria-label="${U().settings}">⚙</button></span></div>`) +
    `<div class="tap"><div data-dir="-1"></div><div data-dir="1"></div></div>` +
    `<div class="slide">${s.summary ? "" : s.render()}</div>` +
    (s.inBar === false || s.summary || !S.data ? "" : `<div class="foot">${esc(U().data(S.data.period.start + " → " + S.data.period.end))}</div>`);
  if (s.summary) renderSummary();
  wire(); bars_(); if (reduced) S.t = 99; counts(); startClock();
}
function wire(){
  stage.querySelectorAll(".tap>div").forEach(z => {
    let held = false, tm;
    z.onpointerdown = () => { held = false; tm = setTimeout(() => { held = true; setPause(true); }, 260); };
    z.onpointerup = () => { clearTimeout(tm); if (held) { setPause(false); return; } if (S.data) go(S.i + Number(z.dataset.dir)); };
    z.onpointerleave = () => { clearTimeout(tm); if (held) { held = false; setPause(false); } };
  });
  const p = $("#s-pause"); if (p) p.onclick = () => setPause(!S.paused);
  const st = $("#s-set"); if (st) st.onclick = openLauncher;
  const m = $("#s-music"); if (m) m.onclick = () => {
    const ids = tracks().map(t => t.id);
    S.opts.music = ids[(ids.indexOf(S.opts.music) + 1) % ids.length]; saveOpts();
    AWMusic.play(S.opts.music); if (S.paused) AWMusic.pause();
    m.textContent = S.opts.music !== "off" ? "♪" : "–"; m.title = musicLabel(); toast("♪ " + musicLabel());
  };
}
function setPause(v){
  if (v !== S.paused) { if (v) AWMusic.pause(); else AWMusic.resume(); }
  S.paused = v; stage.classList.toggle("paused", v);
  const p = $("#s-pause"); if (p) p.textContent = v ? "▶" : "❚❚";
}
function startClock(){ cancelAnimationFrame(raf); last = performance.now(); raf = requestAnimationFrame(loop); }
function stopClock(){ cancelAnimationFrame(raf); }
function loop(now){
  const dt = (now - last) / 1000; last = now;
  const s = S.stories[S.i];
  if (!S.paused && s) {
    S.t += dt;
    if (s.dur !== Infinity && S.t >= s.dur && S.i < S.stories.length - 1) { go(S.i + 1); return; }
    bars_(); counts();
  }
  raf = requestAnimationFrame(loop);
}
function bars_(){
  const s = S.stories[S.i]; if (!s) return;
  const bars = S.stories.filter(x => x.inBar !== false), cur = bars.indexOf(s);
  stage.querySelectorAll(".bars b").forEach((b, k) => b.style.width = k < cur ? "100%" : k > cur ? "0%" : (s.dur === Infinity ? "100%" : Math.min(100, S.t / s.dur * 100) + "%"));
}
function counts(){
  stage.querySelectorAll("[data-count]").forEach(el => {
    const n = +el.dataset.count, p = Math.max(0, Math.min(1, (S.t - +el.dataset.at) / +el.dataset.dur)), v = n * (1 - Math.pow(1 - p, 3)), dec = +el.dataset.dec;
    el.textContent = dec ? v.toFixed(dec) : Math.round(v).toLocaleString("en-US");
  });
}

const CARD = () => [C().good, C().hard, C().easy, C().plum];
function renderSummary(){
  const d = S.data, u = U(), L = S.lang, mode = d.mode;
  const per = (PERSONA[(d.persona || {}).key] || PERSONA.steady)[L][0];
  const lg = d.league ? leagueStanding(d.league) : null;
  const tile = (label, long, short, cls = "") => `<div class="${cls}"><small>${label}</small><b><span class="long">${long}</span><span class="short">${short == null ? long : short}</span></b></div>`;
  const hm = mode === "year" ? (d.heat || []).map(v => `<i class="${v === -1 ? "nx" : v === -2 ? "fu" : "l" + v}"></i>`).join("") : "";
  const top3 = (d.decks || []).slice(0, 3), topPct = top3.length ? Math.max(1, top3[0].pct) : 1;
  const deckName = (k, i) => S.opts.hideDecks ? `Deck ${i+1}` : esc(k.name.split("::").pop());
  const ret = d.retention && d.retention.true != null ? d.retention.true + "%" : "—";
  const best = mode === "year" ? d.best.name.slice(0, 3) : d.best.name.split(" ")[0];
  const el = document.createElement("div");
  el.className = "sum live intro";
  el.innerHTML = `
    <div class="sum-bg" aria-hidden="true">${decor()}</div>
    <canvas class="fxc" aria-hidden="true"></canvas>
    <div class="t">${esc(u.sumT(d.profile, d.period.label))}</div>
    ${flipWrap(`<div class="card ${S.card.size}" id="card" style="background:${CARD()[S.card.style]}">
      <div class="hd">${ppHTML("av")}<div class="nm">${esc(d.profile)}<small>Anki Wrapped · ${esc(d.period.label)}</small></div>${lg ? `<div class="rk${lg.exact && lg.rank >= 1000 ? " wide" : ""}"><b>${lg.exact ? "#" + lg.rank : "Top " + lg.top + "%"}</b><small>${String(d.league.name).toUpperCase()}</small></div>` : ""}</div>
      <div class="g">
        ${tile(u.reviews, fmt(d.reviews), d.reviews >= 10000 ? (d.reviews / 1000).toFixed(1) + "k" : null)}
        ${tile(u.hours, `${d.time.h}h ${d.time.m}m`, `${d.time.h + (d.time.m >= 30 ? 1 : 0)}h`)}
        ${tile(u.active, d.activeDays)}
        ${tile(u.streak, d.streak.longest + "d")}
        ${tile(u.retention, ret)}
        ${tile(u.bestM(mode), esc(best))}
        ${tile(u.newCards, fmt(d.learned.newCards), null, "x")}
        ${lg ? tile((d.league.scope || "league") === "league" ? u.leagueT(d.league.name) : "Leaderboard", lg.exact ? "#" + Number(lg.rank).toLocaleString("en-US") + ((d.league.scope || "league") === "league" ? "/" + lg.total : "") : "Top " + lg.top + "%", null, "x") : tile("Again", d.buttons.again + "%", null, "x")}
      </div>
      <div class="per">${esc(per)}</div>
      ${top3.length ? `<div class="dk"><small>${u.topDecks}</small>${top3.map((k,i) => `<div class="dr"><span><em>#${i+1}</em>${deckName(k,i)}</span><b>${k.pct}%</b><i><u style="width:${Math.round(k.pct / topPct * 100)}%"></u></i></div>`).join("")}</div>` : ""}
      ${hm ? `<div class="hm">${hm}</div>` : ""}
      <div class="ft"><span>${u.foot}</span><span>#AnkiWrapped</span></div>
    </div>`, d)}
    <div class="opts in1" role="group" aria-label="${u.style}">${CARD().map((c,k) => `<button class="sw" style="background:${c}" aria-label="${u.style} ${k+1}" aria-pressed="${k === S.card.style}" data-style="${k}"></button>`).join("")}</div>
    <div class="opts in2" role="group" aria-label="${u.size}">${[["r916","Story 9:16"],["r11","Square 1:1"],["r169","Wide 16:9"]].map(([k,l]) => `<button aria-pressed="${S.card.size === k}" data-size="${k}">${l}</button>`).join("")}</div>
    <div class="acts in3"><button class="p" id="a-save">${u.save}</button><button class="s" id="a-copy">${u.copy}</button><button class="s" id="a-replay">${u.replay}</button></div>`;
  stage.appendChild(el);
  const tap = stage.querySelector(".tap"); if (tap) tap.remove();
  if (S.opts.sfx !== false) {
    const st = AWMusic.reveal();
    send("log:" + JSON.stringify({ event: "reveal", result: st, audio: AWMusic.info(), sound: AWMusic.revealInfo(), ua: navigator.userAgent }));
    if (String(st).startsWith("error")) toast(st);
    else setTimeout(() => { if (AWMusic.state() !== "running") toast(U().blocked); }, 800);
  }
  if (!reduced) AWFX.run(el.querySelector(".fxc"), { paused: () => S.paused });
  if (S.opts.league && d.leagueStatus === "unavailable") setTimeout(() => toast(u.leagueNA, 7000), 3200);
  const card = el.querySelector("#card");
  el.querySelectorAll("[data-style]").forEach(b => b.onclick = () => { S.card.style = +b.dataset.style; card.style.background = CARD()[S.card.style]; el.querySelectorAll("[data-style]").forEach(x => x.setAttribute("aria-pressed", x === b)); });
  el.querySelectorAll("[data-size]").forEach(b => b.onclick = () => { S.card.size = b.dataset.size; card.className = "card " + S.card.size; el.querySelectorAll("[data-size]").forEach(x => x.setAttribute("aria-pressed", x === b)); });
  el.querySelector("#a-save").onclick = () => exportCard("save");
  el.querySelector("#a-copy").onclick = () => exportCard("copy");
  el.querySelector("#a-replay").onclick = () => go(0);
}
function decor(){
  const cols = [C().again, C().hard, C().good, C().easy, C().plum, C().paper];
  let h = "";
  for (let i = 0; i < 22; i++) h += `<i style="left:${(i * 37) % 100}%;background:${cols[i % cols.length]};animation-duration:${6 + (i % 5)}s;animation-delay:-${(i * 0.7) % 6}s;--r:${(i * 47) % 360}deg"></i>`;
  return h + `<b class="sp" style="left:8%;top:18%"></b><b class="sp" style="right:10%;top:30%;--s:.6"></b><b class="sp" style="left:14%;bottom:14%;--s:.8"></b><b class="sp" style="right:16%;bottom:20%;--s:.5"></b><span class="ring"></span><span class="burst"></span>`;
}
function exportCard(action){
  const src = stage.querySelector("#card"); if (!src) return;
  const ov = $("#aw-export"), card = src.cloneNode(true);
  ov.innerHTML = ""; ov.appendChild(card); ov.hidden = false;
  const w = card.offsetWidth, h = card.offsetHeight, z = Math.min(innerWidth / w, innerHeight / h);
  const x = Math.floor((innerWidth - w * z) / 2), y = Math.floor((innerHeight - h * z) / 2);
  Object.assign(card.style, { position: "absolute", left: x + "px", top: y + "px", transformOrigin: "0 0", transform: `scale(${z})` });
  const name = `anki-wrapped-${String(S.data.period.label).toLowerCase().replace(/\s+/g, "-")}-${S.card.size.replace("r", "")}.png`;
  requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(() =>
    send("export:" + JSON.stringify({ action, name, x, y, w: w * z, h: h * z })), 80)));
}
function toast(msg, ms = 2200){
  stage.querySelectorAll(".toast-s").forEach(x => x.remove());
  const t = document.createElement("div"); t.className = "toast-s"; t.textContent = msg; stage.appendChild(t);
  setTimeout(() => t.remove(), ms);
}

window.AW = {
  init(p){
    S.init = p; S.lang = UI[p.lang] ? p.lang : "en"; S.mode = p.mode || "year";
    S.year = p.defaultYear; S.month = { y: p.defaultMonth.y, m: p.defaultMonth.m };
    S.opts = { league: !!p.options.league, hideDecks: !!p.options.hideDecks, music: p.options.music || "lofi", sfx: p.options.sfx !== false };
    S.profile = { ...p.profile };
    stage = $("#stage"); box = $("#stage-box");
    addEventListener("resize", fit); fit();
    addEventListener("pointerdown", () => AWMusic.unlock(), true);
    addEventListener("keydown", () => AWMusic.unlock(), true);
    AWMusic.setVolume(p.options.volume == null ? 0.55 : p.options.volume);
    addEventListener("keydown", e => {
      if (S.launcher || !S.data) return;
      if (e.key === "ArrowRight") { go(S.i + 1); e.preventDefault(); }
      else if (e.key === "ArrowLeft") { go(S.i - 1); e.preventDefault(); }
      else if (e.key === " ") { setPause(!S.paused); e.preventDefault(); }
    });
    if (p.mode) unwrap(); else openLauncher();
    stage.focus();
  },
  start, error: showError,
  setPhoto(url){ if (!url) return; S.profile.img = url; S.profile.mode = "photo"; saveProfile(); if (S.launcher) openLauncher(); },
  exportDone(res){
    const ov = $("#aw-export"); ov.hidden = true; ov.innerHTML = "";
    const u = U(); if (res === "saved") toast(u.saved); else if (res === "copied") toast(u.copied); else if (res === "failed") toast(u.failed);
  }
};
})();
