window.SPEC = {
  launcher: {
    title: "Launcher · pilih periode & deck",
    sees: "Layar pertama di dialog (juga dibuka lewat Tools → Profile & settings…). Bagian atas: foto profil + nama tampilan. Lalu Tahunan/Bulanan, tahun/bulan, deck yang dihitung, dan opsi. Tombol Unwrap memulai perhitungan.",
    data: ["Profil: display_name (default mw.pm.name) dan foto di user_files/avatar.png, atau inisial + warna. Dipakai di slide pembuka & kartu share","Daftar tahun yang punya revlog: MIN(id) dan MAX(id) dari revlog","Pohon deck: mw.col.decks.all_names_and_ids() + jumlah kartu per deck","Status add-on Leaderboard: mw.addonManager.allAddons()","Config add-on (meta.json): pilihan terakhir user"],
    query: `years = col.db.list("""
  SELECT DISTINCT strftime('%Y', (id/1000) - ?, 'unixepoch', 'localtime')
  FROM revlog ORDER BY 1""", rollover_hours*3600)

# foto profil (tombol "Upload photo")
path, _ = QFileDialog.getOpenFileName(dlg, "Profile picture", "",
                                      "Images (*.png *.jpg *.jpeg *.webp)")
if path:
    img = QImage(path); s = min(img.width(), img.height())
    img = img.copy((img.width() - s) // 2, (img.height() - s) // 2, s, s) \\
             .scaled(256, 256, transformMode=Qt.TransformationMode.SmoothTransformation)
    img.save(os.path.join(addon_dir, "user_files", "avatar.png"))
    cfg["avatar"] = "photo"; mw.addonManager.writeConfig(__name__, cfg)`,
    showIf: "Selalu. Shortcut menu Tools langsung isi periode (lewati pilihan periode).",
    empty: "Koleksi tanpa review: tombol Unwrap disable + teks \"Belum ada review. Mulai belajar dulu ya.\""
  },
  loading: {
    title: "Loading · hitung statistik",
    sees: "Grid 6×4 kartu berkedip warna 4 tombol jawaban + frasa lucu bergantian. Minimal 2.8 detik supaya terasa seperti \"momen\", walau query selesai lebih cepat.",
    data: ["Semua query jalan di background thread (QueryOp) supaya Anki tidak freeze","Hasil: satu objek JSON → dikirim ke web view lewat web.eval(\"window.start(...)\")"],
    query: `QueryOp(parent=dialog,
        op=lambda col: compute_wrapped(col, period, deck_ids),
        success=lambda data: web.eval(f"start({json.dumps(data)})")
).with_progress().run_in_background()`,
    showIf: "Selalu, setelah Unwrap. Tidak masuk progress bar.",
    empty: "Error query → layar error dengan tombol \"Coba lagi\" + detail di log add-on."
  },
  year: {
    title: "Pembuka · tahun / bulan",
    sees: "Foto profil (atau inisial) miring di atas, angka besar 2026 (atau NOV 2026), sapaan pakai nama tampilan, empat stiker kartu Again/Hard/Good/Easy melayang.",
    data: ["Nama tampilan: config display_name, fallback mw.pm.name","Foto profil: user_files/avatar.png dikirim ke web view sebagai data URL base64, atau inisial + warna","Label periode"],
    query: `name = cfg.get("display_name") or mw.pm.name     # contoh: "User 1"
avatar = None
if cfg.get("avatar") == "photo" and os.path.exists(AVATAR_PATH):
    avatar = "data:image/png;base64," + base64.b64encode(open(AVATAR_PATH, "rb").read()).decode()`,
    showIf: "Selalu.",
    empty: "—"
  },
  active: {
    title: "Hari aktif + heatmap",
    sees: "3 frasa teaser → angka hari aktif count-up → persen dari periode → heatmap 53×7 (tahunan) atau kalender bulan (bulanan) muncul kolom per kolom.",
    data: ["Hari aktif = tanggal unik yang punya ≥1 review (ease > 0)","Hari dihitung dengan offset rollover (default jam 04:00), sama seperti Anki","Level heatmap: kuantil jumlah review per hari (0–3), hari terbaik = level 4"],
    query: `SELECT CAST(((id/1000) - :rollover_s - :tz_offset) / 86400 AS INT) AS day,
       COUNT(*) AS n
FROM revlog r
WHERE r.id BETWEEN :start_ms AND :end_ms
  AND r.ease > 0            -- buang entri manual/reschedule
  AND r.cid IN (:deck_card_ids)   -- kalau filter deck aktif
GROUP BY day`,
    showIf: "Selalu (kalau 0 hari → mode \"kosong\" untuk seluruh wrapped).",
    empty: "Periode berjalan: kata \"so far\" + sel masa depan dibuat pudar."
  },
  streak: {
    title: "Streak terpanjang",
    sees: "Angka besar streak terpanjang di periode, tanggal mulai→selesai, chip streak saat ini.",
    data: ["Streak terpanjang: deret hari berurutan dari daftar hari aktif (dalam periode)","Streak sekarang: dihitung mundur dari hari ini di seluruh revlog (boleh lintas periode)"],
    query: `days = sorted(active_days)
best = cur = 1
for a, b in zip(days, days[1:]):
    cur = cur + 1 if b - a == 1 else 1
    best = max(best, cur)`,
    showIf: "Kalau streak terpanjang ≥ 2 hari.",
    empty: "Streak 1 → copy \"Setiap streak dimulai dari satu hari.\""
  },
  reviews: {
    title: "Total review",
    sees: "Angka review count-up, rata-rata per hari, delta vs periode sebelumnya, 4 tombol jawaban dengan jumlah masing-masing.",
    data: ["COUNT revlog di periode (ease > 0), termasuk review di filtered deck","Rata-rata = total / jumlah hari periode (bukan hari aktif)","Delta: query yang sama untuk periode sebelumnya"],
    query: `SELECT COUNT(*),
       SUM(ease = 1), SUM(ease = 2), SUM(ease = 3), SUM(ease = 4)
FROM revlog
WHERE id BETWEEN :start_ms AND :end_ms AND ease > 0`,
    showIf: "Selalu.",
    empty: "Periode sebelumnya kosong → sembunyikan chip delta."
  },
  time: {
    title: "Waktu belajar",
    sees: "Jam & menit count-up, detik per kartu, perbandingan lucu (jumlah film 100 menit).",
    data: ["SUM(time) dalam ms. Sudah dibatasi oleh opsi \"Maximum answer seconds\" di preset deck","Detik/kartu = total detik / total review"],
    query: `SELECT SUM(time) / 1000.0 FROM revlog
WHERE id BETWEEN :start_ms AND :end_ms AND ease > 0`,
    showIf: "Kalau total ≥ 10 menit.",
    empty: "< 10 menit → tampilkan menit saja, tanpa perbandingan film."
  },
  buttons: {
    title: "Tombol jawaban & retensi",
    sees: "Retensi asli besar, bar bertumpuk Again/Hard/Good/Easy, legenda persen.",
    data: ["Retensi asli (true retention) = review kartu bertipe Review (type = 1) yang tidak dijawab Again","Young = lastIvl < 21, Mature = lastIvl ≥ 21","Persen tombol dari semua review di periode"],
    query: `SELECT
  AVG(ease > 1)                                   AS true_ret,
  AVG(CASE WHEN lastIvl <  21 THEN ease > 1 END)  AS young,
  AVG(CASE WHEN lastIvl >= 21 THEN ease > 1 END)  AS mature
FROM revlog
WHERE id BETWEEN :start_ms AND :end_ms AND type = 1`,
    showIf: "Kalau ada ≥ 50 review tipe Review.",
    empty: "Kurang dari 50 → sembunyikan angka retensi, tetap tampilkan bar tombol."
  },
  peak: {
    title: "Bulan / minggu terbaik",
    sees: "Nama bulan terbaik (tahunan) atau rentang minggu terbaik (bulanan) + grafik batang 12 bulan / 5 minggu dengan puncak disorot.",
    data: ["Group by bulan (strftime('%m')) atau minggu ke-n di bulan","Puncak = bucket dengan review terbanyak"],
    query: `SELECT strftime('%m', (id/1000) - :rollover_s, 'unixepoch', 'localtime') AS m,
       COUNT(*)
FROM revlog WHERE id BETWEEN :start_ms AND :end_ms AND ease > 0
GROUP BY m`,
    showIf: "Tahunan: kalau ≥ 2 bulan aktif. Bulanan: kalau ≥ 2 minggu aktif.",
    empty: "Hanya 1 bucket → lewati slide."
  },
  day: {
    title: "Hari tersibuk + jam puncak",
    sees: "Tanggal hari tersibuk, jumlah review & durasi hari itu, grafik 24 jam dengan jam puncak.",
    data: ["Hari tersibuk = MAX jumlah review per hari (dari query hari aktif)","Distribusi jam: strftime('%H') waktu lokal","Persentase akhir pekan untuk persona"],
    query: `SELECT CAST(strftime('%H', id/1000, 'unixepoch', 'localtime') AS INT) AS h,
       COUNT(*)
FROM revlog WHERE id BETWEEN :start_ms AND :end_ms AND ease > 0
GROUP BY h`,
    showIf: "Selalu kalau ada review.",
    empty: "—"
  },
  decks: {
    title: "Deck teratas",
    sees: "Top 5 deck: nama (bagian terakhir) + induknya, jumlah review, persen, bar. Baris \"Deck lain\" di bawah.",
    data: ["revlog tidak menyimpan deck → JOIN ke cards dan pakai deck saat ini","Kartu di filtered deck → pakai odid (deck asal)","Review kartu yang sudah dihapus tidak punya deck → masuk total, tidak masuk ranking","Subdeck digabung ke level yang dipilih di launcher (default: deck level 2)"],
    query: `SELECT CASE WHEN c.odid != 0 THEN c.odid ELSE c.did END AS deck,
       COUNT(*) AS n
FROM revlog r JOIN cards c ON c.id = r.cid
WHERE r.id BETWEEN :start_ms AND :end_ms AND r.ease > 0
GROUP BY deck ORDER BY n DESC`,
    showIf: "Kalau ≥ 2 deck punya review. 1 deck → slide jadi \"Satu deck, satu misi\".",
    empty: "Nama deck yang sudah dihapus → \"(deck terhapus)\"."
  },
  learned: {
    title: "Kartu baru & matang",
    sees: "Jumlah kartu baru yang dipelajari count-up + 4 kotak: matang, note ditambah, total koleksi, detik per kartu.",
    data: ["Kartu baru = kartu yang review pertamanya (seumur hidup) jatuh di periode","Matang = review yang mengubah ivl dari < 21 ke ≥ 21","Note ditambah: id note = timestamp pembuatan (ms)","Total koleksi: col.card_count()"],
    query: `-- kartu baru dipelajari
SELECT COUNT(*) FROM (
  SELECT cid, MIN(id) AS first FROM revlog WHERE ease > 0 GROUP BY cid
) WHERE first BETWEEN :start_ms AND :end_ms;
-- kartu jadi matang
SELECT COUNT(DISTINCT cid) FROM revlog
WHERE id BETWEEN :start_ms AND :end_ms AND ivl >= 21 AND lastIvl < 21;`,
    showIf: "Kalau kartu baru ≥ 1 atau matang ≥ 1.",
    empty: "0 kartu baru → copy \"Tahun fokus review. Tanpa kartu baru.\""
  },
  nemesis: {
    title: "Musuh bebuyutan (kartu paling sering Again)",
    sees: "Kartu dengan Again terbanyak tampil seperti kartu Anki: depan, petunjuk belakang, deck, jumlah Again, status leech.",
    data: ["cid dengan SUM(ease = 1) terbesar di periode","Teks depan: field sort (notes.sfld) tanpa HTML, maksimal 40 karakter","Status leech: tag 'leech' di note","Opsi privasi: sembunyikan isi kartu"],
    query: `SELECT r.cid, COUNT(*) AS again
FROM revlog r
WHERE r.id BETWEEN :start_ms AND :end_ms AND r.ease = 1
GROUP BY r.cid ORDER BY again DESC LIMIT 1;
-- lalu: col.get_card(cid).note().fields / sfld`,
    showIf: "Kalau Again terbanyak ≥ 5 dan kartunya masih ada.",
    empty: "Kartu sudah dihapus → ambil kandidat berikutnya. Isi gambar saja → tampilkan \"[gambar]\"."
  },
  persona: {
    title: "Persona belajar",
    sees: "Nama persona besar + satu kalimat + chip sifat (jam puncak, % hari aktif, % Again, review/hari, % akhir pekan).",
    data: ["Aturan berurutan, yang pertama cocok dipakai:","1. Biksu Konsisten: hari aktif ≥ 95%","2. Penembak Jitu: retensi asli ≥ 93%","3. Burung Hantu: jam puncak 20–02 dan ≥ 35% review setelah 20:00","4. Burung Pagi: jam puncak 05–09","5. Pejuang Akhir Pekan: akhir pekan ≥ 45%","6. Default: Pelajar Stabil"],
    query: `def persona(s):
    if s.active_pct >= 95: return "monk"
    if s.true_ret >= 93:   return "sniper"
    if s.peak_hour >= 20 or s.peak_hour <= 2:
        if s.after8_pct >= 35: return "owl"
    if 5 <= s.peak_hour <= 9: return "lark"
    if s.weekend_pct >= 45: return "weekend"
    return "steady"`,
    showIf: "Kalau total review ≥ 200 (biar persona tidak asal).",
    empty: "—"
  },
  league: {
    title: "Liga Anki Leaderboard (opsional)",
    sees: "Badge liga (Alpha/Beta/Gamma/Delta) + angka besar \"≈ Top 18%\" + bar zona (20% bawah merah, 20% atas hijau) dengan penanda KAMU yang meluncur ke posisinya + 4 kotak: XP lokal, bonus retensi, hari belajar, streak. Ada catatan kecil bahwa ini perkiraan.",
    data: ["Deteksi add-on: folder '41708974' (Leaderboard asli) atau versi Shige di mw.addonManager.allAddons()","Username dari config add-on tsb: mw.addonManager.getConfig(folder)['username']","Nama liga: POST /api/v2/getUserinfo/ (tanpa token) → [country, groups, league, history, status]","XP dihitung lokal pakai rumus Leaderboard: daysPct × (6×menit + 2×review×bonusRetensi)","Top % = PERKIRAAN. XP diproyeksikan ke akhir musim, lalu dibandingkan kurva referensi P50/P80/P95 per liga (di config, dikalibrasi developer sekali per musim)","Zona: Top ≤ 20% = promosi, Top ≥ 80% = rawan turun, sisanya aman","Rank asli per user tidak ada endpoint-nya. User tidak pernah download seluruh tabel liga (beban server)"],
    query: `r = requests.post(
  "https://ankileaderboard.pythonanywhere.com/api/v2/getUserinfo/",
  data={"username": cfg["username"]}, timeout=8)
league = r.json()[2]   # contoh: "Gamma"  (cache 24 jam, 1 request per Unwrap)

# perkiraan Top % (P50, P80, P95 XP satu musim penuh; asumsi, bisa diubah di config)
REF = {"Alpha": (11000, 19000, 30000), "Beta": (7000, 13000, 22000),
       "Gamma": (4500, 9000, 16000),   "Delta": (1500, 5000, 10000)}

def estimate_top(league, xp, season_progress):
    xp = xp / max(season_progress, 0.15)        # proyeksi ke akhir musim
    p50, p80, p95 = REF.get(league, REF["Delta"])
    pts = [(0, 0), (p50, 50), (p80, 80), (p95, 95), (p95 * 1.8, 99.5)]
    pct = 99.5
    for (x0, q0), (x1, q1) in zip(pts, pts[1:]):
        if xp <= x1:
            pct = q1 * xp / x1 if x0 == 0 else \\
                  q0 + (q1 - q0) * log(xp / x0) / log(x1 / x0)
            break
    return max(1, round(100 - pct))   # Gamma, 9.740 XP -> Top 18%`,
    showIf: "Add-on terdeteksi + username terisi + user centang opsi di launcher (default mati).",
    empty: "Request gagal/timeout → tetap tampil dengan XP lokal, badge \"liga tidak tersedia\"."
  },
  summary: {
    title: "Kartu ringkasan & share",
    sees: "Kartu share dengan 4 gaya warna dan 3 ukuran (9:16, 1:1, 16:9). Tombol Simpan PNG, Salin gambar, Ulangi, dan bandingkan dengan periode sebelumnya.",
    data: ["Isi: review, jam, hari aktif, streak terbaik, retensi, deck teratas, bulan/minggu terbaik, persona, mini heatmap","Opsi \"sembunyikan nama deck\" → Deck 1","PNG dibuat di canvas JS (1080×1920 / 1080×1080 / 1200×675)"],
    query: `# web → python
pycmd("save:" + canvas.toDataURL("image/png"))
# python
def on_bridge(cmd):
    if cmd.startswith("save:"):
        png = base64.b64decode(cmd.split(",", 1)[1])
        path, _ = QFileDialog.getSaveFileName(dlg, "Save", "anki-wrapped-2026.png")
        if path: open(path, "wb").write(png)`,
    showIf: "Selalu, slide terakhir. Tidak auto-maju.",
    empty: "—"
  }
};
