# ANTI-HOLOGRAM — versi Android (APK)

ANTI-HOLOGRAM (kokpit eksekusi, blueprint project, pemecah kebuntuan) yang dibungkus jadi aplikasi Android dengan [Capacitor](https://capacitorjs.com). APK dibuat otomatis oleh GitHub Actions dan diterbitkan di halaman **Releases**.

## Unduh dan instal
1. Buka **Releases**, pilih versi terbaru, unduh `AntiHologram-vX.Y.Z.apk`.
2. Buka file APK di HP, izinkan "Instal dari sumber tidak dikenal", lalu ketuk **Instal**.
3. Untuk update, instal versi baru di atas versi lama. Data tetap ada.

## Pindah data dari versi Chrome
Data versi Chrome dan versi APK terpisah. Di versi Chrome ketuk **⬇️ Export JSON**, lalu di APK ketuk **⬆️ Import JSON** dan pilih file tadi.

## Isi repo
- `web/` — file asli aplikasi (index.html, manifest, ikon). Ganti `web/index.html` untuk memperbarui aplikasi.
- `scripts/prepare-web.mjs` — menyalin `web/` ke `www/`, mengunduh font agar offline, dan menyisipkan `scripts/apk-shim.js`.
- `scripts/apk-shim.js` — penyesuaian khusus APK: mode aplikasi, font lokal, simpan file lewat Documents dan menu bagikan.
- `scripts/patch-android.mjs` — memasang ikon, layar pembuka, izin mikrofon, dan nomor versi ke proyek Android.
- `native/res/` — ikon dan layar pembuka Android.
- `signing/release.p12` — kunci tanda tangan APK (terenkripsi; kata sandinya ada di secret `KEYSTORE_PASSWORD`).
- `VERSION` — nomor versi rilis. Naikkan untuk membuat rilis baru.
- `.github/workflows/build-apk.yml` — build APK otomatis setiap ada perubahan.

## Penyiapan sekali saja
Tambahkan secret `KEYSTORE_PASSWORD` di **Settings → Secrets and variables → Actions**. Tanpa secret ini APK tetap dibuild tetapi tidak diterbitkan. Jangan ganti kunci: APK dengan kunci berbeda tidak bisa meng-update APK lama.

Kalau build gagal, ringkasan error-nya dicatat di issue **Log build APK**.

## Catatan versi 1.0.0
- Offline penuh: semua file dan font ada di dalam APK.
- Export JSON dan unduh audio: file disimpan ke `Documents/ANTI-HOLOGRAM` (Android 11+) dan bisa langsung dibagikan.
- Menyusul: transkrip suara.

## Catatan versi 1.1.0
- Alarm native: bunyi saat sesi fokus habis walau aplikasi ditutup, plus pengingat laporan 10 dan 30 menit kemudian (otomatis batal setelah lapor).
- Kartu status di panel notifikasi dengan tombol (Jalan, Kepotong, Lapor posisi, dll.): nyalakan dari 🎨 Tampilan.

## Catatan versi 1.2.0
- Widget layar utama 4x2: status (fokus, laporan menunggu, hectic), hitung mundur, tombol Posisi, Fokus, Tangkap.

## Catatan versi 1.3.0
- Widget Kokpit: perbesar widget sampai kira-kira 4x4 untuk tampilan seperti Kokpit Eksekusi (cincin hitung mundur, target, jam mulai-selesai, progres checklist, tombol Macet dan Selesai / Lapor). Ukuran kecil tetap kartu ringkas.
- Saat laporan menunggu: tombol Jalan, Sebagian, Kepotong langsung dari widget.

## Catatan versi 1.4.0 — mode launcher
- ANTI-HOLOGRAM bisa jadi layar utama HP: Pengaturan → Aplikasi → Aplikasi default → Aplikasi layar utama → ANTI-HOLOGRAM. Tombol Home membuka ANTI-HOLOGRAM penuh.
- Tombol ▦ di header membuka laci aplikasi: cari, ⭐ favorit, 🕘 terakhir dibuka, tekan lama untuk menu.
- Wajib lapor: saat ada laporan menunggu, aplikasi dari laci terkunci 🔒 sampai lapor (satu ketukan: Jalan / Sebagian / Kepotong). Aplikasi penting 🛡️ (Telepon, Pesan, WhatsApp, Kamera, Maps, Jam, Pengaturan) selalu boleh dibuka; daftarnya bisa diubah lewat tekan lama ikon.
- Tombol Back menutup kartu, laci, atau jendela lebih dulu; tidak lagi menutup aplikasi.
- Kembali ke launcher bawaan: tombol "Atur layar utama" di laci, lalu pilih launcher bawaan. Pengaman: kalau aplikasi gagal terbuka berulang, layar utama menampilkan tombol darurat.

## Catatan versi 1.5.0 — aplikasi v22: lampiran foto & suara, backup ringan/lengkap
- **Lampiran foto & suara** di Quick Capture (semua kategori, termasuk audio Studio Yapping), Lapor posisi + tombol 📷 Foto cepat / 🎙️ Rekam cepat saat hectic, laporan sesi, to-do baru, kelola item (⋯), Quick Capture project, lampiran project, dan sesi bedah.
- **Penyimpanan terpisah**: teks tetap di localStorage, foto (dikompres maks. 1600 px, JPEG) dan audio (Opus 32 kbps) di IndexedDB, 100% offline. Catatan hanya menyimpan penanda kecil.
- **Unduhan universal** `downloadFileUniversal(blob, filename, mimeType)`: di Chrome/PWA lewat `<a download>`, di APK langsung ke folder **Download** (MediaStore) tanpa menu Bagikan.
- **Backup**: Export Ringan (teks saja, media diganti `mediaOmitted: true`), Salin JSON Ringan, Export Lengkap (dengan foto & audio, ada perkiraan ukuran). Import membaca keduanya dan backup lama.
- **Kapasitas**: bar terpakai / batas (50 MB–1 GB) dengan warna hijau/kuning/merah, rincian Foto, Audio, Teks.
- **Bersihkan Media Lama**: filter umur (> 30 hari, > 90 hari, > 6 bulan, semua) dan jenis, ringkasan sebelum hapus, konfirmasi. Catatan teks tetap utuh; lampiran diganti penanda "[Media dihapus untuk menghemat ruang]".
- **Transkrip suara di APK** lewat pengenal suara Android (Google), dipasang sebagai pengganti `SpeechRecognition`.
- **Crush Grind** di menu 🆘 Buntu / Macet. Di APK, "suara hening" mati secara bawaan (alarm sistem sudah aktif, hemat baterai).

### Izin Android (diatur otomatis oleh `scripts/patch-android.mjs`)
| Izin | Untuk apa |
|---|---|
| `CAMERA` | Kamera di dalam aplikasi (`getUserMedia`) dan tombol "Pakai kamera HP". Capacitor meneruskan permintaan izin dari WebView ke Android. |
| `RECORD_AUDIO`, `MODIFY_AUDIO_SETTINGS` | Rekam suara dan transkrip. |
| `WRITE_EXTERNAL_STORAGE` (maxSdkVersion 28) | Simpan ke folder Download di Android 9 ke bawah. Android 10+ memakai MediaStore tanpa izin. |
| `<uses-feature android.hardware.camera required=false>` | Aplikasi tetap bisa dipasang di perangkat tanpa kamera. |
| `<queries>` RecognitionService & IMAGE_CAPTURE | Android 11+ wajib menyebutnya agar layanan transkrip dan aplikasi kamera bisa dipakai. |

Kalau izin pernah ditolak, aplikasi menampilkan pesan jelas dan tombol **⚙️ Buka izin aplikasi**.

## Edisi jual: LIFE OS : ANTI MACET (Google Play)

Edisi kedua dari kode yang sama, dibangun oleh `.github/workflows/build-lifeos.yml` dan diterbitkan dengan tag `lifeos-v<versi>`.

- **Isi bersih:** project, area, dan contoh pribadi diganti contoh umum (`editions/lifeos/transform.mjs`). Build berhenti kalau masih ada sisa teks pribadi.
- **Tampilan:** tiga tema premium (Hangat Elegan, Gelap Mewah, Bersih Minimal) di `editions/lifeos/premium.css`; tema lama tetap bisa dipilih.
- **Layar sambutan, sapaan nama, Tentang & Privasi:** `editions/lifeos/lifeos.js`.
- **Penjaga Komitmen (v1.1.0):** kontrak harian yang dicek otomatis, di `editions/lifeos/kontrak.js` + `kontrak.css` (disisipkan lewat `inject` di `edition.json`). Isinya:
  - Buka Hari wajib sebelum batas jam (muncul sendiri saat HP pertama dibuka) dan Tutup Hari paling lambat jam tertentu, lalu pemeriksaan jujur sebelum hari ditutup.
  - Jeda maksimal tanpa sesi atau laporan, dengan pengingat dan balas "Lapor posisi" langsung dari notifikasi.
  - Sesi ringan (sholat, makan, istirahat, hiburan, tidur siang) dan Sesi Tanpa HP berbukti foto; Hectic wajib alasan + bukti, ada jatah dan batas lama.
  - Revival Log 3× sehari dengan jendela tetap (① 05.00–12.00, ② 12.01–18.00, ③ 18.01–Tutup Hari), dikirim dalam format WhatsApp + gambar ringkasan lewat WhatsApp Business, WhatsApp biasa, Discord, atau pilih sendiri.
  - **Refleksi (opsional, tanpa penalti):** Starting Day pagi sebelum 08.00 (Braindump + tarik sisa task → 10 pertanyaan Reflection → Matter Most: label, coret, catatan, tindak lanjut prioritas/pecah/delegasi/tunggu respons/bawa ke besok/tunda, Top 2 Leverage, START HERE langsung ke To-Do) dan Jurnal VOMIT → CLARITY mingguan (Vent, Obligations dengan area/pengungkit/bare minimum, Mindset, Ideation dengan 30 ide 5 menit + Reality Filter, Trajectory; mode Full atau Problem-Solving; privat). Rekap & Analisis di tab Jejak: pola berulang, keterkaitan lintas catatan, perjalanan fase, statistik label, rekap per bagian VOMIT, dan salin/bagikan data ke aplikasi AI.
  - Kunci medsos & game sampai jam tertentu di launcher; buka darurat dicatat. Opsional: izin Akses penggunaan untuk mencatat pembukaan di luar launcher.
  - **Sesi Sistem (v1.1.4):** di jam wajib aksi, bahas/ngoprek sistem, framework, dan aplikasi (termasuk Tampilan dan aturan kontrak) hanya lewat Sesi Sistem: jatah 3× per pekan (Senin–Minggu, bisa diatur), pilih topik dan durasi (1–3 jam atau sampai jam wajib aksi selesai). Pertanyaan Tutup Hari: "di luar Sesi Sistem".
  - Pelanggaran: 15 menit untuk menerima atau kirim alasan ke saksi lewat WhatsApp, Hari Pemulihan saat sakit, aturan hanya bisa dilonggarkan mulai besok. Pelanggaran dan denda kebiasaan yang terlewat langsung memotong deposit (tanpa deposit: denda kebiasaan jadi tagihan ke partner).
- **Tombol SOS (v1.1.4):** `editions/lifeos/sos.js` + `sos.css`. Tombol header "Buntu" jadi "SOS" dengan tiga pilihan, plus baris cepat di kartu sapaan: Buntu → Pemecah Kebuntuan; Macet → alur jernih (yang mengganggu, gap ideal–realita, inti, kendali, sikap, satu langkah); Wasted → stop, akui (berapa lama), pemicu, reset 2 menit, rebut kembali dengan sprint fokus. Catatan & pola pekanan, tampil sebagai bukti di Tutup Hari dan di ringkasan harian.
  - Native: `bootInfo`, `shareContent` (FileProvider `AhShareProvider`), `usageAccess`/`usageEvents`, dan kategori aplikasi di `listApps` (`native/java/AhWidgetPlugin.java`).
- **Rest (v1.1.5):** `editions/lifeos/rest.js` + `rest.css`. Tombol 🛌 Rest di baris cepat kartu sapaan, tiga pilihan:
  - Microsleep 5–30 menit: wajib pasang alarm bangun di aplikasi Jam HP (intent `SET_ALARM`) plus alarm cadangan LIFE OS, dan janji benar-benar tidur. Laporan bangun berisi bukti otomatis (layar menyala, kunci dibuka, aplikasi yang dibuka, LIFE OS dibuka) dan pertanyaan jujur; kalau ternyata scroll/rebahan, lanjut ke Wasted. Setelah bangun wajib sikat gigi, cuci muka, touch-up.
  - Rest + Qur'an (baring/duduk) dan Baring + Yapping: wajib rekaman minimal 1 menit. Rekaman tetap jalan walau pindah ke aplikasi Al-Qur'an digital atau layar mati. Qur'an wajib isi surah & ayat dan bisa disetor ke grup; yapping masuk Capture › Yapping.
  - Selama Rest, jeda kontrak tidak dihitung; Rest tampil di bukti Tutup Hari dan ringkasan harian.
  - Native: perekam latar `AhRecService` (layanan latar depan tipe mikrofon, notifikasi "sedang merekam") lewat `recStart`/`recStop`/`recState`/`recDelete`, plus `setClockAlarm`/`dismissClockAlarm` dan `usageActivity` di `AhWidgetPlugin`. Edisi dengan `"recorder": true` mendaftarkan layanan itu dan izin `FOREGROUND_SERVICE_MICROPHONE` + `SET_ALARM`. Di Play Console, isi deklarasi layanan latar depan (mikrofon).
- **Wasted (v1.1.5):** langkah "Reset 2–15 menit" punya pilihan Baca Al-Qur'an dan Shalat sunnah 2 rakaat; pemicu "capek" menawarkan Microsleep.
- **Laporan Kokpit (v1.1.5):** `editions/lifeos/kokpit.js` + `kokpit.css`. Nama target besar + waktu; empat status berwarna (merah tidak, kuning sebagian, hijau dikerjakan, ungu berhasil + mengerjakan hal lain, tampil "🟣 Ya+" di Time Log); catatan opsional di samping status; lapor cepat serta alasan & lampiran di balik tombol; Aksi Selanjutnya (Crush GRIND, checklist, durasi, ketik menit sendiri) langsung di bawahnya. "Simpan ke Time Log & mulai fokus N menit" langsung menyalakan timer.
- **Ukuran tampilan (v1.1.5):** 80–150% di 🎨 Tampilan, disimpan per HP. `zoom-early.js` (disisipkan di `<head>` lewat `inject.head`) mengatur meta viewport; `MainActivity` menyalakan `setUseWideViewPort`; `zoom.css` merapikan tata letak sempit. Kalau HP tidak menerapkan ukurannya, aplikasi kembali ke 100% sendiri. v1.1.6: tata letak diperiksa dengan font asli APK di lebar tata letak 213–450 (HP 320–412 pada 80–150%).
- **Hubungkan aksi (v1.1.6):** `editions/lifeos/link.js` + `link.css`. Tombol di bawah kolom aksi, baik di Komitmen maupun di Aksi selanjutnya laporan: pilih project (lalu langkah roadmap, "project ini saja", atau jadikan aksi itu langkah baru di fase tertentu), to-do/might-do, jadwal & deadline, item area (termasuk Fokus minggu ini), atau catatan; ada pencarian dan filter, plus "Sama seperti sesi tadi". Memakai tautan bawaan (`linkedProjectId` + `abcSource`): sesi tercatat di Time Log dan progres project, item jadi "sedang proses" saat sesi mulai dan bisa ditandai selesai di laporan. Laporan dan tahap Eksekusi menampilkan "Tercatat di …".
- **Kontras (v1.1.6):** teks redup di tiga tema LIFE OS dinaikkan ke standar WCAG AA (≥ 4,5:1), tombol utama tema Hangat sedikit lebih gelap, dan emoji gelap (🕳️, 🚦) di tema Gelap diberi garis tepi tipis.
- **Rutin / Bare Minimum (v1.1.7):** `editions/lifeos/rutin.js` + `rutin.css`; tab 🌱 Rutin disisipkan sebelum Fokus oleh `transform.mjs` (TABS, tombol tab, aturan CSS tab), dan terbuka sendiri di pagi hari sampai item wajib pagi beres.
  - Daftar harian 3 blok (Pagi, Siang, Malam) dengan item wajib/opsional, waktu shalat dari jadwal shalat kontrak, timer quick clean, foto grooming yang dikirim ke LF, dan berangkat dengan batas jam. Hari kerja (bawaan Senin–Sabtu) memakai blok Siang; hari lain hanya Pagi dan Malam.
  - **Zona Rumah:** di hari kerja dari berangkat sampai jam batas (bawaan 18.00), naik ke zona rumah wajib izin (keperluan, estimasi turun, foto naik) lalu lapor turun (foto); keduanya terkirim ke LF. Telat turun atau naik tanpa izin = pelanggaran penuh `rumah` (bisa banding). Masa izin terhitung aktivitas jeda.
  - Item wajib yang kosong/telat saat Tutup Hari = denda kecil per item lewat `fineDay` (sama seperti kebiasaan). Tutup Hari menanyakan **Matter Most besok** (wajib saat Rutin aktif); besok muncul di tab Rutin, masuk antrean Starting Day, dan mengisi Top Leverage #1 serta START HERE.
  - Pengingat: akhir timer, 5 menit sebelum/tepat waktu turun, 15 menit sebelum batas berangkat, dan tidur (bawaan 20.30, target 21.00, tanpa denda). Semua bisa diatur di ⚙️ Atur; perubahan yang melonggarkan berlaku besok saat kontrak aktif. Denda baru dihitung mulai sehari setelah Rutin pertama kali dibuka.
  - Sesi Sistem: teks diperjelas, bahas framework kerjaan/project boleh kapan saja.
- **Cek acak Zona Rumah (v1.1.8):** di jam Zona hari kerja, pada jam acak (jumlahnya per hari juga acak, bawaan 1–3×), HP meminta posisi (pilih sendiri, tanpa GPS), lagi ngapain (tulis, atau rekam suara kalau buru-buru), dan foto kamera baru (galeri dimatikan), lalu dikirim ke LF. Rekaman suara dikirim sebagai langkah kedua.
  - Jam cek tidak pernah ditampilkan sebelum waktunya; tidak jatuh di sekitar Zuhur/Ashar, dilewati saat sedang izin naik, dan menunggu selama sesi kontrak (sholat, berkendara, rapat, dll.) atau Rest (paling lama 2 jam). Notifikasi saat cek mulai dan 3 menit sebelum batas.
  - Tidak dijawab dalam batas waktu (bawaan 10 menit) = pelanggaran penuh `cek` (bisa banding); bisa diatur jadi denda kecil (lewat `fineDay`) atau catatan saja. Mengaku sedang di atas tanpa izin tercatat sebagai pelanggaran `rumah`. Akibatnya mulai sehari setelah fitur ini pertama kali ada; ringkasan harian memuat hasil cek.
  - Laporan Rutin ke LF kini ikut tujuan kirim di pengaturan kontrak (grup pilih sendiri atau langsung ke nomor partner).
- **Kunci komitmen (v1.1.8):** `editions/lifeos/kunci.js` + `kunci.css`, dibuka dari kartu dan lembar kontrak; data di `appState.kunci`.
  - **Kalimat komitmen** ditulis sendiri (minimal 40 huruf). Melonggarkan aturan kontrak atau Rutin harus mengetik ulang kalimat ini persis (tempel ditolak).
  - **Jalan resmi berhenti:** mengakhiri kontrak, mematikan Rutin, mematikan perlindungan hapus, atau mematikan pasal Hilang = Hangus lewat permintaan: ketik ulang kalimat, tunggu 24 jam, jalankan dalam 24 jam berikutnya (lewat dari itu kedaluwarsa, sengaja tanpa pengingat). Permintaan dan pelaksanaannya dikirim ke LF.
  - **Perlindungan hapus** (`native/java/AhAdminReceiver.java`, didaftarkan `patch-android.mjs` untuk edisi dengan `"uninstallGuard": true`): admin perangkat tanpa kebijakan apa pun, jadi Android menolak penghapusan sampai perlindungan dimatikan di Pengaturan; peringatannya memuat kalimat komitmen. Dimatikan di luar jalan resmi = pelanggaran penuh `kabur`. Metode plugin: `guardStatus`, `guardEnable`, `guardWarn`, `guardDisable`.
  - **Pasal Hilang = Hangus:** setelah dikirim ke saksi, laporan LIFE OS yang berhenti lebih dari 24 jam tanpa kabar = pelanggaran `hilang` sebesar sisa deposit (bisa banding). Laporan ke LF mencantumkan batas laporan berikutnya; pengingat 2 jam dan 15 menit sebelum batas; kabar/libur lapor (maks. 72 jam) bisa dikirim lebih dulu.
- **Tampilan Compact (v1.2.0):** `editions/lifeos/compact.css` + `compact.js` (+ `compact-early.js` di `<head>`). Tema `lo-compact` (navy tenang, aksen lime) dan `lo-compact-malam`, huruf `compact` (Space Grotesk + Plus Jakarta Sans). Jadi bawaan; pengguna lama dipindah sekali (tema lama disimpan di `lo_compact_prev`, bisa dipakai lagi dari Semua fitur › Tampilan lama). Tata letak baru hanya aktif saat `<html class="lc">`:
  - Navigasi lima tab pindah ke bawah (melayang, label hanya di tab aktif); header tinggal Aplikasi HP, **Semua fitur**, dan SOS (ikon). Audit, Sirine, dan Tampilan pindah ke Semua fitur.
  - Emoji di tombol & judul diganti ikon garis lewat elemen `lc-i` (teks aslinya tetap ada, hanya disembunyikan).
  - Kartu lipat menampilkan ringkasan langsung (to-do, capture, area, workspace, time log, kalender); **lipat otomatis** kartu yang 7 hari tidak dibuka (`lc_seen_v1`, bisa dimatikan).
  - **Semua fitur:** 55 fitur dalam 8 kelompok, bisa dicari; ketuk = buka fiturnya, tekan lama ubin kartu = lipat/buka kartu di tab-nya.
  - Kartu kontrak jadi kartu navy; enam aksi terlipat di "Detail & aksi" (`lc_kopen`). Rutin menampilkan satu blok (Pagi/Siang/Malam, otomatis sesuai jam) dengan ring progres wajib; wajib/opsional jadi titik.
- **Layar kunci Lite (v1.3.0):** `editions/lifeos/lite.js` (aplikasi), `editions/lifeos/web/lite.html` (Layar Lite), dan `editions/lifeos/java/AhLite*.java` (hanya disalin `patch-android.mjs` untuk edisi dengan `"lockLite": true`; plugin `AhLite` didaftarkan `MainActivity` kalau kelasnya ada).
  - **Kartu layar kunci** (notifikasi tetap, kanal `lo-lite`): jeda sejak update terakhir (jam berjalan sendiri), Rutin berikutnya, to-do, dan deadline terdekat; tombol Update (balasan langsung = Lapor posisi), Tambah, Buka Lite. Saat fokus: hitung mundur; saat laporan menunggu: Jalan/Kepotong. Pergantian kartu (habis fokus, 18.00, batas tutup, 04.00) disiapkan aplikasi sebagai segmen, jadi tetap tepat walau aplikasi tertutup. Menggantikan kartu status lama (`ah_notif`), yang dipakai lagi kalau kartu ini dimatikan (Semua fitur › Layar kunci, `lo_lite_v1`).
  - **Layar Lite** (`AhLiteActivity`, `showWhenLocked`): dibuka dengan mengetuk kartu, tampil di atas layar kunci tanpa membuka kunci. Isi: Sekarang (jeda + Update posisi / Mulai fokus, atau sesi fokus), Rutin blok aktif (centang), to-do hari ini (centang), deadline terdekat, dan Tambah cepat (Tangkap / To-do / Deadline). Halaman dimuat dari aset lewat asal `https://lifeos-lite.local/` (terpisah dari aplikasi utama). Membuka aplikasi penuh selalu lewat buka kunci (`requestDismissKeyguard`).
  - **Antrean:** catatan dari layar kunci disimpan di HP (`ah_lite` › `queue`) lalu diterapkan `lite.js` saat aplikasi berjalan (lapor posisi memakai jam aslinya, jadi jeda kontrak dihitung tepat). Setelah lapor dari layar kunci, Android membatalkan pengingat jeda lama (2101–2103) dan menjadwalkan ulang dari `LO_KONTRAK.gapPlan()`.
- **Beranda ringkas + Sorotan (v1.4.0):** `editions/lifeos/sorot.js` + `sorot.css`, hanya aktif saat tampilan Compact dan `lo_min_v1` bukan `'0'` (kelas `<html class="lc lm">`).
  - Tab Fokus tinggal satu **kartu Sorotan** besar di atas, lalu baris ringkas Kontrak, Kokpit, To-do, Rutin, dan Hari ini. Ketuk baris = kartu lengkapnya terbuka tepat di bawah baris (satu per satu); baris Rutin pindah ke tab Rutin. Kartu aslinya tidak dipindah di DOM, hanya diurutkan dengan CSS `order`, jadi semua fitur tetap jalan.
  - **Pilih yang diperbesar** (`lo_sorot_v1`): Otomatis (jam & tugas berjalan saat ada sesi, kalau tidak aksi berikutnya), Jam & tugas berjalan, Aksi berikutnya, Jeda tanpa laporan, Rutin berikutnya, atau Jam & tanggal; ukuran Besar/Sangat besar. Dipilih dari chip nama di kartu, tekan lama baris, atau Semua fitur › Sorotan & beranda.
  - **Layar penuh** (ikon perbesar): tampilan sorotan memenuhi layar, layar tetap menyala (`AhLite.keepAwake`, di browser `navigator.wakeLock`); Back menutupnya.
  - Layar Lite ikut menampilkan pilihan Sorotan dengan huruf besar (bisa dimatikan di pemilih), jeda tetap terlihat di satu baris kecil.
- **Android:** ID `id.lifeos.antimacet` (bisa berdampingan dengan ANTI-HOLOGRAM), target Android 16 (API 36), tanpa izin `USE_EXACT_ALARM` (alarm tepat waktu diminta lewat izin "Alarm & pengingat"), ikon & warna widget sendiri (`editions/lifeos/edition.json`, `editions/lifeos/res/`).
- **Hasil build:** APK untuk dicoba, AAB untuk Play Console, dan ZIP aset Play Store (7 screenshot 1080×1920, feature graphic 1024×500, ikon 512).
- **Kebijakan privasi:** `docs/privacy-lifeos.html` (untuk GitHub Pages) dan di dalam aplikasi.
- Versi edisi ada di `editions/lifeos/VERSION`; `versionCode` = nomor build workflow (selalu naik, syarat Play).
