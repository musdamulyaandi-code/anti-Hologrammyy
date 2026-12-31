/* LIFE OS — Kontrak Komitmen (penjaga komitmen harian).
   Data di appState.kontrak, jadi ikut backup. Aturan dicek dari data yang sudah dicatat
   aplikasi (Buka/Tutup Hari, sesi fokus, laporan, lapor posisi, hectic) ditambah sesi
   ringan, sesi tanpa HP, dan Revival Log milik modul ini. Disisipkan oleh prepare-web. */
(function () {
  'use strict';

  /* =================================================================== utilitas */
  const $ = id => document.getElementById(id);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const pad = n => String(n).padStart(2, '0');
  const now = () => (typeof window.__loNow === 'function' ? window.__loNow() : Date.now());
  const ymd = t => t.getFullYear() + '-' + pad(t.getMonth() + 1) + '-' + pad(t.getDate());
  const today = () => ymd(new Date(now()));
  const addDays = (d, n) => { const t = new Date(d + 'T12:00:00'); t.setDate(t.getDate() + n); return ymd(t); };
  const midnight = d => new Date(d + 'T00:00:00').getTime();
  const hmMin = s => { const m = /^(\d{1,2})[:.](\d{2})/.exec(String(s || '')); return m ? (+m[1]) * 60 + (+m[2]) : null; };
  const atHM = (d, hm) => midnight(d) + (hmMin(hm) || 0) * 60000;
  const atMin = (d, m) => midnight(d) + Math.round(m) * 60000;
  const minOfDay = ms => { const t = new Date(ms); return t.getHours() * 60 + t.getMinutes(); };
  const fmt = ms => { const t = new Date(ms); return pad(t.getHours()) + '.' + pad(t.getMinutes()); };
  const hhmm = ms => { const t = new Date(ms); return pad(t.getHours()) + ':' + pad(t.getMinutes()); };
  const dot = hm => String(hm || '').replace(':', '.');
  const durTxt = m => { m = Math.max(0, Math.round(m)); return m < 60 ? m + ' menit' : Math.floor(m / 60) + ' jam' + (m % 60 ? ' ' + (m % 60) + ' menit' : ''); };
  const rp = n => (n < 0 ? '−' : '') + 'Rp' + Math.abs(Math.round(n || 0)).toLocaleString('id-ID');
  const uid = p => p + '_' + now().toString(36) + Math.random().toString(36).slice(2, 6);
  const idMs = id => { const m = /(\d{12,14})/.exec(String(id || '')); return m ? +m[1] : null; };
  const clone = o => JSON.parse(JSON.stringify(o));
  const DAYN = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
  const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  const longDate = d => { const t = new Date(d + 'T12:00:00'); return DAYN[t.getDay()] + ', ' + t.getDate() + ' ' + MON[t.getMonth()] + ' ' + t.getFullYear(); };
  const NUM = '①②③';
  const toast = m => { try { showToast(m); } catch (e) { } };
  const save = () => { try { saveState(); } catch (e) { } };
  const native = () => !!(window.Capacitor && Capacitor.isNativePlatform && Capacitor.isNativePlatform());
  const plug = n => { const C = window.Capacitor; return (C && C.Plugins && C.Plugins[n]) || null; };
  const AH = () => window.AH19 || null;
  const getp = (o, p) => p.split('.').reduce((x, k) => (x == null ? x : x[k]), o);
  const setp = (o, p, v) => { const ks = p.split('.'), last = ks.pop(); const t = ks.reduce((x, k) => (x[k] = x[k] || {}), o); t[last] = v; };
  const vib = ms => { try { navigator.vibrate && navigator.vibrate(ms); } catch (e) { } };
  const isOpen = id => { const m = $(id); return !!(m && m.classList.contains('open')); };
  const anyOpen = () => !!(document.querySelector('.modal-backdrop.open, .ahm-sheet.open, .ahl-drawer.ahl-open, #ahlSheet.ahl-open') || $('loOnb'));
  function deepMerge(a, b) {
    Object.keys(b).forEach(k => {
      if (b[k] && typeof b[k] === 'object' && !Array.isArray(b[k])) { a[k] = a[k] && typeof a[k] === 'object' ? a[k] : {}; deepMerge(a[k], b[k]); }
      else a[k] = clone(b[k]);
    });
    return a;
  }

  /* =================================================================== aturan bawaan & templat */
  const F_UMUM = ['Yang sudah dikerjakan', 'Kondisi sekarang', 'Langkah berikutnya', 'Yang terasa berat', 'Catatan untuk diri', 'Audit ibadah sesi ini'];
  const F_REV = ['SA.SU', 'NOW.SA', 'NEXT', 'HARDX', 'T.S.B.', 'AUDIT IBADAH SESI INI'];
  const DEF = {
    openBy: '06:00', closeBy: '23:30', gateFrom: '03:00', gap: 30,
    light: { sholat: 15, makan: 30, istirahat: 30, hiburan: 120, hiburanFrom: '18:00', tidur: 60, tidurPerDay: 1 },
    nophone: { max: 120 },
    hectic: { perDay: 3, max: 180 },
    work: { from: '08:00', to: '18:00', sysPerWeek: 3 },
    lock: { until: '18:00', pkgs: [], names: {} },
    rev: { city: 'Makassar', lat: -5.1477, lng: 119.4327, w: ['05:00', '12:00', '18:00'], fields: F_UMUM },
    appeal: { min: 15, perDay: 1 },
    recov: { every: 120, strongFrom: 4 },
    money: { deposit: 100000, per: 50000 }
  };
  // [id, nama, judul kontrak, keterangan, perubahan dari aturan bawaan]
  const TPL = [
    ['revival', 'Revival Ketat', 'Fondasi Revival', 'Jeda 30 menit, Revival Log format singkat (SA.SU, NOW.SA, NEXT, …).', { rev: { fields: F_REV } }],
    ['umum', 'Umum', 'Kontrak Komitmen', 'Aturan sama, isian Revival Log dengan kalimat biasa.', {}],
    ['ringan', 'Ringan', 'Kontrak Ringan', 'Jeda 60 menit, Hectic 4×, banding 30 menit, taruhan lebih kecil.', { gap: 60, hectic: { perDay: 4, max: 240 }, nophone: { max: 180 }, appeal: { min: 30 }, money: { deposit: 50000, per: 20000 } }]
  ];
  const tplCfg = id => deepMerge(clone(DEF), (TPL.find(x => x[0] === id) || TPL[1])[4]);
  // [jalur, label, jenis, arah longgar] — 'up': angka/jam lebih besar = lebih longgar.
  const SCHEMA = [
    ['openBy', 'Buka Hari paling lambat', 'time', 'up'],
    ['closeBy', 'Tutup Hari paling lambat', 'time', 'up'],
    ['gap', 'Jeda maksimal tanpa sesi/laporan (menit)', 'num', 'up'],
    ['light.sholat', 'Sesi Sholat (menit)', 'num', 'up'],
    ['light.makan', 'Sesi Makan (menit)', 'num', 'up'],
    ['light.istirahat', 'Sesi Istirahat (menit)', 'num', 'up'],
    ['light.hiburan', 'Sesi Hiburan paling lama (menit)', 'num', 'up'],
    ['light.hiburanFrom', 'Hiburan boleh mulai jam', 'time', 'down'],
    ['light.tidur', 'Tidur siang paling lama (menit)', 'num', 'up'],
    ['nophone.max', 'Sesi Tanpa HP paling lama (menit)', 'num', 'up'],
    ['hectic.perDay', 'Jatah Hectic per hari', 'num', 'up'],
    ['hectic.max', 'Lama Hectic paling lama (menit)', 'num', 'up'],
    ['work.from', 'Jam wajib aksi mulai', 'time', 'up'],
    ['work.to', 'Jam wajib aksi sampai', 'time', 'down'],
    ['work.sysPerWeek', 'Jatah Sesi Sistem per pekan', 'num', 'up'],
    ['lock.until', 'Aplikasi terkunci sampai jam', 'time', 'down'],
    ['appeal.min', 'Waktu banding (menit)', 'num', 'up'],
    ['appeal.perDay', 'Banding per hari', 'num', 'up'],
    ['recov.every', 'Hari Pemulihan: lapor tiap (menit)', 'num', 'up'],
    ['money.per', 'Hangus per pelanggaran (Rp)', 'num', 'down']
  ];
  const RULE = {
    buka: 'Buka Hari terlambat atau dilewati', tutup: 'Tutup Hari terlewat', jeda: 'Jeda tanpa sesi atau laporan',
    rev: 'Revival Log terlewat', app: 'Membuka aplikasi terkunci', hectic: 'Hectic tidak benar-benar hectic',
    waste: 'Jam wajib aksi macet atau terbuang', sys: 'Bahas sistem di luar Sesi Sistem', pulih: 'Hari Pemulihan ditolak saksi',
    rumah: 'Zona Rumah: naik tanpa izin atau telat turun', cek: 'Zona Rumah: cek acak tidak dijawab tepat waktu',
    kabur: 'Perlindungan hapus dimatikan di luar jalan resmi', hilang: 'Hilang tanpa kabar: laporan ke LF berhenti'
  };
  const STC = { open: ['Menunggu pilihanmu', 'warn'], banding: ['Menunggu keputusan saksi', 'warn'], hangus: ['Hangus', 'bad'], diakui: ['Diakui, hangus', 'bad'], dimaafkan: ['Dimaafkan', 'ok'], gabung: ['Digabung', 'ok'] };
  const LIGHT = { sholat: ['🕌', 'Sholat'], makan: ['🍽️', 'Makan'], istirahat: ['🛋️', 'Istirahat'], hiburan: ['🎧', 'Hiburan'], tidur: ['💤', 'Tidur siang'] };
  const NOPHONE = { kendara: ['🚗', 'Berkendara'], rapat: ['👥', 'Rapat'], acara: ['🎪', 'Acara'], kerja: ['🧰', 'Kerja tak bisa diganggu'] };
  const sessLabel = s => (s.np ? NOPHONE : LIGHT)[s.type] || ['⏱️', 'Sesi'];
  // Kota untuk jadwal sholat (dihitung offline, tanpa izin lokasi).
  const CITIES = [['Makassar', -5.1477, 119.4327], ['Watampone (Bone)', -4.5386, 120.3279], ['Maros', -5.0058, 119.5726], ['Sungguminasa (Gowa)', -5.2067, 119.452],
    ['Parepare', -4.0135, 119.6255], ['Palopo', -2.9925, 120.1969], ['Bulukumba', -5.5577, 120.195], ['Sinjai', -5.1241, 120.253], ['Kendari', -3.9985, 122.5129],
    ['Palu', -0.8917, 119.8707], ['Manado', 1.4748, 124.8421], ['Gorontalo', 0.5435, 123.0568], ['Mamuju', -2.6748, 118.8885], ['Denpasar', -8.6705, 115.2126],
    ['Mataram', -8.5833, 116.1167], ['Kupang', -10.1772, 123.607], ['Balikpapan', -1.2379, 116.8529], ['Samarinda', -0.5022, 117.1536], ['Banjarmasin', -3.3186, 114.5944],
    ['Jakarta', -6.2088, 106.8456], ['Bogor', -6.595, 106.8166], ['Bandung', -6.9175, 107.6191], ['Semarang', -6.9667, 110.4167], ['Yogyakarta', -7.7956, 110.3695],
    ['Surabaya', -7.2575, 112.7521], ['Malang', -7.9666, 112.6326], ['Medan', 3.5952, 98.6722], ['Padang', -0.9471, 100.4172], ['Pekanbaru', 0.5071, 101.4478],
    ['Palembang', -2.9761, 104.7754], ['Pontianak', -0.0263, 109.3425], ['Banda Aceh', 5.5483, 95.3238], ['Ambon', -3.6954, 128.1814], ['Jayapura', -2.5337, 140.7181]];
  const SOCIAL = /^(com\.instagram\.android|com\.instagram\.barcelona|com\.google\.android\.youtube|com\.facebook\.(katana|lite)|com\.zhiliaoapp\.musically|com\.ss\.android\.ugc\.(trill|aweme)|com\.twitter\.android|com\.snapchat\.android|com\.pinterest|com\.reddit\.frontpage|com\.tumblr|com\.vkontakte\.android|tv\.twitch\.android\.app)$/;
  const ALLOW = /^(com\.discord|com\.github\.android|com\.google\.android\.apps\.youtube\.music)$/;
  // Aplikasi pesan & kerja: tidak dicentang otomatis (laporan ke saksi lewat WhatsApp), tetap bisa dikunci manual.
  const CHAT = /^(com\.whatsapp(\.w4b)?|org\.telegram\.messenger.*|org\.thoughtcrime\.securesms|jp\.naver\.line\.android|com\.facebook\.orca|com\.google\.android\.gm|com\.google\.android\.apps\.(messaging|meetings|dynamite)|com\.Slack|com\.microsoft\.teams|us\.zoom\.videomeetings|com\.linkedin\.android)$/;

  /* =================================================================== data */
  function K() {
    if (!appState.kontrak || typeof appState.kontrak !== 'object') appState.kontrak = { v: 1, on: false };
    const k = appState.kontrak;
    ['vio', 'led', 'fines', 'sessLog', 'hx', 'rlog', 'off', 'sysLog'].forEach(n => { if (!Array.isArray(k[n])) k[n] = []; });
    if (!k.audit || typeof k.audit !== 'object') k.audit = {};
    if (!k.rec || typeof k.rec !== 'object') k.rec = { on: false, days: {} };
    if (!k.rec.days) k.rec.days = {};
    if (!k.people) k.people = { witness: { name: '', wa: '' }, partner: { name: '', wa: '' } };
    if (!k.cfg) k.cfg = clone(DEF);
    if (!k.fineDone) k.fineDone = {};
    return k;
  }
  // Versi lama: hari Kamis bebas bahas sistem. Sekarang: Sesi Sistem dengan jatah per pekan (bawaan 3).
  const migrate = c => { if (c && c.work && c.work.sysPerWeek == null) { c.work.sysPerWeek = 3; delete c.work.sysDay; return true; } return false; };
  function rules() {
    const k = K();
    if (migrate(k.cfg) | (k.next ? migrate(k.next.cfg) : false)) save();
    if (k.next && k.next.from <= today()) {
      if (k.next.off) k.on = false; else k.cfg = k.next.cfg;
      k.next = null; save();
    }
    return k.cfg;
  }
  const active = () => { const k = K(); return !!(k.on && k.since && today() >= k.since); };
  // Mode Dasar (dasar.js, 1.8.0) = kontrak turun gigi: selama menyala hanya Buka/Tutup Hari dan perlindungan hapus
  // yang tetap jadi pelanggaran. Jeda, Revival Log, audit Tutup Hari, Zona Rumah, cek acak, aplikasi terkunci, pasal Hilang,
  // dan denda kebiasaan/Bare Minimum berhenti tanpa denda. Waktu nyalanya tersimpan, jadi tetap berlaku untuk hitungan mundur.
  const DASAR_KEEP = { buka: 1, tutup: 1, kabur: 1 };
  const dasarOn = () => { try { return !!(window.LO_DASAR && LO_DASAR.on()); } catch (e) { return false; } };
  const dasarAt = t => { try { return !!(window.LO_DASAR && LO_DASAR.activeAt(t)); } catch (e) { return false; } };
  const dasarDay = d => { try { return !!(window.LO_DASAR && LO_DASAR.dayActive(d)); } catch (e) { return false; } };
  const wName = () => (K().people.witness.name || 'saksi');
  const pName = () => (K().people.partner.name || 'partner');
  const hasMoney = () => (+rules().money.per || 0) > 0;
  const dayRec = d => ((appState.days || {})[d]) || {};
  const opened = d => { const r = dayRec(d); return r.open && r.open.at ? atHM(d, r.open.at) : 0; };
  const closed = d => {
    const r = dayRec(d); if (!(r.close && r.close.at)) return 0;
    const c = atHM(d, r.close.at), o = r.open && r.open.at ? atHM(d, r.open.at) : 0;
    return o && c < o ? 0 : c; // tutup lewat tengah malam tercatat di tanggal baru: bukan penutup hari ini
  };
  const balance = () => K().led.reduce((s, x) => s + (+x.amt || 0), 0);
  // Besaran hangus satu pelanggaran: pasal Hilang = Hangus (kunci.js) menghanguskan seluruh sisa deposit.
  const amtOf = v => v && v.rule === 'hilang' ? Math.max(0, balance()) : (+rules().money.per || 0);
  const finesDue = () => K().fines.filter(f => !f.paid).reduce((s, f) => s + (+f.amt || 0), 0);
  const hasVio = key => K().vio.some(v => v.key === key);
  function prune() {
    const k = K(), cut = addDays(today(), -120), cutMs = midnight(cut);
    k.sessLog = k.sessLog.filter(s => s.start >= cutMs);
    k.rlog = k.rlog.filter(r => r.at >= cutMs);
    k.hx = k.hx.filter(h => h.at >= cutMs);
    k.off = k.off.filter(o => o.to >= cutMs);
    Object.keys(k.audit).forEach(d => { if (d < cut) delete k.audit[d]; });
    Object.keys(k.fineDone).forEach(d => { if (d < cut) delete k.fineDone[d]; });
    k.sysLog = k.sysLog.filter(s => s.start >= cutMs);
  }

  /* =================================================================== waktu sholat (offline) */
  const D2R = Math.PI / 180, R2D = 180 / Math.PI;
  const sin = d => Math.sin(d * D2R), cos = d => Math.cos(d * D2R), tan = d => Math.tan(d * D2R);
  const asin = x => R2D * Math.asin(x), acos = x => R2D * Math.acos(Math.max(-1, Math.min(1, x))), atan2 = (y, x) => R2D * Math.atan2(y, x), acot = x => R2D * Math.atan(1 / x);
  const fixA = a => a - 360 * Math.floor(a / 360), fixH = a => a - 24 * Math.floor(a / 24);
  function julian(y, m, d) { if (m <= 2) { y -= 1; m += 12; } const A = Math.floor(y / 100), B = 2 - A + Math.floor(A / 4); return Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + d + B - 1524.5; }
  function sunPos(jd) {
    const D = jd - 2451545.0, g = fixA(357.529 + 0.98560028 * D), q = fixA(280.459 + 0.98564736 * D);
    const L = fixA(q + 1.915 * sin(g) + 0.020 * sin(2 * g)), e = 23.439 - 0.00000036 * D;
    const RA = atan2(cos(e) * sin(L), cos(L)) / 15;
    return { decl: asin(sin(e) * sin(L)), eqt: q / 15 - fixH(RA) };
  }
  // Metode Kemenag: Subuh 20°, Isya 18°, Asar Syafi'i, ihtiyat 2 menit. Hasil: menit dari tengah malam (jam HP).
  function prayer(day, lat, lng) {
    const [y, m, d] = day.split('-').map(Number);
    const tz = -new Date(y, m - 1, d, 12).getTimezoneOffset() / 60;
    const jd = julian(y, m, d) - lng / (15 * 24);
    const mid = t => fixH(12 - sunPos(jd + t).eqt);
    const ang = (a, t, ccw) => { const dc = sunPos(jd + t).decl, n = mid(t); const v = acos((-sin(a) - sin(dc) * sin(lat)) / (cos(dc) * cos(lat))) / 15; return n + (ccw ? -v : v); };
    const asr = t => { const dc = sunPos(jd + t).decl; return ang(-acot(1 + tan(Math.abs(lat - dc))), t); };
    const loc = h => (h + tz - lng / 15) * 60;
    return {
      fajr: loc(ang(20, 5 / 24, true)) + 2, sunrise: loc(ang(0.833, 6 / 24, true)) - 2, dhuhr: loc(mid(12 / 24)) + 2,
      asr: loc(asr(13 / 24)) + 2, maghrib: loc(ang(0.833, 18 / 24)) + 2, isha: loc(ang(18, 18 / 24)) + 2
    };
  }
  // Jendela tetap: ① 05.00–12.00, ② 12.01–18.00, ③ 18.01–batas Tutup Hari (bukan lagi mengikuti jadwal sholat).
  function windows(day) {
    const c = rules(), w = (c.rev && c.rev.w) || ['05:00', '12:00', '18:00'], cl = hmMin(c.closeBy);
    const s1 = hmMin(w[0]), s2 = hmMin(w[1]) + 1, s3 = hmMin(w[2]) + 1;
    return [
      { n: 1, name: 'Subuh', a: atMin(day, s1), b: atMin(day, s2) - 1 },
      { n: 2, name: 'Zuhur–Asar', a: atMin(day, s2), b: atMin(day, s3) - 1 },
      { n: 3, name: 'Magrib–Isya', a: atMin(day, s3), b: atMin(day, cl) }
    ];
  }
  const revIn = (day, w) => K().rlog.filter(r => r.day === day && r.at >= w.a && r.at <= w.b);

  /* =================================================================== aktivitas & jeda */
  // Rentang waktu yang terhitung "ada aktivitas" pada satu hari, sudah diurutkan dan digabung.
  function intervals(day, t) {
    const iv = [];
    (appState.logs || []).forEach(l => {
      if (!l || l.date !== day) return;
      const a = hmMin(l.startTime), b = hmMin(l.endTime);
      if (a != null && b != null && b >= a) iv.push([atMin(day, a), atMin(day, b)]);
      const s = idMs(l.id); if (s) iv.push([s, s]);
    });
    const T = appState.activeTimer;
    if (T && T.endMs) { const a = T.endMs - (T.durationSec || 0) * 1000; iv.push([a, Math.min(t, T.endMs)]); }
    const P = appState.pendingReport;
    if (P && P.endMs) {
      const a = P.endMs - (P.durationSec || 0) * 1000, b = P.actualDurationMin != null ? a + P.actualDurationMin * 60000 : P.endMs;
      iv.push([a, Math.min(b, P.endMs)]);
    }
    (appState.checkins || []).forEach(c => { if (c && c.date === day) { const s = idMs(c.id) || atHM(day, c.time); iv.push([s, s]); } });
    const k = K();
    k.sessLog.forEach(s => { if (s.day === day) iv.push([s.start, s.end]); });
    if (k.sess && k.sess.day === day) iv.push([k.sess.start, Math.min(t, k.sess.end)]);
    k.rlog.forEach(r => { if (r.day === day) iv.push([r.at, r.at]); });
    k.hx.forEach(h => { if (h.day === day) iv.push([h.at, h.at]); });
    const o = opened(day); if (o) iv.push([o, o]);
    // Mengisi Starting Day / Jurnal Vomit juga terhitung aktivitas (refleksi.js).
    try { const rf = window.LO_REFLEKSI && LO_REFLEKSI.activity ? LO_REFLEKSI.activity(day) : []; rf.forEach(x => { if (x[0] <= t) iv.push([x[0], Math.min(x[1], t)]); }); } catch (e) { }
    // Mengisi Macet / Wasted di tombol SOS juga terhitung aktivitas (sos.js).
    try { const so = window.LO_SOS && LO_SOS.activity ? LO_SOS.activity(day) : []; so.forEach(x => { if (x[0] <= t) iv.push([x[0], Math.min(x[1], t)]); }); } catch (e) { }
    // Rest (microsleep, Rest + Qur'an, Baring + Yapping) sampai waktunya habis (rest.js).
    try { const rs = window.LO_REST && LO_REST.activity ? LO_REST.activity(day) : []; rs.forEach(x => { if (x[0] <= t) iv.push([x[0], Math.min(x[1], t)]); }); } catch (e) { }
    // Rutin: centang item, timer quick clean, dan izin Zona Rumah (rutin.js).
    try { const ru = window.LO_RUTIN && LO_RUTIN.activity ? LO_RUTIN.activity(day) : []; ru.forEach(x => { if (x[0] <= t) iv.push([x[0], Math.min(x[1], t)]); }); } catch (e) { }
    iv.sort((x, y) => x[0] - y[0]);
    const out = [];
    iv.forEach(x => { const l = out[out.length - 1]; if (l && x[0] <= l[1]) l[1] = Math.max(l[1], x[1]); else out.push([x[0], x[1]]); });
    return out;
  }
  const recEntry = day => K().rec.days[day] || null;
  // Batas jeda untuk satu rentang: normal, atau longgar saat Hari Pemulihan.
  function limitAt(day, a, b) {
    const c = rules(), r = recEntry(day);
    if (r && r.st !== 'ditolak' && (b == null || b >= r.at) && (!r.end || a < r.end)) return c.recov.every;
    return c.gap;
  }
  // Rentang tanpa aktivitas antara Buka Hari dan Tutup Hari (atau sekarang / batas tutup).
  function gapInfo(day, t) {
    const o = opened(day); if (!o) return null;
    const c = rules(), cl = closed(day), lim = atHM(day, c.closeBy);
    const end = cl || Math.min(t, lim);
    const iv = intervals(day, t), st = [];
    let cur = o;
    for (const [a, b] of iv) {
      if (b < cur) continue;
      if (a >= end) break;
      if (a > cur) st.push([cur, a]);
      cur = Math.max(cur, b);
    }
    if (end > cur) st.push([cur, end]);
    let longest = 0; st.forEach(x => { longest = Math.max(longest, x[1] - x[0]); });
    return { open: o, end, stretches: st, last: cur, longest };
  }
  const runningNow = () => !!(K().sess || appState.activeTimer);

  /* =================================================================== pelanggaran & uang */
  function evidence(a, b) {
    const ev = [];
    K().off.forEach(o => { if (o.to >= a - 60000 && o.from <= b + 60000) ev.push('HP mati atau dimulai ulang sekitar ' + fmt(o.from) + '–' + fmt(o.to) + '.'); });
    return ev;
  }
  function addVio(key, rule, at, text, extra) {
    const k = K();
    if (hasVio(key)) return null;
    if (k.actAt && at < k.actAt) return null;
    if (!DASAR_KEEP[rule] && dasarAt(at)) return null;
    const v = Object.assign({ id: uid('vio'), key, rule, at, day: ymd(new Date(at)), text, st: 'open', seen: 0, ev: evidence(at - 3600000, at), media: [] }, extra || {});
    k.vio.push(v); save(); planSoon();
    return v;
  }
  // Pelanggaran yang belum dilihat dan ternyata bagian dari kejadian lain (mis. ketiduran) tidak dihitung dua kali.
  function merge(key) { const v = K().vio.find(x => x.key === key); if (v && v.st === 'open' && !v.seen) { v.st = 'gabung'; v.endAt = now(); save(); } }
  function forfeit(v, how) {
    const k = K(), per = amtOf(v);
    v.st = how || 'hangus'; v.endAt = now();
    if (per > 0) k.led.push({ id: uid('led'), at: now(), type: 'hangus', amt: -per, vio: v.id, note: RULE[v.rule] || v.rule });
    save(); planSoon(); paint();
  }
  const appealsUsed = day => K().vio.filter(v => v.appealDay === day).length;

  /* =================================================================== sesi ringan & tanpa HP */
  function sessCount(type, day) { const k = K(); return k.sessLog.filter(s => s.type === type && s.day === day).length + (k.sess && k.sess.type === type && k.sess.day === day ? 1 : 0); }
  function startSess(type, minutes, opts) {
    const k = K(); opts = opts || {};
    if (k.sess) endSess(true);
    const t = now();
    k.sess = { id: uid('ss'), type, np: !!opts.np, label: opts.label || '', day: today(), start: t, end: t + minutes * 60000, mins: minutes, media: opts.media || [] };
    save(); planSoon(); paint();
    const L = sessLabel(k.sess);
    toast(L[0] + ' ' + L[1] + ' dimulai, ' + durTxt(minutes) + '.');
  }
  function endSess(manual) {
    const k = K(), s = k.sess; if (!s) return;
    const end = manual ? Math.min(now(), s.end) : s.end;
    k.sessLog.push({ id: s.id, type: s.type, np: s.np, label: s.label, day: s.day, start: s.start, end, media: s.media });
    k.sess = null; save(); planSoon(); paint();
  }

  /* =================================================================== hectic */
  const hxToday = () => K().hx.filter(h => h.day === today()).length;
  function checkHectic(t) {
    const h = appState.hectic, A = AH();
    if (!h || !h.on || !A) return;
    const ok = K().hx.find(x => x.at === h.sinceMs);
    if (!ok) { if (!document.hidden && !isOpen('lokHx') && !anyOpen()) openHecticGate(h.sinceMs); return; }
    const max = rules().hectic.max;
    if (t - h.sinceMs > max * 60000) {
      try { A.hxEnd({ batas: durTxt(max) }); } catch (e) { }
      toast('🌪️ Hectic berakhir otomatis (batas ' + durTxt(max) + ').');
    }
  }

  /* =================================================================== evaluasi aturan */
  function evaluate(t) {
    t = t || now();
    if (!active()) return;
    const k = K(), c = rules(), d0 = today();
    // Buka Hari hari ini (dicek lebih dulu supaya kesiangan tidak dihitung dua kali)
    const o0 = opened(d0), ob = atHM(d0, c.openBy);
    if (o0 && o0 > ob + 59999) addVio('buka|' + d0, 'buka', ob, 'Buka Hari jam ' + fmt(o0) + ', batasnya ' + dot(c.openBy) + '.');
    else if (!o0 && t > ob && !document.hidden) addVio('buka|' + d0, 'buka', ob, 'Hari belum dibuka sampai ' + dot(c.openBy) + '.');
    for (let i = 2; i >= 0; i--) {
      const d = addDays(d0, -i);
      if (d < k.since) continue;
      const o = opened(d);
      if (!o) {
        if (d < d0) addVio('buka|' + d, 'buka', atHM(d, c.openBy), 'Hari ' + longDate(d) + ' tidak dibuka sama sekali.');
        continue;
      }
      const lim = atHM(d, c.closeBy), cl = closed(d), unclosed = !cl && t > lim;
      const g = gapInfo(d, t), ws = windows(d), rev3 = revIn(d, ws[2]).length > 0;
      // Ketiduran / lupa tutup: satu pelanggaran saja, termasuk jeda terakhir dan Revival Log ③.
      if (unclosed) addVio('tutup|' + d, 'tutup', lim, 'Hari ' + longDate(d) + ' tidak ditutup sampai ' + dot(c.closeBy) + '. Terakhir aktif ' + (g ? fmt(Math.min(g.last, lim)) : '-') + '.' + (rev3 ? '' : ' Revival Log ③ yang belum diisi ikut digabung di sini.'));
      if (g) g.stretches.forEach(([a, b]) => {
        const key = 'jeda|' + d + '|' + a;
        if (unclosed && b >= lim - 1000) { merge(key); return; }
        const a2 = Math.max(a, k.actAt || 0), L = limitAt(d, a2, b) * 60000;
        if (b - a2 > L) addVio(key, 'jeda', a2 + L, 'Tidak ada sesi atau laporan dari ' + fmt(a) + ' sampai ' + (b >= t - 1500 ? 'sekarang' : fmt(b)) + ' (batasnya ' + durTxt(L / 60000) + ').', { ev: evidence(a, b) });
      });
      ws.forEach(w => {
        if (t <= w.b || revIn(d, w).length) return;
        if (w.n === 3 && unclosed) return;
        if (w.n === 1 && o > w.b && hasVio('buka|' + d)) return; // kesiangan: cukup pelanggaran Buka Hari
        if (w.n === 3 && cl && cl < w.a) { addVio('rev|' + d + '|3', 'rev', cl, 'Hari ditutup ' + fmt(cl) + ', sebelum jendela Revival Log ③ (' + w.name + ') dibuka.'); return; }
        addVio('rev|' + d + '|' + w.n, 'rev', w.b, 'Revival Log ' + NUM[w.n - 1] + ' (' + w.name + ', ' + fmt(w.a) + '–' + fmt(w.b) + ') tidak diisi.');
      });
      if (d < d0) fineDay(d);
    }
    // Zona Rumah (rutin.js): telat turun dari izin = pelanggaran penuh, satu per izin; cek acak yang tidak dijawab tepat waktu juga.
    try { if (window.LO_RUTIN && LO_RUTIN.zoneVio) LO_RUTIN.zoneVio(t).forEach(x => addVio(x.key, x.rule || 'rumah', x.at, x.text)); } catch (e) { }
    // Kunci komitmen (kunci.js): laporan ke LF berhenti lebih dari batas pasal Hilang = Hangus.
    try { if (window.LO_KUNCI && LO_KUNCI.vios) LO_KUNCI.vios(t).forEach(x => addVio(x.key, x.rule, x.at, x.text)); } catch (e) { }
    // Sesi Sistem lewat waktu (atau tertinggal dari hari sebelumnya)
    if (k.sys && (t >= k.sys.end || k.sys.day !== d0)) { endSys(false); toast('🔧 Sesi Sistem selesai. Kembali ke aksi nyata.'); }
    // sesi ringan / tanpa HP lewat waktu
    if (k.sess && t > k.sess.end) {
      const L = sessLabel(k.sess); endSess(false);
      toast(L[0] + ' ' + L[1] + ' selesai. Lanjut aksi atau lapor posisi.');
    }
    checkHectic(t);
    // waktu banding habis = hangus
    k.vio.forEach(v => {
      if (v.st === 'open' && v.seen && t > v.seen + c.appeal.min * 60000) {
        const amt = amtOf(v);
        forfeit(v, 'hangus');
        toast(hasMoney() ? '💸 Waktu banding habis: ' + rp(amt) + ' hangus.' : '⚠️ Waktu banding habis: pelanggaran dicatat.');
      }
    });
  }

  /* =================================================================== denda kebiasaan */
  function allHabits() {
    const out = [];
    (appState.areas || []).forEach(a => (a.habits || []).forEach(h => out.push({ a, h })));
    return out;
  }
  // Kebiasaan yang tidak dicentang: dengan taruhan, langsung memotong deposit; tanpa taruhan, jadi tagihan ke partner.
  const shortD = d => { const t = new Date(d + 'T12:00:00'); return t.getDate() + ' ' + MON[t.getMonth()]; };
  function fineDay(d) {
    const k = K(); if (k.fineDone[d]) return 0;
    if (dasarDay(d)) { k.fineDone[d] = true; save(); return 0; } // Mode Dasar: tanpa denda kebiasaan dan Bare Minimum
    let n = 0; const dep = hasMoney(), end = midnight(addDays(d, 1));
    allHabits().forEach(({ h }) => {
      const amt = +h.fine || 0; if (!amt || (h.log && h.log[d])) return;
      if (h.created && h.created >= end) return; // kebiasaan baru dibuat setelah hari itu
      if (k.fines.some(f => f.day === d && f.hid === h.id) || k.led.some(l => l.type === 'denda' && l.day === d && l.hid === h.id)) return;
      if (dep) k.led.push({ id: uid('led'), at: now(), type: 'denda', amt: -amt, day: d, hid: h.id, note: 'Kebiasaan terlewat: ' + h.name + ' (' + shortD(d) + ')' });
      else k.fines.push({ id: uid('fn'), day: d, hid: h.id, name: h.name, amt, paid: false, media: [] });
      n++;
    });
    // Bare Minimum (rutin.js): item wajib yang kosong atau telat saat hari ditutup.
    try {
      (window.LO_RUTIN && LO_RUTIN.missed ? LO_RUTIN.missed(d) : []).forEach(x => {
        const amt = +x.amt || 0, hid = 'bm:' + x.id; if (!amt) return;
        if (k.fines.some(f => f.day === d && f.hid === hid) || k.led.some(l => l.type === 'denda' && l.day === d && l.hid === hid)) return;
        const note = 'Bare Minimum ' + (x.why === 'kosong' ? 'terlewat' : '(' + x.why + ')') + ': ' + x.name + ' (' + shortD(d) + ')';
        if (dep) k.led.push({ id: uid('led'), at: now(), type: 'denda', amt: -amt, day: d, hid, note });
        else k.fines.push({ id: uid('fn'), day: d, hid, name: 'Bare Minimum: ' + x.name, amt, paid: false, media: [] });
        n++;
      });
    } catch (e) { }
    k.fineDone[d] = true; save();
    return n;
  }
  // Total denda kebiasaan untuk satu hari (yang dipotong dari deposit + tagihan lama).
  const fineSum = d => { const k = K(); return k.led.filter(l => l.type === 'denda' && l.day === d).reduce((x, l) => x - l.amt, 0) + k.fines.filter(f => f.day === d && !f.toDep).reduce((x, f) => x + f.amt, 0); };

  /* =================================================================== berbagi (WhatsApp) */
  function waNum(p) { let n = String((p && p.wa) || '').replace(/\D/g, ''); if (n.startsWith('0')) n = '62' + n.slice(1); return n; }
  async function blobB64(b) { return new Promise(r => { const f = new FileReader(); f.onload = () => r(String(f.result).split(',')[1] || ''); f.onerror = () => r(''); f.readAsDataURL(b); }); }
  // Tujuan kirim: aplikasi (WA Business bawaan, WhatsApp biasa, Discord, atau pilih sendiri) dan sasaran (grup/pilih manual atau kontak langsung).
  const SHARE_APPS = { wab: ['WhatsApp Business', 'com.whatsapp.w4b'], wa: ['WhatsApp', 'com.whatsapp'], discord: ['Discord', 'com.discord'], pilih: ['Pilih sendiri tiap kirim', null] };
  const shareCfg = () => Object.assign({ app: 'wab', target: 'grup' }, K().share || {});
  async function share(text, who, img) {
    try { if (window.LO_KUNCI) { const nx = who === 'partner' && LO_KUNCI.nextLine ? LO_KUNCI.nextLine() : ''; if (nx) text += '\n' + nx; LO_KUNCI.mark(); } } catch (e) { }
    const W = plug('AhWidget'), p = K().people[who] || {}, sc = shareCfg(), app = SHARE_APPS[sc.app] || SHARE_APPS.wab;
    const num = sc.target === 'orang' && sc.app !== 'discord' && sc.app !== 'pilih' ? waNum(p) : '';
    if (native() && W) {
      try {
        const base64 = img ? await blobB64(img) : null;
        await W.shareContent({ text, base64, mime: img ? 'image/png' : null, name: 'lifeos-ringkasan.png', pkg: app[1], jid: num ? num + '@s.whatsapp.net' : null });
        return true;
      } catch (e) { }
    }
    if (img) { try { await window.downloadFileUniversal(img, 'lifeos-ringkasan-' + today() + '.png', 'image/png'); } catch (e) { } }
    try { window.open('https://wa.me/' + num + '?text=' + encodeURIComponent(text), '_blank'); } catch (e) { }
    return true;
  }
  // Format WhatsApp: label tebal, isi miring (per baris).
  const waLine = (k, v) => '*' + k + ' :* ' + String(v || '-').split(/\n+/).map(x => x.trim()).filter(Boolean).map(x => '_' + x + '_').join('\n');

  /* =================================================================== notifikasi */
  const NID = { w1: 2101, w2: 2102, w3: 2103, r: 2200, re: 2210, open: 2301, c1: 2302, c2: 2303, sess: 2401, hx: 2501, ap: 2601, sy1: 2701, sy2: 2702 };
  const ALL_IDS = [2101, 2102, 2103, 2201, 2202, 2203, 2211, 2212, 2213, 2301, 2302, 2303, 2401, 2501, 2601, 2701, 2702];
  let planT = 0, planSig = '', ready = false;
  function planSoon() { clearTimeout(planT); planT = setTimeout(planNotifs, 900); }
  async function notifSetup() {
    const L = plug('LocalNotifications'); if (!L || ready) return;
    ready = true;
    try { await L.createChannel({ id: 'lo-kontrak', name: 'Pengingat kontrak', description: 'Jeda, Revival Log, Buka/Tutup Hari', importance: 4, visibility: 1, vibration: true }); } catch (e) { }
    try { await L.registerActionTypes({ types: [{ id: 'lo-pos', actions: [{ id: 'lo-pos-in', title: '📍 Lapor posisi', input: true, inputButtonTitle: 'Kirim', inputPlaceholder: 'Sedang apa sekarang?' }] }] }); } catch (e) { }
    try {
      L.addListener('localNotificationActionPerformed', ev => {
        if (ev && ev.actionId === 'lo-pos-in') { const v = String(ev.inputValue || '').trim(); if (v) addCheckin(v, 'notif'); }
      });
    } catch (e) { }
  }
  function want(t) {
    const out = [], k = K(), c = rules(), d = today();
    const add = (id, at, title, body, o) => { if (at > t + 5000) out.push(Object.assign({ id, at, title, body }, o || {})); };
    if (!active()) return out;
    const o = opened(d), cl = closed(d);
    if (o && !cl) {
      const g = gapInfo(d, t), T = appState.activeTimer;
      const base = Math.max(k.sess ? k.sess.end : 0, T && T.endMs ? T.endMs : 0, g ? g.last : t);
      const lim = limitAt(d, base, null);
      if (!dasarOn()) {
      if (lim === c.gap) {
        const w1 = Math.max(1, lim - 10), w2 = Math.max(1, lim - 5);
        add(NID.w1, base + w1 * 60000, '⏳ Jeda ' + w1 + ' menit', 'Mulai sesi atau lapor posisi. ' + (lim - w1) + ' menit lagi dihitung pelanggaran.', { pos: true });
        add(NID.w2, base + w2 * 60000, '⚠️ Jeda ' + w2 + ' menit', (lim - w2) + ' menit lagi pelanggaran. Lapor posisi sekarang.', { pos: true, loud: true });
      } else add(NID.w1, base + (lim - 10) * 60000, '🤒 Lapor posisi', 'Hari Pemulihan: lapor posisi sebelum ' + fmt(base + lim * 60000) + '.', { pos: true });
      add(NID.w3, base + lim * 60000, '🚨 Jeda ' + lim + ' menit: pelanggaran', 'Buka LIFE OS. Kamu punya ' + c.appeal.min + ' menit untuk memilih.', { loud: true });
      windows(d).forEach(w => {
        if (revIn(d, w).length) return;
        add(NID.r + w.n, w.a, '📝 Revival Log ' + NUM[w.n - 1] + ' dibuka', w.name + ': ' + fmt(w.a) + '–' + fmt(w.b) + '.');
        add(NID.re + w.n, w.b - 30 * 60000, '⏰ Revival Log ' + NUM[w.n - 1] + ' tinggal 30 menit', 'Isi sebelum ' + fmt(w.b) + '.', { loud: true });
      });
      }
      add(NID.c1, atHM(d, c.closeBy) - 30 * 60000, '🌙 30 menit lagi batas Tutup Hari', 'Tutup hari sebelum ' + dot(c.closeBy) + '.');
      add(NID.c2, atHM(d, c.closeBy), '🚨 Batas Tutup Hari', 'Tutup hari sekarang; lewat dari ini dihitung pelanggaran.', { loud: true });
    }
    if (cl || !o) { const nd = cl ? addDays(d, 1) : d; if (!opened(nd)) add(NID.open, atHM(nd, c.openBy) - 30 * 60000, '☀️ Buka Hari sebelum ' + dot(c.openBy), 'Buka LIFE OS dan buka hari dulu.'); }
    if (k.sess) { const L = sessLabel(k.sess); add(NID.sess, k.sess.end, k.sess.type === 'tidur' ? '⏰ Waktunya bangun' : L[0] + ' ' + L[1] + ' selesai', 'Lanjut aksi atau lapor posisi; hitungan jeda mulai jalan.', { loud: k.sess.type === 'tidur', pos: true }); }
    if (k.sys) {
      add(NID.sy1, k.sys.end - 5 * 60000, '🔧 Sesi Sistem tinggal 5 menit', 'Simpan catatanmu. Setelah itu kembali ke aksi nyata.');
      add(NID.sy2, k.sys.end, '🔧 Sesi Sistem selesai', 'Ngoprek sistem dikunci lagi sampai ' + dot(c.work.to) + '. Kembali ke aksi nyata.', { loud: true });
    }
    const h = appState.hectic; if (h && h.on && !dasarOn()) add(NID.hx, h.sinceMs + (c.hectic.max - 10) * 60000, '🌪️ Hectic berakhir 10 menit lagi', 'Batas ' + durTxt(c.hectic.max) + ' per hectic.');
    const v = k.vio.find(x => x.st === 'open' && x.seen); if (v) add(NID.ap, v.seen + (c.appeal.min - 2) * 60000, '⏳ 2 menit lagi waktu memilih habis', (RULE[v.rule] || '') + '. Pilih terima atau kirim alasan.', { loud: true });
    return out;
  }
  async function planNotifs() {
    const L = plug('LocalNotifications'); if (!L || !native()) return;
    await notifSetup();
    const list = want(now()), sig = JSON.stringify(list.map(x => [x.id, Math.round(x.at / 60000), x.title]));
    if (sig === planSig) return;
    planSig = sig;
    try { await L.cancel({ notifications: ALL_IDS.map(id => ({ id })) }); } catch (e) { }
    if (!list.length) return;
    try {
      await L.schedule({
        notifications: list.map(x => ({
          id: x.id, title: x.title, body: x.body, schedule: { at: new Date(x.at), allowWhileIdle: true },
          channelId: x.loud ? 'ah-alarm' : 'lo-kontrak', smallIcon: 'ic_stat_ah', autoCancel: true,
          actionTypeId: x.pos ? 'lo-pos' : undefined, extra: { aksi: x.pos ? 'posisi' : 'fokus' }
        }))
      });
    } catch (e) { planSig = ''; }
  }
  // at: waktu laporan asli (mis. dikirim dari layar kunci saat aplikasi tertutup), supaya jeda dihitung tepat.
  function addCheckin(text, via, at) {
    if (!Array.isArray(appState.checkins)) appState.checkins = [];
    const t = at && at <= now() + 60000 ? at : now();
    let id = 'ck_' + t;
    while (appState.checkins.some(c => c && c.id === id)) id = 'ck_' + (+id.slice(3) + 1);
    appState.checkins.push({ id, date: ymd(new Date(t)), time: hhmm(t), label: '', note: text, hectic: !!(appState.hectic && appState.hectic.on), via: via || '', media: [] });
    save(); planSoon(); paint();
    try { AH().refresh(); } catch (e) { }
    try { renderLogsAndCalendar(); } catch (e) { }
    if (via !== 'lite') toast('📍 Posisi tercatat ' + fmt(t) + (via === 'notif' ? ' dari notifikasi' : ''));
  }
  // Untuk layar kunci (lite.js): pengingat jeda yang dijadwalkan ulang oleh Android setelah lapor dari layar kunci.
  function gapPlan() {
    const d = today(), t = now(), c = rules();
    if (!active() || !opened(d) || closed(d) || dasarOn()) return null;
    const lim = limitAt(d, t, null), T = appState.activeTimer, k = K(), rem = [];
    if (lim === c.gap) {
      const w1 = Math.max(1, lim - 10), w2 = Math.max(1, lim - 5);
      rem.push([w1, NID.w1, '⏳ Jeda ' + w1 + ' menit', 'Mulai sesi atau lapor posisi. ' + (lim - w1) + ' menit lagi dihitung pelanggaran.', 0, 1]);
      rem.push([w2, NID.w2, '⚠️ Jeda ' + w2 + ' menit', (lim - w2) + ' menit lagi pelanggaran. Lapor posisi sekarang.', 1, 1]);
    } else rem.push([Math.max(1, lim - 10), NID.w1, '🤒 Lapor posisi', 'Hari Pemulihan: lapor posisi sebelum {batas}.', 0, 1]);
    rem.push([lim, NID.w3, '🚨 Jeda ' + lim + ' menit: pelanggaran', 'Buka LIFE OS. Kamu punya ' + c.appeal.min + ' menit untuk memilih.', 1, 0]);
    return { ids: [NID.w1, NID.w2, NID.w3], lim, minBase: Math.max(k.sess ? k.sess.end : 0, T && T.endMs ? T.endMs : 0), until: atHM(d, c.closeBy), rem };
  }

  /* =================================================================== HP mati (bukti otomatis) */
  let bootBusy = false;
  async function bootCheck() {
    if (bootBusy) return; bootBusy = true;
    try {
      let last = 0; try { last = +localStorage.getItem('lo_alive') || 0; } catch (e) { }
      const W = plug('AhWidget');
      if (native() && W && last) {
        try {
          const r = await W.bootInfo(), boot = r && r.bootAt, k = K();
          if (boot && boot > last + 60000 && !k.off.some(o => Math.abs(o.to - boot) < 120000)) { k.off.push({ from: last, to: boot }); save(); }
        } catch (e) { }
      }
      alive();
    } finally { bootBusy = false; }
  }
  function alive() { try { localStorage.setItem('lo_alive', String(now())); } catch (e) { } }

  /* =================================================================== Sesi Sistem (jatah per pekan) */
  // Di jam wajib aksi, bahas/ngoprek sistem pribadi atau aplikasi hanya lewat Sesi Sistem. Framework kerjaan/project bebas. Di luar jam itu bebas.
  const weekOf = d => addDays(d, -((new Date(d + 'T12:00:00').getDay() + 6) % 7)); // Senin
  const sysPer = () => Math.max(0, Math.round(+rules().work.sysPerWeek || 0));
  const sysAll = () => { const k = K(); return k.sysLog.concat(k.sys ? [k.sys] : []); };
  const sysWeek = d => { const w = weekOf(d || today()); return sysAll().filter(s => weekOf(s.day) === w).sort((a, b) => a.start - b.start); };
  const sysLeft = d => Math.max(0, sysPer() - sysWeek(d).length);
  const sysOn = t => { const s = K().sys; t = t || now(); return !!(s && t >= s.start && t < s.end); };
  const inWork = t => { const c = rules(), m = minOfDay(t); return m >= hmMin(c.work.from) && m < hmMin(c.work.to); };
  function sysLocked() { if (!active()) return false; const t = now(); return inWork(t) && !sysOn(t); }
  const sysMsg = () => '🔒 Jam ' + dot(rules().work.from) + '–' + dot(rules().work.to) + ': bahas/ngoprek sistem perlu Sesi Sistem (sisa ' + sysLeft() + ' dari ' + sysPer() + ' pekan ini).';
  // Boleh dimulai dari 1 jam sebelum jam wajib aksi sampai sebelum jam itu selesai.
  const sysCanStart = t => { const c = rules(), m = minOfDay(t); return m >= hmMin(c.work.from) - 60 && m < hmMin(c.work.to); };
  function startSys(topic, mins) {
    const k = K(), c = rules(), t = now(), d = today(), wEnd = atHM(d, c.work.to);
    if (k.sys) endSys(true);
    if (!sysCanStart(t) || sysLeft(d) <= 0) return false;
    k.sys = { id: uid('sy'), day: d, start: t, end: mins ? Math.min(t + mins * 60000, wEnd) : wEnd, topic: String(topic || '').trim() };
    save(); planSoon(); paint();
    return true;
  }
  function endSys(manual) {
    const k = K(), s = k.sys; if (!s) return;
    const t = now();
    k.sysLog.push(Object.assign({}, s, { end: manual ? Math.min(t, s.end) : s.end, early: !!manual && t < s.end }));
    k.sys = null; save(); planSoon(); paint();
  }
  const sysTxt = s => fmt(s.start) + '–' + fmt(s.end) + (s.topic ? ' · ' + s.topic : '') + (s.early ? ' (selesai lebih awal)' : '');

  /* =================================================================== kunci aplikasi */
  const lockOn = () => { if (!active()) return false; const c = rules(); return now() < atHM(today(), c.lock.until) && (c.lock.pkgs || []).length > 0; };
  function appLocked(a) {
    if (!a || !lockOn()) return null;
    const c = rules(); if ((c.lock.pkgs || []).indexOf(a.pkg) < 0) return null;
    return {
      title: '🔒 ' + a.label + ' dikunci sampai ' + dot(c.lock.until), sub: K().title || 'Kontrak komitmen',
      note: 'Buka darurat dicatat sebagai pelanggaran' + (hasMoney() ? ' (' + rp(c.money.per) + ')' : '') + '. Dalam jam yang sama tidak dihitung lagi.'
    };
  }
  const appKey = (pkg, at) => 'app|' + pkg + '|' + ymd(new Date(at)) + '|' + pad(new Date(at).getHours());
  function appOverride(a) {
    const t = now();
    addVio(appKey(a.pkg, t), 'app', t, 'Membuka ' + a.label + ' jam ' + fmt(t) + ' lewat buka darurat (terkunci sampai ' + dot(rules().lock.until) + ').');
    paint();
    return true;
  }
  // Pembukaan di luar LIFE OS (notifikasi, aplikasi lain): dibaca dari riwayat pemakaian HP bila diizinkan.
  let usageBusy = false, usageOk = null;
  async function usageScan() {
    const W = plug('AhWidget'); if (!native() || !W || usageBusy || !active()) return;
    const c = rules(), pk = c.lock.pkgs || []; if (!pk.length) return;
    const k = K(), d = today(), t = now(), until = atHM(d, c.lock.until), to = Math.min(t, until);
    const from = Math.max(midnight(d), k.actAt || 0, (k.useQ || 0) - 120000);
    if (from >= to) return;
    usageBusy = true;
    try {
      const r = await W.usageEvents({ from, to, pkgs: pk });
      usageOk = !!(r && r.ok);
      ((r && r.events) || []).forEach(e => {
        if (!e || e.at >= until || e.at < from) return;
        const name = (c.lock.names || {})[e.pkg] || e.pkg;
        addVio(appKey(e.pkg, e.at), 'app', e.at, 'Membuka ' + name + ' jam ' + fmt(e.at) + ' (terdeteksi dari riwayat pemakaian HP).');
      });
      if (usageOk) { k.useQ = to; save(); }
    } catch (e) { } finally { usageBusy = false; }
  }

  /* ######################################################################## TAMPILAN */
  function modal(id, html, opts) {
    opts = opts || {};
    let m = $(id);
    if (!m) {
      m = document.createElement('div'); m.id = id;
      m.addEventListener('click', e => { if (e.target === m && !m.dataset.sticky) closeM(id); });
    }
    m.className = 'modal-backdrop lok-modal' + (opts.full ? ' lok-full' : '');
    if (opts.sticky) m.dataset.sticky = '1'; else delete m.dataset.sticky;
    m.innerHTML = '<div class="modal-box">' + html + '</div>';
    document.body.appendChild(m); // selalu paling atas
    m.classList.add('open');
    try { if (window.AHM) AHM.paint(); } catch (e) { }
    return m;
  }
  function closeM(id) { const m = $(id); if (m) m.classList.remove('open'); }
  const head = (title, id) => '<div class="modal-sticky-top"><div class="card-title">' + title + '</div><button type="button" class="btn btn-xs" data-close="' + id + '" aria-label="Tutup">✕</button></div>';
  document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-close]'); if (b && b.closest('.lok-modal')) closeM(b.dataset.close); });

  function ask(title, body, yes, no) {
    return new Promise(res => {
      const m = modal('lokAsk', '<div class="lok-ask"><b>' + title + '</b><p>' + body + '</p><div class="lok-row2"><button type="button" class="btn" data-a="0">' + (no || 'Batal') + '</button><button type="button" class="btn btn-primary" data-a="1">' + (yes || 'Ya') + '</button></div></div>', { sticky: true });
      m.onclick = e => { const b = e.target.closest('[data-a]'); if (b) { closeM('lokAsk'); m.onclick = null; res(b.dataset.a === '1'); } };
    });
  }

  // Bilah bukti (foto/suara). need: '' opsional, 'photo' wajib foto, 'any' wajib foto atau rekaman.
  function mediaBar(list, need) {
    const hint = need === 'photo' ? 'Wajib 1 foto.' : need ? 'Wajib foto atau rekaman.' : 'Foto atau rekaman, opsional.';
    return '<div class="lok-media"><div class="lok-media-list">' + ((window.AHM && list.length) ? AHM.strip(list) : '<span class="muted">' + hint + '</span>') + '</div>' +
      '<div class="lok-row2' + (need === 'photo' ? ' one' : '') + '"><button type="button" class="btn btn-sm" data-m="photo">📷 Foto</button>' + (need === 'photo' ? '' : '<button type="button" class="btn btn-sm" data-m="audio">🎙️ Rekam</button>') + '</div></div>';
  }
  function wireMedia(root, list, rerender) {
    root.querySelectorAll('[data-m]').forEach(b => b.addEventListener('click', async () => {
      if (!window.AHM) { toast('⚠️ Lampiran tidak tersedia'); return; }
      const d = b.dataset.m === 'photo' ? await AHM.capturePhoto({ title: 'Foto bukti' }) : await AHM.recordAudio({ title: 'Rekam bukti' });
      if (d) { list.push(d); rerender(); }
    }));
  }
  const purgeList = list => { try { list.forEach(d => window.AHM && AHM.purge(d.id)); } catch (e) { } };

  /* ---------------------------------------------------------------- kartu di tab Fokus */
  function cardHtml() {
    const k = K();
    if (!k.on) {
      if (localStorage.getItem('lo_k_promo') === '0') return '';
      return '<div class="lok-hd"><div class="card-title">🛡️ Penjaga Komitmen</div><button type="button" class="btn btn-xs" data-k="hide" aria-label="Sembunyikan">✕</button></div>' +
        '<p class="lok-sub">Kontrak harian yang dicek otomatis: Buka/Tutup Hari, jeda tanpa laporan, Revival Log, kunci medsos. Bisa pakai taruhan deposit dan saksi.</p>' +
        '<button type="button" class="btn btn-primary btn-block" data-k="setup">Buat kontrak</button>';
    }
    if (!active()) return '<div class="lok-hd"><div class="card-title">🛡️ ' + esc(k.title) + '</div><span class="lok-pill">Mulai ' + esc(longDate(k.since)) + '</span></div><button type="button" class="btn btn-block" data-k="more">Lihat kontrak</button>';
    const t = now(), d = today(), c = rules(), vt = k.vio.filter(v => v.day === d && v.st !== 'dimaafkan' && v.st !== 'gabung');
    const openV = k.vio.filter(v => v.st === 'open'), band = k.vio.filter(v => v.st === 'banding');
    const pill = openV.length || band.length ? ['MENUNGGU', 'warn'] : vt.length ? ['ADA PELANGGARAN', 'bad'] : ['AMAN', 'ok'];
    let gapRow;
    if (!opened(d)) gapRow = '<div class="lok-line">☀️ Hari belum dibuka. Batas ' + dot(c.openBy) + '. <button type="button" class="btn btn-xs" data-k="buka">Buka hari</button></div>';
    else if (closed(d)) gapRow = '<div class="lok-line">🌙 Hari ditutup ' + fmt(closed(d)) + '.</div>';
    else if (dasarOn()) gapRow = '<div class="lok-line">🌱 Mode Dasar: jeda tidak dihitung, yang dihitung hanya Buka/Tutup Hari. <button type="button" class="btn btn-xs" data-k="dasar">Buka</button></div>';
    else if (k.sess) gapRow = '';
    else if (appState.activeTimer) gapRow = '<div class="lok-gap run"><div class="lok-gap-t">▶️ Sesi fokus berjalan, jeda tidak dihitung</div><i style="--p:0"></i></div>';
    else {
      const g = gapInfo(d, t), lim = limitAt(d, g ? g.last : t, t), gm = g ? Math.max(0, (t - g.last) / 60000) : 0, p = Math.min(1, gm / lim);
      const gt = document.documentElement.classList.contains('lc') ? '<b>' + Math.floor(gm) + '</b><span>/' + lim + ' m</span><em>jeda tanpa laporan</em>' : '⏳ Jeda <b>' + Math.floor(gm) + '</b> dari ' + lim + ' menit';
      gapRow = '<div class="lok-gap ' + (p >= 0.83 ? 'bad' : p >= 0.66 ? 'warn' : '') + '"><div class="lok-gap-t">' + gt + '</div><i style="--p:' + p.toFixed(3) + '"></i></div>';
    }
    const ws = dasarOn() ? [] : windows(d), rev = !ws.length ? '' : '<div class="lok-rev">' + ws.map(w => {
      const r = revIn(d, w)[0], live = t >= w.a && t <= w.b;
      return '<span class="lok-rv ' + (r ? 'ok' : live ? 'live' : t > w.b ? 'bad' : '') + '">' + NUM[w.n - 1] + ' ' + (r ? '✓ ' + fmt(r.at) : live ? 's.d. ' + fmt(w.b) : t > w.b ? 'terlewat' : fmt(w.a)) + '</span>';
    }).join('') + '</div>';
    const sy = k.sys && sysOn(t) ? '<div class="lok-sess lok-sys">🔧 <b>Sesi Sistem</b><span>' + esc(k.sys.topic || '') + ' · sisa ' + durTxt(Math.max(0, (k.sys.end - t) / 60000)) + '</span><button type="button" class="btn btn-xs" data-k="endsys">Selesai</button></div>' : '';
    const s = k.sess;
    const sess = s ? '<div class="lok-sess">' + sessLabel(s)[0] + ' <b>' + esc(sessLabel(s)[1]) + '</b><span>sisa ' + durTxt(Math.max(0, (s.end - t) / 60000)) + ' · jeda tidak dihitung</span><button type="button" class="btn btn-xs" data-k="endsess">Selesai</button></div>' : '';
    const rec = recEntry(d), recRow = (k.rec.on || (rec && !rec.end)) ? '<div class="lok-line">🤒 Hari Pemulihan' + (rec ? ' · ' + (rec.st === 'menunggu' ? 'menunggu ' + esc(wName()) : esc(rec.st)) : '') + ' <button type="button" class="btn btn-xs" data-k="fit">Sudah fit</button></div>' : '';
    const alert = openV.length ? '<button type="button" class="lok-alert" data-k="vio">⚠️ ' + openV.length + ' pelanggaran menunggu pilihanmu</button>'
      : band.length ? '<button type="button" class="lok-alert" data-k="band">📨 ' + band.length + ' banding menunggu keputusan ' + esc(wName()) + '</button>' : '';
    const bal = balance(), per = +c.money.per || 0;
    const money = hasMoney() ? '<div class="lok-money"><span>💰 Deposit <b class="' + (bal <= 0 ? 'bad' : '') + '">' + rp(bal) + '</b></span>' + (fineSum(d) ? '<span>🪙 Kebiasaan hari ini <b>−' + rp(fineSum(d)) + '</b></span>' : '') + (finesDue() ? '<span>🪙 Denda lama <b>' + rp(finesDue()) + '</b></span>' : '') + '</div>' +
      (bal <= 0 ? '<button type="button" class="lok-alert bad" data-k="topup">Deposit habis: wajib isi ulang</button>' : bal < per ? '<button type="button" class="lok-alert" data-k="topup">Deposit tinggal ' + rp(bal) + ', kurang dari ' + rp(per) + ' per pelanggaran</button>' : '')
      : (finesDue() ? '<div class="lok-money"><span>🪙 Denda kebiasaan <b>' + rp(finesDue()) + '</b></span></div>' : '');
    return '<div class="lok-hd"><div class="card-title">🛡️ ' + esc(k.title) + '</div><span class="lok-pill ' + pill[1] + '">' + pill[0] + '</span></div>' +
      alert + gapRow + sess + sy + rev + recRow + money + (window.LO_KUNCI && LO_KUNCI.cardLine ? LO_KUNCI.cardLine() : '') +
      '<div class="lok-acts"><button type="button" class="btn btn-sm" data-k="pos">📍 Posisi</button><button type="button" class="btn btn-sm" data-k="ringan">☕ Sesi ringan</button><button type="button" class="btn btn-sm" data-k="np">📵 Tanpa HP</button><button type="button" class="btn btn-sm" data-k="rev">📝 Revival</button><button type="button" class="btn btn-sm" data-k="sys">🔧 Sistem <small>' + sysLeft() + '/' + sysPer() + '</small></button><button type="button" class="btn btn-sm" data-k="more">⋯ Kontrak</button></div>' +
      foldBtn();
  }
  // Tampilan Compact: tombol aksi kontrak bisa dilipat (hanya tampil di tema lo-compact*).
  const kOpen = () => localStorage.getItem('lc_kopen') === '1';
  function foldBtn() {
    const o = kOpen();
    return '<button type="button" class="lok-fold" data-k="fold" aria-expanded="' + o + '">' + (o ? 'Tutup' : 'Detail & aksi') +
      ' <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + (o ? 'm18 15-6-6-6 6' : 'm6 9 6 6 6-6') + '"/></svg></button>';
  }
  function paint() {
    let el = $('lokCard');
    const html = cardHtml();
    if (!html) { if (el) el.remove(); return; }
    if (!el) {
      const hero = $('heroSection'); if (!hero) return;
      el = document.createElement('section'); el.className = 'card lok-card'; el.id = 'lokCard'; el.setAttribute('data-tg', 'fokus'); el.setAttribute('aria-label', 'Kontrak komitmen');
      hero.insertAdjacentElement('afterend', el);
      el.addEventListener('click', onCard);
    }
    if (el._h !== html) { el.innerHTML = html; el._h = html; }
    el.classList.toggle('lok-shut', !kOpen());
  }
  function onCard(e) {
    const b = e.target.closest('[data-k]'); if (!b) return;
    const a = b.dataset.k;
    if (a === 'hide') { localStorage.setItem('lo_k_promo', '0'); paint(); toast('Penjaga Komitmen bisa dibuka lagi dari 🎨 Tampilan.'); }
    else if (a === 'setup') openSheet('aturan');
    else if (a === 'more') openSheet('hari');
    else if (a === 'vio') openViolation(true);
    else if (a === 'band') openSheet('vio');
    else if (a === 'buka') { try { AH().bukaHari(); } catch (x) { } }
    else if (a === 'dasar') { try { LO_DASAR.open(); } catch (x) { } }
    else if (a === 'pos') { try { AH().posisi(); } catch (x) { } }
    else if (a === 'ringan') openLight();
    else if (a === 'np') openNoPhone();
    else if (a === 'rev') openRevival();
    else if (a === 'endsess') { endSess(true); toast('✓ Sesi selesai. Hitungan jeda mulai jalan.'); }
    else if (a === 'sys') openSys('');
    else if (a === 'endsys') { endSys(true); toast('🔧 Sesi Sistem selesai. Ngoprek sistem dikunci lagi sampai ' + dot(rules().work.to) + '.'); }
    else if (a === 'fit') endRecovery();
    else if (a === 'topup') openSheet('uang');
    else if (a === 'fold') { localStorage.setItem('lc_kopen', kOpen() ? '0' : '1'); paint(); }
  }

  /* ---------------------------------------------------------------- Sesi Sistem */
  // why: '' (dari kartu), 'look' (Tampilan), 'aturan' (aturan kontrak). then: dijalankan setelah sesi dimulai.
  function openSys(why, then) {
    const c = rules(), DUR = [[60, '1 jam'], [120, '2 jam'], [180, '3 jam'], [0, 'Sampai ' + dot(c.work.to)]];
    let pick = 120, topic = '';
    const render = () => {
      const k = K(), t = now(), wk = sysWeek(), per = sysPer(), left = sysLeft(), on = sysOn(t), s = k.sys;
      const dots = '<span class="lok-dots" aria-hidden="true">' + Array.from({ length: per }, (_, i) => '<i class="' + (i < per - left ? 'used' : '') + '"></i>').join('') + '</span>';
      const body = on
        ? '<div class="lok-sysbox"><b>🔧 Sesi Sistem berjalan</b><p>' + esc(s.topic) + '</p><small>' + fmt(s.start) + '–' + fmt(s.end) + ' · sisa ' + durTxt((s.end - t) / 60000) + '</small>' +
          (then ? '<button type="button" class="btn btn-primary btn-block" data-go="then">Lanjutkan</button>' : '') + '<button type="button" class="btn btn-block" data-go="end">Selesai sekarang</button></div>'
        : !inWork(t) && !sysCanStart(t) ? '<div class="lok-sysbox ok"><b>Sekarang di luar jam ' + dot(c.work.from) + '–' + dot(c.work.to) + '</b><p>Bahas sistem bebas, tidak perlu memakai jatah.</p>' + (then ? '<button type="button" class="btn btn-primary btn-block" data-go="then">Lanjutkan</button>' : '') + '</div>'
        : !left ? '<div class="lok-warnbox">Jatah pekan ini habis. Bisa lagi Senin, atau bebas setelah ' + dot(c.work.to) + '.</div>'
        : '<label class="lok-lbl" for="lokSysT">Mau bahas apa?</label><input type="text" class="lok-in" id="lokSysT" placeholder="mis. Revisi aturan kontrak, rapikan alur kerja" value="' + esc(topic) + '">' +
          '<label class="lok-lbl">Berapa lama?</label><div class="lok-chips">' + DUR.map(x => '<button type="button" class="lok-chip' + (pick === x[0] ? ' on' : '') + '" data-dur="' + x[0] + '">' + esc(x[1]) + '</button>').join('') + '</div>' +
          '<p class="lok-note">Paling lama sampai ' + dot(c.work.to) + '. Selesai lebih awal tetap memakai satu jatah. Jeda ' + c.gap + ' menit tetap dihitung, jadi tetap pakai sesi fokus atau lapor posisi.</p>' +
          '<button type="button" class="btn btn-primary btn-block" data-go="start">Mulai Sesi Sistem (pakai 1 jatah)</button>';
      const mm = modal('lokSys', head('🔧 Sesi Sistem', 'lokSys') +
        '<p class="sheet-sub">Di jam ' + dot(c.work.from) + '–' + dot(c.work.to) + ', bahas atau ngoprek sistem pribadi dan aplikasi hanya lewat Sesi Sistem. Bahas framework kerjaan atau project boleh kapan saja. Jatah ' + per + '× per pekan (Senin–Minggu), boleh hari apa saja.</p>' +
        (why && !on && inWork(t) ? '<div class="lok-warnbox">🔒 ' + (why === 'look' ? 'Tampilan' : 'Mengubah aturan kontrak') + ' termasuk ngoprek sistem.</div>' : '') +
        '<div class="lok-quota">' + dots + '<span>Sisa <b>' + left + '</b> dari ' + per + ' pekan ini</span></div>' + body +
        '<div class="lok-h3">Pekan ini</div>' + (wk.length ? '<ul class="lok-ul">' + wk.map(x => '<li>' + esc(DAYN[new Date(x.day + 'T12:00:00').getDay()]) + ' ' + esc(sysTxt(x)) + (x === s && on ? ' <b>· berjalan</b>' : '') + '</li>').join('') + '</ul>' : '<p class="muted">Belum ada Sesi Sistem pekan ini.</p>'));
      mm.onclick = async e => {
        const b = e.target.closest('button'); if (!b) return;
        if (b.dataset.dur != null) { topic = ($('lokSysT') || {}).value || topic; pick = +b.dataset.dur; render(); return; }
        const g = b.dataset.go;
        if (g === 'then') { closeM('lokSys'); if (then) then(); }
        else if (g === 'end') { endSys(true); toast('🔧 Sesi Sistem selesai.'); render(); }
        else if (g === 'start') {
          topic = ($('lokSysT').value || '').trim();
          if (!topic) { toast('⚠️ Tulis dulu mau bahas apa.'); $('lokSysT').focus(); return; }
          if (!(await ask('Pakai 1 jatah Sesi Sistem?', 'Sisa jatah pekan ini jadi ' + (sysLeft() - 1) + ' dari ' + sysPer() + '.', 'Mulai', 'Batal'))) { render(); return; }
          if (!startSys(topic, pick)) { toast('⚠️ Sesi Sistem tidak bisa dimulai sekarang.'); render(); return; }
          toast('🔧 Sesi Sistem dimulai sampai ' + fmt(K().sys.end) + '.');
          closeM('lokSys'); if (then) then();
        }
      };
    };
    render();
  }

  /* ---------------------------------------------------------------- sesi ringan */
  function openLight() {
    const c = rules(), t = now(), d = today(), m = minOfDay(t), hb = m >= hmMin(c.light.hiburanFrom), nap = sessCount('tidur', d) < c.light.tidurPerDay;
    const btn = (type, note, dis) => '<button type="button" class="lok-opt" data-s="' + type + '"' + (dis ? ' disabled' : '') + '><span>' + LIGHT[type][0] + '</span><b>' + LIGHT[type][1] + '</b><small>' + note + '</small></button>';
    const mm = modal('lokLight', head('☕ Sesi ringan', 'lokLight') +
      '<p class="sheet-sub">Dihitung sebagai aktivitas, bukan jeda. Begitu waktunya habis, hitungan jeda mulai jalan.</p>' +
      '<div class="lok-opts">' + btn('sholat', c.light.sholat + ' menit') + btn('makan', c.light.makan + ' menit') + btn('istirahat', c.light.istirahat + ' menit') +
      btn('hiburan', hb ? 'maks ' + durTxt(c.light.hiburan) : 'mulai ' + dot(c.light.hiburanFrom), !hb) + btn('tidur', nap ? 'maks ' + c.light.tidur + ' menit, ' + c.light.tidurPerDay + '× sehari' : 'sudah dipakai hari ini', !nap) + '</div>' +
      '<div class="lok-pick" hidden><label class="lok-lbl">Berapa menit?</label><input type="number" inputmode="numeric" class="lok-in" min="5" step="5"><button type="button" class="btn btn-primary btn-block" data-go="1">Mulai</button></div>');
    let pick = null;
    mm.onclick = e => {
      const b = e.target.closest('[data-s]');
      if (b && !b.disabled) {
        const type = b.dataset.s;
        if (type === 'hiburan' || type === 'tidur') {
          pick = type; const max = type === 'hiburan' ? c.light.hiburan : c.light.tidur;
          mm.querySelectorAll('.lok-opt').forEach(x => x.classList.toggle('on', x === b));
          const box = mm.querySelector('.lok-pick'); box.hidden = false;
          const inp = box.querySelector('input'); inp.max = max; inp.value = Math.min(max, type === 'tidur' ? 45 : 60);
          box.querySelector('.lok-lbl').textContent = (type === 'tidur' ? 'Alarm bangun setelah berapa menit?' : 'Berapa menit?') + ' (maks ' + max + ')';
          return;
        }
        closeM('lokLight'); startSess(type, c.light[type]); return;
      }
      if (e.target.closest('[data-go]') && pick) {
        const max = pick === 'hiburan' ? c.light.hiburan : c.light.tidur, v = Math.round(+mm.querySelector('.lok-pick input').value || 0);
        if (v < 5 || v > max) { toast('⚠️ Isi 5 sampai ' + max + ' menit.'); return; }
        closeM('lokLight'); startSess(pick, v);
      }
    };
  }

  /* ---------------------------------------------------------------- sesi tanpa HP */
  function openNoPhone() {
    const c = rules(), media = [];
    let type = 'kendara', mins = Math.min(60, c.nophone.max);
    const render = () => {
      const mm = modal('lokNP', head('📵 Sesi Tanpa HP', 'lokNP') +
        '<p class="sheet-sub">Untuk saat tidak bisa memegang HP. Hitungan jeda berhenti sampai sesi selesai. Wajib foto bukti sebelum mulai; kalau sempat, tetap bisa lapor posisi dari notifikasi.</p>' +
        '<div class="lok-chips">' + Object.keys(NOPHONE).map(k2 => '<button type="button" class="lok-chip' + (k2 === type ? ' on' : '') + '" data-t="' + k2 + '">' + NOPHONE[k2][0] + ' ' + NOPHONE[k2][1] + '</button>').join('') + '</div>' +
        '<label class="lok-lbl">Perkiraan lama (menit, maks ' + c.nophone.max + '). Lebih lama? Mulai lagi sesudahnya.</label><input type="number" inputmode="numeric" class="lok-in" id="lokNPmin" min="5" max="' + c.nophone.max + '" value="' + mins + '">' +
        mediaBar(media, 'photo') +
        '<button type="button" class="btn btn-primary btn-block" data-go="1">Mulai sesi</button>');
      $('lokNPmin').addEventListener('input', e => { mins = e.target.value; });
      mm.querySelectorAll('[data-t]').forEach(b => b.addEventListener('click', () => { type = b.dataset.t; render(); }));
      wireMedia(mm, media, render);
      mm.querySelector('[data-go]').addEventListener('click', () => {
        const v = Math.round(+mins || 0);
        if (v < 5 || v > c.nophone.max) { toast('⚠️ Isi 5 sampai ' + c.nophone.max + ' menit.'); return; }
        if (!media.length) { toast('⚠️ Ambil foto bukti dulu.'); return; }
        closeM('lokNP'); startSess(type, v, { np: true, media: media.slice() });
      });
    };
    render();
  }

  /* ---------------------------------------------------------------- Revival Log */
  function openRevival() {
    const c = rules(), t = now(), d = today(), w = windows(d).find(x => t >= x.a && t <= x.b), n = K().rlog.filter(r => r.day === d).length + 1, media = [];
    const vals = {};
    const render = () => {
      const mm = modal('lokRev', head('📝 Revival Log', 'lokRev') +
        '<div class="lok-revh">REVIVAL LOG#' + n + ':' + fmt(t) + '</div>' +
        '<p class="sheet-sub">' + (w ? 'Jendela ' + NUM[w.n - 1] + ' ' + w.name + ' · ' + fmt(w.a) + '–' + fmt(w.b) : 'Di luar jendela wajib. Tetap tersimpan sebagai catatan tambahan.') + '</p>' +
        c.rev.fields.map((f, i) => '<label class="lok-lbl">' + esc(f) + '</label><textarea class="lok-in ag" rows="2" data-f="' + i + '">' + esc(vals[i] || '') + '</textarea>').join('') +
        mediaBar(media, '') +
        '<div class="lok-row2"><button type="button" class="btn" data-go="save">Simpan</button><button type="button" class="btn btn-primary" data-go="send">Simpan & kirim ke ' + esc(pName()) + '</button></div>');
      mm.querySelectorAll('[data-f]').forEach(x => x.addEventListener('input', () => { vals[x.dataset.f] = x.value; }));
      wireMedia(mm, media, render);
      mm.querySelectorAll('[data-go]').forEach(b => b.addEventListener('click', async () => {
        const f = c.rev.fields.map((lab, i) => ({ k: lab, v: String(vals[i] || '').trim() }));
        if (!f.some(x => x.v)) { toast('⚠️ Isi minimal satu bagian.'); return; }
        const r = { id: uid('rl'), at: now(), day: d, win: w ? w.n : 0, n, f, media: media.slice() };
        K().rlog.push(r); save(); closeM('lokRev'); planSoon(); paint(); vib(10);
        toast('📝 Revival Log#' + n + ' tersimpan.');
        if (b.dataset.go === 'send') { const img = await cardImage(d); share(revText(r), 'partner', img); }
      }));
    };
    render();
  }
  const revText = r => '*REVIVAL LOG#' + r.n + ':' + fmt(r.at) + '*\n' + r.f.map(x => waLine(x.k, x.v)).join('\n');

  /* ---------------------------------------------------------------- gerbang Hectic */
  // sinceMs kosong: dipanggil sebelum Hectic dimulai. Berisi: Hectic sudah jalan (dari Buka Hari/notifikasi).
  function openHecticGate(sinceMs) {
    const c = rules(), used = hxToday(), media = [];
    let why = '';
    if (used >= c.hectic.perDay) {
      if (sinceMs) { try { AH().hxEnd({ batal: true }); } catch (e) { } }
      toast('🌪️ Jatah Hectic hari ini sudah habis (' + used + '/' + c.hectic.perDay + ').'); return;
    }
    const render = () => {
      const mm = modal('lokHx', head('🌪️ ' + (sinceMs ? 'Hectic perlu alasan' : 'Aktifkan Hectic'), 'lokHx') +
        '<p class="sheet-sub">Jatah ' + (used + 1) + ' dari ' + c.hectic.perDay + ' hari ini, paling lama ' + durTxt(c.hectic.max) + '. Selama Hectic, lapor posisi tetap minimal tiap ' + c.gap + ' menit. Saat Tutup Hari kamu akan ditanya: benar-benar hectic?</p>' +
        '<label class="lok-lbl">Kenapa hectic?</label><textarea class="lok-in ag" rows="2" id="lokHxWhy" placeholder="Contoh: rapat mendadak dan berkas harus diantar sekarang">' + esc(why) + '</textarea>' +
        mediaBar(media, 'any') +
        '<div class="lok-row2"><button type="button" class="btn" data-go="no">' + (sinceMs ? 'Batalkan Hectic' : 'Batal') + '</button><button type="button" class="btn btn-primary" data-go="ok">Aktifkan</button></div>', { sticky: true });
      mm.querySelector('[data-close]').remove();
      $('lokHxWhy').addEventListener('input', e => { why = e.target.value; });
      wireMedia(mm, media, render);
      mm.querySelector('[data-go="no"]').addEventListener('click', () => {
        purgeList(media); closeM('lokHx');
        if (sinceMs) { try { AH().hxEnd({ batal: true }); } catch (e) { } toast('Hectic dibatalkan.'); }
      });
      mm.querySelector('[data-go="ok"]').addEventListener('click', () => {
        if (!why.trim()) { toast('⚠️ Tulis alasannya.'); return; }
        if (!media.length) { toast('⚠️ Tambah bukti foto atau rekaman.'); return; }
        let at = sinceMs;
        if (!at) { try { AH().hxStart(true); } catch (e) { } at = appState.hectic && appState.hectic.sinceMs; }
        if (!at) { toast('⚠️ Hectic gagal dimulai.'); return; }
        K().hx.push({ id: uid('hx'), day: today(), at, why: why.trim(), media: media.slice() });
        save(); closeM('lokHx'); planSoon(); paint();
        try { AH().refresh(); } catch (e) { }
        toast('🌪️ Hectic aktif. Lapor posisi minimal tiap ' + c.gap + ' menit.');
      });
    };
    render();
  }

  /* ---------------------------------------------------------------- Hari Pemulihan */
  function recDayNo(d) { let n = 0; for (let i = 0; i < 60; i++) { const r = recEntry(addDays(d, -i)); if (r && r.st !== 'ditolak') n++; else break; } return n; }
  function openRecovery(renew) {
    const d = today(), c = rules(), media = [], no = recDayNo(addDays(d, -1)) + 1;
    let why = '';
    const strong = no >= c.recov.strongFrom;
    const render = () => {
      const mm = modal('lokRec', head('🤒 Hari Pemulihan' + (no > 1 ? ', hari ke-' + no : ''), 'lokRec') +
        '<p class="sheet-sub">Buka/Tutup Hari, Revival Log 3×, dan kunci medsos tetap jalan. Jeda 30 menit dan jam wajib aksi diganti lapor posisi tiap ' + durTxt(c.recov.every) + '. ' + esc(wName()) + ' yang menyetujui.</p>' +
        (strong ? '<div class="lok-warnbox">Sudah ' + (no - 1) + ' hari berturut-turut. Mulai hari ini butuh bukti kuat: resep, surat dokter, atau foto saat diperiksa. Sakit lebih dari tiga hari sebaiknya diperiksakan.</div>' : '') +
        '<label class="lok-lbl">Kondisimu</label><textarea class="lok-in ag" rows="2" id="lokRecWhy" placeholder="Contoh: demam dan pusing sejak semalam">' + esc(why) + '</textarea>' +
        mediaBar(media, strong ? 'photo' : 'any') +
        '<div class="lok-row2"><button type="button" class="btn" data-go="no">' + (renew ? 'Sudah fit' : 'Batal') + '</button><button type="button" class="btn btn-primary" data-go="ok">Kirim ke ' + esc(wName()) + '</button></div>', { sticky: renew });
      $('lokRecWhy').addEventListener('input', e => { why = e.target.value; });
      wireMedia(mm, media, render);
      mm.querySelector('[data-go="no"]').addEventListener('click', () => {
        purgeList(media); closeM('lokRec');
        if (renew) { K().rec.on = false; save(); paint(); setTimeout(() => { try { AH().bukaHari(); } catch (e) { } }, 300); }
      });
      mm.querySelector('[data-go="ok"]').addEventListener('click', () => {
        if (!why.trim()) { toast('⚠️ Tulis kondisimu.'); return; }
        if (!media.length) { toast('⚠️ Tambah bukti.'); return; }
        const k = K(); k.rec.on = true; k.rec.days[d] = { why: why.trim(), media: media.slice(), st: 'menunggu', at: now(), no };
        save(); closeM('lokRec'); planSoon(); paint();
        share('*' + (k.title || 'Kontrak') + ': Hari Pemulihan' + (no > 1 ? ' (hari ke-' + no + ')' : '') + '*\n' + waLine('Kondisi', why.trim()) + '\n_Mohon disetujui atau ditolak. Bukti foto/rekaman ada di LIFE OS._', 'witness', null);
        if (renew) setTimeout(() => { try { AH().bukaHari(); } catch (e) { } }, 600);
      });
    };
    render();
  }
  function endRecovery() {
    const k = K(), r = recEntry(today());
    k.rec.on = false; if (r && !r.end) r.end = now();
    save(); planSoon(); paint(); toast('💪 Aturan normal berlaku lagi mulai sekarang.');
  }
  function decideRecovery(d, ok) {
    const r = recEntry(d); if (!r || r.st !== 'menunggu') return;
    r.st = ok ? 'disetujui' : 'ditolak'; r.decAt = now();
    if (!ok) {
      K().rec.on = false; if (!r.end) r.end = now();
      const v = addVio('pulih|' + d, 'pulih', now(), 'Hari Pemulihan ' + longDate(d) + ' ditolak ' + wName() + '. Aturan normal berlaku lagi.');
      if (v) forfeit(v, 'hangus');
    }
    save(); paint(); renderSheet();
  }

  /* ---------------------------------------------------------------- layar pelanggaran */
  let vioTimer = 0;
  const quiet = new Set(); // pelanggaran yang ditunda lewat "Mulai aksi sekarang" (hitungan tetap jalan)
  function openViolation(force) {
    const k = K(), v = force ? k.vio.find(x => x.st === 'open') : k.vio.find(x => x.st === 'open' && !quiet.has(x.id));
    if (!v) { closeM('lokVio'); return; }
    if (!force && isOpen('lokVio')) return;
    if (!v.seen) { v.seen = now(); save(); planSoon(); }
    const c = rules(), canAppeal = appealsUsed(today()) < c.appeal.perDay, cost = hasMoney() ? rp(amtOf(v)) + ' hangus' : 'dicatat';
    const media = [];
    let mode = 'pick', why = '';
    const left = () => Math.max(0, v.seen + c.appeal.min * 60000 - now());
    const clock = () => { const l = left(); return Math.floor(l / 60000) + ':' + pad(Math.floor(l / 1000) % 60); };
    const render = () => {
      const ev = (v.ev || []).map(x => '<li>' + esc(x) + '</li>').join('');
      const mm = modal('lokVio', '<div class="lok-vio">' +
        '<div class="lok-vio-k">⚠️ PELANGGARAN · ' + esc(fmt(v.at)) + '</div><h2>' + esc(RULE[v.rule] || v.rule) + '</h2><p>' + esc(v.text) + '</p>' +
        (ev ? '<div class="lok-ev"><b>Bukti otomatis</b><ul>' + ev + '</ul></div>' : '') +
        '<div class="lok-count" id="lokCount">' + clock() + '</div><div class="lok-count-s">untuk memilih. Diam sampai habis = ' + cost + '.</div>' +
        (mode === 'pick'
          ? '<button type="button" class="btn btn-primary btn-block" data-v="act">▶️ Mulai aksi sekarang</button>' +
            '<div class="lok-row2"><button type="button" class="btn lok-accept" data-v="accept">Terima (' + cost + ')</button>' +
            '<button type="button" class="btn" data-v="appeal"' + (canAppeal ? '' : ' disabled') + '>Kirim alasan</button></div>' +
            (canAppeal ? '<p class="lok-note">Alasan dikirim ke ' + esc(wName()) + ' lewat WhatsApp. Banding ' + c.appeal.perDay + '× sehari.</p>' : '<p class="lok-note">Jatah banding hari ini sudah dipakai.</p>')
          : '<label class="lok-lbl">Alasan untuk ' + esc(wName()) + '</label><textarea class="lok-in ag" rows="3" id="lokVioWhy" placeholder="Contoh: HP mati karena baterai habis di jalan">' + esc(why) + '</textarea>' + mediaBar(media, '') +
            '<div class="lok-row2"><button type="button" class="btn" data-v="back">Kembali</button><button type="button" class="btn btn-primary" data-v="send">Kirim lewat WhatsApp</button></div>') +
        '</div>', { full: true, sticky: true });
      const w = $('lokVioWhy'); if (w) w.addEventListener('input', e => { why = e.target.value; });
      wireMedia(mm, media, render);
      mm.querySelectorAll('[data-v]').forEach(b => b.addEventListener('click', async () => {
        const a = b.dataset.v;
        if (a === 'act') {
          quiet.add(v.id); closeM('lokVio'); clearInterval(vioTimer);
          try { AH18.setTab('fokus', { force: true, restore: false, quiet: true }); } catch (x) { }
          setTimeout(() => { const el = $('abcTarget'); if (el && !appState.activeTimer && !appState.pendingReport) { el.scrollIntoView({ block: 'center' }); el.focus(); } }, 350);
          toast('⏳ Hitungan ' + clock() + ' tetap jalan. Pilih terima atau kirim alasan dari kartu kontrak.');
        }
        else if (a === 'accept') {
          if (await ask('Terima pelanggaran?', hasMoney() ? rp(amtOf(v)) + ' dari deposit di ' + esc(wName()) + ' hangus.' : 'Pelanggaran dicatat di riwayat.', 'Terima', 'Batal')) {
            forfeit(v, 'hangus'); closeM('lokVio'); clearInterval(vioTimer); setTimeout(() => openViolation(false), 600);
          } else render();
        }
        else if (a === 'appeal') { mode = 'appeal'; render(); }
        else if (a === 'back') { mode = 'pick'; render(); }
        else if (a === 'send') {
          if (!why.trim()) { toast('⚠️ Tulis alasannya.'); return; }
          v.st = 'banding'; v.why = why.trim(); v.media = media.slice(); v.appealDay = today(); v.sentAt = now();
          save(); closeM('lokVio'); clearInterval(vioTimer); paint(); planSoon();
          share(vioText(v, 'Alasan: ' + v.why + (v.media.length ? ' (bukti ada di LIFE OS)' : '')), 'witness', null);
          toast('📨 Terkirim. Catat keputusan ' + wName() + ' di kartu kontrak.');
          setTimeout(() => openViolation(false), 600);
        }
      }));
    };
    render();
    clearInterval(vioTimer);
    vioTimer = setInterval(() => {
      const el = $('lokCount');
      if (!el || !isOpen('lokVio')) { clearInterval(vioTimer); return; }
      el.textContent = clock();
      if (!left()) { clearInterval(vioTimer); evaluate(); closeM('lokVio'); paint(); }
    }, 1000);
  }
  const vioText = (v, extra) => '*' + (K().title || 'Kontrak') + ': pelanggaran ' + fmt(v.at) + '*\n' + waLine('Aturan', RULE[v.rule] || v.rule) + '\n' + waLine('Kejadian', v.text) + ((v.ev || []).length ? '\n' + waLine('Bukti otomatis', v.ev.join(' ')) : '') + (extra ? '\n' + waLine('Catatan', extra) : '');
  function decideAppeal(id, ok) {
    const v = K().vio.find(x => x.id === id); if (!v || v.st !== 'banding') return;
    v.dec = { ok, at: now() };
    if (ok) { v.st = 'dimaafkan'; v.endAt = now(); save(); } else forfeit(v, 'hangus');
    paint(); renderSheet();
    toast(ok ? '🤝 Dimaafkan. Catatannya tetap tersimpan.' : hasMoney() ? '💸 Ditolak: ' + rp(rules().money.per) + ' hangus.' : 'Ditolak: pelanggaran dicatat.');
  }

  /* ---------------------------------------------------------------- pemeriksaan Tutup Hari */
  let passTh = false;
  function openAudit(day) {
    if (dasarDay(day)) { // Mode Dasar: tanpa audit hectic, jam wajib aksi, dan Sesi Sistem; hari langsung ditutup
      K().audit[day] = { done: true, at: now(), dasar: true }; save();
      passTh = true; try { const b = $('thGo'); if (b) b.click(); } finally { passTh = false; }
      setTimeout(() => afterClose(day), 350);
      return;
    }
    const k = K(), c = rules(), t = now(), hx = k.hx.filter(h => h.day === day), rec = !!(recEntry(day) && recEntry(day).st !== 'ditolak');
    const sysT = sysAll().filter(x => x.day === day).sort((a, b) => a.start - b.start);
    const sos = window.LO_SOS && LO_SOS.dayCounts ? LO_SOS.dayCounts(day) : null;
    const rest = window.LO_REST && LO_REST.dayCounts ? LO_REST.dayCounts(day) : null;
    const g = gapInfo(day, t), logs = (appState.logs || []).filter(l => l.date === day), focusMin = logs.reduce((s, l) => s + (+l.durationMin || 0), 0);
    const cks = (appState.checkins || []).filter(x => x.date === day).length;
    const ws = windows(day), missing = ws.filter(w => !revIn(day, w).length && t >= w.a), w3 = ws[2];
    const st = { hx: { ok: null, why: '' }, waste: { ok: null, why: '' }, sys: { ok: null } }, media = [];
    const yn = (key, yes, no) => '<div class="seg lok-yn" data-yn="' + key + '"><button type="button" data-y="1" class="' + (st[key].ok === true ? 'on' : '') + '">' + yes + '</button><button type="button" data-y="0" class="' + (st[key].ok === false ? 'on' : '') + '">' + no + '</button></div>';
    let q = 0;
    const render = () => {
      q = 0;
      const hab = allHabits().filter(({ h }) => (+h.fine || 0) > 0 && !(h.log && h.log[day]));
      const bm = window.LO_RUTIN && LO_RUTIN.missed ? LO_RUTIN.missed(day) : [];
      const mm = modal('lokAudit', head('🌙 Pemeriksaan Tutup Hari', 'lokAudit') +
        '<p class="sheet-sub">' + esc(longDate(day)) + '. Jawab jujur; jawaban "tidak" dicatat sebagai pelanggaran yang diakui sendiri, tanpa banding.</p>' +
        (t < w3.a ? '<div class="lok-warnbox">Jendela Revival Log ③ baru buka ' + fmt(w3.a) + '. Menutup hari sekarang berarti Revival Log ③ terlewat.</div>' : '') +
        (missing.length ? '<div class="lok-warnbox">Revival Log ' + missing.map(w => NUM[w.n - 1]).join(', ') + ' belum diisi. <button type="button" class="btn btn-xs" data-go="rev">Isi sekarang</button></div>' : '') +
        (hab.length ? '<div class="lok-q"><b>Kebiasaan belum dicentang</b><p class="muted">' + (hasMoney() ? 'Yang tetap kosong langsung memotong deposit di ' + esc(wName()) + '.' : 'Yang tetap kosong masuk tagihan denda ke ' + esc(pName()) + '.') + '</p>' + hab.map(({ a, h }) => '<div class="lok-habq"><span>' + esc(h.name) + ' · ' + rp(h.fine) + '</span><button type="button" class="btn btn-xs" data-tick="' + esc(a.id) + '|' + esc(h.id) + '">✓ Sudah</button></div>').join('') + '</div>' : '') +
        (bm.length ? '<div class="lok-q"><b>Bare Minimum belum lengkap</b><p class="muted">' + (hasMoney() ? 'Yang tetap kosong saat hari ditutup memotong deposit di ' + esc(wName()) + '.' : 'Yang tetap kosong masuk tagihan denda ke ' + esc(pName()) + '.') + '</p>' +
          bm.map(x => '<div class="lok-habq"><span>' + esc(x.name) + (x.why !== 'kosong' ? ' (' + esc(x.why) + ')' : '') + ' · ' + rp(x.amt) + '</span></div>').join('') + '<button type="button" class="btn btn-xs" data-go="rutin">🌱 Lengkapi di Rutin</button></div>' : '') +
        (hx.length ? '<div class="lok-q"><b>' + (++q) + '. Tadi benar-benar hectic? Jelaskan kenapa.</b><ul class="lok-ul">' + hx.map(h => '<li>' + fmt(h.at) + ': ' + esc(h.why) + (h.media && h.media.length && window.AHM ? AHM.strip(h.media) : '') + '</li>').join('') + '</ul>' + yn('hx', 'Ya, benar hectic', 'Tidak') +
          '<textarea class="lok-in ag" rows="2" data-w="hx" placeholder="Kenapa hectic?">' + esc(st.hx.why) + '</textarea></div>' : '') +
        (rec ? '<div class="lok-q"><b>Hari Pemulihan</b><p class="muted">Pertanyaan jam wajib aksi dilewati hari ini.</p></div>'
          : '<div class="lok-q"><b>' + (++q) + '. ' + dot(c.work.from) + '–' + dot(c.work.to) + ' benar-benar tidak macet dan tidak wasted? Kenapa, apa buktinya?</b>' +
            '<div class="lok-ev"><b>Bukti otomatis</b><ul><li>' + logs.length + ' sesi/laporan, ' + durTxt(focusMin) + ' fokus</li><li>' + cks + '× lapor posisi</li><li>Jeda terpanjang ' + durTxt(g ? g.longest / 60000 : 0) + '</li>' +
            (sos && sos.total ? '<li>Tombol SOS: ' + esc(sos.text) + '</li>' : '') + (rest && rest.total ? '<li>Rest: ' + esc(rest.text) + '</li>' : '') + '</ul></div>' +
            (sos && sos.wastedWork ? '<div class="lok-warnbox">Kamu mencatat Wasted ' + sos.wastedWork + '× di jam ' + dot(c.work.from) + '–' + dot(c.work.to) + ' hari ini' + (sos.wastedWorkMin ? ' (±' + durTxt(sos.wastedWorkMin) + ')' : '') + '. Jawab jujur.</div>' : '') +
            yn('waste', 'Ya, tidak macet', 'Tidak, ada yang terbuang') + '<textarea class="lok-in ag" rows="2" data-w="waste" placeholder="Kenapa? Apa buktinya?">' + esc(st.waste.why) + '</textarea>' + mediaBar(media, '') + '</div>') +
        '<div class="lok-q"><b>' + (++q) + '. Ada bahas sistem (bukan framework kerjaan/project) di jam ' + dot(c.work.from) + '–' + dot(c.work.to) + ' di luar Sesi Sistem?</b>' +
          (sysT.length ? '<p class="muted">Sesi Sistem hari ini: ' + sysT.map(x => esc(sysTxt(x))).join('; ') + '.</p>' : '<p class="muted">Hari ini tidak ada Sesi Sistem.</p>') + yn('sys', 'Tidak ada', 'Ya, ada') + '</div>' +
        '<button type="button" class="btn btn-primary btn-block" data-go="done">Simpan & lanjut tutup hari</button>');
      mm.querySelectorAll('[data-yn]').forEach(sg => sg.querySelectorAll('[data-y]').forEach(b => b.addEventListener('click', () => { st[sg.dataset.yn].ok = b.dataset.y === '1'; render(); })));
      mm.querySelectorAll('[data-w]').forEach(x => x.addEventListener('input', () => { st[x.dataset.w].why = x.value; }));
      mm.querySelectorAll('[data-tick]').forEach(b => b.addEventListener('click', () => {
        const [aid, hid] = b.dataset.tick.split('|'), a = (appState.areas || []).find(x => x.id === aid), h = a && (a.habits || []).find(x => x.id === hid);
        if (h) { h.log = h.log || {}; h.log[day] = true; save(); render(); }
      }));
      wireMedia(mm, media, render);
      const rv = mm.querySelector('[data-go="rev"]'); if (rv) rv.addEventListener('click', () => { closeM('lokAudit'); openRevival(); });
      const ru = mm.querySelector('[data-go="rutin"]'); if (ru) ru.addEventListener('click', () => { closeM('lokAudit'); try { closeModal('thModal'); } catch (x) { } try { LO_RUTIN.open(); } catch (x) { } });
      mm.querySelector('[data-go="done"]').addEventListener('click', () => {
        if (hx.length && (st.hx.ok === null || !st.hx.why.trim())) { toast('⚠️ Jawab pertanyaan hectic dan jelaskan kenapa.'); return; }
        if (!rec && (st.waste.ok === null || !st.waste.why.trim())) { toast('⚠️ Jawab pertanyaan jam wajib aksi dan tulis buktinya.'); return; }
        if (st.sys.ok === null) { toast('⚠️ Jawab pertanyaan Sesi Sistem.'); return; }
        k.audit[day] = { done: true, at: now(), hx: hx.length ? clone(st.hx) : null, waste: rec ? null : Object.assign(clone(st.waste), { media: media.slice() }), sys: clone(st.sys) };
        const self = (key, rule, why) => { const v = addVio(key, rule, now(), 'Diakui saat Tutup Hari' + (why ? ': ' + why : '.')); if (v) { v.seen = now(); forfeit(v, 'diakui'); } };
        if (hx.length && st.hx.ok === false) self('hectic|' + day, 'hectic', st.hx.why.trim());
        if (!rec && st.waste.ok === false) self('waste|' + day, 'waste', st.waste.why.trim());
        if (st.sys.ok === false) self('sys|' + day, 'sys', '');
        save(); closeM('lokAudit');
        passTh = true; try { const b = $('thGo'); if (b) b.click(); } finally { passTh = false; }
        setTimeout(() => afterClose(day), 350);
      });
    };
    render();
  }
  function afterClose(day) {
    if (!closed(day)) return;
    const n = fineDay(day);
    planSoon(); paint();
    if (n) toast(hasMoney() ? '🪙 ' + n + ' kebiasaan/item wajib terlewat: deposit berkurang ' + rp(fineSum(day)) + '.' : '🪙 ' + n + ' kebiasaan/item wajib terlewat masuk tagihan denda.');
    try { if (window.LO_RUTIN && LO_RUTIN.finalizeMM) LO_RUTIN.finalizeMM(day); } catch (e) { }
    setTimeout(() => openSummary(day), 500);
  }

  /* ---------------------------------------------------------------- ringkasan harian */
  function dayStats(day) {
    const k = K(), t = now(), g = gapInfo(day, t), logs = (appState.logs || []).filter(l => l.date === day);
    const ws = windows(day), hab = allHabits(), done = hab.filter(({ h }) => h.log && h.log[day]).length;
    return {
      open: opened(day), close: closed(day), focus: logs.length, focusMin: logs.reduce((s, l) => s + (+l.durationMin || 0), 0),
      pos: (appState.checkins || []).filter(c => c.date === day).length, longest: g ? g.longest / 60000 : 0,
      hx: k.hx.filter(h => h.day === day).length, rev: ws.filter(w => revIn(day, w).length).length,
      hab: done + '/' + hab.length, fines: fineSum(day),
      vio: k.vio.filter(v => v.day === day && v.st !== 'gabung'), rec: recEntry(day),
      sys: sysAll().filter(x => x.day === day).sort((a, b) => a.start - b.start), sos: window.LO_SOS && LO_SOS.dayCounts ? LO_SOS.dayCounts(day) : null,
      rest: window.LO_REST && LO_REST.dayCounts ? LO_REST.dayCounts(day) : null,
      bm: window.LO_RUTIN && LO_RUTIN.dayText ? LO_RUTIN.dayText(day) : null,
      dasar: window.LO_DASAR && LO_DASAR.dayText ? LO_DASAR.dayText(day) : ''
    };
  }
  const vioLine = v => fmt(v.at) + ' ' + (RULE[v.rule] || v.rule) + ' (' + (STC[v.st] || [v.st])[0] + ')';
  function sumText(day) {
    const k = K(), s = dayStats(day), c = rules();
    const bad = s.vio.filter(v => v.st !== 'dimaafkan').length;
    const L = [
      waLine('Status', bad ? bad + ' PELANGGARAN' : 'AMAN'),
      waLine('Buka / Tutup', (s.open ? fmt(s.open) : '-') + ' / ' + (s.close ? fmt(s.close) : '-')),
      waLine('Sesi fokus', s.focus + ' sesi, ' + durTxt(s.focusMin)), waLine('Lapor posisi', s.pos + '×'),
      waLine('Jeda terpanjang', durTxt(s.longest)), waLine('Hectic', s.hx + ' dari ' + c.hectic.perDay),
      waLine('Revival Log', s.rev + ' dari 3'),
      waLine('Kebiasaan', s.hab + (s.fines ? ', denda ' + rp(s.fines) + (hasMoney() ? ' (dipotong dari deposit)' : '') : ''))
    ];
    if (s.dasar) L.push(waLine('Mode Dasar', s.dasar));
    if (s.sys.length) L.push(waLine('Sesi Sistem', s.sys.map(sysTxt).join('\n') + '\nSisa jatah pekan ini ' + sysLeft(day) + ' dari ' + sysPer()));
    if (s.sos && s.sos.total) L.push(waLine('Tombol SOS', s.sos.text));
    if (s.rest && s.rest.total) L.push(waLine('Rest', s.rest.text));
    if (s.bm && s.bm.on && s.bm.bm) L.push(waLine('Bare Minimum', s.bm.bm));
    if (s.bm && s.bm.zone) L.push(waLine('Zona Rumah', s.bm.zone));
    if (s.rec) L.push(waLine('Hari Pemulihan', 'hari ke-' + (s.rec.no || 1) + ', ' + s.rec.st));
    if (s.vio.length) L.push(waLine('Pelanggaran', s.vio.map(vioLine).join('\n')));
    if (hasMoney()) L.push(waLine('Sisa deposit', rp(balance())));
    if (finesDue() || !hasMoney()) L.push(waLine(hasMoney() ? 'Denda lama belum lunas' : 'Denda belum lunas', rp(finesDue())));
    return '*' + (k.title || 'Kontrak') + ' · ' + longDate(day) + '*\n' + L.join('\n');
  }
  function roundRect(x, a, b, w, h, r) { x.beginPath(); x.moveTo(a + r, b); x.arcTo(a + w, b, a + w, b + h, r); x.arcTo(a + w, b + h, a, b + h, r); x.arcTo(a, b + h, a, b, r); x.arcTo(a, b, a + w, b, r); x.closePath(); }
  async function cardImage(day) {
    try {
      const k = K(), s = dayStats(day), c = rules(), cs = getComputedStyle(document.documentElement);
      const col = (n, f) => (cs.getPropertyValue(n) || '').trim() || f;
      const nRows = 7 + (s.sys.length ? 1 : 0) + (s.sos && s.sos.total ? 1 : 0) + (s.rest && s.rest.total ? 1 : 0) + (s.bm && s.bm.on && s.bm.bm ? 1 : 0) + (s.bm && s.bm.zone ? 1 : 0) + (hasMoney() ? 1 : 0) + (finesDue() || !hasMoney() ? 1 : 0), nV = Math.min(3, s.vio.length) + (s.vio.length > 3 ? 1 : 0);
      const W = 1080, H = Math.max(1080, 420 + nRows * 84 + (s.vio.length ? 60 + nV * 42 : 0) + 110), cv = document.createElement('canvas'); cv.width = W; cv.height = H;
      const x = cv.getContext('2d');
      const serif = "600 66px 'Fraunces', Georgia, serif", sans = (w, z) => w + ' ' + z + "px 'Plus Jakarta Sans', system-ui, sans-serif";
      try { await document.fonts.load(serif); await document.fonts.load(sans(800, 32)); await document.fonts.load(sans(600, 32)); } catch (e) { }
      x.fillStyle = col('--bg-base', '#f6f1ea'); x.fillRect(0, 0, W, H);
      x.fillStyle = col('--lo-accent', '#b5532e'); x.fillRect(0, 0, W, 14);
      x.font = sans(800, 26); x.fillText('LIFE OS · PENJAGA KOMITMEN', 72, 104);
      x.fillStyle = col('--text-main', '#2a211c'); x.font = serif; x.fillText(String(k.title || 'Kontrak').slice(0, 24), 72, 190);
      x.fillStyle = col('--text-muted', '#6b5e55'); x.font = sans(500, 34); x.fillText(longDate(day), 72, 246);
      const bad = s.vio.filter(v => v.st !== 'dimaafkan').length, label = bad ? bad + ' PELANGGARAN' : 'AMAN';
      x.font = sans(800, 30); const lw = x.measureText(label).width + 64;
      x.fillStyle = bad ? '#b4534a' : '#4f7d5e'; roundRect(x, 72, 284, lw, 64, 32); x.fill();
      x.fillStyle = '#fff'; x.fillText(label, 104, 327);
      const rows = [['Buka / Tutup Hari', (s.open ? fmt(s.open) : '–') + ' / ' + (s.close ? fmt(s.close) : '–')], ['Sesi fokus', s.focus + ' sesi · ' + durTxt(s.focusMin)],
        ['Lapor posisi', s.pos + '×'], ['Jeda terpanjang', durTxt(s.longest)], ['Hectic', s.hx + ' dari ' + c.hectic.perDay], ['Revival Log', s.rev + ' dari 3'],
        ['Kebiasaan', s.hab + (s.fines ? ' · −' + rp(s.fines) : '')]];
      if (s.sys.length) rows.push(['Sesi Sistem', s.sys.length + '× · sisa ' + sysLeft(day) + '/' + sysPer() + ' pekan ini']);
      if (s.sos && s.sos.total) rows.push(['Tombol SOS', s.sos.short]);
      if (s.rest && s.rest.total) rows.push(['Rest', s.rest.short]);
      if (s.bm && s.bm.on && s.bm.bm) rows.push(['Bare Minimum', s.bm.bm.split(' · ')[0]]);
      if (s.bm && s.bm.zone) rows.push(['Zona Rumah', s.bm.zone]);
      if (hasMoney()) rows.push(['Sisa deposit', rp(balance())]);
      if (finesDue() || !hasMoney()) rows.push([hasMoney() ? 'Denda lama' : 'Denda belum lunas', rp(finesDue())]);
      let y = 420;
      rows.forEach((r, i) => {
        x.fillStyle = i % 2 ? col('--bg-card', '#fffdf9') : col('--bg-card-2', '#f3ece2'); roundRect(x, 56, y - 52, W - 112, 76, 18); x.fill();
        x.fillStyle = col('--text-muted', '#6b5e55'); x.font = sans(600, 31); x.fillText(r[0], 88, y);
        x.fillStyle = col('--text-main', '#2a211c'); x.font = sans(800, 33); const tw = x.measureText(r[1]).width; x.fillText(r[1], W - 88 - tw, y);
        y += 84;
      });
      if (s.vio.length) {
        x.fillStyle = col('--text-main', '#2a211c'); x.font = sans(800, 30); x.fillText('Pelanggaran', 72, y + 8); y += 54;
        x.font = sans(500, 27); x.fillStyle = col('--text-muted', '#6b5e55');
        s.vio.slice(0, 3).forEach(v => { x.fillText(vioLine(v).slice(0, 60), 72, y); y += 42; });
        if (s.vio.length > 3) x.fillText('dan ' + (s.vio.length - 3) + ' lagi', 72, y);
      }
      x.fillStyle = col('--text-dim', '#8a7d72'); x.font = sans(600, 24); x.fillText('Dicatat otomatis oleh LIFE OS : ANTI MACET', 72, H - 52);
      return await new Promise(r => cv.toBlob(b => r(b), 'image/png'));
    } catch (e) { return null; }
  }
  function openSummary(day) {
    const mm = modal('lokSum', head('📤 Ringkasan ' + (day === today() ? 'hari ini' : longDate(day)), 'lokSum') +
      '<p class="sheet-sub">Laporan harian untuk saksi dan partner. Gambar ringkasan ikut terkirim.</p><pre class="lok-pre">' + esc(sumText(day)) + '</pre>' +
      '<div class="lok-row2"><button type="button" class="btn" data-go="witness">Kirim ke ' + esc(wName()) + '</button><button type="button" class="btn btn-primary" data-go="partner">Kirim ke ' + esc(pName()) + '</button></div>');
    mm.querySelectorAll('[data-go]').forEach(b => b.addEventListener('click', async () => { const img = await cardImage(day); share(sumText(day), b.dataset.go, img); }));
  }

  /* ---------------------------------------------------------------- lembar kontrak */
  let tab = 'hari', tplPick = 'umum';
  function openSheet(t) { if (t) tab = t; renderSheet(true); }
  function renderSheet(force) {
    if (!force && !isOpen('lokSheet')) return;
    const k = K();
    const tabs = k.on ? [['hari', 'Hari ini'], ['vio', 'Pelanggaran'], ['uang', 'Uang'], ['hab', 'Kebiasaan'], ['aturan', 'Aturan']] : [['aturan', 'Buat kontrak']];
    if (!k.on) tab = 'aturan';
    const body = { hari: secHari, vio: secVio, uang: secUang, hab: secHab, aturan: secAturan }[tab]();
    const mm = modal('lokSheet', head('🛡️ ' + esc(k.on ? k.title : 'Kontrak Komitmen'), 'lokSheet') +
      '<div class="lok-tabs">' + tabs.map(x => '<button type="button" class="lok-tab' + (x[0] === tab ? ' on' : '') + '" data-tab="' + x[0] + '">' + x[1] + '</button>').join('') + '</div>' + body.html);
    mm.querySelectorAll('[data-tab]').forEach(b => b.addEventListener('click', () => { tab = b.dataset.tab; renderSheet(true); }));
    if (body.wire) body.wire(mm);
  }
  function secHari() {
    const d = today(), s = dayStats(d), c = rules(), ws = windows(d), t = now(), k = K();
    const rec = recEntry(d);
    const stat = x => '<div class="lok-stat"><small>' + x[0] + '</small><b>' + x[1] + '</b><span>' + x[2] + '</span></div>';
    return {
      html: '<div class="lok-sec"><div class="lok-grid">' +
        [['Buka Hari', s.open ? fmt(s.open) : 'belum', 'batas ' + dot(c.openBy)], ['Tutup Hari', s.close ? fmt(s.close) : 'belum', 'batas ' + dot(c.closeBy)], ['Fokus', s.focus, durTxt(s.focusMin)],
          ['Lapor posisi', s.pos, 'kali'], ['Jeda terpanjang', Math.round(s.longest), 'menit'], ['Hectic', s.hx + '/' + c.hectic.perDay, 'hari ini']].map(stat).join('') + '</div>' +
        '<div class="lok-h3">Revival Log · tiga jendela</div><ul class="lok-ul">' + ws.map(w => { const r = revIn(d, w)[0]; return '<li>' + NUM[w.n - 1] + ' ' + w.name + ' ' + fmt(w.a) + '–' + fmt(w.b) + ': <b>' + (r ? '✓ ' + fmt(r.at) : t > w.b ? 'terlewat' : t >= w.a ? 'terbuka sekarang' : 'belum buka') + '</b></li>'; }).join('') + '</ul>' +
        (k.rlog.filter(r => r.day === d).length ? '<details class="more"><summary>Revival Log hari ini</summary>' + k.rlog.filter(r => r.day === d).map(r => '<pre class="lok-pre">' + esc(revText(r)) + '</pre>' + (r.media && r.media.length && window.AHM ? AHM.strip(r.media) : '')).join('') + '</details>' : '') +
        '<div class="lok-h3">Hari Pemulihan</div>' + (rec ? '<p class="lok-p">Hari ke-' + (rec.no || 1) + ' · <b>' + esc(rec.st) + '</b>' + (rec.end ? ' · selesai ' + fmt(rec.end) : '') + '</p>' + (rec.st === 'menunggu' ? '<div class="lok-row2"><button type="button" class="btn btn-sm" data-rc="0">' + esc(wName()) + ' menolak</button><button type="button" class="btn btn-sm btn-primary" data-rc="1">' + esc(wName()) + ' menyetujui</button></div>' : '') : '<button type="button" class="btn btn-block" data-go="rec">🤒 Ajukan Hari Pemulihan</button>') +
        '<button type="button" class="btn btn-primary btn-block lok-gap-top" data-go="sum">📤 Ringkasan hari ini</button></div>',
      wire: mm => {
        const g = mm.querySelector('[data-go="rec"]'); if (g) g.addEventListener('click', () => { closeM('lokSheet'); openRecovery(false); });
        mm.querySelector('[data-go="sum"]').addEventListener('click', () => { closeM('lokSheet'); openSummary(d); });
        mm.querySelectorAll('[data-rc]').forEach(b => b.addEventListener('click', () => decideRecovery(d, b.dataset.rc === '1')));
      }
    };
  }
  function secVio() {
    const k = K(), list = k.vio.slice().sort((a, b) => b.at - a.at).slice(0, 80);
    const row = v => '<div class="lok-vrow"><div class="lok-vrow-h"><b>' + esc(RULE[v.rule] || v.rule) + '</b><span class="lok-pill ' + (STC[v.st] || ['', ''])[1] + '">' + (STC[v.st] || [v.st])[0] + '</span></div>' +
      '<small>' + esc(longDate(v.day)) + ' · ' + fmt(v.at) + '</small><p>' + esc(v.text) + '</p>' + (v.why ? '<p class="muted">Alasan: ' + esc(v.why) + '</p>' : '') + (v.media && v.media.length && window.AHM ? AHM.strip(v.media) : '') +
      (v.st === 'banding' ? '<div class="lok-row2"><button type="button" class="btn btn-sm" data-ap="' + v.id + '" data-ok="0">' + esc(wName()) + ' menolak</button><button type="button" class="btn btn-sm btn-primary" data-ap="' + v.id + '" data-ok="1">' + esc(wName()) + ' memaafkan</button></div>' : '') +
      (v.st === 'open' ? '<button type="button" class="btn btn-sm btn-primary" data-op="1">Pilih sekarang</button>' : '') + '</div>';
    return {
      html: '<div class="lok-sec"><p class="sheet-sub">Catatan pelanggaran tidak bisa dihapus. Banding yang dimaafkan tetap tercatat.</p>' + (list.length ? list.map(row).join('') : '<p class="muted">Belum ada pelanggaran. Pertahankan.</p>') + '</div>',
      wire: mm => {
        mm.querySelectorAll('[data-ap]').forEach(b => b.addEventListener('click', async () => {
          const ok = b.dataset.ok === '1';
          if (await ask(ok ? wName() + ' memaafkan?' : wName() + ' menolak?', ok ? 'Pelanggaran ditandai dimaafkan, catatannya tetap ada.' : hasMoney() ? rp(rules().money.per) + ' hangus.' : 'Pelanggaran dicatat.', 'Ya, catat', 'Batal')) decideAppeal(b.dataset.ap, ok);
          else renderSheet(true);
        }));
        mm.querySelectorAll('[data-op]').forEach(o => o.addEventListener('click', () => { closeM('lokSheet'); openViolation(true); }));
      }
    };
  }
  function secUang() {
    const k = K(), media = [], unpaid = k.fines.filter(f => !f.paid), c = rules(), w0 = midnight(weekOf(today()));
    const wk = type => k.led.filter(l => l.type === type && l.at >= w0).reduce((x, l) => x - l.amt, 0);
    const html = () => '<div class="lok-sec">' +
      (hasMoney() || k.led.length ? '<div class="lok-big"><small>Sisa deposit di ' + esc(wName()) + '</small><b class="' + (balance() <= 0 ? 'bad' : '') + '">' + rp(balance()) + '</b><span>' + (hasMoney() ? rp(c.money.per) + ' hangus per pelanggaran · denda kebiasaan juga dipotong dari sini' : 'Tanpa taruhan') + '</span></div>' +
        (hasMoney() ? '<p class="lok-note">Pekan ini: −' + rp(wk('hangus')) + ' pelanggaran · −' + rp(wk('denda')) + ' kebiasaan.</p>' : '') +
        '<details class="more"><summary>Riwayat deposit</summary><ul class="lok-ul">' + k.led.slice().reverse().slice(0, 80).map(l => '<li>' + esc(longDate(ymd(new Date(l.at)))) + ' ' + fmt(l.at) + ': <b>' + (l.amt > 0 ? '+' : '') + rp(l.amt) + '</b> · ' + esc(l.note || l.type) + '</li>').join('') + '</ul></details>' +
        '<div class="lok-h3">Isi ulang deposit</div>' + (balance() < 0 ? '<p class="lok-note">Isi ulang harus menutup minus ' + rp(-balance()) + ' dulu.</p>' : '') +
        '<input type="number" inputmode="numeric" class="lok-in" id="lokTop" placeholder="Jumlah (Rp)" value="' + Math.max(0, c.money.deposit - balance()) + '">' : '') +
      mediaBar(media, 'photo') + '<p class="lok-note">Foto bukti transfer dipakai untuk isi ulang' + (unpaid.length ? ' atau pelunasan denda' : '') + '.</p>' +
      (hasMoney() || k.led.length ? '<button type="button" class="btn btn-block" data-go="top">Catat isi ulang</button>' : '') +
      (unpaid.length
        ? '<div class="lok-h3">' + (hasMoney() ? 'Denda kebiasaan lama belum lunas: ' : 'Denda kebiasaan belum lunas: ') + rp(finesDue()) + '</div>' +
          (hasMoney() ? '<p class="lok-note">Denda kebiasaan sekarang langsung memotong deposit. Tagihan lama ini bisa ikut dipotong dari deposit, atau ditandai lunas ke ' + esc(pName()) + ' dengan foto bukti.</p>' : '') +
          '<ul class="lok-ul">' + unpaid.map(f => '<li>' + esc(longDate(f.day)) + ': ' + esc(f.name) + ' · ' + rp(f.amt) + '</li>').join('') + '</ul>' +
          (hasMoney() ? '<div class="lok-row2"><button type="button" class="btn" data-go="todep">Potong dari deposit</button><button type="button" class="btn btn-primary" data-go="paid">Tandai lunas ke ' + esc(pName()) + '</button></div>'
            : '<button type="button" class="btn btn-primary btn-block" data-go="paid">Tandai lunas ke ' + esc(pName()) + '</button>')
        : hasMoney() ? '' : '<div class="lok-h3">Denda kebiasaan belum lunas: ' + rp(0) + '</div><p class="muted">Tidak ada denda tertunda.</p>') + '</div>';
    return {
      html: html(),
      wire: function w(mm) {
        wireMedia(mm, media, () => { const box = mm.querySelector('.lok-media'); if (box) box.outerHTML = mediaBar(media, 'photo'); try { AHM.paint(); } catch (e) { } w(mm); });
        const tb = mm.querySelector('[data-go="top"]'); if (tb) tb.onclick = () => {
          const v = Math.round(+$('lokTop').value || 0);
          if (v <= 0) { toast('⚠️ Isi jumlahnya.'); return; }
          if (balance() < 0 && v < -balance()) { toast('⚠️ Minimal ' + rp(-balance()) + ' untuk menutup minus.'); return; }
          if (!media.length) { toast('⚠️ Lampirkan foto bukti transfer.'); return; }
          k.led.push({ id: uid('led'), at: now(), type: 'isi', amt: v, note: 'Isi ulang', media: media.splice(0) });
          save(); paint(); renderSheet(true); toast('💰 Deposit bertambah ' + rp(v) + '.');
        };
        const p = mm.querySelector('[data-go="paid"]'); if (p) p.onclick = () => {
          if (!media.length) { toast('⚠️ Lampirkan foto bukti transfer.'); return; }
          const proof = media.splice(0); unpaid.forEach(f => { f.paid = true; f.paidAt = now(); f.media = proof; });
          save(); paint(); renderSheet(true); toast('✅ Denda ditandai lunas.');
        };
        const td = mm.querySelector('[data-go="todep"]'); if (td) td.onclick = async () => {
          const sum = unpaid.reduce((x, f) => x + f.amt, 0);
          if (!(await ask('Potong ' + rp(sum) + ' dari deposit?', unpaid.length + ' denda kebiasaan lama dianggap lunas lewat deposit di ' + esc(wName()) + '.', 'Potong', 'Batal'))) { renderSheet(true); return; }
          unpaid.forEach(f => { f.paid = true; f.paidAt = now(); f.toDep = true; k.led.push({ id: uid('led'), at: now(), type: 'denda', amt: -f.amt, day: f.day, hid: f.hid, note: 'Denda lama: ' + f.name + ' (' + shortD(f.day) + ')' }); });
          save(); paint(); renderSheet(true); toast('🪙 Deposit dipotong ' + rp(sum) + '.');
        };
      }
    };
  }
  function secHab() {
    const hab = allHabits(), d = today(), td = new Date(d + 'T12:00:00'), back = (td.getDay() + 6) % 7; // Senin = baris pertama
    const WEEKS = 20, start = addDays(d, -(back + 7 * (WEEKS - 1))), days = []; for (let i = 0; i < WEEKS * 7; i++) days.push(addDays(start, i));
    const streak = h => { let n = 0; for (let i = (h.log && h.log[d]) ? 0 : 1; i < 400; i++) { if (h.log && h.log[addDays(d, -i)]) n++; else break; } return n; };
    const grid = h => '<div class="lok-hgrid">' + days.map(x => '<i class="' + (x > d ? 'fu' : h.log && h.log[x] ? 'on' : '') + (x === d ? ' td' : '') + '"></i>').join('') + '</div>';
    return {
      html: '<div class="lok-sec"><p class="sheet-sub">Centang setiap hari. ' + (hasMoney() ? 'Yang belum dicentang saat Tutup Hari langsung memotong deposit di ' + esc(wName()) + ' sebesar dendanya.' : 'Yang belum dicentang saat Tutup Hari masuk tagihan denda ke ' + esc(pName()) + '.') + '</p>' +
        (hab.length ? hab.map(({ a, h }) => '<div class="lok-hab"><div class="lok-hab-t"><b>' + esc(h.name) + '</b><small>' + esc(a.name) + ' · 🔥 ' + streak(h) + ' hari</small></div>' + grid(h) +
          '<div class="lok-row2"><button type="button" class="btn btn-sm' + (h.log && h.log[d] ? ' btn-primary' : '') + '" data-tick="' + esc(a.id) + '|' + esc(h.id) + '">' + (h.log && h.log[d] ? '✓ Hari ini' : 'Centang hari ini') + '</button>' +
          '<label class="lok-fine"><span>Denda Rp</span><input type="number" inputmode="numeric" class="lok-in" data-fine="' + esc(a.id) + '|' + esc(h.id) + '" value="' + (+h.fine || 0) + '"></label></div></div>').join('') : '<p class="muted">Belum ada kebiasaan.</p>') +
        '<div class="lok-h3">Tambah kebiasaan</div><input type="text" class="lok-in" id="lokHabN" placeholder="Contoh: Tilawah 1 halaman"><div class="lok-row2"><select class="lok-in" id="lokHabA">' + (appState.areas || []).map(a => '<option value="' + esc(a.id) + '">' + esc((a.icon ? a.icon + ' ' : '') + a.name) + '</option>').join('') + '</select><input type="number" inputmode="numeric" class="lok-in" id="lokHabF" placeholder="Denda Rp" value="2000"></div>' +
        '<button type="button" class="btn btn-block" data-go="add">+ Tambah kebiasaan</button></div>',
      wire: mm => {
        mm.querySelectorAll('[data-tick]').forEach(b => b.addEventListener('click', () => {
          const [aid, hid] = b.dataset.tick.split('|'), a = (appState.areas || []).find(x => x.id === aid), h = a && (a.habits || []).find(x => x.id === hid);
          if (!h) return; h.log = h.log || {}; if (h.log[d]) delete h.log[d]; else h.log[d] = true; save(); renderSheet(true);
        }));
        mm.querySelectorAll('[data-fine]').forEach(inp => inp.addEventListener('change', () => {
          const [aid, hid] = inp.dataset.fine.split('|'), a = (appState.areas || []).find(x => x.id === aid), h = a && (a.habits || []).find(x => x.id === hid);
          if (!h) return;
          const v = Math.max(0, Math.round(+inp.value || 0));
          if (active() && v < (+h.fine || 0)) { h.fineNext = { v, from: addDays(d, 1) }; toast('Denda lebih kecil berlaku besok.'); }
          else { h.fine = v; delete h.fineNext; toast('Denda ' + h.name + ': ' + rp(v)); }
          save();
        }));
        mm.querySelector('[data-go="add"]').addEventListener('click', () => {
          const n = $('lokHabN').value.trim(), a = (appState.areas || []).find(x => x.id === $('lokHabA').value);
          if (!n || !a) { toast('⚠️ Tulis nama kebiasaan (butuh minimal satu area).'); return; }
          a.habits = a.habits || []; a.habits.push({ id: 'hb_' + now().toString(36), name: n, min: '', log: {}, focus: false, fine: Math.max(0, Math.round(+$('lokHabF').value || 0)), created: now() });
          save(); renderSheet(true); toast('🔁 Kebiasaan ditambahkan.');
          try { if (window.AR && AR.render) AR.render(); } catch (e) { }
        });
      }
    };
  }
  function applyFineNext() {
    const d = today(); let ch = false;
    allHabits().forEach(({ h }) => { if (h.fineNext && h.fineNext.from <= d) { h.fine = h.fineNext.v; delete h.fineNext; ch = true; } });
    if (ch) save();
  }

  /* ---------------------------------------------------------------- aturan & penyiapan */
  let appList = null;
  async function loadApps() {
    if (appList) return appList;
    const W = plug('AhWidget');
    try { const r = await W.listApps(); appList = ((r && r.apps) || []).filter(a => !a.self).sort((x, y) => String(x.label).localeCompare(String(y.label), 'id')); } catch (e) { appList = []; }
    const seen = {}; appList = appList.filter(a => (seen[a.pkg] ? false : (seen[a.pkg] = true)));
    return appList;
  }
  const suggested = a => !ALLOW.test(a.pkg) && !CHAT.test(a.pkg) && (SOCIAL.test(a.pkg) || a.cat === 0 || a.cat === 4 || a.cat === 2 || !!a.game);
  function secAturan() {
    const k = K(), locked = k.on && sysLocked();
    const cur = k.on ? clone(rules()) : tplCfg(tplPick);
    const tpl = TPL.find(x => x[0] === tplPick) || TPL[0];
    const title = k.on ? k.title : tpl[2], since = k.since && !k.on ? k.since : today();
    const dis = locked ? ' disabled' : '';
    const field = s => { const v = getp(cur, s[0]); return '<label class="lok-lbl">' + esc(s[1]) + '</label><input class="lok-in" data-p="' + s[0] + '" type="' + (s[2] === 'time' ? 'time' : 'number') + '" inputmode="numeric" value="' + esc(v) + '"' + dis + '>'; };
    const html = '<div class="lok-sec">' +
      (locked ? '<div class="lok-warnbox">' + esc(sysMsg()) + ' Aturan hanya bisa dilihat. <button type="button" class="btn btn-xs" data-go="sys">🔧 Sesi Sistem</button></div>' : '') +
      (k.next ? '<div class="lok-warnbox">' + (k.next.off ? 'Kontrak berakhir' : 'Perubahan yang melonggarkan berlaku') + ' mulai ' + esc(longDate(k.next.from)) + '.</div>' : '') +
      (k.on ? '' : '<p class="sheet-sub">Pilih templat, sesuaikan, lalu aktifkan. Setelah aktif, mengetatkan aturan langsung berlaku; melonggarkan baru berlaku besok. Catatan pelanggaran tidak bisa dihapus.</p>' +
        '<div class="lok-tpl">' + TPL.map(x => '<button type="button" class="lok-tplb' + (x[0] === tplPick ? ' on' : '') + '" data-tpl="' + x[0] + '"><b>' + esc(x[1]) + '</b><small>' + esc(x[3]) + '</small></button>').join('') + '</div>') +
      '<label class="lok-lbl">Nama kontrak</label><input type="text" class="lok-in" id="lokTitle" value="' + esc(title) + '"' + dis + '>' +
      (k.on ? '' : '<label class="lok-lbl">Mulai berlaku</label><input class="lok-in" id="lokSince" type="date" value="' + esc(since) + '">') +
      '<div class="lok-h3">Saksi & partner</div><p class="lok-note">Saksi memegang deposit (pelanggaran dan denda kebiasaan dipotong dari sini) dan memutuskan banding. Partner menerima Revival Log dan ringkasan. Tanpa deposit, denda kebiasaan jadi tagihan ke partner. Nomor WhatsApp opsional.</p>' +
      '<div class="lok-row2"><input type="text" class="lok-in" id="lokWn" placeholder="Nama saksi" value="' + esc(k.people.witness.name) + '"' + dis + '><input class="lok-in" id="lokWw" type="tel" inputmode="tel" placeholder="No. WhatsApp" value="' + esc(k.people.witness.wa) + '"' + dis + '></div>' +
      '<div class="lok-row2"><input type="text" class="lok-in" id="lokPn" placeholder="Nama partner" value="' + esc(k.people.partner.name) + '"' + dis + '><input class="lok-in" id="lokPw" type="tel" inputmode="tel" placeholder="No. WhatsApp" value="' + esc(k.people.partner.wa) + '"' + dis + '></div>' +
      (k.on ? '' : '<div class="lok-h3">Taruhan</div><label class="lok-lbl">Deposit awal di saksi (Rp, isi 0 kalau tanpa taruhan)</label><input class="lok-in" id="lokDep" type="number" inputmode="numeric" value="' + cur.money.deposit + '">') +
      '<div class="lok-h3">Revival Log</div><p class="lok-note">Jendela tetap: ① 05.00–12.00 · ② 12.01–18.00 · ③ 18.01–' + dot(cur.closeBy) + '.</p>' +
      '<div class="lok-h3">Kirim laporan lewat</div><select class="lok-in" id="lokShApp">' + Object.keys(SHARE_APPS).map(i => '<option value="' + i + '"' + (shareCfg().app === i ? ' selected' : '') + '>' + esc(SHARE_APPS[i][0]) + '</option>').join('') + '</select>' +
      '<select class="lok-in" id="lokShTo"><option value="grup"' + (shareCfg().target === 'grup' ? ' selected' : '') + '>Grup/chat: pilih sendiri (mis. grup LF)</option><option value="orang"' + (shareCfg().target === 'orang' ? ' selected' : '') + '>Langsung ke kontak (nomor WA di atas)</option></select>' +
      '<p class="lok-note">Isi pesan dan gambar sudah terisi; kamu tinggal memilih grupnya lalu menekan kirim.</p>' +
      '<label class="lok-lbl">Isian (satu per baris)</label><textarea class="lok-in" rows="6" id="lokFields"' + dis + '>' + esc(cur.rev.fields.join('\n')) + '</textarea>' +
      '<details class="more"' + (k.on ? '' : ' open') + '><summary>Angka aturan</summary>' + SCHEMA.map(field).join('') + '</details>' +
      '<div class="lok-h3">Dikunci sampai ' + dot(cur.lock.until) + ' (termasuk saat Sesi Sistem)</div>' +
      '<div id="lokApps" class="lok-apps"><p class="muted">' + (native() ? 'Memuat daftar aplikasi…' : 'Daftar aplikasi hanya ada di APK.') + '</p></div>' +
      (native() ? '<div class="lok-usage" id="lokUsage"></div>' : '') +
      '<button type="button" class="btn btn-primary btn-block lok-gap-top" data-go="save"' + dis + '>' + (k.on ? 'Simpan perubahan' : 'Aktifkan kontrak') + '</button>' +
      (k.on ? '<button type="button" class="btn btn-block" data-go="kunci">🛡️ Kunci komitmen</button>' : '') +
      (k.on && !locked && !(k.next && k.next.off) ? '<button type="button" class="btn btn-block" data-go="off">' + (window.LO_KUNCI && LO_KUNCI.hasPledge() ? 'Minta akhiri kontrak (jeda 24 jam)' : 'Akhiri kontrak (berlaku besok)') + '</button>' : '') + '</div>';
    return {
      html,
      wire: async mm => {
        mm.querySelectorAll('[data-tpl]').forEach(b => b.addEventListener('click', () => { tplPick = b.dataset.tpl; renderSheet(true); }));
        const sb = mm.querySelector('[data-go="sys"]'); if (sb) sb.addEventListener('click', () => { closeM('lokSheet'); openSys('aturan', () => openSheet('aturan')); });
        let pkgs = (cur.lock.pkgs || []).slice();
        const names = Object.assign({}, cur.lock.names || {});
        const box = mm.querySelector('#lokApps');
        if (native()) {
          const apps = await loadApps();
          if (!k.on && !pkgs.length) pkgs = apps.filter(suggested).map(a => a.pkg);
          apps.forEach(a => { names[a.pkg] = a.label; });
          box.innerHTML = apps.length ? '<p class="lok-note">Media sosial dan game sudah dicentang otomatis. Hapus centang untuk pengecualian.</p>' + apps.map(a => '<label class="lok-app"><input type="checkbox" value="' + esc(a.pkg) + '"' + (pkgs.indexOf(a.pkg) >= 0 ? ' checked' : '') + dis + '><span>' + esc(a.label) + '</span>' + (ALLOW.test(a.pkg) ? '<small>pengecualian</small>' : suggested(a) ? '<small>medsos/game</small>' : '') + '</label>').join('') : '<p class="muted">Tidak ada aplikasi.</p>';
          box.addEventListener('change', e => { const cb = e.target; if (cb.type !== 'checkbox') return; pkgs = pkgs.filter(p => p !== cb.value); if (cb.checked) pkgs.push(cb.value); });
          paintUsage(mm);
        }
        const sv = mm.querySelector('[data-go="save"]');
        sv.addEventListener('click', async () => {
          const next = clone(cur);
          for (const s of SCHEMA) {
            const inp = mm.querySelector('[data-p="' + s[0] + '"]');
            const v = s[2] === 'time' ? inp.value : Math.max(0, Math.round(+inp.value || 0));
            if (s[2] === 'time' && !/^\d{2}:\d{2}$/.test(v)) { toast('⚠️ Jam tidak valid: ' + s[1]); return; }
            setp(next, s[0], v);
          }
          if (next.gap < 10) { toast('⚠️ Jeda maksimal minimal 10 menit.'); return; }
          if (hmMin(next.openBy) >= hmMin(next.closeBy)) { toast('⚠️ Batas Buka Hari harus sebelum Tutup Hari.'); return; }
          K().share = { app: $('lokShApp').value, target: $('lokShTo').value };
          next.rev.fields = $('lokFields').value.split('\n').map(x => x.trim()).filter(Boolean).slice(0, 12);
          if (!next.rev.fields.length) { toast('⚠️ Isian Revival Log minimal satu.'); return; }
          next.lock.pkgs = pkgs.slice();
          next.lock.names = {}; pkgs.forEach(p => { next.lock.names[p] = names[p] || p; });
          const people = { witness: { name: $('lokWn').value.trim(), wa: $('lokWw').value.trim() }, partner: { name: $('lokPn').value.trim(), wa: $('lokPw').value.trim() } };
          const title2 = $('lokTitle').value.trim() || 'Kontrak Komitmen';
          if (!k.on) {
            const dep = Math.max(0, Math.round(+$('lokDep').value || 0)); next.money.deposit = dep;
            if (!dep) next.money.per = 0;
            if (dep && !people.witness.name) { toast('⚠️ Isi nama saksi yang memegang deposit.'); return; }
            const sinceV = $('lokSince').value || today();
            if (sinceV < today()) { toast('⚠️ Tanggal mulai tidak boleh sebelum hari ini.'); return; }
            if (!(await ask('Aktifkan kontrak?', 'Mulai ' + esc(longDate(sinceV)) + '. Setelah aktif, aturan hanya bisa dilonggarkan mulai besok, dan catatan pelanggaran tidak bisa dihapus.', 'Aktifkan', 'Batal'))) { renderSheet(true); return; }
            k.cfg = next; k.people = people; k.title = title2; k.on = true; k.since = sinceV; k.actAt = Math.max(now(), midnight(sinceV)); k.tpl = tplPick;
            if (dep) k.led.push({ id: uid('led'), at: now(), type: 'awal', amt: dep, note: 'Deposit awal di ' + (people.witness.name || 'saksi') });
            save(); closeM('lokSheet'); paint(); planSoon(); toast('🛡️ Kontrak aktif. Semoga istiqomah.');
            setTimeout(tick, 400);
            return;
          }
          const r = splitChange(k.cfg, next);
          if (r.loose.length && window.LO_KUNCI && LO_KUNCI.hasPledge() && !(await LO_KUNCI.confirm('Melonggarkan ' + r.loose.length + ' aturan kontrak', 'Perubahan yang melonggarkan baru berlaku besok.'))) { renderSheet(true); return; }
          k.cfg = r.now; k.people = people; k.title = title2;
          if (r.loose.length) k.next = { cfg: r.later, from: addDays(today(), 1) }; else if (k.next && !k.next.off) k.next = null;
          save(); paint(); planSoon(); renderSheet(true);
          toast(r.loose.length ? '✓ Disimpan. ' + r.loose.length + ' perubahan yang melonggarkan berlaku besok.' : '✓ Aturan diperbarui.');
        });
        const kc = mm.querySelector('[data-go="kunci"]');
        if (kc) kc.addEventListener('click', () => { closeM('lokSheet'); try { LO_KUNCI.open(); } catch (x) { } });
        const off = mm.querySelector('[data-go="off"]');
        if (off) off.addEventListener('click', async () => {
          // Dengan kalimat komitmen: harus lewat permintaan resmi (ketik ulang + jeda 24 jam).
          if (window.LO_KUNCI && LO_KUNCI.hasPledge()) { closeM('lokSheet'); LO_KUNCI.request('kontrak'); return; }
          if (!(await ask('Akhiri kontrak?', 'Kontrak berhenti mulai besok. Hari ini aturan tetap berlaku.', 'Akhiri besok', 'Batal'))) { renderSheet(true); return; }
          k.next = { cfg: clone(k.cfg), from: addDays(today(), 1), off: true }; save(); renderSheet(true);
        });
      }
    };
  }
  async function paintUsage(mm) {
    const el = mm.querySelector('#lokUsage'), W = plug('AhWidget'); if (!el || !W) return;
    let ok = false; try { const r = await W.usageAccess(); ok = !!(r && r.granted); } catch (e) { }
    el.innerHTML = ok ? '<p class="lok-note">✅ Pembukaan di luar LIFE OS (dari notifikasi atau aplikasi lain) ikut tercatat lewat riwayat pemakaian HP.</p>'
      : '<p class="lok-note">Kunci di atas hanya menahan saat aplikasi dibuka dari LIFE OS. Supaya pembukaan dari notifikasi atau aplikasi lain juga tercatat, izinkan <b>Akses penggunaan</b> untuk LIFE OS.</p><button type="button" class="btn btn-block" id="lokUsageBtn">Izinkan akses penggunaan</button>';
    const b = el.querySelector('#lokUsageBtn'); if (b) b.addEventListener('click', () => { try { W.openUsageSettings(); } catch (e) { } });
  }
  // Pisahkan perubahan: yang mengetatkan berlaku sekarang, yang melonggarkan berlaku besok.
  function splitChange(old, nw) {
    const nowC = clone(old), later = clone(nw), loose = [];
    SCHEMA.forEach(s => {
      const a = getp(old, s[0]), b = getp(nw, s[0]);
      const na = s[2] === 'time' ? hmMin(a) : +a, nb = s[2] === 'time' ? hmMin(b) : +b;
      if (na === nb) return;
      const looser = s[3] === 'up' ? nb > na : nb < na;
      if (looser) loose.push(s[0]); else setp(nowC, s[0], b);
    });
    const oldP = old.lock.pkgs || [], removed = oldP.filter(p => nw.lock.pkgs.indexOf(p) < 0);
    nowC.lock.pkgs = Array.from(new Set(oldP.concat(nw.lock.pkgs)));
    nowC.lock.names = Object.assign({}, old.lock.names || {}, nw.lock.names || {});
    if (removed.length) loose.push('lock.pkgs');
    nowC.rev = clone(nw.rev); later.rev = clone(nw.rev);
    return { now: nowC, later, loose };
  }

  /* ---------------------------------------------------------------- Buka / Tutup Hari */
  let snoozeUntil = 0, posFor = 0;
  function gate() {
    if (!active() || document.hidden) return;
    const d = today(), c = rules(), t = now();
    if (opened(d) || minOfDay(t) < hmMin(c.gateFrom)) return;
    if (t <= atHM(d, c.openBy) && t < snoozeUntil) return;
    if (anyOpen()) return;
    const k = K();
    if (k.rec.on && !recEntry(d)) { openRecAsk(); return; }
    try { AH().bukaHari(); } catch (e) { }
  }
  function openRecAsk() {
    const mm = modal('lokRecAsk', '<div class="lok-ask"><b>🤒 Masih kurang fit?</b><p>Kemarin Hari Pemulihan. Kalau masih sakit, kirim kondisi dan bukti baru ke ' + esc(wName()) + '. Kalau sudah fit, aturan normal berlaku lagi.</p><div class="lok-row2"><button type="button" class="btn" data-a="fit">Sudah fit</button><button type="button" class="btn btn-primary" data-a="sick">Masih kurang fit</button></div></div>', { sticky: true });
    mm.onclick = e => {
      const b = e.target.closest('[data-a]'); if (!b) return;
      closeM('lokRecAsk'); mm.onclick = null;
      if (b.dataset.a === 'fit') { K().rec.on = false; save(); paint(); try { AH().bukaHari(); } catch (x) { } }
      else openRecovery(true);
    };
  }
  const bhBlocked = () => active() && isOpen('bhModal') && !opened(today()) && now() > atHM(today(), rules().openBy);
  document.addEventListener('click', e => {
    const t = e.target; if (!t || !t.closest || !active()) return;
    // Pemeriksaan sebelum Tutup Hari
    if (t.closest('#thGo') && !passTh) {
      const d = today(), a = K().audit[d];
      if (!document.querySelector('#thStatus > button.on')) return; // aplikasi minta pilih status dulu
      const why = window.LO_RUTIN && LO_RUTIN.closeCheck ? LO_RUTIN.closeCheck() : null;
      if (why) { e.stopImmediatePropagation(); e.preventDefault(); toast(why); try { const ta = $('rtMM'); if (ta) ta.focus(); } catch (x) { } return; }
      if (!(a && a.done)) { e.stopImmediatePropagation(); e.preventDefault(); openAudit(d); }
      else setTimeout(() => afterClose(d), 350);
      return;
    }
    // Buka Hari: setelah batas jam, tidak bisa ditunda lagi
    if (t.closest('#bhLaterBtn, #bhClose')) {
      if (bhBlocked()) { e.stopImmediatePropagation(); e.preventDefault(); toast('⏰ Sudah lewat ' + dot(rules().openBy) + '. Buka hari sekarang (pelanggarannya sudah tercatat).'); }
      else snoozeUntil = now() + 10 * 60000;
      return;
    }
    if (t.closest('#bhGo')) { setTimeout(tick, 500); return; }
    // Hectic lewat tombol 🌪️: minta alasan dan bukti dulu
    if (t.closest('#hxPill') && !(appState.hectic && appState.hectic.on)) { e.stopImmediatePropagation(); e.preventDefault(); openHecticGate(0); }
  }, true);

  /* ---------------------------------------------------------------- kunci ngoprek di Tampilan */
  function hookLook() {
    const o = window.openLook; if (typeof o !== 'function' || o.__lok) return;
    const w = function () {
      if (sysLocked()) { const self = this, args = arguments; openSys('look', () => w.apply(self, args)); return; }
      const r = o.apply(this, arguments);
      try {
        const body = $('lookBody');
        if (body && !$('lokLook')) body.insertAdjacentHTML('beforeend', '<div class="look-app" id="lokLook"><div class="app-k">🛡️ Penjaga Komitmen</div><div class="app-st">' + (K().on ? esc(K().title) + ' aktif.' : 'Kontrak harian dengan aturan otomatis, taruhan, dan saksi.') + '</div><button type="button" class="btn btn-block" id="lokLookBtn">' + (K().on ? 'Buka kontrak' : 'Buat kontrak') + '</button></div>');
        const b = $('lokLookBtn'); if (b) b.onclick = () => { try { closeModal('lookModal'); } catch (x) { } localStorage.removeItem('lo_k_promo'); paint(); openSheet(K().on ? 'hari' : 'aturan'); };
      } catch (e) { }
      return r;
    };
    w.__lok = true; window.openLook = w;
  }
  function hookBack() {
    const prev = window.AH_back;
    window.AH_back = function () {
      if (bhBlocked()) { toast('⏰ Buka hari dulu.'); return true; }
      if (isOpen('lokHx')) { toast('Pilih Aktifkan atau Batalkan Hectic.'); return true; }
      if (isOpen('lokVio')) { toast('Pilih: mulai aksi, terima, atau kirim alasan.'); return true; }
      return typeof prev === 'function' ? !!prev.apply(this, arguments) : false;
    };
  }

  /* ---------------------------------------------------------------- mulai */
  function tick() {
    try {
      alive(); applyFineNext(); evaluate(); paint();
      if (active() && !document.hidden) {
        usageScan();
        gate();
        const v = K().vio.find(x => x.st === 'open' && !quiet.has(x.id));
        if (v && !anyOpen()) openViolation(false);
        // pengingat lapor posisi di dalam aplikasi
        const d = today(), c = rules();
        if (opened(d) && !closed(d) && !runningNow() && !anyOpen() && !dasarOn()) {
          const g = gapInfo(d, now()), lim = limitAt(d, g ? g.last : now(), now());
          if (g && now() - g.last >= (lim - 10) * 60000 && posFor !== g.last && lim === c.gap) { posFor = g.last; try { AH().posisi(); } catch (e) { } }
        }
      }
      planSoon();
    } catch (e) { console.error('[kontrak]', e); }
  }
  function boot() {
    try { K(); prune(); } catch (e) { }
    hookLook(); hookBack();
    bootCheck().then(tick);
    setInterval(tick, 20000);
    setInterval(() => { try { if (!document.hidden) paint(); } catch (e) { } }, 5000);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) bootCheck().then(tick); });
  }
  window.LO_KONTRAK = {
    appLock: appLocked, appOverride, lockOn, onHome: () => setTimeout(tick, 300), sysLocked, openSys, open: openSheet, share: (t, w, i) => share(t, w, i), paint,
    // Untuk sos.js: status kontrak dan kapan terakhir ada aktivitas hari ini.
    state: () => { const d = today(), t = now(), g = active() && opened(d) ? gapInfo(d, t) : null; return { active: active(), dasar: dasarOn(), work: active() && inWork(t), last: g ? g.last : 0, from: rules().work.from, to: rules().work.to, opened: !!opened(d), closed: !!closed(d), lim: g ? limitAt(d, g.last, null) : 0, closeBy: atHM(d, rules().closeBy) }; },
    // Untuk lite.js (layar kunci): lapor posisi dengan waktu asli, dan rencana pengingat jeda.
    checkin: (text, via, at) => addCheckin(text, via, at), gapPlan,
    // Untuk rutin.js: jadwal shalat, status hari, dan pelanggaran Zona Rumah.
    api: {
      prayer: d => { const r = rules().rev || DEF.rev; return prayer(d, +r.lat || DEF.rev.lat, +r.lng || DEF.rev.lng); },
      closed: d => closed(d), opened: d => opened(d), active: () => active(), hasMoney: () => hasMoney(),
      vio: (key, rule, at, text) => addVio(key, rule, at, text),
      // Permintaan resmi (kunci.js) yang sudah lewat jeda 24 jam: kontrak berhenti mulai besok.
      endKontrak: () => { const k = K(); if (!k.on) return; k.next = { cfg: clone(k.cfg), from: addDays(today(), 1), off: true }; save(); paint(); },
      // Tujuan kirim laporan Rutin: sama dengan pengaturan kontrak (aplikasi, grup pilih sendiri atau langsung ke nomor).
      shareTo: who => {
        const sc = shareCfg(), app = SHARE_APPS[sc.app] || SHARE_APPS.wab;
        const num = sc.target === 'orang' && sc.app !== 'discord' && sc.app !== 'pilih' ? waNum(K().people[who] || {}) : '';
        return { pkg: app[1], jid: num ? num + '@s.whatsapp.net' : null };
      }
    },
    _t: { RULE, STC, sessLabel, sysLeft, sysWeek, startSys, endSys, sysOn, fineSum, weekOf, share, evaluate, gapInfo, intervals, windows, prayer, splitChange, rules, K, addVio, forfeit, balance, fineDay, sumText, dayStats, startSess, endSess, want, decideAppeal, decideRecovery, active, tick, openAudit, openViolation, openRevival, openSummary, cardImage, tplCfg, usageScan }
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
