window.PLAN_HTML = `
<h2>Build plan · add-on Anki Wrapped</h2>
<p class="lead">Rencana teknis untuk add-on desktop Anki yang membuat rekap tahunan & bulanan bergaya story dari data review kamu sendiri. Semua dihitung lokal dari koleksi. Satu-satunya akses internet adalah liga Anki Leaderboard, dan itu opsional.</p>

<h3>Alur dari klik sampai share</h3>
<div class="flow">
  <div class="st"><b>1 · Menu</b>Tools → Anki Wrapped → Yearly / Monthly / Choose period & decks…</div>
  <div class="st"><b>2 · Dialog</b>QDialog berisi AnkiWebView memuat <code>web/index.html</code>. Launcher tampil (atau langsung loading lewat shortcut).</div>
  <div class="st"><b>3 · Hitung</b><code>QueryOp</code> menjalankan <code>compute_wrapped(col, period, decks)</code> di background thread. Hasilnya satu dict JSON.</div>
  <div class="st"><b>4 · Leaderboard</b>Kalau opsi dicentang: 1 POST ke <code>getUserinfo</code>, timeout 8 detik, cache 24 jam.</div>
  <div class="st"><b>5 · Story</b><code>web.eval("start(data)")</code> lalu JS memutar slide, melewati slide yang datanya tidak cukup.</div>
  <div class="st"><b>6 · Share</b>Canvas JS menggambar kartu PNG → <code>pycmd("save:…")</code> → QFileDialog / clipboard.</div>
</div>

<h3>Struktur folder add-on</h3>
<pre>anki_wrapped/
├── __init__.py          # daftar menu Tools + shortcut, hook banner di layar Decks
├── manifest.json        # name, package, min_point_version (231000)
├── config.json          # default: rollover ikut Anki, music=false, league_opt_in=false, banner=true,
│                        #          display_name="", avatar="initials", avatar_color=0
├── config.md            # penjelasan config untuk layar Add-ons
├── dialog.py            # WrappedDialog(QDialog) + AnkiWebView + bridge pycmd
├── stats/
│   ├── period.py        # hitung start_ms / end_ms dengan rollover & timezone lokal
│   ├── queries.py       # semua SQL revlog/cards/notes (lihat tab Slide spec)
│   ├── persona.py       # aturan persona
│   └── compute.py       # compute_wrapped() → dict siap JSON
├── integrations/
│   └── leaderboard.py   # deteksi add-on, baca username, getUserinfo, XP lokal
├── export.py            # simpan PNG + salin ke clipboard (QImage)
├── user_files/
│   └── avatar.png       # foto profil 256×256; folder user_files tidak terhapus saat add-on di-update
└── web/
    ├── index.html       # story player (versi produksi mockup ini)
    ├── story.js  story.css
    ├── fonts/           # Unbounded, Bricolage Grotesque, JetBrains Mono (OFL, dibundel)
    └── music/lofi.mp3   # loop CC0, default mati</pre>

<h3>Kode inti entry point</h3>
<pre>from aqt import mw, gui_hooks
from aqt.qt import QAction, QMenu, QKeySequence
from .dialog import open_wrapped

def setup_menu():
    menu = QMenu("Anki Wrapped", mw)
    yearly = QAction("Yearly Wrapped", mw)
    yearly.setShortcut(QKeySequence("Ctrl+Shift+W"))
    yearly.triggered.connect(lambda: open_wrapped(mode="year"))
    monthly = QAction("Monthly Wrapped", mw)
    monthly.triggered.connect(lambda: open_wrapped(mode="month"))
    choose = QAction("Choose period && decks…", mw)
    choose.triggered.connect(lambda: open_wrapped(mode=None))
    for a in (yearly, monthly): menu.addAction(a)
    menu.addSeparator(); menu.addAction(choose)
    mw.form.menuTools.addMenu(menu)

gui_hooks.main_window_did_init.append(setup_menu)

# web view: daftarkan folder web supaya bisa diakses
mw.addonManager.setWebExports(__name__, r"web/.*\\.(html|js|css|woff2|mp3|png)")</pre>

<h3>Kontrak data (Python → JS)</h3>
<pre>{
  "mode": "year" | "month",
  "profile": "User 1",
  "period": {"label": "2026", "start": "2026-01-01", "end": "2026-12-02",
             "days": 336, "partial": true, "rollover": 4},
  "activeDays": 287, "heat": [0,1,3,2,...],            // satu nilai per hari (0–4)
  "streak": {"longest": 112, "from": "...", "to": "...", "current": 41},
  "reviews": 48213, "perDay": 143, "deletedCardReviews": 412,
  "time": {"h": 214, "m": 37, "secPerCard": 16.0},
  "buttons": {"again": 9.8, "hard": 6.1, "good": 78.4, "easy": 5.7},
  "retention": {"true": 90.2, "young": 87.6, "mature": 91.4},
  "buckets": {"labels": [...], "values": [...]}, "best": {...}, "bestDay": {...},
  "hours": [24 angka], "peakHour": 21, "weekendShare": 31,
  "decks": [{"name": "Japanese::Core 2k/6k", "reviews": 18322, "pct": 38}, ...],
  "learned": {"newCards": 6840, "matured": 2931, "notesAdded": 3105, "collection": 18402},
  "nemesis": {"front": "...", "back": "...", "again": 27, "deck": "...", "leech": "..."} | null,
  "persona": {"key": "owl"},
  "compare": {"label": "2025", "reviews": 18, "time": 22, "retention": 1.4} | null,
  "league": {"detected": true, "name": "Gamma", "xp": 9740, ...} | null
}</pre>

<h3>Aturan perhitungan</h3>
<div class="grid2">
  <div class="box"><h4>Batas hari & periode</h4><ul>
    <li>Hari Anki mulai jam rollover (default 04:00, baca dari <code>col.get_config("rollover")</code>). Review jam 02:00 masuk ke hari sebelumnya.</li>
    <li>Periode = [00:00 + rollover tanggal awal, sampai rollover hari setelah tanggal akhir), dalam ms, waktu lokal.</li>
    <li>Periode berjalan (misal 2026 dibuka 2 Desember) diberi tanda <code>partial</code> dan copy pakai “so far”.</li>
  </ul></div>
  <div class="box"><h4>Kolom revlog yang dipakai</h4><ul>
    <li><code>id</code> = waktu review (ms epoch), <code>cid</code> = kartu</li>
    <li><code>ease</code> 1–4 = Again/Hard/Good/Easy. <code>ease = 0</code> = entri manual → selalu dibuang</li>
    <li><code>type</code>: 0 Learn, 1 Review, 2 Relearn, 3 Filtered, 4 Manual, 5 Rescheduled</li>
    <li><code>ivl</code>/<code>lastIvl</code>: hari (positif) atau detik (negatif, kartu learning)</li>
    <li><code>time</code> = ms menjawab, sudah dibatasi oleh “Maximum answer seconds”</li>
  </ul></div>
  <div class="box"><h4>Deck</h4><ul>
    <li>revlog tidak menyimpan deck. JOIN <code>cards</code> dan pakai deck saat ini (<code>odid</code> kalau di filtered deck).</li>
    <li>Kartu yang pindah deck dihitung di deck barunya. Ini dijelaskan di config.md.</li>
    <li>Review kartu terhapus tetap masuk total, tapi tidak masuk ranking deck.</li>
    <li>Filter deck di launcher = filter <code>cid IN (kartu deck terpilih + subdeck)</code>.</li>
  </ul></div>
  <div class="box"><h4>Performa</h4><ul>
    <li>Range di <code>revlog.id</code> memakai primary key, jadi cepat walau revlog jutaan baris.</li>
    <li>Ambil semua baris periode sekali (<code>id, cid, ease, ivl, lastIvl, time, type</code>), lalu agregasi di Python. Target &lt; 1,5 detik untuk 500 ribu review.</li>
    <li>Kartu baru (review pertama seumur hidup) butuh <code>MIN(id) GROUP BY cid</code> di seluruh revlog; ini query terberat, jadi di-cache per profil.</li>
  </ul></div>
</div>

<h3>Integrasi Anki Leaderboard</h3>
<div class="grid2">
  <div class="box"><h4>Yang sudah dicek dari source code</h4><ul>
    <li>Add-on asli ThoreBor: AnkiWeb <code>41708974</code>, repo GitHub MIT.</li>
    <li>Server: <code>https://ankileaderboard.pythonanywhere.com/api/v2/</code>.</li>
    <li><code>POST getUserinfo/</code> dengan field <code>username</code>, tanpa token → <code>[country, groups, league, history, status]</code>.</li>
    <li>Liga: Alpha, Beta, Gamma, Delta. User baru mulai di Delta.</li>
    <li>XP = daysPct × (6 × menit + 2 × review × bonusRetensi). Bonus: ≥85% → 1, ≥70% → 0,85, ≥55% → 0,70, dan seterusnya.</li>
    <li>Config lokal punya key <code>username</code>, <code>authToken</code>, <code>newday</code>.</li>
  </ul></div>
  <div class="box"><h4>Belum pasti / risiko</h4><ul>
    <li>Tidak ada endpoint rank per user. Jadi slide liga menampilkan <b>perkiraan Top %</b>: XP musim (diproyeksikan ke akhir musim) dibandingkan kurva referensi P50/P80/P95 per liga dari config. Contoh: Gamma, 9.740 XP → ≈ Top 18%, zona promosi.</li>
    <li>Kurva referensi dikalibrasi oleh developer: ambil tabel liga <b>sekali per musim</b>, hitung persentilnya, kirim lewat update add-on. User tidak pernah download tabel liga.</li>
    <li>ID AnkiWeb & repo versi Shige belum terverifikasi, begitu juga apakah versi itu memakai server yang sama. Cek manual sebelum M4.</li>
    <li>Tanggal musim di server lama masih hardcode (“Season 53”). XP lokal ditampilkan sebagai <b>perkiraan</b>.</li>
    <li>Kalau add-on tidak ada atau request gagal, slide liga dilewati atau tampil tanpa nama liga. Wrapped tetap jalan.</li>
  </ul></div>
</div>

<h3>Kasus tepi yang harus ditangani</h3>
<div class="grid2">
  <div class="box"><ul>
    <li><b>Koleksi kosong / 0 review di periode</b> → satu slide “Clean slate” + tombol tutup.</li>
    <li><b>Kurang dari 7 hari aktif</b> → versi pendek (year, active, reviews, summary).</li>
    <li><b>Beberapa profil</b> → data per profil, nama profil di kartu.</li>
    <li><b>Zona waktu pindah</b> → pakai waktu lokal saat generate; ditulis di config.md.</li>
  </ul></div>
  <div class="box"><ul>
    <li><b>Isi kartu HTML / gambar / audio / cloze</b> → strip tag, cloze jadi “[…]”, hanya gambar → “[gambar]”.</li>
    <li><b>Nama deck sensitif</b> → opsi sembunyikan nama deck di kartu share.</li>
    <li><b>Kartu nemesis sudah dihapus</b> → ambil kandidat berikutnya.</li>
    <li><b>Mode gelap Anki</b> → story memakai palet sendiri, jadi tampil sama di tema terang & gelap. Dialog chrome ikut tema Anki.</li>
  </ul></div>
</div>

<h3>Milestone</h3>
<div class="ms">
  <div class="m"><b>M0 · 1 hari</b><span>Kerangka add-on: menu Tools, dialog kosong dengan AnkiWebView, bridge <code>pycmd</code> dua arah, setWebExports.</span></div>
  <div class="m"><b>M1 · 3 hari</b><span><code>period.py</code> + <code>queries.py</code> + <code>compute.py</code>, dengan unit test memakai koleksi contoh (revlog sintetis, termasuk rollover, kartu terhapus, filtered deck).</span></div>
  <div class="m"><b>M2 · 4 hari</b><span>Story player produksi (port dari mockup ini): engine, 14 slide, slide bersyarat, i18n EN/ID, reduced motion, keyboard.</span></div>
  <div class="m"><b>M3 · 2 hari</b><span>Kartu share: render canvas 3 ukuran × 4 gaya, simpan PNG, salin ke clipboard, opsi sembunyikan deck.</span></div>
  <div class="m"><b>M4 · 1 hari</b><span>Integrasi Leaderboard: deteksi, opt-in, getUserinfo, cache, XP lokal, fallback.</span></div>
  <div class="m"><b>M5 · 2 hari</b><span>Launcher (periode + pohon deck), banner tanggal 1, musik, tes di Anki 23.12 / 24.11 / 25.x (Windows, macOS, Linux), rilis ke AnkiWeb.</span></div>
</div>

<h3>Keputusan yang perlu kamu ambil</h3>
<div class="grid2">
  <div class="box"><ul>
    <li>Bahasa default: ikut bahasa UI Anki (<code>anki.lang.current_lang</code>), atau selalu EN?</li>
    <li>Perbandingan “vs tahun lalu” dimasukkan di v1 atau fase 2?</li>
  </ul></div>
  <div class="box"><ul>
    <li>Musik: bundel satu loop CC0 (+~1 MB di ukuran add-on) atau tidak usah musik?</li>
    <li>Leaderboard: cukup Top % perkiraan, atau minta izin ke maintainer untuk endpoint rank asli?</li>
  </ul></div>
</div>
`;
