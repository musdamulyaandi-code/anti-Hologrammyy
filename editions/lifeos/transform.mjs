// LIFE OS : ANTI MACET — edisi jual (Play Store) dari web/index.html.
// Dipanggil oleh scripts/prepare-web.mjs --edition lifeos.
//  - isi pribadi (project kerja, area, contoh khusus) diganti contoh umum
//  - nama aplikasi ANTI-HOLOGRAM -> LIFE OS
//  - 3 tema premium + font bawaan baru
// Setiap penggantian dicek jumlahnya. Kalau web/index.html berubah dan teks
// acuannya tidak ketemu, build berhenti dengan pesan jelas (bukan diam-diam lolos).

export const BRAND = { short: 'LIFE OS', full: 'LIFE OS : ANTI MACET' };

function rep(html, from, to, count = 1) {
  const n = html.split(from).length - 1;
  if (n !== count) throw new Error(`[lifeos] "${from.slice(0, 70)}" ditemukan ${n}x, harusnya ${count}x`);
  return html.split(from).join(to);
}

// Ganti satu blok kode dari penanda awal sampai sebelum penanda akhir.
function region(html, start, end, body) {
  const i = html.indexOf(start);
  const j = i < 0 ? -1 : html.indexOf(end, i + start.length);
  if (i < 0 || j < 0 || html.indexOf(start, i + 1) >= 0) throw new Error(`[lifeos] blok "${start.slice(0, 50)}" tidak ditemukan/ganda`);
  return html.slice(0, i) + body + html.slice(j);
}

const DEFAULT_PROJECTS = `function defaultProjectsList() {
      return [
        {
          id: 'proj_a',
          name: 'Contoh: Laporan Bulanan',
          description: 'Contoh project untuk referensi. Ganti nama & isinya, atau hapus kalau sudah tidak perlu.',
          endGoal: 'Laporan bulanan lengkap, rapi, dan terkirim sebelum tanggal 5',
          doneCriteria: 'Semua bagian terisi, angka sudah dicek ulang, format sesuai template. Tidak perlu sempurna.',
          phases: [
            { id: 'p_a1', name: 'Fase 1: Kumpulkan Bahan', steps: [
              { id: 's_a1', text: 'Kumpulkan data & catatan bulan ini ke satu folder', done: false },
              { id: 's_a2', text: 'Buat kerangka poin untuk tiap bagian laporan', done: false }
            ] },
            { id: 'p_a2', name: 'Fase 2: Tulis Draf', steps: [
              { id: 's_a3', text: 'Tulis draf kasar semua bagian (jelek dulu tidak apa-apa)', done: false },
              { id: 's_a4', text: 'Masukkan angka & tabel ringkasan', done: false }
            ] },
            { id: 'p_a3', name: 'Fase 3: Cek & Kirim', steps: [
              { id: 's_a5', text: 'Cek ulang angka & ejaan, lalu kirim', done: false }
            ] }
          ],
          problems: [
            { id: 'pr_a1', problem: 'Macet karena ingin langsung menulis kalimat yang sempurna', solution: 'Tulis draf kasar dulu: pastikan semua poin terisi, poles belakangan', solved: false }
          ],
          captures: [],
          updates: []
        },
        {
          id: 'proj_b',
          name: 'Contoh: Belajar Skill Baru',
          description: 'Contoh project pribadi: belajar bertahap sampai bisa dipraktikkan.',
          endGoal: 'Bisa membuat 1 hasil kecil sendiri dari skill yang dipelajari',
          doneCriteria: 'Materi dasar selesai, ada rangkuman, dan 1 latihan berhasil dikerjakan',
          phases: [
            { id: 'p_b1', name: 'Fase 1: Baca & Pahami', steps: [
              { id: 's_b1', text: 'Pilih 1 sumber belajar utama (buku/kursus/video)', done: false }
            ] },
            { id: 'p_b2', name: 'Fase 2: Rangkum', steps: [
              { id: 's_b2', text: 'Rangkum materi dasar dalam 1 halaman', done: false }
            ] },
            { id: 'p_b3', name: 'Fase 3: Praktik', steps: [
              { id: 's_b3', text: 'Kerjakan 1 latihan kecil sampai jadi', done: false }
            ] }
          ],
          problems: [],
          captures: [],
          updates: []
        }
      ];
    }

    `;

