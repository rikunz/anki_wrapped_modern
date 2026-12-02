(function(){
const $ = s => document.querySelector(s);
const C = window.STORY_COLORS;
const store = { get(k){ try { return localStorage.getItem(k); } catch(e){ return null; } }, set(k,v){ try { localStorage.setItem(k,v); } catch(e){} } };
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;

const state = {
  mode: "year", lang: store.get("aw-lang") || "en",
  opts: { league: true, hideDecks: false, hideContent: false, music: "lofi" },
  stories: [], i: -1, t: 0, paused: false, launcher: true,
  card: { style: 0, size: "r916" },
  profile: (() => { try { return JSON.parse(store.get("aw-profile")) || null; } catch(e){ return null; } })() || { name: "User 1", mode: "initials", color: 0, img: null }
};
const CARD_STYLES = [C.good, C.hard, C.easy, C.plum];

const PP_COLORS = ["#15131F", C.again, C.good, C.easy, C.plum];
const escH = s => String(s).replace(/[&<>"]/g, c => ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;" })[c]);
function initialsOf(n){ const w = String(n || "?").trim().split(/\s+/).filter(Boolean); if (!w.length) return "?"; return (w[0][0] + (w.length > 1 ? w[w.length-1][0] : (w[0][1] || ""))).toUpperCase(); }
const hasPhoto = () => state.profile.mode === "photo" && !!state.profile.img;
const avatarInner = () => hasPhoto() ? `<img src="${state.profile.img}" alt="">` : escH(initialsOf(state.profile.name));
const avatarBg = () => hasPhoto() ? "#15131F" : PP_COLORS[state.profile.color] || PP_COLORS[0];
const avatarFg = () => (hasPhoto() || state.profile.color === 0) ? "#F3F1FB" : "#15131F";
const ppHTML = cls => `<div class="${cls}" style="background:${avatarBg()};color:${avatarFg()}">${avatarInner()}</div>`;
function saveProfile(){ store.set("aw-profile", JSON.stringify(state.profile)); }
function data(){ const d = SAMPLE[state.mode]; return { ...d, profile: state.profile.name || "User 1", initials: initialsOf(state.profile.name) }; }
function loadPhoto(file){
  if (!file || !/^image\//.test(file.type)) return;
  const r = new FileReader();
  r.onload = () => { const img = new Image(); img.onload = () => {
    const s = Math.min(img.width, img.height), cv = document.createElement("canvas"); cv.width = cv.height = 256;
    cv.getContext("2d").drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, 0, 0, 256, 256);
    state.profile.img = cv.toDataURL("image/jpeg", 0.85); state.profile.mode = "photo"; saveProfile(); openLauncher();
  }; img.src = r.result; };
  r.readAsDataURL(file);
}
const stage = $("#stage"), box = $("#stage-box");

new ResizeObserver(() => { stage.style.transform = `scale(${box.clientWidth / 390})`; }).observe(box);

function renderAnki(){
  const L = state.lang;
  $("#anki").innerHTML = `
  <div class="anki-title"><span>User 1 - Anki</span><span class="wbtn" aria-hidden="true"><span>—</span><span>▢</span><span>✕</span></span></div>
  <div class="menubar">
    <div><button aria-expanded="false" disabled>File</button></div>
    <div><button aria-expanded="false" disabled>Edit</button></div>
    <div><button aria-expanded="false" disabled>View</button></div>
    <div><button id="tools-btn" aria-expanded="false" aria-haspopup="menu">Tools</button>
      <div class="menu" id="tools-menu" role="menu" hidden>
        <span class="mi dim">Study Deck… <kbd>/</kbd></span><span class="mi dim">Create Filtered Deck… <kbd>F</kbd></span><hr>
        <span class="mi dim">Check Database</span><span class="mi dim">Check Media…</span><span class="mi dim">Empty Cards…</span><hr>
        <span class="mi dim">Manage Note Types <kbd>Ctrl+Shift+N</kbd></span><hr>
        <span class="mi dim">Add-ons <kbd>Ctrl+Shift+A</kbd></span><hr>
        <div class="mi has-sub" tabindex="0">Anki Wrapped<span class="tag">NEW</span> ▸
          <div class="menu sub" role="menu">
            <button role="menuitem" data-go="year">Yearly Wrapped · 2026 <kbd>Ctrl+Shift+W</kbd></button>
            <button role="menuitem" data-go="month">Monthly Wrapped · November 2026</button>
            <hr>
            <button role="menuitem" data-go="launcher">Choose period & decks…</button>
            <button role="menuitem" data-go="launcher">Profile & settings…</button>
          </div>
        </div>
      </div>
    </div>
    <div><button aria-expanded="false" disabled>Help</button></div>
  </div>
  <div class="toolbar"><span>Decks</span><span>Add</span><span>Browse</span><span>Stats</span><span>Sync</span></div>
  <div class="decks"><table>
    <thead><tr><th>Deck</th><th>New</th><th>Learn</th><th>Due</th></tr></thead>
    <tbody>
      <tr><td>Default</td><td>0</td><td>0</td><td>0</td></tr>
      <tr><td>▾ English</td><td class="n">20</td><td>0</td><td class="d">41</td></tr>
      <tr><td class="sub1">IELTS Vocab</td><td class="n">20</td><td>0</td><td class="d">41</td></tr>
      <tr><td>▾ Japanese</td><td class="n">15</td><td>3</td><td class="d">128</td></tr>
      <tr><td class="sub1">Core 2k/6k</td><td class="n">15</td><td>3</td><td class="d">128</td></tr>
      <tr><td>▾ Kanji</td><td class="n">10</td><td>0</td><td class="d">37</td></tr>
      <tr><td class="sub1">RTK</td><td class="n">10</td><td>0</td><td class="d">37</td></tr>
      <tr><td>▾ Kedokteran</td><td class="n">0</td><td>1</td><td class="d">64</td></tr>
      <tr><td class="sub1">Farmakologi</td><td class="n">0</td><td>1</td><td class="d">64</td></tr>
      <tr><td>▾ UTBK</td><td class="n">5</td><td>0</td><td class="d">12</td></tr>
      <tr><td class="sub1">Biologi</td><td class="n">5</td><td>0</td><td class="d">12</td></tr>
    </tbody></table></div>
  <div class="toast"><span>${L === "id" ? "Rekap <b>November 2026</b> kamu sudah siap." : "Your <b>November 2026</b> recap is ready."}</span><button data-go="month">${L === "id" ? "Buka" : "Open"}</button></div>`;
  const btn = $("#tools-btn"), menu = $("#tools-menu");
  btn.onclick = e => { e.stopPropagation(); const open = menu.hidden; menu.hidden = !open; btn.setAttribute("aria-expanded", open); };
  document.addEventListener("click", () => { menu.hidden = true; btn.setAttribute("aria-expanded","false"); });
  $("#anki").querySelectorAll("[data-go]").forEach(b => b.onclick = e => {
    e.stopPropagation(); menu.hidden = true; btn.setAttribute("aria-expanded","false");
    const g = b.dataset.go;
    if (g === "launcher") openLauncher(); else { setMode(g, false); startStory(); }
  });
  $("#entry-notes").innerHTML = `
    <div class="callout"><h3>Menu Tools → Anki Wrapped</h3><p>Add-on menambah submenu di <b>paling bawah</b> menu Tools (urutan bawaan Anki). Dua shortcut langsung main: <b>Yearly</b> (tahun berjalan, atau tahun lalu kalau sekarang Januari) dan <b>Monthly</b> (bulan terakhir yang sudah selesai). <b>Choose period & decks…</b> membuka launcher.</p></div>
    <div class="callout"><h3>Notifikasi kecil (opsional)</h3><p>Tanggal 1 tiap bulan, dan tanggal 1 Desember untuk tahunan, muncul banner di layar Decks: “Your November recap is ready”. Bisa dimatikan di config. Dipasang lewat <code>gui_hooks.deck_browser_will_render_content</code>.</p></div>
    <div class="callout"><h3>Semua lokal</h3><p>Data dibaca langsung dari <code>collection.anki2</code> lewat <code>mw.col.db</code>. Tidak ada request internet, kecuali user centang opsi liga Leaderboard.</p></div>`;
}

function openLauncher(){
  stopClock(); state.launcher = true; state.i = -1;
  const U = UI[state.lang];
  stage.className = "stage"; stage.style.background = C.paper;
  const decks = [["Japanese",0,"19,808"],["Core 2k/6k",1,"18,322"],["Kedokteran",0,"11,089"],["Farmakologi",1,"11,089"],["English",0,"7,232"],["IELTS Vocab",1,"7,232"],["Kanji",0,"5,786"],["UTBK",0,"2,893"],["Default",0,"0"]];
  stage.innerHTML = `<div class="launch live">
    <div class="eyebrow" style="padding:0">Anki Wrapped</div>
    <h2>${U.launchTitle(state.mode)}</h2>
    <div><div class="lbl">${U.pp}</div>
      <div class="pprow">
        <div id="pp-prev">${ppHTML("ppv")}</div>
        <div class="ppcol">
          <input type="text" id="pp-name" value="${escH(state.profile.name)}" maxlength="24" aria-label="${U.ppName}" placeholder="${U.ppName}">
          <div class="pprow" style="gap:6px">
            <label class="ppbtn" for="pp-file">${hasPhoto() ? U.ppChange : U.ppUpload}</label><input type="file" id="pp-file" accept="image/*" hidden>
            ${PP_COLORS.map((c,k) => `<button class="ppre" data-ppc="${k}" style="background:${c};color:${k === 0 ? "#F3F1FB" : "#15131F"}" aria-pressed="${!hasPhoto() && state.profile.color === k}" aria-label="${U.ppColor} ${k+1}">${escH(initialsOf(state.profile.name))}</button>`).join("")}
          </div>
        </div>
      </div>
      <div class="pphint">${U.ppHint}</div>
    </div>
    <div><div class="lbl">${U.period}</div><div class="segl"><button id="l-year" aria-pressed="${state.mode === "year"}">${U.yearly}</button><button id="l-month" aria-pressed="${state.mode === "month"}">${U.monthly}</button></div></div>
    <div><select id="l-period" aria-label="${U.period}">${state.mode === "year" ? "<option>2026 (1 Jan – 2 Dec)</option><option>2025</option><option>2024</option>" : "<option>November 2026</option><option>October 2026</option><option>September 2026</option><option>December 2026 (so far)</option>"}</select></div>
    <div><div class="lbl">${U.decks}</div><div class="tree">
      <label><input type="checkbox" id="d-all" checked> <b>${U.allDecks}</b><span>48,213</span></label>
      ${decks.map((d,i) => `<label class="i${d[1]+1 === 1 ? 1 : 2}"><input type="checkbox" id="d-${i}" checked> ${d[0]}<span>${d[2]}</span></label>`).join("")}
    </div></div>
    <label class="opt"><input type="checkbox" id="o-league" ${state.opts.league ? "checked" : ""}><span>${U.optLeague}<small>${U.optLeagueSub}</small></span></label>
    <label class="opt"><input type="checkbox" id="o-hide" ${state.opts.hideDecks ? "checked" : ""}><span>${U.optHide}<small>${U.optHideSub}</small></span></label>
    <div><div class="lbl">${U.optMusic}</div><select id="o-music" aria-label="${U.optMusic}">${[...AWMusic.tracks(), { id:"off", label: state.lang === "id" ? "Tanpa musik" : "Music off" }].map(t => `<option value="${t.id}" ${state.opts.music === t.id ? "selected" : ""}>${t.label}</option>`).join("")}</select><div class="pphint">${U.optMusicSub}</div></div>
    <button class="go" id="l-go">${U.go} →</button>
  </div>`;
  $("#l-year").onclick = () => { setMode("year", false); openLauncher(); };
  $("#l-month").onclick = () => { setMode("month", false); openLauncher(); };
  $("#d-all").onchange = e => stage.querySelectorAll(".tree input").forEach(x => x.checked = e.target.checked);
  $("#o-league").onchange = e => state.opts.league = e.target.checked;
  $("#o-hide").onchange = e => state.opts.hideDecks = e.target.checked;
  $("#o-music").onchange = e => state.opts.music = e.target.value;
  AWMusic.stop();
  $("#l-go").onclick = () => startStory();
  $("#pp-name").oninput = e => {
    state.profile.name = e.target.value; saveProfile();
    $("#pp-prev").innerHTML = ppHTML("ppv");
    stage.querySelectorAll(".ppre").forEach(b => b.textContent = initialsOf(state.profile.name));
  };
  $("#pp-file").onchange = e => loadPhoto(e.target.files && e.target.files[0]);
  stage.querySelectorAll("[data-ppc]").forEach(b => b.onclick = () => { state.profile.mode = "initials"; state.profile.color = +b.dataset.ppc; saveProfile(); openLauncher(); });
  $("#dlg-title").textContent = "Anki Wrapped";
  $("#count").textContent = "launcher";
  renderChips(); renderSpec("launcher");
}

let raf = 0, last = 0;
function startStory(){
  state.launcher = false;
  state.stories = buildStories(data(), state.lang, { ...state.opts, avatarHTML: ppHTML("pp") });
  $("#dlg-title").textContent = `Anki Wrapped · ${SAMPLE[state.mode].period.label}`;
  setPause(false);
  AWMusic.play(state.opts.music);
  AWMusic.prepare();
  go(0);
}
function go(i){
  if (i < 0) i = 0;
  if (i >= state.stories.length) i = state.stories.length - 1;
  if (i === state.i && state.stories[i].summary && stage.querySelector(".sum")) return;
  state.i = i; state.t = 0;
  const s = state.stories[i], dark = !!s.dark;
  stage.className = "stage" + (dark ? " dark" : "") + (state.paused ? " paused" : "");
  stage.style.setProperty("--bg-s", s.bg); stage.style.background = s.bg;
  const bars = state.stories.filter(x => x.inBar !== false);
  const d = data();
  stage.innerHTML =
    (s.inBar === false ? "" : `<div class="bars">${bars.map(b => `<i><b data-id="${b.id}"></b></i>`).join("")}</div>
    <div class="s-top"><span>Anki Wrapped · ${d.period.label}</span><span class="ic"><button class="live" id="s-music" aria-label="Music: ${musicLabel()}" title="${musicLabel()}">${state.opts.music !== "off" ? "♪" : "–"}</button><button class="live" id="s-pause" aria-label="Pause">${state.paused ? "▶" : "❚❚"}</button></span></div>`) +
    `<div class="tap"><div data-dir="-1"></div><div data-dir="1"></div></div>` +
    `<div class="slide">${s.summary ? "" : s.render()}</div>` +
    (s.inBar === false || s.summary ? "" : `<div class="foot">${UI[state.lang].data(d.period.start + " → " + d.period.end)}</div>`);
  if (s.summary) renderSummary();
  wireStage();
  updateBars(); renderChips(); renderSpec(s.id);
  $("#count").textContent = `${i + 1} / ${state.stories.length}`;
  if (reduced) state.t = 99;
  tickCounts();
  startClock();
}
function wireStage(){
  stage.querySelectorAll(".tap>div").forEach(z => {
    let down = 0, held = false, timer;
    z.onpointerdown = () => { down = performance.now(); held = false; timer = setTimeout(() => { held = true; setPause(true); }, 260); };
    z.onpointerup = () => { clearTimeout(timer); if (held) { setPause(false); return; } go(state.i + Number(z.dataset.dir)); };
    z.onpointerleave = () => { clearTimeout(timer); if (held) { held = false; setPause(false); } };
  });
  const p = stage.querySelector("#s-pause"); if (p) p.onclick = () => setPause(!state.paused);
  const m = stage.querySelector("#s-music"); if (m) m.onclick = () => {
    const ids = [...AWMusic.tracks().map(t => t.id), "off"];
    state.opts.music = ids[(ids.indexOf(state.opts.music) + 1) % ids.length];
    AWMusic.play(state.opts.music); if (state.paused) AWMusic.pause();
    toast("♪ " + musicLabel()); m.textContent = state.opts.music !== "off" ? "♪" : "–"; m.title = musicLabel();
  };
}
function musicLabel(){ const t = AWMusic.tracks().find(x => x.id === state.opts.music); return t ? t.label : (state.lang === "id" ? "Tanpa musik" : "Music off"); }
function setPause(v){
  if (v !== state.paused) { if (v) AWMusic.pause(); else AWMusic.resume(); }
  state.paused = v; stage.classList.toggle("paused", v);
  $("#btn-pause").textContent = v ? "Play" : "Pause";
  const p = stage.querySelector("#s-pause"); if (p) p.textContent = v ? "▶" : "❚❚";
}
function startClock(){ cancelAnimationFrame(raf); last = performance.now(); raf = requestAnimationFrame(loop); }
function stopClock(){ cancelAnimationFrame(raf); }
function loop(now){
  const dt = (now - last) / 1000; last = now;
  const s = state.stories[state.i];
  if (!state.paused && s) {
    state.t += dt;
    if (s.dur !== Infinity && state.t >= s.dur) { if (state.i < state.stories.length - 1) { go(state.i + 1); return; } }
    updateBars(); tickCounts();
  }
  raf = requestAnimationFrame(loop);
}
function updateBars(){
  const s = state.stories[state.i]; if (!s) return;
  const bars = state.stories.filter(x => x.inBar !== false), cur = bars.indexOf(s);
  stage.querySelectorAll(".bars b").forEach((b, k) => {
    b.style.width = k < cur ? "100%" : k > cur ? "0%" : (s.dur === Infinity ? "100%" : Math.min(100, state.t / s.dur * 100) + "%");
  });
}
function tickCounts(){
  stage.querySelectorAll("[data-count]").forEach(el => {
    const n = +el.dataset.count, at = +el.dataset.at, dur = +el.dataset.dur, dec = +el.dataset.dec;
    const p = Math.max(0, Math.min(1, (state.t - at) / dur)), e = 1 - Math.pow(1 - p, 3);
    const v = n * e;
    el.textContent = dec ? v.toFixed(dec) : Math.round(v).toLocaleString("en-US");
  });
}

function renderSummary(){
  const d = data(), U = UI[state.lang], L = state.lang;
  const lg = state.opts.league && d.league && d.league.detected ? leagueStanding(d.league) : null;
  const per = (PERSONA[d.persona.key] || PERSONA.steady)[L][0];
  const tile = (label, long, short, cls = "") => `<div class="${cls}"><small>${label}</small><b><span class="long">${long}</span><span class="short">${short == null ? long : short}</span></b></div>`;
  const hm = state.mode === "year" ? d.heat.map(v => `<i class="${v === -1 ? "nx" : v === -2 ? "fu" : "l" + v}"></i>`).join("") : "";
  const top3 = (d.decks || []).slice(0, 3), topPct = top3.length ? top3[0].pct : 1;
  const deckName = (k, i) => state.opts.hideDecks ? `Deck ${i+1}` : escH(k.name.split("::").pop());
  const el = document.createElement("div");
  el.className = "sum live intro";
  el.innerHTML = `
    <div class="sum-bg" aria-hidden="true">${sumDecor()}</div>
    <canvas class="fxc" aria-hidden="true"></canvas>
    <div class="t">${U.summaryT(escH(d.profile), escH(d.period.label))}</div>
    ${flipWrap(`<div class="card ${state.card.size}" id="card" style="background:${CARD_STYLES[state.card.style]}">
      <div class="hd">${ppHTML("av")}<div class="nm">${escH(d.profile)}<small>Anki Wrapped · ${escH(d.period.label)}</small></div>${lg ? `<div class="rk${lg.exact && lg.rank >= 1000 ? " wide" : ""}"><b>${lg.exact ? "#" + lg.rank : "Top " + lg.top + "%"}</b><small>${String(d.league.name).toUpperCase()}</small></div>` : ""}</div>
      <div class="g">
        ${tile(U.reviews, d.reviews.toLocaleString("en-US"), d.reviews >= 10000 ? (d.reviews / 1000).toFixed(1) + "k" : null)}
        ${tile(U.hours, `${d.time.h}h ${d.time.m}m`, `${d.time.h + (d.time.m >= 30 ? 1 : 0)}h`)}
        ${tile(U.active, d.activeDays)}
        ${tile(U.streak, d.streak.longest + "d")}
        ${tile(U.retention, d.retention && d.retention.true != null ? d.retention.true + "%" : "—")}
        ${tile(U.bestM(state.mode), state.mode === "year" ? escH(d.best.name.slice(0,3)) : escH(d.best.name.split(" ")[0]))}
        ${tile(U.newCards, d.learned.newCards.toLocaleString("en-US"), null, "x")}
        ${lg ? tile((d.league.scope || "league") === "league" ? U.league(d.league.name) : "Leaderboard", lg.exact ? "#" + Number(lg.rank).toLocaleString("en-US") + ((d.league.scope || "league") === "league" ? "/" + lg.total : "") : "Top " + lg.top + "%", null, "x") : tile("Again", d.buttons.again + "%", null, "x")}
      </div>
      <div class="per">${per}</div>
      ${top3.length ? `<div class="dk"><small>${U.topDecks}</small>${top3.map((k,i) => `<div class="dr"><span><em>#${i+1}</em>${deckName(k,i)}</span><b>${k.pct}%</b><i><u style="width:${Math.round(k.pct / topPct * 100)}%"></u></i></div>`).join("")}</div>` : ""}
      ${hm ? `<div class="hm">${hm}</div>` : ""}
      <div class="ft"><span>${U.cardFoot}</span><span>#AnkiWrapped</span></div>
    </div>`, d)}
    <div class="opts in1" role="group" aria-label="${U.style}">${CARD_STYLES.map((c,k) => `<button class="sw" style="background:${c}" aria-label="${U.style} ${k+1}" aria-pressed="${k === state.card.style}" data-style="${k}"></button>`).join("")}</div>
    <div class="opts in2" role="group" aria-label="${U.size}">${[["r916","Story 9:16"],["r11","Square 1:1"],["r169","Wide 16:9"]].map(([k,l]) => `<button aria-pressed="${state.card.size === k}" data-size="${k}">${l}</button>`).join("")}</div>
    <div class="acts in3"><button class="p" id="a-save">${U.save}</button><button class="s" id="a-copy">${U.copy}</button><button class="s" id="a-replay">${U.replay}</button></div>
    ${d.compare ? `<button class="cmp in3" id="a-cmp">${U.compare(d.compare.label)}</button>` : ""}`;
  stage.appendChild(el);
  const tap = stage.querySelector(".tap"); if (tap) tap.remove();
  AWMusic.reveal();
  if (!reduced) AWFX.run(el.querySelector(".fxc"), { paused: () => state.paused });
  const card = el.querySelector("#card");
  el.querySelectorAll("[data-style]").forEach(b => b.onclick = () => { state.card.style = +b.dataset.style; card.style.background = CARD_STYLES[state.card.style]; el.querySelectorAll("[data-style]").forEach(x => x.setAttribute("aria-pressed", x === b)); });
  el.querySelectorAll("[data-size]").forEach(b => b.onclick = () => { state.card.size = b.dataset.size; card.className = "card " + state.card.size; el.querySelectorAll("[data-size]").forEach(x => x.setAttribute("aria-pressed", x === b)); });
  el.querySelector("#a-save").onclick = () => toast(U.saved.replace("2026", state.mode === "year" ? "2026" : "2026-11"));
  el.querySelector("#a-copy").onclick = () => toast(U.copied);
  el.querySelector("#a-replay").onclick = () => go(1);
  const cmp = el.querySelector("#a-cmp");
  if (cmp) cmp.onclick = () => toast(L === "id" ? `Perbandingan dengan ${d.compare.label} (fase 2)` : `Side-by-side with ${d.compare.label} (phase 2)`);
}
function sumDecor(){
  const cols = [C.again, C.hard, C.good, C.easy, C.plum, C.paper];
  let h = "";
  for (let i = 0; i < 22; i++) h += `<i style="left:${(i * 37) % 100}%;background:${cols[i % cols.length]};animation-duration:${6 + (i % 5)}s;animation-delay:-${(i * 0.7) % 6}s;--r:${(i * 47) % 360}deg"></i>`;
  h += `<b class="sp" style="left:8%;top:18%"></b><b class="sp" style="right:10%;top:30%;--s:.6"></b><b class="sp" style="left:14%;bottom:14%;--s:.8"></b><b class="sp" style="right:16%;bottom:20%;--s:.5"></b>`;
  h += `<span class="ring"></span><span class="burst"></span>`;
  return h;
}
function toast(msg){
  stage.querySelectorAll(".toast-s").forEach(x => x.remove());
  const t = document.createElement("div"); t.className = "toast-s"; t.textContent = msg; stage.appendChild(t);
  setTimeout(() => t.remove(), 2200);
}

function renderChips(){
  const all = ["launcher","loading","year","active","streak","reviews","time","buttons","peak","day","decks","learned","nemesis","persona","league","summary"];
  const ids = state.stories.length ? state.stories.map(s => s.id) : [];
  const cur = state.launcher ? "launcher" : state.stories[state.i]?.id;
  $("#chips").innerHTML = all.map(id => {
    const on = id === "launcher" || ids.includes(id) || !ids.length;
    return `<button data-chip="${id}" aria-current="${id === cur}" class="${on ? "" : "off"}" title="${on ? "" : "Skipped: condition not met (see spec)"}">${id}</button>`;
  }).join("");
  $("#chips").querySelectorAll("button").forEach(b => b.onclick = () => {
    const id = b.dataset.chip;
    if (id === "launcher") return openLauncher();
    if (!state.stories.length || state.launcher) startStory();
    const k = state.stories.findIndex(s => s.id === id);
    if (k >= 0) go(k); else renderSpec(id, true);
  });
}
function renderSpec(id, skipped){
  const s = SPEC[id]; if (!s) return;
  const st = state.stories.find(x => x.id === id);
  const esc = t => String(t).replace(/&/g,"&amp;").replace(/</g,"&lt;");
  $("#spec").innerHTML = `
    <h2>${s.title}</h2>
    <div class="meta"><span class="pill">id: ${id}</span>${st ? `<span class="pill"><span class="sw" style="background:${st.bg}"></span>bg</span><span class="pill">${st.dur === Infinity ? "no auto-advance" : st.dur + " s"}</span>` : ""}${skipped ? `<span class="pill" style="background:var(--s-again);color:#15131F">skipped in this run</span>` : ""}</div>
    <dl>
      <div><dt>Yang dilihat user</dt><dd>${s.sees}</dd></div>
      <div><dt>Data yang dibutuhkan</dt><dd><ul>${s.data.map(x => `<li>${x}</li>`).join("")}</ul></dd></div>
      <div><dt>Query / logika</dt><dd><pre>${esc(s.query)}</pre></dd></div>
      <div><dt>Tampil kalau</dt><dd>${s.showIf}</dd></div>
      <div><dt>Kasus kosong / tepi</dt><dd>${s.empty}</dd></div>
    </dl>`;
}

function setMode(m, restart = true){
  state.mode = m;
  document.querySelectorAll("[data-mode]").forEach(b => b.setAttribute("aria-pressed", b.dataset.mode === m));
  if (restart) state.launcher ? openLauncher() : startStory();
}
document.querySelectorAll("[data-mode]").forEach(b => b.onclick = () => setMode(b.dataset.mode));
document.querySelectorAll("[data-lang]").forEach(b => b.onclick = () => {
  state.lang = b.dataset.lang; store.set("aw-lang", state.lang);
  document.querySelectorAll("[data-lang]").forEach(x => x.setAttribute("aria-pressed", x.dataset.lang === state.lang));
  renderAnki();
  if (state.launcher) openLauncher(); else { const id = state.stories[state.i]?.id; startStory(); const k = state.stories.findIndex(s => s.id === id); if (k >= 0) go(k); }
});
document.querySelectorAll("[data-lang]").forEach(x => x.setAttribute("aria-pressed", x.dataset.lang === state.lang));
$("#btn-prev").onclick = () => state.launcher ? null : go(state.i - 1);
$("#btn-next").onclick = () => state.launcher ? startStory() : go(state.i + 1);
$("#btn-pause").onclick = () => setPause(!state.paused);
$("#btn-restart").onclick = () => openLauncher();
stage.addEventListener("keydown", e => {
  if (state.launcher) return;
  if (e.key === "ArrowRight") { go(state.i + 1); e.preventDefault(); }
  if (e.key === "ArrowLeft") { go(state.i - 1); e.preventDefault(); }
  if (e.key === " ") { setPause(!state.paused); e.preventDefault(); }
});
const views = ["proto","slides","plan"];
function showView(v){
  if (!views.includes(v)) v = "proto";
  views.forEach(x => { $("#view-" + x).hidden = x !== v; $("#tab-" + x).setAttribute("aria-selected", x === v); });
  if (v === "slides") renderSlidesDoc();
  if (v === "plan") renderPlanDoc();
}
document.querySelectorAll("[data-view]").forEach(b => b.onclick = () => { history.replaceState(null, "", "#" + b.dataset.view); showView(b.dataset.view); });
window.addEventListener("hashchange", () => showView(location.hash.slice(1)));

function renderSlidesDoc(){
  const order = ["launcher","loading","year","active","streak","reviews","time","buttons","peak","day","decks","learned","nemesis","persona","league","summary"];
  const st = buildStories(SAMPLE.year, "en", { league: true });
  const tEN = id => { const s = st.find(x => x.id === id); return s; };
  $("#slides-doc").innerHTML = `<h2>Slide spec</h2><p class="lead">Satu baris per layar, urut seperti diputar. Slide bersyarat dilewati otomatis kalau datanya tidak cukup, dan progress bar menyesuaikan jumlah slide yang tampil.</p>
  <div class="tbl"><table><thead><tr><th>#</th><th>id</th><th>Warna / durasi</th><th>Yang dilihat user</th><th>Data</th><th>Tampil kalau</th><th>Kasus kosong</th></tr></thead><tbody>` +
  order.map((id,k) => { const s = SPEC[id], x = tEN(id);
    return `<tr><td class="idx">${String(k).padStart(2,"0")}</td><td><code>${id}</code></td><td>${x ? `<span class="pill"><span class="sw" style="background:${x.bg}"></span>${x.dur === Infinity ? "∞" : x.dur + "s"}</span>` : "—"}</td><td>${s.sees}</td><td><ul style="margin:0;padding-left:16px">${s.data.map(d => `<li>${d}</li>`).join("")}</ul></td><td>${s.showIf}</td><td>${s.empty}</td></tr>`; }).join("") +
  `</tbody></table></div>` + (window.renderCopyTable ? window.renderCopyTable() : "");
}
function renderPlanDoc(){ $("#plan-doc").innerHTML = window.PLAN_HTML || ""; }

renderAnki();
openLauncher();
showView(location.hash.slice(1) || "proto");
})();
