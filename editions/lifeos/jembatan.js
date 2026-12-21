/* LIFE OS — 🌉 Bawa ke AI (Jembatan Konteks Pribadi), sejak 1.5.0.
   Membawa catatan dari LIFE OS ke aplikasi AI pilihanmu (mis. Claude) lewat menu Bagikan Android, termasuk yang
   masih berantakan: brain dump, Starting Day, capture, yapping, Jurnal VOMIT, catatan SOS. Prinsipnya: kamu tidak
   perlu merapikan pikiran dulu sebelum minta bantuan merapikannya.

   Alur (semua di HP, tidak ada yang terkirim sebelum kamu menekan Bagikan):
   1) Isi      : rentang waktu + kategori A Operasional, B Pikiran mentah, C Pribadi & sensitif (C mati bawaan).
                 Lebih dari satu kategori = D Konteks gabungan.
   2) Pilih    : centang/lepas tiap catatan, ubah teksnya khusus untuk kiriman ini (data asli tidak berubah).
   3) Maksud   : Analysis Intent — Listen, Clarity, Sparring, Brainstorm, Problem-solving, Execution, atau tanpa
                 instruksi. Wajib dipilih tiap kali, supaya AI tidak menganggap setiap curhatan masalah produktivitas.
   4) Samarkan : nomor HP, email, NIK, nomor panjang (rekening/kartu), alamat, nama setelah sapaan, dan kata pilihanmu
                 diganti placeholder ([NAMA-1], [TELEPON-1], ...). Teks aslinya benar-benar dibuang dari file.
   5) Kirim    : pratinjau lengkap (Markdown, teks, atau JSON), bisa diedit; lalu Bagikan (file/teks), Salin, atau
                 Simpan file. Catatan sensitif yang disertakan butuh centang persetujuan.
   Teks asli tidak diringkas atau ditulis ulang. Yang disimpan di HP hanya pengaturan kecil di lo_jb_v1
   (kata yang ingin selalu disamarkan, format, cara kirim, rentang terakhir); maksud tidak diingat. */