const AREA_SEED = `function seed() {
        if (Array.isArray(appState.areas)) return;
        const P = appState.projectsList || [], kerja = mkArea('Kerja', '💼'), pribadi = mkArea('Pribadi', '🏠'), sehat = mkArea('Kesehatan', '🌿');
        P.forEach(p => { (/laporan/i.test(p.name) ? kerja : pribadi).projectIds.push(p.id); });
        kerja.items.push(newItem('Contoh: Balas email penting'));
        pribadi.items.push(newItem('Contoh: Perpanjang SIM'));
        sehat.habits.push({ id: 'hb_' + uid(), name: 'Tidur cukup', min: '', log: {}, focus: false });
        appState.areas = [kerja, pribadi, sehat]; saveState();
      }
      `;

const FONT_BASE_OLD = 'https://fonts.googleapis.com/css2?family=Courier+Prime:ital,wght@0,400;0,700;1,400&family=Special+Elite&display=swap';
const FONT_BASE_NEW = 'https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,600;9..144,700&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap';

export function transformHtml(html) {
  // ---------- 1) isi pribadi -> contoh umum ----------
  html = region(html, 'function defaultProjectsList() {', 'function getTodayStr()', DEFAULT_PROJECTS);
  html = region(html, 'function seed() {', 'const focusCount = ()', AREA_SEED);

  const R = [
    // placeholder di kokpit, laporan, blueprint
    ['placeholder="Contoh: Isi draf kasar bagian KOM / Input 10 baris data rekap..."', 'placeholder="Contoh: Tulis draf kasar bagian pembuka / Input 10 baris data rekap..."'],
    ['placeholder="Contoh: Berhasil mengisi draf kasar KOM 80%, sisa bagian indikator akhir..."', 'placeholder="Contoh: Draf laporan jadi 80%, tinggal bagian kesimpulan..."'],
    ['placeholder="Contoh: Lengkapi komponen utama Modul Ajar..."', 'placeholder="Contoh: Lengkapi bagian kesimpulan laporan..."'],
    ['placeholder="Contoh: Poin indikator sudah terisi semua, tinggal cek urutan lampiran..."', 'placeholder="Contoh: Semua poin sudah terisi, tinggal cek urutan lampiran..."'],
    ['placeholder="Contoh: Draf lengkap PKKRA & Modul Ajar siap tanda tangan..."', 'placeholder="Contoh: Laporan bulanan lengkap, rapi, dan siap dikirim..."'],
    ['placeholder="Contoh: Setiap poin indikator ada isinya, format sesuai template, bebas salah hitung..."', 'placeholder="Contoh: Setiap bagian ada isinya, format sesuai template, bebas salah hitung..."'],
    ['placeholder="mis. Rapat, Istirahat, Kerja LPJ BOP"', 'placeholder="mis. Rapat, Istirahat, Olahraga"'],
    ['Foto lembar indikator, checklist fisik, atau catatan suara untuk project ini.', 'Foto dokumen, checklist fisik, atau catatan suara untuk project ini.'],
    // template roadmap
    ['Administrasi / LPJ', 'Administrasi / Laporan'],
    ['Beresin Rumah (Marie Kondo)', 'Beres-beres Rumah'],
    ["'Komono (barang lain)'", "'Barang lain-lain'"],
    // contoh Sesi Bedah: kategori Usaha (bukan koperasi)
    ["'Usaha & koperasi|1 file rekap simpanan anggota bulan ini plus 1 lembar ringkasan untuk rapat.'", "'Usaha|1 file rekap penjualan bulan ini plus 1 lembar ringkasan untuk evaluasi.'"],
    ["'Usaha & koperasi|Data anggota sudah ada, tapi besar bunga pinjaman belum diputuskan (aturan).'", "'Usaha|Data produk sudah ada, tapi harga jual yang baru belum diputuskan (aturan).'"],
    ["'Usaha & koperasi|Anggota datang bertanya tepat saat aku mau mulai input.'", "'Usaha|Pelanggan chat tepat saat aku mau mulai input.'"],
    ["'Usaha & koperasi|Pengurus bisa bingung dengan singkatan, jadi tulis kepanjangannya.'", "'Usaha|Rekan kerja bisa bingung dengan singkatan, jadi tulis kepanjangannya.'"],
    ["'Usaha & koperasi|", "'Usaha|", 6],
    // contoh GRIND (Crush Tugas)
    ["'Selesaikan rangkuman p.82 + print out + mind mapping']", "'Rangkuman bab 3 selesai + dicetak + dibuat peta pikiran']"],
    ["Apa yang jika saya kerjakan 20%, hasilnya 80%?', 'Print out']", "Apa yang jika saya kerjakan 20%, hasilnya 80%?', 'Baca & tandai bab 3']"],
    ["'Print out → tandai yang penting → buat rangkuman → mindmap untuk pemantapan, selesai / DONE!'", "'Baca bab 3 → tandai yang penting → buat rangkuman → peta pikiran untuk pemantapan, selesai / DONE!'"],
    ["'Perpresnya too much / banyak banget'", "'Materinya too much / banyak banget'"],
    ["'Ex: Belajar Perpres 82'", "'Ex: Belajar bab 3 untuk ujian'"],
    ["'Saya hanya perlu print Perpres. Yang bikin susah: bacanya banyak banget. Padahal cukup tandai bagian yang penting.'", "'Saya hanya perlu baca bab 3. Yang bikin susah: halamannya banyak banget. Padahal cukup tandai bagian yang penting.'"],
    ["'Print nyala • Perpres diprint • Perpres ditandai yang penting'", "'Buku terbuka • Bab 3 dibaca • Bagian penting ditandai'"],

    // ---------- 2) nama aplikasi ----------
    ['<title>ANTI-HOLOGRAM — Execution, 4-Layer Project Blueprint & Deadlock Breaker</title>', `<title>${BRAND.full}</title>`],
    ['<meta name="application-name" content="Anti-Hologram" />', `<meta name="application-name" content="${BRAND.short}" />`],
    ['<span class="brand-title">ANTI-HOLOGRAM</span>', `<span class="brand-title">${BRAND.short}</span>`],
    ['<span class="stamp" aria-hidden="true"><svg class="ico" aria-hidden="true"><use href="#i-bolt"/></svg></span>',
      '<span class="stamp lo-stamp" aria-hidden="true"><svg class="ico" viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M32 10.5A21.5 21.5 0 1 1 13.4 21.25" stroke-width="7"/><circle cx="13.4" cy="21.25" r="5" fill="currentColor" stroke="none"/><path d="M27.5 22.5l9.5 9.5-9.5 9.5" stroke-width="7.2"/></svg></span>'],
    ['`anti-hologram-backup-ringan-${', '`lifeos-backup-ringan-${'],
    ['`anti-hologram-backup-lengkap-${', '`lifeos-backup-lengkap-${'],
    ['`anti-hologram-backup-${', '`lifeos-backup-${'],
    ['<meta name="theme-color" content="#fdf0e4" />', '<meta name="theme-color" content="#f6f1ea" />'],

    // ---------- 3) tema premium & font bawaan ----------
    ["const THEMES = [['pastel', 'Pastel Hangat', 'terang · krem & peach'],",
      "const THEMES = [['lo-compact', 'Compact', 'terang · navy & lime'], ['lo-compact-malam', 'Compact Malam', 'gelap · navy & lime'], ['lo-hangat', 'Hangat Elegan', 'terang · gading & terakota'], ['lo-gelap', 'Gelap Mewah', 'gelap · arang & emas'], ['lo-minimal', 'Bersih Minimal', 'terang · putih & hijau tua'], ['pastel', 'Pastel Hangat', 'terang · krem & peach'],"],
    ["const FONTS = [['mesin', 'Mesin Tik',",
      "const FONTS = [['compact', 'Compact Modern', 'Space+Grotesk:wght@500;600;700&family=Plus+Jakarta+Sans:wght@400;500;600;700;800'], ['bersih', 'Bersih Modern', 'Plus+Jakarta+Sans:wght@400;500;600;700;800'], ['mesin', 'Mesin Tik',"],
    ["const loaded = { mesin: 1 };", "const loaded = { modern: 1 };"],
    ["let look = { theme: 'pastel', font: 'mesin' };", "let look = { theme: 'lo-compact', font: 'compact' };"],
    ["if (!THEMES.some(t => t[0] === look.theme)) look.theme = 'pastel';", "if (!THEMES.some(t => t[0] === look.theme)) look.theme = 'lo-compact';"],
    ["if (!FONTS.some(f => f[0] === look.font)) look.font = 'mesin';", "if (!FONTS.some(f => f[0] === look.font)) look.font = 'compact';"],
    ["look = { theme: 'pastel', font: 'mesin' }; apply();", "look = { theme: 'lo-compact', font: 'compact' }; apply();"],
    ["if(L.theme)h.setAttribute('data-theme',L.theme);if(L.font)h.setAttribute('data-font',L.font);",
      "h.setAttribute('data-theme',L.theme||'lo-compact');h.setAttribute('data-font',L.font||'compact');"],
    [FONT_BASE_OLD, FONT_BASE_NEW],
  ];
  for (const [from, to, count] of R) html = rep(html, from, to, count || 1);

  // ---------- 4) tab Rutin (Bare Minimum, rutin.js) paling kiri, sebelum Fokus ----------
  html = rep(html, "const TABS = ['fokus', 'project', 'capture', 'jejak'];", "const TABS = ['rutin', 'fokus', 'project', 'capture', 'jejak'];");
  html = rep(html, '<button type="button" role="tab" class="tab" data-tab="fokus" aria-selected="true">',
    '<button type="button" role="tab" class="tab" data-tab="rutin" aria-selected="false"><svg class="ico" aria-hidden="true"><use href="#i-list"/></svg><span>Rutin</span><i class="tdot" id="rtDot" hidden></i></button>\n        <button type="button" role="tab" class="tab" data-tab="fokus" aria-selected="true">');
  html = rep(html, 'html[data-nav="tabs"][data-tab="fokus"] [data-tg]:not([data-tg="fokus"]),',
    'html[data-nav="tabs"][data-tab="rutin"] [data-tg]:not([data-tg="rutin"]),\nhtml[data-nav="tabs"][data-tab="fokus"] [data-tg]:not([data-tg="fokus"]),');
  html = rep(html, '[data-tg="fokus"]{order:10}', '[data-tg="rutin"]{order:5}[data-tg="fokus"]{order:10}');

  // ---------- 5) kategori capture "pribadi" (sejak 1.7.0, masuk lewat Terima dari AI): ikon + filter ----------
  html = rep(html, "const catIcons = { cashflow: '💰', penting: '⭐', issue: '⚠️', idea: '💡', deadline: '📅', yapping: '👻' };",
    "const catIcons = { cashflow: '💰', penting: '⭐', issue: '⚠️', idea: '💡', deadline: '📅', yapping: '👻', pribadi: '🔒' };");
  html = rep(html, `<button type="button" class="btn btn-xs" data-fcat="yapping" onclick="setQcFilterCat('yapping')">👻 Yapping</button>`,
    `<button type="button" class="btn btn-xs" data-fcat="yapping" onclick="setQcFilterCat('yapping')">👻 Yapping</button>\n        <button type="button" class="btn btn-xs" data-fcat="pribadi" onclick="setQcFilterCat('pribadi')">🔒 Pribadi</button>`);

  // Sisa nama lama yang tampil ke pengguna (judul notifikasi, media, toast, petunjuk izin).
  html = html.split('ANTI-HOLOGRAM').join(BRAND.short);

  // Pengaman: tidak boleh ada sisa isi pribadi.
  const leftover = /(PKKRA|KDKMP|koperasi|Perpres|Modul Ajar|\bLPJ\b|\bBOP\b|RA 7|Marie Kondo|\bEMIS\b|\bAbsensi\b|ANTI-HOLOGRAM)/i.exec(html);
  if (leftover) throw new Error(`[lifeos] masih ada teks pribadi: "${leftover[0]}" di posisi ${leftover.index}`);
  return html;
}

// Teks di skrip APK (shim & launcher).
export function transformScript(src) {
  return src.split('ANTI-HOLOGRAM').join(BRAND.short);
}
