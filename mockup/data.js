window.SAMPLE = {
  year: {
    mode: "year", profile: "User 1", initials: "U1",
    period: { label: "2026", start: "2026-01-01", end: "2026-12-02", days: 336, partial: true, rollover: 4 },
    activeDays: 287,
    streak: { longest: 112, from: "3 Mar", to: "22 Jun", current: 41 },
    reviews: 48213, perDay: 143, deletedCardReviews: 412,
    time: { h: 214, m: 37, secPerCard: 16.0, movies: 128 },
    buttons: { again: 9.8, hard: 6.1, good: 78.4, easy: 5.7 },
    retention: { true: 90.2, young: 87.6, mature: 91.4 },
    buckets: { labels: ["J","F","M","A","M","J","J","A","S","O","N","D"], full: ["January","February","March","April","May","June","July","August","September","October","November","December"],
      values: [3120,3890,6912,6480,4710,4020,3350,2980,4410,4120,3920,301] },
    best: { name: "March", value: 6912, days: 31 },
    bestDay: { en: "Sun, 13 Sep", id: "Min, 13 Sep", reviews: 1284, time: "3h 12m" },
    hours: [6,3,1,0,0,0,4,18,30,26,22,19,24,28,25,22,30,41,55,70,88,100,72,31],
    peakHour: 21, weekendShare: 31,
    decks: [
      { name: "Japanese::Core 2k/6k", reviews: 18322, pct: 38 },
      { name: "Kedokteran::Farmakologi", reviews: 11089, pct: 23 },
      { name: "English::IELTS Vocab", reviews: 7232, pct: 15 },
      { name: "Kanji::RTK", reviews: 5786, pct: 12 },
      { name: "UTBK::Biologi", reviews: 2893, pct: 6 }
    ],
    otherDecksPct: 6,
    learned: { newCards: 6840, matured: 2931, notesAdded: 3105, collection: 18402 },
    nemesis: { front: "粗末", back: "そまつ · crude, shabby; careless", again: 27, deck: "Japanese::Core 2k/6k", leech: "Tagged leech on 14 Jul" },
    persona: { key: "owl" },
    compare: { label: "2025", reviews: +18, time: +22, retention: +1.4 },
    league: { detected: true, name: "Gamma", xp: 9740, bonus: "1.00", days: "14 / 14", streak: 41, seasonMin: 640, seasonReviews: 2950, seasonDay: 14, seasonLen: 14, rank: 3, total: 41, retention: 91.2 }
  },
  month: {
    mode: "month", profile: "User 1", initials: "U1",
    period: { label: "November 2026", start: "2026-11-01", end: "2026-11-30", days: 30, partial: false, rollover: 4, firstWeekday: 6 },
    activeDays: 30,
    streak: { longest: 30, from: "1 Nov", to: "30 Nov", current: 41 },
    reviews: 3920, perDay: 131, deletedCardReviews: 12,
    time: { h: 17, m: 26, secPerCard: 16.0, movies: 10 },
    buttons: { again: 8.9, hard: 5.8, good: 79.6, easy: 5.7 },
    retention: { true: 91.1, young: 88.4, mature: 92.0 },
    buckets: { labels: ["1–7","8–14","15–21","22–28","29–30"], full: ["1–7 Nov","8–14 Nov","15–21 Nov","22–28 Nov","29–30 Nov"],
      values: [912,884,1104,862,158] },
    best: { name: "15–21 Nov", value: 1104, days: 7 },
    bestDay: { en: "Sat, 21 Nov", id: "Sab, 21 Nov", reviews: 312, time: "1h 04m" },
    hours: [3,1,0,0,0,0,2,10,16,14,12,10,13,15,14,12,17,24,31,40,52,60,44,18],
    peakHour: 21, weekendShare: 29,
    decks: [
      { name: "Japanese::Core 2k/6k", reviews: 1490, pct: 38 },
      { name: "Kedokteran::Farmakologi", reviews: 980, pct: 25 },
      { name: "English::IELTS Vocab", reviews: 588, pct: 15 },
      { name: "Kanji::RTK", reviews: 470, pct: 12 },
      { name: "UTBK::Biologi", reviews: 235, pct: 6 }
    ],
    otherDecksPct: 4,
    learned: { newCards: 512, matured: 248, notesAdded: 230, collection: 18402 },
    nemesis: { front: "Digoksin", back: "Mekanisme kerja? · inhibisi Na⁺/K⁺-ATPase", again: 9, deck: "Kedokteran::Farmakologi", leech: "6 lapses total" },
    persona: { key: "monk" },
    compare: { label: "October", reviews: -5, time: +3, retention: +0.9 },
    league: { detected: true, name: "Gamma", xp: 9740, bonus: "1.00", days: "14 / 14", streak: 41, seasonMin: 640, seasonReviews: 2950, seasonDay: 14, seasonLen: 14, rank: 3, total: 41, retention: 91.2 }
  }
};

