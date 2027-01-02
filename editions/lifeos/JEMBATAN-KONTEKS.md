# Bawa ke AI · Jembatan Konteks Pribadi (LIFE OS 1.5.0, diperbarui 1.7.0)

LIFE OS adalah tempat kamu mencatat hidup apa adanya. Fitur **Bawa ke AI** membawa catatan itu ke aplikasi AI pilihanmu (misalnya Claude), termasuk yang masih berantakan: brain dump, Starting Day, capture, yapping, Jurnal VOMIT, dan catatan SOS.

Prinsipnya: **kamu tidak perlu merapikan pikiran dulu sebelum minta AI membantu merapikannya.**

Buka lewat **Semua fitur › Jejak › Bawa ke AI**. Semuanya diproses di HP. Tidak ada yang terkirim sebelum kamu menekan **Bagikan** di langkah terakhir.

## Lima langkah

1. **Isi.** Pilih rentang waktu (hari ini, 3, 7, atau 30 hari, atau semua) dan kategori:
   - **A · Operasional:** aksi selanjutnya, to-do, jadwal & deadline, laporan sesi (time log), update posisi, Rutin & Zona Rumah (per item, izin naik, cek acak, Matter Most), Rest, proyek beserta catatan project, Area & Journey, kontrak harian, might-do, kalimat komitmen, pengingat buatanmu.
   - **B · Pikiran mentah:** Starting Day & brain dump (termasuk antrean ke Starting Day berikutnya), capture (ide, issue, yapping, hal penting), SOS Buntu/Macet/Wasted beserta labelnya, Jurnal VOMIT (termasuk draf), Revival Log, jurnal dari AI, Buka & Tutup Hari (dengan pemeriksaan Tutup Hari), Sesi Bedah (judul pertanyaan + jawaban), rencana GRIND, Hectic.
   - **C · Pribadi & sensitif:** mati bawaan. Isinya catatan yang menyebut emosi & kesehatan mental, kesehatan, ibadah & spiritual, keluarga, atau keuangan (termasuk cashflow, deposit & denda kontrak, capture Pribadi, dan Rest + Qur'an). Catatan yang baru ikut sejak 1.7.0 (rutin, kontrak, area, Revival Log, jurnal dari AI, Sesi Bedah, GRIND, SOS, Hectic) masuk C hanya kalau menyangkut emosi atau kesehatan.
   - **D · Konteks gabungan:** otomatis terbentuk kalau lebih dari satu kategori aktif.
2. **Pilih.** Sejak 1.7.0 semua catatan A dan B tercentang, termasuk yang tanpa tanggal (proyek, area, Sesi Bedah, GRIND), karena AI yang menilai mana yang penting. Centang atau lepas tiap catatan. **Ubah** hanya mengubah teks untuk kiriman ini; catatan asli di LIFE OS tidak berubah. Catatan di C tidak pernah dicentang otomatis; kamu memilihnya satu per satu.
3. **Maksud (Analysis Intent).** Pilihan ini wajib diisi setiap kali dan tidak diingat, karena kiriman yang sama bisa butuh respons berbeda:

   | Pilihan | Yang diharapkan dari AI |
   |---|---|
   | Listen | Dengarkan dan bantu memahami, tanpa langsung memberi saran |
   | Clarity | Bantu mengurai kekusutan: fakta, asumsi, emosi, tafsiran |
   | Sparring | Tantang asumsi dan logika |
   | Brainstorm | Cari alternatif dan kemungkinan |
   | Problem-solving | Temukan solusi dan langkah |
   | Execution | Bantu menentukan tindakan berikutnya |
   | Tanpa instruksi khusus | AI membaca dulu lalu bertanya bantuan apa yang kamu butuhkan |

   Instruksinya ditulis di awal kiriman. Selain itu selalu ada pengingat bahwa pikiran mentah sengaja tidak dirapikan, dan **tidak semua curhatan adalah masalah produktivitas**. Kamu juga bisa menambah catatan bebas dan meminta **ringkasan terpisah**. Ringkasan itu tidak pernah menggantikan teks asli.
4. **Samarkan.** Bagian berikut terdeteksi otomatis dan dicentang bawaan:
   - nomor HP;
   - email;
   - NIK (16 digit);
   - nomor panjang lain (rekening, kartu, NPWP);
   - alamat (Jl./Jalan/Gg./Perumahan…, RT/RW);
   - nama setelah sapaan (Pak, Bu, Mas, Mbak, Kak, …).

   Kamu bisa menambah kata atau nama sendiri dan memilih agar kata itu diingat. Bagian yang dicentang **dihapus dari isi kiriman** dan diganti placeholder yang konsisten, misalnya `[NAMA-1]` atau `[TELEPON-1]`. Daftar pasangan aslinya tidak ikut ke file.
5. **Kirim.** Pilih format **Markdown**, **Teks**, atau **JSON**. Lalu pilih cara kirim: **file lampiran** (disarankan untuk isi panjang) atau **teks di pesan**.
   - Pratinjau menampilkan isi lengkap. Untuk Markdown dan Teks, pratinjau bisa diedit langsung, dan penyamaran tetap diterapkan lagi saat dibagikan.
   - Kalau ada catatan sensitif yang ikut, kamu harus mencentang persetujuan dulu.
   - **Bagikan…** membuka menu Bagikan Android. Selain itu ada **Salin** dan **Simpan file**.
   - Tombol tutup dan tombol Back membatalkan kapan saja, dan drafnya dibuang.

## Isi kiriman

Setiap kiriman memuat:
- waktu ekspor dan zona waktu;
- versi skema (`lifeos.context-bridge/1`) dan versi aplikasi;
- rentang dan kategori yang dipilih;
- maksud dan instruksinya;
- jumlah bagian yang disamarkan;
- daftar area di LIFE OS beserta proyeknya;
- referensi sumber tiap catatan, misalnya `cap:qc_…`, `log:log_…`, `rutin:2026-12-21`, `vomit:2026-12-21`, `revlog:…`, `bedah:…`, `grind:rencana`, `hectic:…`;
- petunjuk area dan proyek tiap catatan (kalau ada), supaya AI bisa mengelompokkannya. Catatan tanpa area atau proyek berarti belum berkategori;
- Mode Dasar (sejak 1.8.0, diperluas di 1.9.0): satu catatan `dasar:<tanggal>` per hari di Operasional, berisi empat dasar harian, tidur, makan & self care, olahraga, progres fokus utama, aksi kecil, dan alasan turun gigi. Selama Mode Dasar menyala ada pesan supaya AI cukup menyarankan satu aksi kecil per hari. Fokus utama ikut sebagai `fokus:<id>` dengan riwayat progresnya. Catatan ibadah ikut sebagai `ibadah:<tanggal>` di C. Sejak 1.9.2, baris yang dicoret diberi `[selesai]` dan tambahan catatannya ikut sebagai `(catatan: …)` di teks, serta `selesai` dan `catatanTambahan` di JSON.

Teks pikiran mentah dikirim **persis seperti ditulis**: baris, kontradiksi, dan emosinya tidak dihapus atau diringkas. Foto dan rekaman suara tidak ikut; yang ikut hanya keterangan bahwa lampirannya ada di LIFE OS.

Struktur JSON:

```json
{
  "schema": "lifeos.context-bridge/1",
  "exportedAt": "2026-12-21T18:02:11+08:00",
  "timezone": "UTC+08:00",
  "app": { "name": "LIFE OS : ANTI MACET", "version": "1.5.0" },
  "range": { "id": "7", "label": "7 hari", "from": "2026-12-15", "to": "2026-12-21" },
  "categories": ["ops", "raw"],
  "combined": true,
  "areas": [{ "name": "Kerja", "projects": ["Laporan Bulanan"] }],
  "intent": { "id": "clarity", "label": "Clarity", "description": "Bantu mengurai kekusutan", "instruction": "…" },
  "note": null,
  "summaryRequest": null,
  "guidance": "…",
  "redaction": { "applied": 4, "placeholderKinds": { "TELEPON": 1, "NAMA": 2 }, "note": "…" },
  "records": [
    { "ref": "cap:qc_123", "category": "raw", "origin": "raw", "type": "cap", "group": "Capture · Yapping",
      "title": "Capture · Yapping", "date": "2026-12-21", "time": "08.30", "area": null, "project": null, "text": "…teks asli…",
      "edited": false, "sensitive": [], "source": "Capture · Yapping · cap:qc_123" }
  ]
}
```

`category` bernilai `ops` (A), `raw` (B), atau `sens` (C). `origin` adalah kategori sumber sebelum catatan ditandai sensitif. `area` dan `project` adalah petunjuk pengelompokan. Banyak catatan juga membawa `fields` (data terstruktur), misalnya laporan sesi (`target`, `status`, `result`, `reason`, `nextStep`) dan rutin:

```json
{ "date": "2026-12-21", "items": [{ "name": "Olahraga", "done": true, "wajib": false, "time": "05.40" }], "matterMost": "…" }
```

Revival Log, Sesi Bedah, rencana GRIND, SOS, Hectic, area, dan kontrak harian juga punya `fields`; teks lengkapnya tetap ada di `text`.

## Privasi

- Tidak ada yang diunggah otomatis. Membagikan selalu butuh tombol **Bagikan** dan pratinjau lebih dulu.
- Catatan sensitif tidak pernah ikut otomatis.
- Setelah dibagikan, isinya bisa disimpan oleh aplikasi atau layanan penerima sesuai kebijakan mereka.
- Data LIFE OS tidak diubah. Yang disimpan di HP hanya `lo_jb_v1`: kata yang ingin selalu disamarkan, format, cara kirim, dan rentang terakhir. Maksud tidak disimpan.

## Batasan

- Penanda sensitif dan penyamaran memakai pola kata dan angka, jadi bisa kelewatan atau salah tandai. Selalu cek pratinjau. Kata yang sering muncul, seperti nama orang tanpa sapaan, sebaiknya ditambahkan sendiri di langkah Samarkan.
- Isi teks yang sangat panjang sebaiknya dikirim sebagai file supaya tidak terpotong oleh aplikasi penerima.
