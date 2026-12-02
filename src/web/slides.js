(function(){
const C = { ink:"#15131F", paper:"#F3F1FB", again:"#FF5A5F", hard:"#FFB43A", good:"#34D399", easy:"#4C7DFF", plum:"#A27BFF" };
const P = 1.25;
const R = 2 * P + 0.35;
const fmt = n => n.toLocaleString("en-US");
const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;" })[c]);

function teaser(eyebrow, ph){
  return `<div class="eyebrow">${eyebrow}</div><div class="phr">` +
    ph.map((t,i) => `<span class="${i === ph.length-1 ? "last" : ""}" style="animation-delay:${(i*P).toFixed(2)}s">${t}</span>`).join("") + `</div>`;
}
const rev = (html, extra = 0, cls = "") => `<div class="rev ${cls}" style="animation-delay:${(R+extra).toFixed(2)}s">${html}</div>`;
const count = (n, opts = {}) => `<span data-count="${n}" data-at="${R + (opts.at||0)}" data-dur="${opts.dur||1.3}" data-dec="${opts.dec||0}">${opts.dec ? (0).toFixed(opts.dec) : "0"}</span>`;
const stk = (label, color, x, y, rot, delay = 0) => `<div class="stk" style="left:${x}px;top:${y}px;background:${color};rotate:${rot}deg;animation-delay:-${delay}s"><span>${label}</span><div><i></i><i></i></div></div>`;
const delta = (v, label, suf = "%") => `<span class="delta">${v > 0 ? "▲ +" : "▼ "}${v}${suf} vs ${label}</span>`;

const PERSONA = {
  owl:  { en:["The Night Owl","Your reviews peak after dark. The cards are quieter at 21:00."], id:["Si Burung Hantu","Review kamu memuncak setelah gelap. Kartu lebih tenang jam 21:00."] },
  monk: { en:["The Unbreakable Monk","You did not skip a single day. Not one."], id:["Sang Biksu Konsisten","Tidak ada satu hari pun yang bolong. Satu pun."] },
  lark: { en:["The Early Bird","Your cards get done before breakfast."], id:["Si Burung Pagi","Kartu kamu beres sebelum sarapan."] },
  weekend:{ en:["The Weekend Warrior","Quiet weekdays, loud weekends."], id:["Pejuang Akhir Pekan","Hari kerja santai, akhir pekan ngebut."] },
  sniper:{ en:["The Sniper","Retention above 93%. You rarely miss."], id:["Sang Penembak Jitu","Retensi di atas 93%. Jarang meleset."] },
  steady:{ en:["The Steady Learner","Not flashy. Just there, day after day."], id:["Si Pelajar Stabil","Tidak heboh. Cuma hadir, hari demi hari."] }
};

const T = {
  en: {
    year: m => m === "year" ? "Your year in cards" : "Your month in cards",
    hello: n => `Hi ${n}. Let's see what you and your decks got up to.`,
    active: ["You opened Anki a lot this year…","Some days more than others.","Here's every day you showed up."],
    activeM: ["You opened Anki a lot this month…","Some days more than others.","Here's every day you showed up."],
    activeSub: (p, l, part) => `That's ${p}% of ${l}${p === 100 ? ". A perfect record." : part ? " so far." : "."}`,
    empty: ["A clean slate.","Every streak starts with one card.","Your first review is waiting."], emptyEye: "Nothing yet",
    streak: ["Consistency is a skill…","And you trained it.","Your longest streak:"],
    streakSub: (s) => `${s.from} → ${s.to}. Not one day missed.`, cur: n => `Current streak: ${n} days and counting`,
    reviews: ["Card after card…","Again, Hard, Good, Easy…","All those reviews, counted."], reviewsSub: n => `That's ${n} a day, on average.`,
    time: ["Minutes add up…","Quietly, then all at once.","Total time with your cards:"],
    timeSub: (t) => `About ${t.secPerCard} seconds per card. Long enough to watch ${t.movies} movies.`,
    buttons: ["Four buttons.","One of them did most of the work.","Here's how you answered:"], ret: "true retention",
    retSub: r => `Young cards ${r.young}% · Mature cards ${r.mature}%`,
    peak: m => m === "year" ? ["Every learner has a peak…","Yours had a name.","Your best month:"] : ["Every month has a peak…","Yours was one week.","Your best week:"],
    peakSub: (b) => `${fmt(b.value)} reviews in ${b.days} days. That's ${Math.round(b.value/b.days)} a day.`,
    day: ["One day stood out.","You really locked in.","Your biggest day:"], daySub: d => `${fmt(d.reviews)} reviews in ${d.time}.`, peakH: h => `Peak hour ${String(h).padStart(2,"0")}:00`,
    decks: ["So many decks…","But a few took over.","Your top decks:"], other: p => `Other decks: ${p}%`,
    learned: m => ["New cards in…","Long-term memories out.", m === "year" ? "Cards you learned this year:" : "Cards you learned this month:"],
    newC: "new cards", mat: "Matured (21d+)", notes: "Notes added", coll: "Collection now", spc: "Time per card",
    nem: ["Every learner has a nemesis.","Yours kept coming back.","Meet your most-missed card:"],
    pers: ["We studied how you study.","Patterns don't lie.","You are…"],
    league: ["Leaderboard add-on found.","Let's check the league table.","This season you're in…"],
    lg: { xp:"Season XP (local)", bonus:"Retention bonus", days:"Days studied", streak:"Leaderboard streak", lgName:"LEAGUE", top:"≈ Top", you:"YOU",
      zone:{ promo:"Promotion zone · top 20%", safe:"Safe zone · middle of the table", releg:"Bottom 20% · relegation risk" }, axL:"bottom 20%", axR:"top 20%",
      note:"Estimated from your season XP against a reference curve. Not the official server rank." },
    eyes: { active:"Active days", streak:"Longest streak", reviews:"Total reviews", time:"Time studied", buttons:"Answer buttons", peak: m => m === "year" ? "Best month" : "Best week", day:"Biggest day", decks:"Top decks", learned:"New cards", nem:"Your nemesis", pers:"Study persona", league:"Anki Leaderboard" },
    unitDays: "days in a row", unitReviews: "reviews", unitDaysA: "days", loading: ["Opening your collection…","Counting every review…","Forgiving your Again presses…","Measuring your ease hell…","Asking FSRS how you really feel…","Counting “just ten more cards”…","Sorting your leeches by drama…"]
  },
  id: {
    year: m => m === "year" ? "Setahun bersama kartu" : "Sebulan bersama kartu",
    hello: n => `Halo ${n}. Yuk lihat apa saja yang kamu dan deck-mu lakukan.`,
    active: ["Kamu sering banget buka Anki tahun ini…","Ada hari yang lebih rajin dari lainnya.","Ini setiap hari kamu muncul."],
    activeM: ["Kamu sering banget buka Anki bulan ini…","Ada hari yang lebih rajin dari lainnya.","Ini setiap hari kamu muncul."],
    activeSub: (p, l, part) => `Itu ${p}% dari ${l}${p === 100 ? ". Sempurna." : part ? " sejauh ini." : "."}`,
    empty: ["Masih bersih.","Setiap streak mulai dari satu kartu.","Review pertamamu menunggu."], emptyEye: "Belum ada",
    streak: ["Konsisten itu skill…","Dan kamu melatihnya.","Streak terpanjangmu:"],
    streakSub: (s) => `${s.from} → ${s.to}. Tidak ada hari yang bolong.`, cur: n => `Streak sekarang: ${n} hari dan terus jalan`,
    reviews: ["Kartu demi kartu…","Again, Hard, Good, Easy…","Semua review kamu, dihitung."], reviewsSub: n => `Rata-rata ${n} review per hari.`,
    time: ["Menit demi menit…","Pelan-pelan, lalu jadi banyak.","Total waktu bersama kartu:"],
    timeSub: (t) => `Sekitar ${t.secPerCard} detik per kartu. Cukup buat nonton ${t.movies} film.`,
    buttons: ["Empat tombol.","Satu di antaranya paling sibuk.","Begini caramu menjawab:"], ret: "retensi asli",
    retSub: r => `Kartu muda ${r.young}% · Kartu matang ${r.mature}%`,
    peak: m => m === "year" ? ["Setiap pelajar punya puncak…","Puncakmu punya nama.","Bulan terbaikmu:"] : ["Setiap bulan punya puncak…","Puncakmu satu minggu ini.","Minggu terbaikmu:"],
    peakSub: (b) => `${fmt(b.value)} review dalam ${b.days} hari. Rata-rata ${Math.round(b.value/b.days)} per hari.`,
    day: ["Ada satu hari yang beda.","Kamu benar-benar fokus.","Hari tersibukmu:"], daySub: d => `${fmt(d.reviews)} review dalam ${d.time}.`, peakH: h => `Jam puncak ${String(h).padStart(2,"0")}:00`,
    decks: ["Banyak banget deck…","Tapi beberapa mendominasi.","Deck teratasmu:"], other: p => `Deck lain: ${p}%`,
    learned: m => ["Kartu baru masuk…","Ingatan jangka panjang keluar.", m === "year" ? "Kartu baru yang kamu pelajari tahun ini:" : "Kartu baru yang kamu pelajari bulan ini:"],
    newC: "kartu baru", mat: "Matang (21h+)", notes: "Note ditambah", coll: "Total koleksi", spc: "Waktu per kartu",
    nem: ["Setiap pelajar punya musuh bebuyutan.","Punyamu terus kembali.","Kenalan dengan kartu paling sering salah:"],
    pers: ["Kami pelajari caramu belajar.","Pola tidak bohong.","Kamu adalah…"],
    league: ["Add-on Leaderboard ditemukan.","Cek tabel liga dulu.","Musim ini kamu ada di…"],
    lg: { xp:"XP musim (lokal)", bonus:"Bonus retensi", days:"Hari belajar", streak:"Streak leaderboard", lgName:"LIGA", top:"≈ Top", you:"KAMU",
      zone:{ promo:"Zona promosi · top 20%", safe:"Zona aman · tengah klasemen", releg:"20% terbawah · rawan turun" }, axL:"20% bawah", axR:"20% atas",
      note:"Perkiraan dari XP musim kamu dibanding kurva referensi. Bukan rank resmi server." },
    eyes: { active:"Hari aktif", streak:"Streak terpanjang", reviews:"Total review", time:"Waktu belajar", buttons:"Tombol jawaban", peak: m => m === "year" ? "Bulan terbaik" : "Minggu terbaik", day:"Hari tersibuk", decks:"Deck teratas", learned:"Kartu baru", nem:"Musuh bebuyutan", pers:"Persona belajar", league:"Anki Leaderboard" },
    unitDays: "hari berturut-turut", unitReviews: "review", unitDaysA: "hari", loading: ["Membuka koleksimu…","Menghitung setiap review…","Memaafkan tombol Again-mu…","Mengukur ease hell kamu…","Nanya FSRS kabarmu…","Menghitung “sepuluh kartu lagi deh”…","Mengurutkan leech paling drama…"]
  }
};

function heatYear(d){
  return `<div class="heat">` + d.heat.map((v,i) => v < 0 ? `<i style="visibility:${v === -1 ? "hidden" : "visible"};opacity:.25;animation:none"></i>` : `<i class="l${v}" style="animation-delay:${(R + 0.25 + Math.floor(i/7)*0.022).toFixed(3)}s"></i>`).join("") + `</div>`;
}
function calMonth(d){
  let h = `<div class="cal">`;
  for (let b = 0; b < d.period.firstWeekday; b++) h += `<i class="blank"></i>`;
  d.heat.forEach((v,i) => h += `<i class="l${v}" style="animation-delay:${(R + 0.25 + i*0.03).toFixed(2)}s">${i+1}</i>`);
  return h + `</div>`;
}

const LEAGUE_REF = { Alpha:[11000,19000,30000], Beta:[7000,13000,22000], Gamma:[4500,9000,16000], Delta:[1500,5000,10000] };
function estimateTop(lg){
  const ref = LEAGUE_REF[lg.name] || LEAGUE_REF.Delta;
  const xp = lg.xp / Math.max((lg.seasonDay || 1) / (lg.seasonLen || 1), 0.15);
  const pts = [[0,0],[ref[0],50],[ref[1],80],[ref[2],95],[ref[2]*1.8,99.5]];
  let pct = 99.5;
  for (let k = 1; k < pts.length; k++) {
    const [x0,p0] = pts[k-1], [x1,p1] = pts[k];
    if (xp <= x1) { pct = x0 === 0 ? p1 * xp / x1 : p0 + (p1 - p0) * Math.log(xp / x0) / Math.log(x1 / x0); break; }
  }
  const top = Math.max(1, Math.round(100 - pct));
  return { top, zone: top <= 20 ? "promo" : top >= 80 ? "releg" : "safe", projected: Math.round(xp) };
}
window.estimateTop = estimateTop;

window.flipWrap = function(front, d){
  const pl = String(d.period.label).split(" ");
  const big = d.mode === "year" ? esc(d.period.label) : esc(pl[0].slice(0, 3).toUpperCase());
  const sub = d.mode === "year" ? "" : `<b>${esc(pl[pl.length - 1])}</b>`;
  const cols = [C.again, C.hard, C.good, C.easy, C.plum, C.paper];
  let fx = `<b class="flash"></b><b class="wave"></b>`;
  for (let i = 0; i < 28; i++) {
    const a = i / 28 * Math.PI * 2 + (i % 3) * 0.13, r = 150 + (i * 53) % 120;
    fx += `<i class="${i % 4 === 0 ? "st" : ""}" style="--c:${cols[i % cols.length]};--dx:${Math.round(Math.cos(a) * r)}px;--dy:${Math.round(Math.sin(a) * r - 30)}px;--r:${(i * 97) % 540 - 270}deg;--d:${(i % 5) * 0.015}s"></i>`;
  }
  return `<div class="flip"><div class="flip-wob"><div class="flip-in">${front}<div class="card-back" aria-hidden="true">` +
    `<span class="cb-sp" style="left:16px;top:16px"></span><span class="cb-sp" style="right:16px;bottom:16px"></span>` +
    `<div class="cb"><div class="cb-stack"><i></i><i></i><i></i></div><b>ANKI WRAPPED</b><strong>${big}</strong>${sub}</div></div>` +
    `</div></div><div class="fx" aria-hidden="true">${fx}</div></div>`;
};

window.buildStories = function(d, lang, opts){
  const t = T[lang], m = d.mode, yr = m === "year";
  const pl = String(d.period.label).split(" ");
  const bigLabel = yr ? esc(d.period.label) : esc(pl[0].slice(0,3).toUpperCase()) + "<br>" + esc(pl[pl.length-1]);
  const S = [];
  S.push({ id:"loading", bg:C.ink, dark:true, dur:2.8, inBar:false, render: () =>
    `<div class="load"><div class="lgrid">` + Array.from({length:24},(_,i)=>`<i style="--k:${[C.again,C.hard,C.good,C.easy][i%4]};animation-delay:${((i%6)+Math.floor(i/6))*0.12}s"></i>`).join("") +
    `</div><div class="lphr">` + t.loading.slice(0, 7).map((p,i)=>`<span style="animation-delay:${(i*1.2).toFixed(1)}s">${p}</span>`).join("") + `</div></div>` });

  S.push({ id:"year", bg:C.good, dur:5.5, render: () =>
    `<div class="c" style="top:${yr ? 100 : 84}px">${opts.avatarHTML || ""}<div class="eyebrow">Anki Wrapped</div>` +
    `<div class="rev" style="animation-delay:.15s"><div class="big xl">${bigLabel}</div><div class="unit">${t.year(m)}</div><div class="sub">${t.hello(esc(d.profile))}</div></div></div>` +
    stk("AGAIN", C.again, 34, 560, -14, 1) + stk("HARD", C.hard, 116, 600, -4, 2) + stk("GOOD", C.paper, 198, 572, 7, 3) + stk("EASY", C.easy, 274, 612, 15, 4) });

  if (!d.reviews) {
    S.push({ id:"empty", bg:C.paper, dur:Infinity, render: () => `<div class="c">${teaser(t.emptyEye, t.empty)}</div>` + stk("NEW", C.good, 150, 560, -6, 1) });
    return S;
  }

  const pct = Math.round(d.activeDays / d.period.days * 100);
  S.push({ id:"active", bg:C.easy, dark:true, dur:8.5, render: () =>
    `<div class="c">${teaser(t.eyes.active, yr ? t.active : t.activeM)}` +
    rev(`<div class="big">${count(d.activeDays)}</div><div class="unit">${t.unitDaysA}</div><div class="sub">${t.activeSub(pct, yr ? esc(d.period.label) : esc(pl[0]), d.period.partial)}</div>`) +
    (yr ? heatYear(d) : calMonth(d)) + `</div>` });

  if (d.streak.longest >= 2) S.push({ id:"streak", bg:C.hard, dur:8, render: () =>
    `<div class="c">${teaser(t.eyes.streak, t.streak)}` +
    rev(`<div class="big xl">${count(d.streak.longest)}</div><div class="unit">${t.unitDays}</div><div class="sub">${t.streakSub(d.streak)}</div><span class="delta">${t.cur(d.streak.current)}</span>`) + `</div>` +
    stk("DAY 1", C.paper, 250, 640, 10, 2) + stk(`DAY ${d.streak.longest}`, C.good, 170, 676, -8, 3) });

  S.push({ id:"reviews", bg:C.plum, dur:8, render: () =>
    `<div class="c">${teaser(t.eyes.reviews, t.reviews)}` +
    rev(`<div class="big">${count(d.reviews, {dur:1.6})}</div><div class="unit">${t.unitReviews}</div><div class="sub">${t.reviewsSub(d.perDay)}</div>${d.compare && d.compare.reviews != null ? delta(d.compare.reviews, d.compare.label) : ""}`) +
    rev(`<div class="btnrow"><div class="ab" style="background:${C.again}"><b>${fmt(Math.round(d.reviews*d.buttons.again/100))}</b>AGAIN</div><div class="ab" style="background:${C.hard}"><b>${fmt(Math.round(d.reviews*d.buttons.hard/100))}</b>HARD</div><div class="ab" style="background:${C.good}"><b>${fmt(Math.round(d.reviews*d.buttons.good/100))}</b>GOOD</div><div class="ab" style="background:${C.easy}"><b>${fmt(Math.round(d.reviews*d.buttons.easy/100))}</b>EASY</div></div>`, 1.4) + `</div>` });

  if (d.time.h * 60 + d.time.m >= 10) S.push({ id:"time", bg:C.ink, dark:true, dur:8, render: () =>
    `<div class="c">${teaser(t.eyes.time, t.time)}` +
    rev(`<div class="big">${count(d.time.h)}<span style="font-size:.5em">h</span> ${count(d.time.m,{dur:1})}<span style="font-size:.5em">m</span></div><div class="sub">${t.timeSub(d.time)}</div>${d.compare && d.compare.time != null ? delta(d.compare.time, d.compare.label) : ""}`) + `</div>` +
    stk("21:00", C.plum, 40, 600, -9, 1) + stk("06:30", C.hard, 250, 630, 8, 3) });

  const b = d.buttons;
  S.push({ id:"buttons", bg:C.paper, dur:8.5, render: () =>
    `<div class="c">${teaser(t.eyes.buttons, t.buttons)}` +
    (d.retention && d.retention.true != null ? rev(`<div class="big md">${count(d.retention.true,{dec:1})}%</div><div class="unit">${t.ret}</div><div class="sub" style="font-size:15px">${t.retSub(d.retention)}</div>`) : "") +
    rev(`<div class="split"><b style="width:${b.again}%;background:${C.again}"></b><b style="width:${b.hard}%;background:${C.hard};animation-delay:.1s"></b><b style="width:${b.good}%;background:${C.good};animation-delay:.2s"></b><b style="width:${b.easy}%;background:${C.easy};animation-delay:.3s"></b></div>` +
      `<div class="legend"><div><i style="background:${C.again}"></i>Again<b>${b.again}%</b></div><div><i style="background:${C.hard}"></i>Hard<b>${b.hard}%</b></div><div><i style="background:${C.good}"></i>Good<b>${b.good}%</b></div><div><i style="background:${C.easy}"></i>Easy<b>${b.easy}%</b></div></div>`, 0.9) + `</div>` });

  const mx = Math.max(...d.buckets.values);
  if (d.buckets.values.filter(v => v > 0).length >= 2) S.push({ id:"peak", bg:C.good, dur:8.5, render: () =>
    `<div class="c">${teaser(t.eyes.peak(m), t.peak(m))}` +
    rev(`<div class="big md" style="text-transform:uppercase">${d.best.name}</div><div class="sub">${t.peakSub(d.best)}</div>`) +
    `<div class="mbars">` + d.buckets.values.map((v,i) => `<div><b class="${v === mx ? "top" : ""}" style="height:${Math.max(3, v/mx*100)}%;animation-delay:${(R+0.6+i*0.05).toFixed(2)}s"></b><span>${d.buckets.labels[i]}</span></div>`).join("") + `</div></div>` });

  const hm = Math.max(...d.hours);
  S.push({ id:"day", bg:C.easy, dark:true, dur:8.5, render: () =>
    `<div class="c">${teaser(t.eyes.day, t.day)}` +
    rev(`<div class="big md">${d.bestDay[lang]}</div><div class="sub">${t.daySub(d.bestDay)}</div>`) +
    rev(`<div class="clock">` + d.hours.map((v,i) => `<b class="${i === d.peakHour ? "pk" : ""}" style="height:${Math.max(2, v/hm*100)}%;animation-delay:${(i*0.03).toFixed(2)}s"></b>`).join("") +
      `</div><div class="clock-ax"><span>00</span><span>06</span><span>12</span><span>18</span><span>23</span></div><span class="delta">${t.peakH(d.peakHour)}</span>`, 0.8) + `</div>` });

  if (d.decks && d.decks.length) S.push({ id:"decks", bg:C.hard, dur:9, render: () =>
    `<div class="c">${teaser(t.eyes.decks, t.decks)}<div class="dl">` +
    d.decks.map((k,i) => { const parts = k.name.split("::"); return `<div class="r" style="animation-delay:${(R+i*0.18).toFixed(2)}s"><span class="n">${i+1}</span><span class="nm">${esc(parts[parts.length-1])}<small>${esc(parts.slice(0,-1).join(" › ") || "—")} · ${fmt(k.reviews)}</small></span><span class="pc">${k.pct}%</span><span class="bar"><b style="width:${k.pct/d.decks[0].pct*100}%;animation-delay:${(R+0.2+i*0.18).toFixed(2)}s"></b></span></div>`; }).join("") +
    `</div>${rev(`<div class="sub" style="font-family:var(--f-mono);font-size:12px">${t.other(d.otherDecksPct)}</div>`, 1.2)}</div>` });

  if (d.learned.newCards + d.learned.matured > 0) S.push({ id:"learned", bg:C.plum, dur:8.5, render: () =>
    `<div class="c">${teaser(t.eyes.learned, t.learned(m))}` +
    rev(`<div class="big">${count(d.learned.newCards)}</div><div class="unit">${t.newC}</div>`) +
    rev(`<div class="kv"><div><small>${t.mat}</small><b>${fmt(d.learned.matured)}</b></div><div><small>${t.notes}</small><b>${fmt(d.learned.notesAdded)}</b></div><div><small>${t.coll}</small><b>${fmt(d.learned.collection)}</b></div><div><small>${t.spc}</small><b>${d.time.secPerCard}s</b></div></div>`, 0.9) + `</div>` });

  if (d.nemesis && d.nemesis.again >= 5) S.push({ id:"nemesis", bg:C.again, dur:8.5, render: () =>
    `<div class="c">${teaser(t.eyes.nem, t.nem)}` +
    rev(`<div class="ncard"><div class="row"><span>${esc(d.nemesis.deck)}</span><span>FRONT</span></div><div class="q">${opts.hideContent ? "• • •" : esc(d.nemesis.front)}</div><div class="hint">${opts.hideContent ? "hidden" : esc(d.nemesis.back)}</div><hr><div class="row"><span class="agn">AGAIN ×${d.nemesis.again}</span><span>${esc(d.nemesis.leech)}</span></div></div>`) + `</div>` });

  const p = (PERSONA[d.persona.key] || PERSONA.steady)[lang];
  if (d.reviews >= 200) S.push({ id:"persona", bg:C.ink, dark:true, dur:8.5, render: () =>
    `<div class="c">${teaser(t.eyes.pers, t.pers)}` +
    rev(`<div class="persona">${p[0]}</div><div class="sub">${p[1]}</div><div class="traits"><span>${t.peakH(d.peakHour)}</span><span>${t.eyes.active} ${pct}%</span><span>Again ${d.buttons.again}%</span><span>${d.perDay}/day</span><span>Weekend ${d.weekendShare}%</span></div>`) + `</div>` +
    stk("?", C.plum, 260, 640, 12, 2) });

  if (d.league && d.league.detected && opts.league) {
    const est = estimateTop(d.league), G = { Alpha:"Α", Beta:"Β", Gamma:"Γ", Delta:"Δ" }[d.league.name] || "?";
    S.push({ id:"league", bg:C.easy, dark:true, dur:9.5, render: () =>
    `<div class="c">${teaser(t.eyes.league, t.league)}` +
    rev(`<div class="lgrow"><div class="badge sm"><div><div class="gl">${G}</div><small>${d.league.name.toUpperCase()} ${t.lg.lgName}</small></div></div><div><div class="unit" style="margin:0">${t.lg.top}</div><div class="big md">${count(est.top,{dur:1})}%</div><div class="sub" style="margin-top:6px;font-size:14px">${t.lg.zone[est.zone]}</div></div></div>`) +
    rev(`<div class="zone"><b class="z1"></b><b class="z2"></b><b class="z3"></b><i style="left:${(100 - est.top).toFixed(1)}%;animation-delay:${(R+0.8).toFixed(2)}s">${t.lg.you}</i></div><div class="zone-ax"><span>${t.lg.axL}</span><span>${t.lg.axR}</span></div><div class="sub" style="font-size:12px;opacity:.85;margin-top:8px">${t.lg.note}</div>`, 0.6) +
    rev(`<div class="kv" style="margin-top:16px"><div><small>${t.lg.xp}</small><b>${fmt(d.league.xp)}</b></div><div><small>${t.lg.bonus}</small><b>×${d.league.bonus}</b></div><div><small>${t.lg.days}</small><b>${d.league.days}</b></div><div><small>${t.lg.streak}</small><b>${d.league.streak}</b></div></div>`, 1.2) + `</div>` });
  }

  S.push({ id:"summary", bg:C.ink, dark:true, dur:Infinity, inBar:true, summary:true, render: () => "" });
  return S;
};
window.STORY_COLORS = C;
window.PERSONA = PERSONA;
})();