(function () {
  'use strict';
  const $ = id => document.getElementById(id);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const pad = n => String(n).padStart(2, '0');
  const now = () => (typeof window.__loNow === 'function' ? window.__loNow() : Date.now());
  const ymd = t => t.getFullYear() + '-' + pad(t.getMonth() + 1) + '-' + pad(t.getDate());
  const today = () => ymd(new Date(now()));
  const addDays = (d, n) => { const t = new Date(d + 'T12:00:00'); t.setDate(t.getDate() + n); return ymd(t); };
  const DAYL = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'], DAYS = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
  const MONL = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
  const MONS = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  const dObj = d => new Date(d + 'T12:00:00');
  const dLong = d => { const t = dObj(d); return DAYL[t.getDay()] + ', ' + t.getDate() + ' ' + MONL[t.getMonth()] + ' ' + t.getFullYear(); };
  const dShort = d => { const t = dObj(d); return DAYS[t.getDay()] + ' ' + t.getDate() + ' ' + MONS[t.getMonth()]; };
  const hm = t => { const d = new Date(t); return pad(d.getHours()) + '.' + pad(d.getMinutes()); };
  const hmStr = s => String(s || '').replace(':', '.');
  const str = v => (v == null ? '' : String(v));
  const filled = v => Array.isArray(v) ? v.length > 0 : !!str(v).trim();
  const tzLabel = t => { const o = -new Date(t).getTimezoneOffset(); return 'UTC' + (o >= 0 ? '+' : '-') + pad(Math.floor(Math.abs(o) / 60)) + ':' + pad(Math.abs(o) % 60); };
  const isoLocal = t => { const d = new Date(t); return ymd(d) + 'T' + pad(d.getHours()) + ':' + pad(d.getMinutes()) + ':' + pad(d.getSeconds()) + tzLabel(t).slice(3); };
  const toast = m => { try { if (typeof window.showToast === 'function') window.showToast(m); } catch (e) { } };
  const plug = n => { try { return window.Capacitor && Capacitor.Plugins ? Capacitor.Plugins[n] : null; } catch (e) { return null; } };
  const native = () => { try { return !!(window.Capacitor && Capacitor.isNativePlatform && Capacitor.isNativePlatform()); } catch (e) { return false; } };
  const ST = () => (typeof appState !== 'undefined' && appState) ? appState : {};

  const SCHEMA = 'lifeos.context-bridge/1', KEY = 'lo_jb_v1';
  const CATS = [['ops', 'A', 'Operasional', 'To-do, jadwal & deadline, laporan sesi (time log), update posisi, rutin & Zona Rumah, Rest, proyek, kalimat komitmen.'],
    ['raw', 'B', 'Pikiran mentah', 'Brain dump & Starting Day, capture (ide, issue, yapping, hal penting), SOS Macet/Wasted, Jurnal VOMIT, Tutup Hari, Sesi Bedah. Dikirim apa adanya.'],
    ['sens', 'C', 'Pribadi & sensitif', 'Catatan yang menyebut emosi & kesehatan mental, kesehatan, ibadah & spiritual, keluarga, atau keuangan. Tidak pernah ikut kecuali kamu pilih sendiri.']];
  const CATN = { ops: 'A · Operasional', raw: 'B · Pikiran mentah', sens: 'C · Pribadi & sensitif' };
  const RANGES = [['1', 'Hari ini', 0], ['3', '3 hari', 2], ['7', '7 hari', 6], ['30', '30 hari', 29], ['all', 'Semua', null]];
  // Analysis Intent: apa yang diharapkan dari AI untuk kiriman ini.
  const INTENTS = [
    ['listen', 'Listen', 'Dengarkan dan bantu memahami', 'Dengarkan dulu. Bantu aku memahami apa yang sedang kupikirkan dan kurasakan dengan mencerminkan kembali apa yang kamu tangkap, pakai kata-kata sederhana. Jangan memberi saran, solusi, atau rencana kecuali aku memintanya. Kalau ada yang belum jelas, tanyakan dengan lembut, satu pertanyaan saja.'],
    ['clarity', 'Clarity', 'Bantu mengurai kekusutan', 'Bantu aku mengurai kekusutan ini. Pisahkan mana fakta, asumsi, emosi, dan tafsiran. Tunjukkan inti yang sebenarnya sedang kuhadapi dan pola yang berulang, lalu rumuskan ulang masalahnya dengan jelas. Belum perlu memberi solusi.'],
    ['sparring', 'Sparring', 'Tantang asumsi dan logika', 'Jadilah lawan tanding yang jujur. Tantang asumsi dan logikaku, tunjukkan titik buta, kontradiksi, dan alasan yang lemah, termasuk cerita yang mungkin kubuat sendiri. Tetap hormat, tapi jangan sekadar setuju atau menghibur.'],
    ['brainstorm', 'Brainstorm', 'Cari alternatif dan kemungkinan', 'Bantu aku mencari alternatif dan kemungkinan. Beri banyak pilihan yang beragam, termasuk yang tidak biasa. Jangan langsung menilai atau menyaring mana yang terbaik; cukup kelompokkan supaya mudah dibaca.'],
    ['solve', 'Problem-solving', 'Temukan solusi dan langkah', 'Bantu aku menemukan solusi. Rumuskan masalah intinya dulu, lalu beri beberapa opsi solusi beserta untung-ruginya, dan langkah konkret untuk opsi yang paling masuk akal.'],
    ['exec', 'Execution', 'Bantu menentukan tindakan berikutnya', 'Bantu aku menentukan tindakan berikutnya. Dari catatan ini, pilih satu sampai tiga aksi fisik kecil yang paling berdampak untuk dikerjakan sekarang atau hari ini, lengkap dengan urutan dan perkiraan waktunya. Kalau ada yang sebaiknya tidak dikerjakan dulu, sebutkan juga.'],
    ['none', 'Tanpa instruksi khusus', 'Biarkan AI membaca dulu', 'Baca dulu. Sebelum memberi saran apa pun, tanyakan bantuan seperti apa yang sedang kubutuhkan.']
  ];
  const INT = {}; INTENTS.forEach(x => { INT[x[0]] = x; });
  const FRAME = 'Ini catatan asliku dari LIFE OS. Bagian Pikiran mentah sengaja tidak kurapikan: bisa berantakan, berulang, saling bertentangan, atau emosional. Baca apa adanya, jangan anggap setiap curhatan sebagai masalah produktivitas yang harus segera diperbaiki.';
  const SUMQ = 'Setelah membaca, buat juga ringkasan singkat sebagai bagian terpisah. Ringkasan itu tidak menggantikan teks asliku; tetap rujuk teks aslinya.';

  // Penanda sensitif: catatan yang cocok pindah ke C (mati bawaan) walau sumbernya operasional/pikiran mentah.
  const SENS = [
    ['emosi & mental', /\b(cemas|kecemasan|anxiety|depresi|depresif|panik|menangis|nangis|sedih|kecewa|marah|takut|ketakutan|trauma|overthinking|burn ?out|putus asa|kesepian|insecure|minder|stres|stress|hancur|sakit hati|galau|hampa|terluka|malu banget)\b/i],
    ['kesehatan', /\b(sakit|dokter|obat|rumah sakit|klinik|puskesmas|diagnos\w*|gejala|demam|pusing|mual|haid|menstruasi|hamil|terapi|psikolog|psikiater|kesehatan|operasi|rawat inap|alergi)\b/i],
    ['ibadah & spiritual', /\b(doa|berdoa|sholat|shalat|salat|ibadah|allah|tuhan|iman|dosa|taubat|tobat|istighfar|ngaji|mengaji|qur'?an|al-?qur'?an|dzikir|zikir|tahajud|tahajjud|puasa|sedekah|hijrah)\b/i],
    ['keluarga', /\b(keluarga|mama|mamah|mamak|papa|ayah|abah|ibuku|bapakku|adikku|kakakku|suami|istri|orang ?tua|ortu|nenek|kakek|mertua|anakku|saudaraku)\b/i],
    ['keuangan', /\b(utang|hutang|cicilan|pinjol|pinjaman|gaji|saldo|rekening|tagihan|nunggak|bangkrut)\b/i]
  ];
  // Detektor penyamaran. Urutan penting: email & telepon & NIK sebelum nomor panjang umum.
  const DET = [
    ['EMAIL', /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi],
    ['TELEPON', /(?:\+62|\b62|\b0)8[1-9]\d(?:[\s.-]?\d){6,10}\b/g],
    ['NIK', /\b\d{16}\b/g],
    ['NOMOR', /\b\d(?:[\s.-]?\d){9,18}\b/g],
    ['ALAMAT', /\b(?:Jl\.?|Jln\.?|Jalan|Gg\.?|Gang|Lorong|Kompleks|Komp\.|Perumahan|Perum|BTN)\s+[^\n,;]{2,40}?(?:\s+(?:No\.?|Nomor)\s*\d+[A-Za-z]?|(?=[,;\n]|\.\s|$))/g],
    ['ALAMAT', /\bRT\.?\s*\d{1,3}\s*\/\s*RW\.?\s*\d{1,3}\b/gi],
    ['NAMA', /\b(?:Pak|Bu|Ibu|Bapak|Mas|Mbak|Kak|Dik|Bang|Om|Tante|Ustadz|Ustaz|Ustadzah|Ustazah|Hj?\.|dr\.|Dr\.)\s+[A-Z][a-z]+(?:\s+[A-Z][a-z]+)?/g]
  ];
  const KIND = { EMAIL: 'Email', TELEPON: 'Nomor telepon', NIK: 'NIK / nomor identitas 16 digit', NOMOR: 'Nomor panjang (rekening, kartu, NPWP, dll.)', ALAMAT: 'Alamat', NAMA: 'Nama (setelah sapaan)', DISAMARKAN: 'Kata pilihanmu' };
  const KORD = ['EMAIL', 'TELEPON', 'NIK', 'NOMOR', 'ALAMAT', 'NAMA', 'DISAMARKAN'];

  // [urutan, label grup]
  const TYPES = {
    sesi: [10, 'Sesi sekarang'], todo: [20, 'To-do'], jadwal: [30, 'Jadwal & deadline'], log: [40, 'Laporan sesi (time log)'],
    posisi: [50, 'Update posisi'], rutin: [60, 'Rutin & Zona Rumah'], rest: [70, 'Rest'], proyek: [80, 'Proyek & roadmap'],
    might: [85, 'Might-do'], komit: [90, 'Kalimat komitmen'],
    sd: [110, 'Starting Day'], cap: [120, 'Capture'], macet: [130, 'SOS · Macet'], wasted: [140, 'SOS · Wasted'],
    vomit: [150, 'Jurnal VOMIT'], tutup: [160, 'Tutup Hari'], bedah: [170, 'Sesi Bedah'], uang: [200, 'Cashflow']
  };
  const CAPN = { idea: 'Ide', issue: 'Issue', yapping: 'Yapping', penting: 'Hal penting', deadline: 'Deadline', cashflow: 'Cashflow' };

  /* ------------------------------------------------------------------ pengaturan kecil */
  function conf() { try { const c = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; return { words: Array.isArray(c.words) ? c.words.filter(w => typeof w === 'string' && w.trim()) : [], fmt: ['md', 'txt', 'json'].indexOf(c.fmt) >= 0 ? c.fmt : 'md', mode: c.mode === 'text' ? 'text' : 'file', range: RANGES.some(r => r[0] === c.range) ? c.range : '1', harianC: c.harianC === true }; } catch (e) { return { words: [], fmt: 'md', mode: 'file', range: '1', harianC: false }; } }
  function saveConf(p) { try { localStorage.setItem(KEY, JSON.stringify(Object.assign(conf(), p))); } catch (e) { } }

  /* ------------------------------------------------------------------ mengumpulkan catatan (hanya membaca) */
  function rangeOf(id) {
    const r = RANGES.find(x => x[0] === id) || RANGES[0], t = today();
    if (r[2] == null) return { id: r[0], label: r[1], from: null, to: null };
    return { id: r[0], label: r[1], from: addDays(t, -r[2]), to: t };
  }
  const lines = a => a.filter(x => x != null && str(x).trim() !== '').join('\n');
  const lab = (k, v) => filled(v) ? k + ': ' + (Array.isArray(v) ? v.map(str).join(', ') : str(v)) : '';
  const media = x => x && Array.isArray(x.media) && x.media.length ? ' (ada ' + x.media.length + ' lampiran foto/suara di LIFE OS, tidak ikut)' : '';
  function clLines(L) { return (L || []).map(c => '  '.repeat(Math.min(+c.lvl || 0, 3)) + '- [' + (c.done ? 'x' : ' ') + '] ' + str(c.text)); }
  function sensScan(o) {
    const hay = o.title + '\n' + o.text, got = o.sens.slice();
    SENS.forEach(([k, re]) => { if (got.indexOf(k) < 0 && re.test(hay)) got.push(k); });
    o.sens = got; o.cat = got.length ? 'sens' : o.from;
  }
  function collect(R) {
    const s = ST(), out = [], inR = d => !!d && (R.from == null || (d >= R.from && d <= R.to));
    const add = o => {
      o.sens = o.sens || []; o.fields = o.fields || null; o.time = o.time || ''; o.date = o.date || null; o.und = !o.date;
      o.title = str(o.title); o.text = str(o.text); o.gl = o.gl || TYPES[o.type][1]; o.ord = TYPES[o.type][0];
      sensScan(o); out.push(o);
    };
    // A · Operasional
    const T = s.activeTimer, P = s.pendingReport;
    if (inR(today()) && ((T && T.endMs) || P)) {
      const X = T || P;
      add({ ref: 'sesi:sekarang', from: 'ops', type: 'sesi', title: T ? 'Sesi fokus berjalan' : 'Sesi selesai, laporan belum diisi', date: today(), time: T && T.endMs ? hm(T.endMs - (+T.durationSec || 0) * 1000) : '',
        text: lines(['Tugas: ' + str(X.target || '-'), T && T.endMs ? 'Selesai pukul ' + hm(T.endMs) : 'Menunggu laporan', (X.checklist || []).length ? 'Checklist:\n' + clLines(X.checklist).join('\n') : '']) });
    }
    (s.todos || []).forEach(x => {
      if (!x || !inR(x.date)) return;
      const steps = Array.isArray(x.steps) ? x.steps.map(st => '  - [' + (st && st.done ? 'x' : ' ') + '] ' + str(st && (st.text || st.t) || st)) : [];
      add({ ref: 'todo:' + x.id, from: 'ops', type: 'todo', line: true, title: 'To-do', date: x.date,
        text: (x.done ? '[x] ' : x.st === 'batal' ? '[batal] ' : '[ ] ') + str(x.text) + (x.st === 'proses' && !x.done ? ' (sedang dikerjakan)' : '') + (x.estMin ? ' · ' + x.estMin + ' menit' : '') + media(x) +
          (x.note ? '\n  catatan: ' + str(x.note) : '') + (steps.length ? '\n' + steps.join('\n') : '') });
    });
    (s.scheduled || []).forEach(x => {
      if (!x || !inR(x.date)) return;
      add({ ref: 'jadwal:' + x.id, from: 'ops', type: 'jadwal', line: true, title: 'Jadwal', date: x.date, time: hmStr(x.time),
        text: (x.done ? '[x] ' : x.st === 'batal' ? '[batal] ' : '[ ] ') + (x.time ? hmStr(x.time) + ' ' : '') + str(x.title) });
    });
    const projName = id => { const p = (s.projectsList || []).find(q => q && q.id === id); return p ? str(p.name) : ''; };
    (s.logs || []).forEach(x => {
      if (!x || !inR(x.date)) return;
      const g = x.grind && typeof x.grind === 'object' ? Object.keys(x.grind).filter(k => filled(x.grind[k]) && typeof x.grind[k] !== 'object').map(k => '  ' + k + ': ' + str(x.grind[k])) : [];
      const f = { target: x.target, startTime: x.startTime, endTime: x.endTime, durationMin: x.durationMin, status: x.status, result: x.result, reason: x.reason, nextStep: x.nextStep, rapidReview: x.rapidReview, project: projName(x.projectId) || null };
      add({ ref: 'log:' + x.id, from: 'ops', type: 'log', title: 'Laporan sesi', date: x.date, time: hmStr(x.startTime), fields: f,
        text: lines([lab('Tugas', x.target), 'Waktu: ' + hmStr(x.startTime) + '–' + hmStr(x.endTime) + (x.durationMin ? ' (' + x.durationMin + ' menit)' : ''), lab('Proyek', f.project), lab('Status', x.status),
          lab('Hasil', x.result), lab('Alasan', x.reason), lab('Langkah berikutnya', x.nextStep), lab('Review cepat', x.rapidReview), g.length ? 'GRIND:\n' + g.join('\n') : '']) + media(x) });
    });
    (s.checkins || []).forEach(x => {
      if (!x || !inR(x.date)) return;
      add({ ref: 'posisi:' + x.id, from: 'ops', type: 'posisi', line: true, title: 'Update posisi', date: x.date, time: hmStr(x.time),
        text: (x.time ? hmStr(x.time) + ' · ' : '') + (x.label ? str(x.label) + ': ' : '') + str(x.note || '') + (x.hectic ? ' [hectic]' : '') + media(x) });
    });
    const ru = s.rutin && s.rutin.days && typeof s.rutin.days === 'object' ? s.rutin.days : null;
    if (ru && window.LO_RUTIN && typeof LO_RUTIN.dayText === 'function') Object.keys(ru).filter(inR).sort().forEach(d => {
      let t = ''; try { t = str(LO_RUTIN.dayText(d)); } catch (e) { }
      const mm = s.rutin.mm && s.rutin.mm[d]; const mmT = typeof mm === 'string' ? mm : mm && typeof mm === 'object' ? str(mm.text || mm.t || '') : '';
      if (t.trim() || mmT.trim()) add({ ref: 'rutin:' + d, from: 'ops', type: 'rutin', title: 'Rutin & Zona Rumah', date: d, text: lines([t, lab('Matter Most', mmT)]) });
    });
    const RN = { micro: 'Microsleep', quran: "Rest + Qur'an", yap: 'Baring + yapping', yapping: 'Baring + yapping' };
    ((s.rest && s.rest.log) || []).forEach(x => {
      const d = x && (x.day || (x.start ? ymd(new Date(x.start)) : null)); if (!d || !inR(d)) return;
      add({ ref: 'rest:' + (x.id || x.start), from: 'ops', type: 'rest', line: true, title: 'Rest', date: d, time: x.start ? hm(x.start) : '', sens: x.type === 'quran' ? ['ibadah & spiritual'] : [],
        text: (x.start ? hm(x.start) + (x.end ? '–' + hm(x.end) : '') + ' ' : '') + (RN[x.type] || str(x.type || 'Rest')) + (x.mins ? ' (' + x.mins + ' menit)' : '') + (x.pos ? ' · posisi: ' + str(x.pos) : '') + (x.note ? ' — ' + str(x.note) : '') });
    });
    (s.projectsList || []).forEach(p => {
      if (!p) return;
      const phs = Array.isArray(p.phases) && p.phases.length ? p.phases : (Array.isArray(p.steps) && p.steps.length ? [{ name: '', steps: p.steps }] : []);
      const all = phs.reduce((a, ph) => a.concat((ph.steps || []).filter(x => x && x.st !== 'batal')), []);
      const probs = (p.problems || []).filter(x => x && filled(x.problem)), ups = (p.updates || []).filter(x => x && filled(x.text)).slice(0, 3);
      if (!all.length && !probs.length && !filled(p.description)) return;
      const dn = all.filter(x => x.done).length, open = all.length - dn;
      add({ ref: 'proyek:' + p.id, from: 'ops', type: 'proyek', title: 'Proyek: ' + str(p.name || 'Tanpa nama'), open: open > 0,
        text: lines([lab('Deskripsi', p.description), lab('Tujuan akhir', p.endGoal), lab('Kriteria selesai', p.doneCriteria),
          'Progres: ' + dn + '/' + all.length + ' langkah' + (all.length ? ' (' + Math.round(dn * 100 / all.length) + '%)' : ''),
          phs.map(ph => (str(ph.name) ? str(ph.name) + ':\n' : '') + (ph.steps || []).filter(x => x && x.st !== 'batal').map(x => '- [' + (x.done ? 'x' : ' ') + '] ' + str(x.text)).join('\n')).join('\n'),
          probs.length ? 'Masalah:\n' + probs.map(x => '- ' + (x.solved ? '[tertangani] ' : '[terbuka] ') + str(x.problem) + (filled(x.solution) ? ' → ' + str(x.solution) : '')).join('\n') : '',
          ups.length ? 'Update terakhir:\n' + ups.map(x => '- ' + str(x.timestamp) + ': ' + str(x.text)).join('\n') : '']) });
    });
    (s.mightDos || []).forEach(x => { if (x && filled(x.text)) add({ ref: 'might:' + x.id, from: 'ops', type: 'might', line: true, title: 'Might-do', text: '- ' + str(x.text) }); });
    const ku = s.kunci; if (ku && filled(ku.pledge)) add({ ref: 'komit:kalimat', from: 'ops', type: 'komit', title: 'Kalimat komitmen', text: str(ku.pledge) + (ku.pledgeAt ? '\n(ditulis ' + dLong(ymd(new Date(ku.pledgeAt))) + ')' : '') });

    // B · Pikiran mentah
    const rf = s.refleksi || {}, RT = (window.LO_REFLEKSI && LO_REFLEKSI._t) || {}, Q = RT.Q || [], ACT = RT.ACT || {};
    Object.keys(rf.sd || {}).filter(inR).sort().forEach(d => {
      const x = rf.sd[d]; if (!x) return;
      const items = (x.items || []).map(it => '- ' + (it.arch ? '(dicoret) ' : '') + str(it.text) + ((it.labels || []).length ? ' [' + it.labels.join(', ') + ']' : '') + (it.act ? ' → ' + str(ACT[it.act] || it.act).replace(/^\S+\s/, '') : '') + (it.note ? '\n  catatan: ' + str(it.note) : '') + (it.subs ? '\n  sub: ' + str(it.subs) : ''));
      const lev = (x.lev || []).filter(l => l && filled(l.name)).map((l, i) => (i + 1) + '. ' + str(l.name) + (filled(l.move) ? ' — ' + str(l.move) : ''));
      const qa = Object.keys(x.q || {}).filter(k => filled(x.q[k])).sort((a, b) => a - b).map(k => 'Q' + k + (Q[k - 1] ? ' ' + Q[k - 1] : '') + '\n' + str(x.q[k]));
      const t = lines([lab('START HERE', x.start), items.length ? 'Brain dump:\n' + items.join('\n') : '', lev.length ? 'Leverage:\n' + lev.join('\n') : '', qa.length ? 'Reflection:\n' + qa.join('\n\n') : '']);
      if (t.trim()) add({ ref: 'sd:' + d, from: 'raw', type: 'sd', title: 'Starting Day' + (x.done ? '' : ' (belum selesai)'), date: d, time: x.at ? hm(x.at) : '', text: t });
    });
    const days = s.days || {}, STAT = { hijau: 'Berjalan', kuning: 'Tersendat', merah: 'Terhenti' };
    Object.keys(days).filter(inR).sort().forEach(d => {
      const c = days[d] && days[d].close; if (!c) return;
      add({ ref: 'tutup:' + d, from: 'raw', type: 'tutup', title: 'Tutup Hari', date: d, time: hmStr(c.at), text: lines([lab('Status hari', STAT[c.status] || c.status), lab('Yang mengganggu', c.bug), lab('Selanjutnya', c.next)]) });
    });
    const VL = [['prob', 'Masalah'], ['dump', 'Vent (yang mengganggu)'], ['oItems', 'Kewajiban'], ['bm', 'Bare minimum'], ['ki', 'Killing it'], ['mThought', 'Pikiran awal'], ['mFact', 'Fakta'], ['mAssume', 'Asumsi'],
      ['mOther', 'Perspektif lain'], ['mReframe', 'Reframe'], ['mBecause', 'Karena'], ['mInvert', 'Kalau dibalik'], ['mFriend', 'Kalau teman yang mengalami'], ['mBelief', 'Keyakinan realistis'], ['mFix', 'Perilaku yang diperbaiki'],
      ['iQ', 'Pertanyaan ide'], ['ideas', 'Ide'], ['tGoal', 'Tujuan'], ['dir', 'Arah'], ['dirNote', 'Catatan arah'], ['tNear', 'Yang mendekatkan'], ['tFar', 'Yang menjauhkan'], ['q1', 'Pemberi energi'], ['q2', 'Penguras energi'],
      ['q3', 'Pelajaran'], ['tKeep', 'Dipertahankan'], ['tFix', 'Diperbaiki'], ['tStop', 'Dihentikan'], ['tEval', 'Evaluasi']];
    const VSKIP = { mode: 1, iPick: 1, draft: 1, at: 1, id: 1 }, DIRN = { dekat: 'mendekat ke tujuan', netral: 'netral', jauh: 'menjauh dari tujuan' };
    Object.keys(rf.vm || {}).filter(inR).sort().forEach(d => {
      const v = rf.vm[d]; if (!v || typeof v !== 'object') return;
      const val = k => {
        const x = v[k];
        if (k === 'oItems') return (x || []).map(o => '- ' + (o && o.lev ? '⭐ ' : '') + str(o && o.text) + (o && o.area ? ' [' + o.area + ']' : '')).join('\n');
        if (k === 'ideas') return (x || []).map(o => '- ' + str(o && o.text) + (o && o.id === v.iPick ? ' (dipilih untuk diuji)' : '')).join('\n');
        if (k === 'dir') return DIRN[x] || str(x);
        return Array.isArray(x) ? x.map(str).join(', ') : str(x);
      };
      const known = {}; const parts = VL.map(([k, l]) => { known[k] = 1; const t = val(k); return t.trim() ? l + ':\n' + t : ''; });
      Object.keys(v).forEach(k => { if (!known[k] && !VSKIP[k] && typeof v[k] === 'string' && v[k].trim()) parts.push(k + ':\n' + v[k]); });
      const t = lines(parts); if (!t.trim()) return;
      add({ ref: 'vomit:' + d, from: 'raw', type: 'vomit', title: 'Jurnal VOMIT' + (v.mode === 'ps' ? ' (Problem-Solving)' : '') + (v.draft ? ' (draf)' : ''), date: d, text: t });
    });
    const ML = [['kinds', 'Jenis'], ['what', 'Yang terjadi'], ['ideal', 'Idealnya'], ['real', 'Realitanya'], ['core', 'Intinya'], ['can', 'Yang bisa kukendalikan'], ['cant', 'Yang tidak bisa'], ['stance', 'Sikapku'], ['when', 'Kapan'], ['who', 'Siapa'], ['next', 'Langkah berikutnya']];
    const WL = [['what', 'Yang terjadi'], ['other', 'Lainnya'], ['mins', 'Kira-kira menit terbuang'], ['lost', 'Yang hilang'], ['trig', 'Pemicu'], ['avoid', 'Yang sedang kuhindari'], ['reset', 'Reset'], ['next', 'Langkah berikutnya'], ['sprint', 'Sprint (menit)']];
    ((s.sos && s.sos.log) || []).forEach(e => {
      if (!e || (e.type !== 'macet' && e.type !== 'wasted')) return;
      const d = e.day || (e.at ? ymd(new Date(e.at)) : null); if (!inR(d)) return;
      const L = e.type === 'macet' ? ML : WL, f = {};
      const t = lines(L.map(([k, l]) => { if (!filled(e[k])) return ''; f[k] = e[k]; return l + ':\n' + (Array.isArray(e[k]) ? e[k].map(str).join(', ') : str(e[k])); }));
      if (t.trim()) add({ ref: 'sos:' + (e.id || e.at), from: 'raw', type: e.type, title: e.type === 'macet' ? 'SOS Macet' : 'SOS Wasted', date: d, time: e.at ? hm(e.at) : '', text: t });
    });
    (s.dbSessions || []).forEach(b => {
      const A = b && b.answers && typeof b.answers === 'object' ? b.answers : {}, ks = Object.keys(A).filter(k => typeof A[k] === 'string' && A[k].trim());
      if (ks.length) add({ ref: 'bedah:' + b.id, from: 'raw', type: 'bedah', title: 'Sesi Bedah: ' + str(b.title || ''), text: ks.map(k => k + ':\n' + A[k]).join('\n\n') });
    });
    (s.quickCaptures || []).forEach(x => {
      if (!x || !inR(x.date)) return;
      const c = x.cat || 'idea';
      if (c === 'deadline') return add({ ref: 'cap:' + x.id, from: 'ops', type: 'jadwal', line: true, title: 'Deadline', date: x.deadlineDate || x.date, time: hmStr(x.deadlineTime || x.time), text: 'Deadline ' + hmStr(x.deadlineTime || x.time) + ': ' + str(x.text) + media(x) });
      if (c === 'cashflow') return add({ ref: 'cap:' + x.id, from: 'ops', type: 'uang', line: true, title: 'Cashflow', date: x.date, time: hmStr(x.time), sens: ['keuangan'],
        text: (x.time ? hmStr(x.time) + ' · ' : '') + ({ in: 'Masuk', out: 'Keluar', note: 'Catatan saldo' }[x.cashType] || str(x.cashType || '')) + (x.amount ? ' Rp' + Number(x.amount).toLocaleString('id-ID') : '') + ' · ' + str(x.text) });
      add({ ref: 'cap:' + x.id, from: 'raw', type: 'cap', gl: 'Capture · ' + (CAPN[c] || c), title: 'Capture · ' + (CAPN[c] || c), date: x.date, time: hmStr(x.time), text: str(x.text) + media(x) });
    });
    out.sort((a, b) => a.ord - b.ord || (a.gl < b.gl ? -1 : a.gl > b.gl ? 1 : 0) || (a.und - b.und) || str(a.date).localeCompare(str(b.date)) || str(a.time).localeCompare(str(b.time)));
    return out;
  }

  /* ------------------------------------------------------------------ draf kiriman (hanya di memori) */
  let D = null;
  function fresh(opts) {
    const c = conf(), pre = !!(opts && opts.preset === 'harian');
    D = { step: 0, range: pre ? '1' : c.range, cats: { ops: true, raw: true, sens: !!(pre && c.harianC) }, recs: [], sel: {}, edits: {}, editing: null, open: {}, intent: null, note: '', askSum: false,
      red: { items: [], words: c.words.slice(), remember: c.words.length > 0 }, fmt: pre ? 'json' : c.fmt, mode: pre ? 'file' : c.mode, ack: false, final: null, finalEdited: false, preset: pre ? 'harian' : '', harianC: c.harianC };
    load();
  }
  function load() {
    const R = rangeOf(D.range), keepE = D.edits;
    D.R = R; D.recs = collect(R); D.sel = {}; D.edits = {};
    D.recs.forEach(o => {
      D.sel[o.ref] = o.cat === 'sens' ? !!(D.preset && D.harianC) : (!o.und || R.id === 'all' || (o.type === 'proyek' && o.open));
      if (keepE[o.ref] != null) D.edits[o.ref] = keepE[o.ref];
    });
  }
  const txtOf = o => D.edits[o.ref] != null ? D.edits[o.ref] : o.text;
  const chosen = () => D.recs.filter(o => D.cats[o.cat] && D.sel[o.ref]);
  const catsUsed = () => ['ops', 'raw', 'sens'].filter(k => chosen().some(o => o.cat === k));

  /* ------------------------------------------------------------------ penyamaran */
  function detect() {
    const old = {}; D.red.items.forEach(i => { old[i.k + '|' + i.v] = i.on; });
    const text = chosen().map(o => o.title + '\n' + txtOf(o)).join('\n\n') + '\n\n' + D.note, found = [], seen = {};
    let masked = text;
    DET.forEach(([k, re]) => {
      re.lastIndex = 0; let m;
      while ((m = re.exec(masked))) {
        const v = m[0].trim(); if (v.length < 3) continue;
        const id = k + '|' + v;
        if (!seen[id]) { seen[id] = 1; found.push({ k, v, pos: m.index }); }
      }
      // supaya angka telepon/NIK tidak tertangkap lagi sebagai "nomor panjang"
      masked = masked.replace(re, x => ' '.repeat(x.length));
    });
    D.red.words.forEach(w => { const v = w.trim(); if (v && new RegExp(rx(v), 'i').test(text)) found.push({ k: 'DISAMARKAN', v, pos: text.toLowerCase().indexOf(v.toLowerCase()), word: true }); });
    found.sort((a, b) => KORD.indexOf(a.k) - KORD.indexOf(b.k) || a.pos - b.pos);
    const n = {};
    D.red.items = found.map(f => { n[f.k] = (n[f.k] || 0) + 1; const id = f.k + '|' + f.v; return { k: f.k, v: f.v, word: !!f.word, on: old[id] != null ? old[id] : true, ph: '[' + f.k + '-' + n[f.k] + ']' }; });
  }
  const rx = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  function redact(t, count) {
    let s = str(t);
    D.red.items.filter(i => i.on).slice().sort((a, b) => b.v.length - a.v.length).forEach(i => {
      const re = new RegExp(rx(i.v), i.word ? 'gi' : 'g');
      s = s.replace(re, () => { if (count) count.n++; return i.ph; });
    });
    return s;
  }
  function redactDeep(o, count) {
    if (typeof o === 'string') return redact(o, count);
    if (Array.isArray(o)) return o.map(x => redactDeep(x, count));
    if (o && typeof o === 'object') { const r = {}; Object.keys(o).forEach(k => { r[k] = redactDeep(o[k], count); }); return r; }
    return o;
  }

  /* ------------------------------------------------------------------ membuat kiriman */
  function meta() {
    const t = now(), R = D.R, used = catsUsed(), I = INT[D.intent] || null;
    return { t, R, used, I, rangeText: R.from == null ? 'Semua catatan' : (R.from === R.to ? dLong(R.to) + ' (hari ini)' : dLong(R.from) + ' – ' + dLong(R.to) + ' (' + R.label + ')') };
  }
  function buildMd() {
    const m = meta(), recs = chosen(), cnt = { n: 0 }, out = [];
    const body = [];
    ['ops', 'raw', 'sens'].forEach(c => {
      const L = recs.filter(o => o.cat === c); if (!L.length) return;
      body.push('', '## ' + CATN[c] + (c === 'sens' ? ' (sengaja kusertakan)' : ''));
      let i = 0;
      while (i < L.length) {
        const o = L[i];
        if (o.line) {
          const grp = []; while (i < L.length && L[i].line && L[i].gl === o.gl && L[i].date === o.date) grp.push(L[i++]);
          body.push('', '### ' + o.gl + (o.date ? ' · ' + dLong(o.date) : ''));
          grp.forEach(g => { const t = redact(txtOf(g), cnt); body.push((/^\s*[-[]/.test(t) ? '' : '- ') + t.replace(/^(\[[ x]\]|\[batal\])/, '- $1').replace(/^- - /, '- ') + (D.edits[g.ref] != null ? ' _(diubah)_' : '')); });
          body.push('_Sumber: ' + o.gl + ' · ' + grp.map(g => g.ref).join(', ') + '_');
          continue;
        }
        body.push('', '### ' + redact(o.title, cnt) + (o.date ? ' · ' + dLong(o.date) : '') + (o.time ? ' ' + o.time : ''));
        body.push(redact(txtOf(o), cnt));
        body.push('_Sumber: ' + o.gl + ' · ref ' + o.ref + (o.cat === 'sens' ? ' · ditandai: ' + o.sens.join(', ') : '') + (D.edits[o.ref] != null ? ' · diubah sebelum dibagikan' : '') + '_');
        i++;
      }
    });
    const note = D.note.trim() ? redact(D.note.trim(), cnt) : '';
    out.push('# Konteks pribadi dari LIFE OS', '',
      '- Diekspor: ' + dLong(ymd(new Date(m.t))) + ' pukul ' + hm(m.t) + ' (' + tzLabel(m.t) + ')',
      '- Skema: ' + SCHEMA + ' · LIFE OS ' + ver(),
      '- Rentang: ' + m.rangeText,
      '- Kategori: ' + (m.used.map(c => CATN[c]).join(', ') || '-') + (m.used.length > 1 ? ' (konteks gabungan)' : ''),
      '- Isi: ' + recs.length + ' catatan' + (cnt.n ? ' · ' + cnt.n + ' bagian disamarkan' : ''), '',
      '## Yang kuharapkan dari AI' + (m.I ? ' · ' + m.I[1] + (m.I[0] !== 'none' ? ' — ' + m.I[2] : '') : ''),
      m.I ? m.I[3] : '');
    if (note) out.push('', 'Catatan tambahan: ' + note);
    if (D.askSum) out.push('', SUMQ);
    out.push('', '## Cara membaca', FRAME + (cnt.n ? ' Bagian bertanda [NAMA-1], [TELEPON-1], dan sejenisnya sengaja kusamarkan.' : ''));
    out.push(...body, '', '---', 'Dibuat dengan Bawa ke AI di LIFE OS. Teks asli tidak diringkas atau ditulis ulang oleh aplikasi.');
    return { text: out.join('\n'), n: cnt.n };
  }
  function mdToTxt(md) {
    return md.split('\n').map(l => {
      if (/^# /.test(l)) { const t = l.slice(2).toUpperCase(); return t + '\n' + '='.repeat(Math.min(t.length, 40)); }
      if (/^## /.test(l)) { const t = l.slice(3); return '\n' + t + '\n' + '-'.repeat(Math.min(t.length, 40)); }
      if (/^### /.test(l)) return '» ' + l.slice(4);
      if (/^_.*_$/.test(l)) return '(' + l.slice(1, -1) + ')';
      return l.replace(/ _\(diubah\)_$/, ' (diubah)');
    }).join('\n');
  }
  function buildJson() {
    const m = meta(), cnt = { n: 0 }, recs = chosen();
    const records = recs.map(o => {
      const ed = D.edits[o.ref] != null;
      const r = { ref: o.ref, category: o.cat, origin: o.from, type: o.type, group: o.gl, title: o.title, date: o.date, time: o.time || null, text: txtOf(o), edited: ed, sensitive: o.sens.slice(), source: o.gl + ' · ' + o.ref };
      if (o.fields && !ed) r.fields = o.fields;
      return redactDeep(r, cnt);
    });
    const kinds = {}; D.red.items.filter(i => i.on).forEach(i => { kinds[i.k] = (kinds[i.k] || 0) + 1; });
    const J = {
      schema: SCHEMA, exportedAt: isoLocal(m.t), timezone: tzLabel(m.t), app: { name: 'LIFE OS : ANTI MACET', version: ver() },
      range: { id: m.R.id, label: m.R.label, from: m.R.from, to: m.R.to },
      categories: m.used, combined: m.used.length > 1,
      intent: m.I ? { id: m.I[0], label: m.I[1], description: m.I[2], instruction: m.I[3] } : null,
      note: D.note.trim() ? redact(D.note.trim(), cnt) : null,
      summaryRequest: D.askSum ? SUMQ : null,
      guidance: FRAME,
      redaction: null,
      records
    };
    J.redaction = { applied: cnt.n, placeholderKinds: kinds, note: cnt.n ? 'Teks asli bagian yang disamarkan tidak ada di file ini.' : null };
    return { text: JSON.stringify(J, null, 2), n: cnt.n };
  }
  function build(fmt) { if (fmt === 'json') return buildJson(); const b = buildMd(); return fmt === 'txt' ? { text: mdToTxt(b.text), n: b.n } : b; }
  function finalOut() {
    const ext = D.fmt === 'json' ? 'json' : D.fmt === 'txt' ? 'txt' : 'md', t = new Date(now());
    let text;
    if (D.fmt !== 'json' && D.finalEdited && D.final != null) text = redact(D.final); // tetap disamarkan walau diedit
    else text = build(D.fmt).text;
    return { text, ext, name: 'lifeos-konteks-' + ymd(t).replace(/-/g, '') + '-' + pad(t.getHours()) + pad(t.getMinutes()) + '.' + ext };
  }
  const ver = () => { try { return str(window.LIFEOS && LIFEOS.version) || '-'; } catch (e) { return '-'; } };

  /* ------------------------------------------------------------------ tampilan */
  const STEPS = ['Isi', 'Pilih', 'Maksud', 'Samarkan', 'Kirim'];
  const IC = {
    x: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>', back: '<path d="m15 18-6-6 6-6"/>', next: '<path d="m9 18 6-6-6-6"/>',
    send: '<path d="M14.54 21.69a.5.5 0 0 0 .94-.03l6.5-19a.5.5 0 0 0-.64-.63l-19 6.5a.5.5 0 0 0-.02.93l7.93 3.18a2 2 0 0 1 1.11 1.11z"/><path d="m21.85 2.15-10.94 10.94"/>',
    copy: '<rect width="14" height="14" x="8" y="8" rx="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/>',
    save: '<path d="M12 15V3"/><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5"/>',
    lock: '<rect width="18" height="11" x="3" y="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>', pen: '<path d="M12 20h9"/><path d="M16.38 3.62a1 1 0 0 1 3 3L7.37 18.64a2 2 0 0 1-.85.5l-2.87.84a.5.5 0 0 1-.62-.62l.84-2.87a2 2 0 0 1 .5-.85z"/>',
    check: '<path d="M20 6 9 17l-5-5"/>'
  };
  const ic = (n, s) => '<svg width="' + (s || 18) + '" height="' + (s || 18) + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + IC[n] + '</svg>';
  const cb = (on, attrs, label) => '<button type="button" class="jb-cb' + (on ? ' on' : '') + '" role="checkbox" aria-checked="' + !!on + '" aria-label="' + esc(label) + '" ' + attrs + '>' + (on ? ic('check', 15) : '') + '</button>';

  function sheet() {
    let m = $('jbSheet');
    if (m) return m;
    m = document.createElement('div');
    m.id = 'jbSheet'; m.className = 'jb'; m.setAttribute('role', 'dialog'); m.setAttribute('aria-modal', 'true'); m.setAttribute('aria-labelledby', 'jbTitle');
    m.innerHTML = '<div class="jb-top"><button type="button" class="jb-x" data-jb="close" aria-label="Batal dan tutup">' + ic('x', 22) + '</button>' +
      '<div class="jb-tt"><b id="jbTitle">Bawa ke AI</b><small id="jbSub"></small></div></div>' +
      '<div class="jb-steps" id="jbSteps"></div><div class="jb-body" id="jbBody"></div><div class="jb-foot" id="jbFoot"></div>';
    document.body.appendChild(m);
    m.addEventListener('click', onClick);
    m.addEventListener('input', onInput);
    m.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.id === 'jbWord') { e.preventDefault(); addWord(); } });
    return m;
  }
  function paint() {
    const m = sheet();
    $('jbSub').textContent = 'Jembatan konteks · langkah ' + (D.step + 1) + ' dari 5 · ' + STEPS[D.step];
    $('jbSteps').innerHTML = STEPS.map((s, i) => '<span class="' + (i < D.step ? 'done' : i === D.step ? 'on' : '') + '">' + s + '</span>').join('');
    const body = $('jbBody');
    body.innerHTML = [pIsi, pPilih, pMaksud, pSamar, pKirim][D.step]();
    $('jbFoot').innerHTML = foot();
    m.classList.add('open');
    document.documentElement.classList.add('jb-on');
  }
  function foot() {
    const back = D.step > 0 ? '<button type="button" class="jb-b jb-sec" data-jb="prev">' + ic('back') + '<span>Kembali</span></button>' : '<button type="button" class="jb-b jb-sec" data-jb="close"><span>Batal</span></button>';
    if (D.step === 4) return back + '<button type="button" class="jb-b jb-pri" data-jb="share"' + (needAck() && !D.ack ? ' aria-disabled="true"' : '') + '>' + ic('send') + '<span>Bagikan…</span></button>';
    const n = chosen().length, avail = D.recs.some(o => D.cats[o.cat]);
    const dis = (D.step === 0 && !avail) || (D.step === 1 && !n) || (D.step === 2 && !D.intent);
    const lbl = D.step === 2 && !D.intent ? 'Pilih maksud dulu' : D.step === 0 && !avail ? 'Tidak ada catatan' : D.step === 1 && !n ? 'Belum ada catatan dipilih' : 'Lanjut';
    return back + '<button type="button" class="jb-b jb-pri" data-jb="next"' + (dis ? ' disabled' : '') + '><span>' + lbl + '</span>' + ic('next') + '</button>';
  }
  const needAck = () => chosen().some(o => o.cat === 'sens');
  function pIsi() {
    const cnt = c => D.recs.filter(o => o.cat === c).length, sel = c => D.recs.filter(o => o.cat === c && D.sel[o.ref]).length;
    return (D.preset ? '<div class="jb-note"><b>Laporan harian</b>: hari ini, format JSON, dikirim sebagai file. Di langkah terakhir pilih <b>Drive</b> lalu folder <b>LIFE OS › 1 · Dari LIFE OS</b>.</div>' +
        '<div class="jb-row">' + cb(D.harianC, 'data-jb="harianc"', 'Selalu sertakan catatan C di laporan harian') + '<span>Selalu sertakan catatan <b>C · Pribadi & sensitif</b> di laporan harian. Tetap ada persetujuan sebelum dibagikan.</span></div>' : '') +
      '<p class="jb-lead">Bawa catatanmu ke aplikasi AI pilihanmu (mis. Claude), termasuk yang masih berantakan. Tidak ada yang terkirim sebelum kamu menekan <b>Bagikan</b> di langkah terakhir.</p>' +
      '<div class="jb-h">Rentang waktu</div><div class="jb-chips" role="radiogroup" aria-label="Rentang waktu">' +
      RANGES.map(r => '<button type="button" role="radio" aria-checked="' + (D.range === r[0]) + '" class="jb-chip' + (D.range === r[0] ? ' on' : '') + '" data-jb="range" data-v="' + r[0] + '">' + r[1] + '</button>').join('') + '</div>' +
      '<div class="jb-h">Kategori</div>' +
      CATS.map(([k, L, n, d]) => '<div class="jb-cat' + (D.cats[k] ? ' on' : '') + (k === 'sens' ? ' jb-cat-s' : '') + '"><div class="jb-cat-t"><span class="jb-L">' + L + '</span><b>' + n + '</b>' +
        '<button type="button" class="jb-sw' + (D.cats[k] ? ' on' : '') + '" role="switch" aria-checked="' + !!D.cats[k] + '" aria-label="Sertakan ' + n + '" data-jb="cat" data-v="' + k + '"><i></i></button></div>' +
        '<p>' + d + '</p><small>' + (k === 'sens' ? cnt(k) + ' catatan ditandai di rentang ini' + (D.cats.sens ? ' · semuanya belum dicentang, pilih sendiri di langkah berikutnya' : ' · tidak ikut') : sel(k) + ' dari ' + cnt(k) + ' catatan dipilih') + '</small></div>').join('') +
      '<div class="jb-note">' + (catsUsedPreview() > 1 ? '<b>D · Konteks gabungan:</b> kategori yang aktif digabung jadi satu kiriman.' : 'Aktifkan lebih dari satu kategori untuk membuat <b>D · Konteks gabungan</b>.') + '</div>' +
      '<button type="button" class="jb-lk" data-jb="terima">Sudah dapat hasil dari AI? Buka Terima dari AI</button>';
  }
  const catsUsedPreview = () => ['ops', 'raw', 'sens'].filter(k => D.cats[k]).length;
  function pPilih() {
    const cats = ['ops', 'raw', 'sens'].filter(c => D.cats[c]);
    if (!cats.length) return '<div class="jb-empty">Belum ada kategori aktif. Kembali dan aktifkan minimal satu.</div>';
    let h = '<p class="jb-lead">Centang yang mau dibawa. <b>Ubah</b> hanya mengubah teks untuk kiriman ini; catatan aslinya di LIFE OS tetap utuh.</p>';
    cats.forEach(c => {
      const L = D.recs.filter(o => o.cat === c);
      h += '<div class="jb-gc' + (c === 'sens' ? ' jb-gc-s' : '') + '"><div class="jb-gch">' + CATN[c] + ' <small>' + L.filter(o => D.sel[o.ref]).length + '/' + L.length + '</small></div>';
      if (c === 'sens') h += '<div class="jb-warn">' + ic('lock', 16) + '<span>Catatan di sini tidak dicentang bawaan. Centang satu per satu hanya yang memang ingin kamu bagikan.</span></div>';
      if (!L.length) h += '<div class="jb-empty">Tidak ada catatan di rentang ini.</div>';
      const groups = []; L.forEach(o => { const g = groups.find(x => x.gl === o.gl); if (g) g.L.push(o); else groups.push({ gl: o.gl, L: [o] }); });
      groups.forEach(g => {
        const key = c + '|' + g.gl, all = !!D.open[key], show = all ? g.L : g.L.slice(0, 6), nOn = g.L.filter(o => D.sel[o.ref]).length;
        h += '<div class="jb-g"><div class="jb-gh"><b>' + esc(g.gl) + '</b><small>' + nOn + '/' + g.L.length + '</small>' +
          '<button type="button" class="jb-lk" data-jb="gall" data-k="' + esc(key) + '">' + (nOn === g.L.length ? 'Kosongkan' : c === 'sens' ? 'Centang semua' : 'Pilih semua') + '</button></div>';
        show.forEach(o => { h += item(o); });
        if (g.L.length > show.length) h += '<button type="button" class="jb-more" data-jb="gopen" data-k="' + esc(key) + '">Tampilkan semua ' + g.L.length + '</button>';
        h += '</div>';
      });
      h += '</div>';
    });
    return h;
  }
  function item(o) {
    const on = !!D.sel[o.ref], ed = D.edits[o.ref] != null, t = txtOf(o);
    const when = o.date ? dShort(o.date) + (o.time ? ' · ' + o.time : '') : 'tanpa tanggal';
    let h = '<div class="jb-it' + (on ? ' on' : '') + '" data-ref="' + esc(o.ref) + '">' + cb(on, 'data-jb="tog" data-ref="' + esc(o.ref) + '"', (on ? 'Lepas: ' : 'Pilih: ') + o.title + ' ' + when) +
      '<div class="jb-itb"><div class="jb-itt"><span>' + esc(o.line ? when : o.title + ' · ' + when) + '</span>' +
      (o.cat === 'sens' ? '<em class="jb-bd">' + esc(o.sens.join(', ')) + '</em>' : '') + (ed ? '<em class="jb-bd jb-bd-e">diubah</em>' : '') + '</div>';
    if (D.editing === o.ref) {
      h += '<textarea class="jb-ta" id="jbEd" rows="6" aria-label="Ubah teks untuk kiriman ini">' + esc(t) + '</textarea>' +
        '<div class="jb-eda"><button type="button" class="jb-lk" data-jb="edok">Simpan</button><button type="button" class="jb-lk" data-jb="edno">Batal</button>' +
        (ed ? '<button type="button" class="jb-lk" data-jb="edrst">Kembalikan asli</button>' : '') + '</div>';
    } else {
      h += '<div class="jb-itx">' + esc(t.length > 220 ? t.slice(0, 220) + '…' : t) + '</div><button type="button" class="jb-lk jb-edb" data-jb="edit" data-ref="' + esc(o.ref) + '">' + ic('pen', 14) + ' Ubah</button>';
    }
    return h + '</div></div>';
  }
  function pMaksud() {
    return '<p class="jb-lead">Apa yang kamu harapkan dari AI kali ini? Kiriman yang sama bisa butuh respons berbeda. Pilihan ini ditulis di awal kiriman supaya AI tidak menganggap setiap curhatan sebagai masalah produktivitas.</p>' +
      '<div class="jb-ints" role="radiogroup" aria-label="Analysis Intent">' + INTENTS.map(x => '<button type="button" role="radio" aria-checked="' + (D.intent === x[0]) + '" class="jb-int' + (D.intent === x[0] ? ' on' : '') + (x[0] === 'none' ? ' jb-int-n' : '') + '" data-jb="intent" data-v="' + x[0] + '">' +
        '<i aria-hidden="true"></i><span><b>' + x[1] + '</b><small>' + x[2] + '</small></span></button>').join('') + '</div>' +
      (D.intent ? '<div class="jb-q"><small>Instruksi yang ikut terkirim:</small>' + esc(INT[D.intent][3]) + '</div>' : '') +
      '<label class="jb-h" for="jbNote">Catatan tambahan untuk AI <small>(opsional)</small></label><textarea class="jb-ta" id="jbNote" rows="3" placeholder="Mis. fokus ke yang bikin aku menunda sejak Senin">' + esc(D.note) + '</textarea>' +
      '<div class="jb-row">' + cb(D.askSum, 'data-jb="sum"', 'Minta ringkasan terpisah') + '<span>Minta AI membuat <b>ringkasan terpisah</b>. Teks asli tetap utuh, tidak diganti ringkasan.</span></div>';
  }
  function pSamar() {
    const by = {}; D.red.items.forEach((i, n) => { (by[i.k] = by[i.k] || []).push([i, n]); });
    let h = '<p class="jb-lead">Yang dicentang akan <b>dibuang dari file</b> dan diganti placeholder seperti [NAMA-1]. Ini deteksi otomatis, jadi tetap periksa pratinjau di langkah berikutnya.</p>';
    if (!D.red.items.length) h += '<div class="jb-empty">Tidak ada nomor, email, alamat, atau nama yang terdeteksi otomatis.</div>';
    KORD.forEach(k => {
      if (!by[k]) return;
      h += '<div class="jb-g"><div class="jb-gh"><b>' + KIND[k] + '</b><small>' + by[k].filter(x => x[0].on).length + '/' + by[k].length + '</small></div>' +
        by[k].map(([i, n]) => '<div class="jb-rd">' + cb(i.on, 'data-jb="rtog" data-n="' + n + '"', (i.on ? 'Jangan samarkan ' : 'Samarkan ') + i.v) + '<span class="jb-rv">' + esc(i.v) + '</span><span class="jb-ph">' + (i.on ? '→ ' + esc(i.ph) : 'tetap terlihat') + '</span></div>').join('') + '</div>';
    });
    h += '<label class="jb-h" for="jbWord">Kata atau nama lain yang mau disamarkan</label><div class="jb-addw"><input id="jbWord" class="jb-in" type="text" placeholder="Mis. nama teman, kantor, sekolah" autocomplete="off"><button type="button" class="jb-b jb-sec jb-sm" data-jb="addw">Tambah</button></div>' +
      (D.red.words.length ? '<div class="jb-chips">' + D.red.words.map((w, n) => '<span class="jb-chip on">' + esc(w) + '<button type="button" data-jb="delw" data-n="' + n + '" aria-label="Hapus ' + esc(w) + '">×</button></span>').join('') + '</div>' : '') +
      '<div class="jb-row">' + cb(D.red.remember, 'data-jb="remw"', 'Ingat kata-kata ini') + '<span>Ingat kata-kata ini untuk kiriman berikutnya (disimpan hanya di HP).</span></div>';
    return h;
  }
  function pKirim() {
    if (D.final == null || !D.finalEdited) D.final = build(D.fmt).text;
    const out = finalOut(), bytes = new Blob([out.text]).size, nS = chosen().filter(o => o.cat === 'sens').length, red = D.red.items.filter(i => i.on).length;
    return '<div class="jb-h">Format</div><div class="jb-seg" role="radiogroup" aria-label="Format">' + [['md', 'Markdown'], ['txt', 'Teks'], ['json', 'JSON']].map(f => '<button type="button" role="radio" aria-checked="' + (D.fmt === f[0]) + '" class="' + (D.fmt === f[0] ? 'on' : '') + '" data-jb="fmt" data-v="' + f[0] + '">' + f[1] + '</button>').join('') + '</div>' +
      '<div class="jb-h">Dikirim sebagai</div><div class="jb-seg" role="radiogroup" aria-label="Cara kirim">' + [['file', 'File lampiran'], ['text', 'Teks di pesan']].map(f => '<button type="button" role="radio" aria-checked="' + (D.mode === f[0]) + '" class="' + (D.mode === f[0] ? 'on' : '') + '" data-jb="mode" data-v="' + f[0] + '">' + f[1] + '</button>').join('') + '</div>' +
      '<div class="jb-stat">' + chosen().length + ' catatan · ' + (catsUsed().map(c => CATN[c].split(' · ')[0]).join(' + ') || '-') + (catsUsed().length > 1 ? ' (gabungan)' : '') + ' · ' + red + ' disamarkan · ' + (bytes > 1024 ? (bytes / 1024).toFixed(1) + ' KB' : bytes + ' B') + ' · ' + esc(INT[D.intent] ? INT[D.intent][1] : '-') + '</div>' +
      (D.fmt === 'json' ? '<pre class="jb-pre" id="jbPrev" tabindex="0" aria-label="Pratinjau lengkap">' + esc(out.text) + '</pre>'
        : '<textarea class="jb-ta jb-pre" id="jbPrev" rows="14" aria-label="Pratinjau lengkap, bisa diedit">' + esc(D.final) + '</textarea><small class="jb-hint">Ini isi lengkapnya dan bisa diedit langsung. Yang sudah dicentang di Samarkan tetap disamarkan saat dibagikan.' + (D.finalEdited ? ' <button type="button" class="jb-lk" data-jb="frst">Buat ulang dari pilihan</button>' : '') + '</small>') +
      (D.mode === 'text' && bytes > 90000 ? '<div class="jb-warn">' + ic('lock', 16) + '<span>Isinya panjang. Kirim sebagai file supaya tidak terpotong.</span></div>' : '') +
      '<div class="jb-info">' + ic('lock', 16) + '<span>Setelah dibagikan, isi ini bisa disimpan oleh aplikasi atau layanan penerima (misalnya aplikasi AI) sesuai kebijakan mereka. LIFE OS tidak mengunggah apa pun sendiri; semuanya lewat menu Bagikan yang kamu pilih.</span></div>' +
      (nS ? '<div class="jb-row jb-ack">' + cb(D.ack, 'data-jb="ack"', 'Aku sengaja menyertakan catatan sensitif') + '<span>Aku sengaja menyertakan <b>' + nS + ' catatan pribadi & sensitif</b> di kiriman ini.</span></div>' : '') +
      '<div class="jb-alt"><button type="button" class="jb-b jb-sec jb-sm" data-jb="copy">' + ic('copy', 16) + '<span>Salin</span></button><button type="button" class="jb-b jb-sec jb-sm" data-jb="dl">' + ic('save', 16) + '<span>Simpan file</span></button></div>';
  }

  /* ------------------------------------------------------------------ interaksi */
  function onInput(e) {
    const t = e.target;
    if (t.id === 'jbNote') { D.note = t.value; return; }
    if (t.id === 'jbPrev' && t.tagName === 'TEXTAREA') { D.final = t.value; D.finalEdited = true; }
  }
  function go(step) {
    if (step > D.step) {
      if (D.step === 0 && !D.recs.some(o => D.cats[o.cat])) return;
      if (D.step === 1 && !chosen().length) return;
      if (D.step === 2 && !D.intent) { toast('Pilih dulu yang kamu harapkan dari AI.'); return; }
    }
    if (step === 3) detect();
    if (step === 4) { D.final = null; D.finalEdited = false; D.ack = false; }
    D.step = Math.max(0, Math.min(4, step)); D.editing = null; paint();
    const b = $('jbBody'); if (b) b.scrollTop = 0;
  }
  function addWord() {
    const i = $('jbWord'), v = i ? i.value.trim() : '';
    if (!v) return;
    if (D.red.words.map(w => w.toLowerCase()).indexOf(v.toLowerCase()) < 0) D.red.words.push(v);
    if (D.red.remember) saveConf({ words: D.red.words });
    detect(); paint(); const n = $('jbWord'); if (n) n.focus();
  }
  async function onClick(e) {
    const b = e.target.closest('[data-jb]'); if (!b) return;
    const a = b.getAttribute('data-jb'), v = b.getAttribute('data-v'), ref = b.getAttribute('data-ref');
    switch (a) {
      case 'close': close(); break;
      case 'prev': go(D.step - 1); break;
      case 'next': if (!b.disabled) go(D.step + 1); break;
      case 'range': D.range = v; saveConf({ range: v }); load(); paint(); break;
      case 'cat': D.cats[v] = !D.cats[v]; paint(); break;
      case 'harianc': D.harianC = !D.harianC; saveConf({ harianC: D.harianC }); D.cats.sens = D.harianC; D.recs.forEach(o => { if (o.cat === 'sens') D.sel[o.ref] = D.harianC; }); paint(); break;
      case 'terima': close(); if (window.LO_TERIMA) LO_TERIMA.open(); break;
      case 'tog': D.sel[ref] = !D.sel[ref]; paint(); break;
      case 'gall': { const [c, gl] = b.getAttribute('data-k').split('|'); const L = D.recs.filter(o => o.cat === c && o.gl === gl), all = L.every(o => D.sel[o.ref]); L.forEach(o => { D.sel[o.ref] = !all; }); paint(); break; }
      case 'gopen': D.open[b.getAttribute('data-k')] = true; paint(); break;
      case 'edit': D.editing = ref; paint(); { const t = $('jbEd'); if (t) { t.focus(); t.scrollIntoView({ block: 'center' }); } } break;
      case 'edok': { const t = $('jbEd'), o = D.recs.find(x => x.ref === D.editing); if (t && o) { if (t.value === o.text) delete D.edits[o.ref]; else D.edits[o.ref] = t.value; D.sel[o.ref] = true; } D.editing = null; paint(); break; }
      case 'edno': D.editing = null; paint(); break;
      case 'edrst': delete D.edits[D.editing]; D.editing = null; paint(); break;
      case 'intent': D.intent = v; paint(); break;
      case 'sum': D.askSum = !D.askSum; paint(); break;
      case 'rtog': { const i = D.red.items[+b.getAttribute('data-n')]; if (i) i.on = !i.on; paint(); break; }
      case 'addw': addWord(); break;
      case 'delw': D.red.words.splice(+b.getAttribute('data-n'), 1); if (D.red.remember) saveConf({ words: D.red.words }); detect(); paint(); break;
      case 'remw': D.red.remember = !D.red.remember; saveConf({ words: D.red.remember ? D.red.words : [] }); paint(); break;
      case 'fmt': if (D.fmt !== v) { D.fmt = v; D.final = null; D.finalEdited = false; saveConf({ fmt: v }); paint(); } break;
      case 'mode': D.mode = v; saveConf({ mode: v }); paint(); break;
      case 'frst': D.final = null; D.finalEdited = false; paint(); break;
      case 'ack': D.ack = !D.ack; paint(); break;
      case 'share': await share(); break;
      case 'copy': await copy(); break;
      case 'dl': await download(); break;
    }
  }

  /* ------------------------------------------------------------------ bagikan / salin / simpan */
  function b64(s) { const u = new TextEncoder().encode(s); let bin = ''; for (let i = 0; i < u.length; i += 0x8000) bin += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(bin); }
  function caption() {
    const I = INT[D.intent];
    return 'Konteks dari LIFE OS (lengkap di file terlampir).' + (I ? '\nYang kuharapkan: ' + I[1] + (I[0] !== 'none' ? ' — ' + I[2] : '') + '.\n' + I[3] : '') + (D.note.trim() ? '\nCatatan: ' + redact(D.note.trim()) : '');
  }
  async function share() {
    if (needAck() && !D.ack) { toast('Centang dulu persetujuan untuk catatan sensitif.'); const a = document.querySelector('#jbSheet .jb-ack'); if (a) a.scrollIntoView({ block: 'center' }); return; }
    const out = finalOut(), W = plug('AhWidget');
    try {
      if (native() && W && W.shareContent) {
        if (D.mode === 'file') await W.shareContent({ text: caption(), base64: b64(out.text), mime: 'text/plain', name: out.name });
        else await W.shareContent({ text: out.text });
      } else if (navigator.share) {
        let done = false;
        if (D.mode === 'file' && typeof File === 'function') {
          const f = new File([out.text], out.name, { type: 'text/plain' });
          if (!navigator.canShare || navigator.canShare({ files: [f] })) { await navigator.share({ files: [f], text: caption(), title: 'Konteks dari LIFE OS' }); done = true; }
        }
        if (!done) await navigator.share({ text: out.text, title: 'Konteks dari LIFE OS' });
      } else { await copy(true); toast('Menu Bagikan tidak tersedia di sini. Isinya sudah disalin.'); return; }
      try { localStorage.setItem('lo_jb_sent', today()); if (window.LO_INGAT) LO_INGAT.plan(true); } catch (x) { }
      toast(D.preset ? 'Menu Bagikan dibuka. Pilih Drive, lalu folder LIFE OS › 1 · Dari LIFE OS.' : 'Menu Bagikan dibuka. Pilih aplikasi AI-mu, misalnya Claude.');
    } catch (err) {
      if (err && err.name === 'AbortError') return;
      toast('Gagal membuka menu Bagikan. Coba Salin atau Simpan file.');
    }
  }
  async function copy(quiet) {
    const t = finalOut().text;
    try { await navigator.clipboard.writeText(t); }
    catch (e) {
      const a = document.createElement('textarea'); a.value = t; a.setAttribute('readonly', ''); a.style.position = 'fixed'; a.style.opacity = '0'; document.body.appendChild(a); a.select();
      try { document.execCommand('copy'); } catch (x) { } a.remove();
    }
    if (!quiet) toast('Disalin. Tempel di chat AI-mu.');
  }
  async function download() {
    const out = finalOut(), mime = out.ext === 'json' ? 'application/json' : out.ext === 'md' ? 'text/markdown' : 'text/plain';
    const blob = new Blob([out.text], { type: mime + ';charset=utf-8' });
    try {
      if (typeof window.downloadFileUniversal === 'function') await window.downloadFileUniversal(blob, out.name, mime);
      else { const u = URL.createObjectURL(blob), a = document.createElement('a'); a.href = u; a.download = out.name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000); }
      toast('Disimpan: ' + out.name);
    } catch (e) { toast('Gagal menyimpan file.'); }
  }

  /* ------------------------------------------------------------------ buka / tutup */
  function open(opts) { fresh(opts); paint(); setTimeout(() => { const x = document.querySelector('#jbSheet .jb-x'); if (x) x.focus(); }, 30); }
  function isOpen() { const m = $('jbSheet'); return !!(m && m.classList.contains('open')); }
  function close() {
    const m = $('jbSheet'); if (m) { m.classList.remove('open'); $('jbBody').innerHTML = ''; }
    document.documentElement.classList.remove('jb-on');
    D = null; // draf dibuang: tidak ada yang tersimpan atau terkirim
  }
  const prevBack = window.AH_back;
  window.AH_back = function () {
    if (isOpen()) { if (D && D.editing) { D.editing = null; paint(); } else if (D && D.step > 0) go(D.step - 1); else close(); return true; }
    return typeof prevBack === 'function' ? !!prevBack() : false;
  };
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && isOpen()) { e.preventDefault(); window.AH_back(); } });

  window.LO_JEMBATAN = { open, close, isOpen, _t: { collect, rangeOf, build, finalOut, detect, redact, state: () => D, INTENTS, SCHEMA, go, conf } };
})();