(function(){
  function rng(seed){ return function(){ seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; }; }
  const r = rng(20261202);
  const year = [];
  for (let i = 0; i < 53 * 7; i++) {
    const day = i - 3;
    if (day < 0 || day > 365) { year.push(-1); continue; }
    if (day > 335) { year.push(-2); continue; }
    let lv = r() < 0.15 ? 0 : 1 + Math.floor(r() * 3.2);
    if (day >= 61 && day <= 172 && lv === 0) lv = 1;
    if (day >= 295) lv = Math.max(lv, 1);
    if (day === 255) lv = 4;
    year.push(Math.min(lv, 3) === lv ? lv : 3);
  }
  year[255 + 3] = 4;
  window.SAMPLE.year.heat = year;
  const month = [];
  for (let d = 1; d <= 30; d++) month.push(d === 21 ? 4 : 1 + Math.floor(r() * 3));
  window.SAMPLE.month.heat = month;
})();

window.UI = {
  en: {
    launchTitle: m => m === "year" ? "Unwrap your 2026" : "Unwrap your November",
    period: "Period", yearly: "Yearly", monthly: "Monthly", decks: "Decks to include", allDecks: "All decks",
    optLeague: "Show my Leaderboard league", optLeagueSub: "Leaderboard add-on found. Sends your username once to its server.",
    optHide: "Hide deck names on the share card", optHideSub: "Shows “Deck 1, Deck 2…” instead",
    optMusic: "Music", optMusicSub: "Generated live inside Anki. No audio files, no internet. Tap ♪ in the story to switch.",
    go: "Unwrap", data: (p) => `Data · ${p}`, summaryT: (n, p) => `${n}'s Anki Wrapped ${p}`,
    save: "Save PNG", copy: "Copy image", replay: "Replay", compare: (l) => `vs ${l} →`,
    style: "Style", size: "Size", saved: "Saved to Desktop/anki-wrapped-2026.png", copied: "Image copied to clipboard",
    reviews: "Reviews", hours: "Hours", active: "Active days", streak: "Best streak", retention: "Retention", topDeck: "Top deck", bestM: m => m === "year" ? "Best month" : "Best week", league: n => `${n} league`, newCards: "New cards", topDecks: "Most reviewed decks",
    cardFoot: "Made with Anki Wrapped · add-on",
    pp: "Profile picture", ppName: "Display name", ppUpload: "Upload photo", ppChange: "Change photo", ppColor: "Initials color",
    ppHint: "Saved locally in the add-on folder. Pick a color to switch back to initials."
  },
  id: {
    launchTitle: m => m === "year" ? "Buka rekap 2026 kamu" : "Buka rekap November",
    period: "Periode", yearly: "Tahunan", monthly: "Bulanan", decks: "Deck yang dihitung", allDecks: "Semua deck",
    optLeague: "Tampilkan liga Leaderboard", optLeagueSub: "Add-on Leaderboard terdeteksi. Username dikirim sekali ke servernya.",
    optHide: "Sembunyikan nama deck di kartu share", optHideSub: "Ditulis “Deck 1, Deck 2…”",
    optMusic: "Musik", optMusicSub: "Dibuat langsung di dalam Anki. Tanpa file audio, tanpa internet. Tap ♪ di story untuk ganti.",
    go: "Buka", data: (p) => `Data · ${p}`, summaryT: (n, p) => `Anki Wrapped ${p} milik ${n}`,
    save: "Simpan PNG", copy: "Salin gambar", replay: "Ulangi", compare: (l) => `vs ${l} →`,
    style: "Gaya", size: "Ukuran", saved: "Tersimpan di Desktop/anki-wrapped-2026.png", copied: "Gambar tersalin ke clipboard",
    reviews: "Review", hours: "Jam", active: "Hari aktif", streak: "Streak maks", retention: "Retensi", topDeck: "Deck top", bestM: m => m === "year" ? "Bulan top" : "Minggu top", league: n => `Liga ${n}`, newCards: "Kartu baru", topDecks: "Deck paling sering",
    cardFoot: "Dibuat dengan add-on Anki Wrapped",
    pp: "Foto profil", ppName: "Nama tampilan", ppUpload: "Unggah foto", ppChange: "Ganti foto", ppColor: "Warna inisial",
    ppHint: "Disimpan lokal di folder add-on. Pilih warna untuk kembali ke inisial."
  }
};
