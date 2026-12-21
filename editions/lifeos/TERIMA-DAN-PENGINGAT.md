# Terima dari AI & Pengingat (LIFE OS 1.6.0)

Dua fitur ini menyambungkan alur **LIFE OS → Drive → AI → LIFE OS**. Protokol lengkap yang dipakai AI ada di [PROTOKOL-AI.md](PROTOKOL-AI.md), dan salinannya disimpan di folder Google Drive "LIFE OS".

## Alur harian

1. **19.00** — Notifikasi **Kirim laporan LIFE OS** muncul. Ketuk notifikasinya: **Bawa ke AI** terbuka dengan preset laporan harian (hari ini, JSON, dikirim sebagai file).
   - Pilih maksudnya, lalu **Bagikan → Drive → LIFE OS › 1 · Dari LIFE OS**.
   - Kalau hari itu sudah dibagikan, pengingatnya dilewati.
   - Kalau ingin catatan C · Pribadi & sensitif selalu ikut, nyalakan pilihannya di langkah pertama. Persetujuan sebelum membagikan tetap diminta.
2. **AI (Claude Duet atau Gemini)** membaca file itu sesuai protokol, lalu menyimpan `lifeos-update-YYYYMMDD.md` dan `.json` di **2 · Untuk LIFE OS**.
3. **Semua fitur › Jejak › Terima dari AI**:
   - pilih file `.json` dari HP atau Drive, atau tempel jawaban AI (LIFE OS mencari blok JSON-nya sendiri);
   - tinjau usulannya, lalu tekan **Masukkan**.

## Terima dari AI

Menerima paket `lifeos.update/1` dan menampilkan setiap usulan dengan centang.

| Jenis | Masuk ke |
|---|---|
| `aksi` | Kolom aksi selanjutnya di Kokpit. Kalau sesi sedang berjalan, masuk sebagai to-do hari ini. |
| `todo` | To-do pada tanggalnya, lengkap dengan langkahnya. |
| `jadwal` | Kalender LIFE OS (dengan pengingat). |
| `deadline` | Capture deadline dan kalender. |
| `proyek` | Langkah ditandai selesai, langkah berikutnya diletakkan di depan, langkah baru ditambahkan, dan dicatat sebagai update proyek `[AI]`. |
| `masalah` | Masalah proyek: diperbarui atau ditambah, termasuk tanda tertangani. |
| `grind` | Draf GRIND (WIN, PARETO, ROUTE, FRICTION, MAKE IT EASY, BABY MAMA). |
| `bedah` | Sesi Bedah baru dengan jawaban per pertanyaan (`q1_triage` … `q23_polish`). |
| `capture` | Ide, issue, atau hal penting. |
| `might` | Might-do. |
| `selesai` | Menandai to-do atau jadwal selesai. Ref lain dicatat sebagai "Tertangani". |
| `pengingat` | Pengingat buatan sendiri: sekali, harian, atau hari kerja. |

Cara kerjanya:

- **Usulan ganda tidak dicentang otomatis.** Contohnya to-do, jadwal, deadline, atau catatan yang sama, jenis yang tidak dikenal, atau proyek yang namanya tidak cocok. Untuk proyek yang tidak cocok, pilih proyek yang benar atau **Buat proyek baru**.
- **Teks bisa diubah sebelum dimasukkan.**
- **Pertanyaan keputusan** bisa dijawab langsung di layar tinjau. Jawaban disimpan sebagai catatan `JAWABAN k1: …` dan ikut terkirim di laporan berikutnya.
- **Urungkan semua** di layar selesai mengembalikan semua perubahan dari paket itu.
- **Paket yang sama dikenali kalau dimasukkan lagi.** LIFE OS hanya menyimpan sidik pendek paketnya, bukan isinya.

## Pengingat

Buka di **Semua fitur › Sistem › Pengingat**. Semua pengingat berupa notifikasi HP yang tetap muncul walau LIFE OS tertutup.

| Pengingat | Bawaan | Bisa diatur |
|---|---|---|
| Jadwal & acara | 30 menit sebelum mulai | 10, 15, 30, atau 60 menit |
| Deadline | 1 jam sebelum jatuh tempo | 30 menit, 1 jam, 2 jam, atau H-1 |
| Ringkasan pagi | 06.30: deadline, jumlah jadwal, dan to-do hari itu | jam |
| Kirim laporan ke Drive | 19.00, ketuk untuk membuka Bawa ke AI | jam |
| Pengingatmu sendiri | — | teks, jam, sekali, setiap hari, hari kerja, atau hari tertentu |

- Pengingat dihitung ulang setiap kali data berubah atau aplikasi dibuka lagi.
- Pengingat yang dijadwalkan mencakup 7 hari ke depan, maksimal 60 notifikasi (id 6000–6059).
- Tombol **Kirim notifikasi tes** memeriksa apakah notifikasi benar-benar muncul.
- Bagian **Yang akan muncul** memperlihatkan daftar pengingat berikutnya.
