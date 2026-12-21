# Bawa ke AI · Jembatan Konteks Pribadi (LIFE OS 1.5.0)

LIFE OS adalah tempat kamu mencatat hidup apa adanya. Fitur **Bawa ke AI** membawa catatan itu ke aplikasi AI pilihanmu (misalnya Claude), termasuk yang masih berantakan: brain dump, Starting Day, capture, yapping, Jurnal VOMIT, dan catatan SOS.

Prinsipnya: **kamu tidak perlu merapikan pikiran dulu sebelum minta AI membantu merapikannya.**

Buka lewat **Semua fitur › Jejak › Bawa ke AI**. Semuanya diproses di HP. Tidak ada yang terkirim sebelum kamu menekan **Bagikan** di langkah terakhir.

## Lima langkah

1. **Isi.** Pilih rentang waktu (hari ini, 3, 7, atau 30 hari, atau semua) dan kategori:
   - **A · Operasional:** to-do, jadwal & deadline, laporan sesi (time log), update posisi, rutin & Zona Rumah, Rest, proyek, kalimat komitmen.
   - **B · Pikiran mentah:** Starting Day & brain dump, capture (ide, issue, yapping, hal penting), SOS Macet/Wasted, Jurnal VOMIT (termasuk draf), Tutup Hari, Sesi Bedah.
   - **C · Pribadi & sensitif:** mati bawaan. Isinya catatan yang menyebut emosi & kesehatan mental, kesehatan, ibadah & spiritual, keluarga, atau keuangan (termasuk cashflow dan Rest + Qur'an).
   - **D · Konteks gabungan:** otomatis terbentuk kalau lebih dari satu kategori aktif.
2. **Pilih.** Centang atau lepas tiap catatan. **Ubah** hanya mengubah teks untuk kiriman ini; catatan asli di LIFE OS tidak berubah. Catatan di C tidak pernah dicentang otomatis; kamu memilihnya satu per satu.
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
- referensi sumber tiap catatan, misalnya `cap:qc_…`, `log:log_…`, `vomit:2026-12-21`.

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
  "intent": { "id": "clarity", "label": "Clarity", "description": "Bantu mengurai kekusutan", "instruction": "…" },
  "note": null,
  "summaryRequest": null,
  "guidance": "…",
  "redaction": { "applied": 4, "placeholderKinds": { "TELEPON": 1, "NAMA": 2 }, "note": "…" },
  "records": [
    { "ref": "cap:qc_123", "category": "raw", "origin": "raw", "type": "cap", "group": "Capture · Yapping",
      "title": "Capture · Yapping", "date": "2026-12-21", "time": "08.30", "text": "…teks asli…",
      "edited": false, "sensitive": [], "source": "Capture · Yapping · cap:qc_123" }
  ]
}
```

`category` bernilai `ops` (A), `raw` (B), atau `sens` (C). `origin` adalah kategori sumber sebelum catatan ditandai sensitif. Laporan sesi juga membawa `fields`, misalnya `target`, `status`, `result`, `reason`, dan `nextStep`.

## Privasi

- Tidak ada yang diunggah otomatis. Membagikan selalu butuh tombol **Bagikan** dan pratinjau lebih dulu.
- Catatan sensitif tidak pernah ikut otomatis.
- Setelah dibagikan, isinya bisa disimpan oleh aplikasi atau layanan penerima sesuai kebijakan mereka.
- Data LIFE OS tidak diubah. Yang disimpan di HP hanya `lo_jb_v1`: kata yang ingin selalu disamarkan, format, cara kirim, dan rentang terakhir. Maksud tidak disimpan.

## Batasan

- Penanda sensitif dan penyamaran memakai pola kata dan angka, jadi bisa kelewatan atau salah tandai. Selalu cek pratinjau. Kata yang sering muncul, seperti nama orang tanpa sapaan, sebaiknya ditambahkan sendiri di langkah Samarkan.
- Isi teks yang sangat panjang sebaiknya dikirim sebagai file supaya tidak terpotong oleh aplikasi penerima.
