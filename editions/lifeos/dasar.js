/* LIFE OS — 🌱 Mode Dasar (sejak 1.8.0): versi paling minimal untuk hari-hari berat, tanpa memutus progres.
   Satu layar: aksi kecil sekarang (bisa langsung fokus), empat dasar harian (shalat 5 waktu; makan, mandi, tidur cukup;
   1 aksi kecil untuk proyek; 1 baris catatan), tulis cepat (catatan, hal penting, pribadi, to-do), dan Buka/Tutup Hari.
   1.9.0: progres sederhana per area — Ibadah (shalat + catatan dengan pertanyaan), Tidur (jam tidur & bangun, jejak 7/14 hari),
   Makan & self care, Olahraga, Fokus utama (mis. 3 bulan) dengan catatan progres harian — plus kalender mini untuk menandai
   deadline/event dan mencatat pengeluaran (masuk ke Jadwal & deadline serta Cashflow aplikasi lengkap).
   1.9.2: tiap baris catatan bisa dicoret (selesai) dan diberi tambahan catatan. Baris milik Mode Dasar menyimpan done + notes;
   to-do, jadwal, capture, dan pengeluaran memakai kolom aplikasi lengkap (done/doneAt, note), jadi tampil sama di sana.
   Menyala sampai dimatikan sendiri; tiap hari baru ditanya "masih butuh Mode Dasar hari ini?". Saat mati, layar ini tetap
   bisa dibuka dari Semua fitur › Pulih › Mode Dasar supaya progres tidak terputus.
   Kontrak turun gigi (kontrak.js): selama menyala hanya Buka/Tutup Hari dan perlindungan hapus yang bisa jadi pelanggaran.
   Data: appState.dasar = { on, spans:[{a, b|null, why}], ask, goals:[…], sleepTarget, sleepN, aksiGoal,
     days:{ 'YYYY-MM-DD': { pray, care, aksi:[], catat, ibadah:[], sleep:{bed, wake}, olahraga:[], fokus:[], makanCat:[], tidurCat:[], rawatCat:[] } } }.
   Isi daftar: { id, text, at, done?: waktu dicoret, notes?: [{ id, text, at }] }. eatNote (1.9.0/1.9.1) = baris pertama makanCat.
   Layar ini di bawah semua modal (z-index 150), jadi Buka Hari, Tutup Hari, dan kontrak tetap tampil di atasnya. */
(function () {
  'use strict';
  const $ = id => document.getElementById(id);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const pad = n => String(n).padStart(2, '0');
  const now = () => (typeof window.__loNow === 'function' ? window.__loNow() : Date.now());
  const ymd = t => t.getFullYear() + '-' + pad(t.getMonth() + 1) + '-' + pad(t.getDate());
  const today = () => ymd(new Date(now()));
  const addDays = (d, n) => { const t = new Date(d + 'T12:00:00'); t.setDate(t.getDate() + n); return ymd(t); };
  const midnight = d => new Date(d + 'T00:00:00').getTime();
  const diffDays = (a, b) => Math.round((midnight(b) - midnight(a)) / 86400000);
  const monthsAdd = (d, n) => { const t = new Date(d + 'T12:00:00'), day = t.getDate(); t.setDate(1); t.setMonth(t.getMonth() + n); t.setDate(Math.min(day, new Date(t.getFullYear(), t.getMonth() + 1, 0).getDate())); return ymd(t); };
  const hm = t => { const d = new Date(t); return pad(d.getHours()) + '.' + pad(d.getMinutes()); };
  const nowHM = () => { const d = new Date(now()); return pad(d.getHours()) + ':' + pad(d.getMinutes()); };
  const toMin = v => { const p = String(v || '').split(/[:.]/).map(Number); return (p[0] || 0) * 60 + (p[1] || 0); };
  const fromMin = m => { m = ((Math.round(m) % 1440) + 1440) % 1440; return pad(Math.floor(m / 60)) + '.' + pad(m % 60); };
  const isHM = v => /^\d{2}:\d{2}$/.test(String(v || ''));
  const sleepMin = (bed, wake) => (isHM(bed) && isHM(wake)) ? ((toMin(wake) - toMin(bed)) + 1440) % 1440 : 0;
  const durS = m => { m = Math.max(0, Math.round(+m || 0)); return Math.floor(m / 60) + ' j' + (m % 60 ? ' ' + (m % 60) + ' m' : ''); };
  const rp = n => 'Rp ' + Math.round(+n || 0).toLocaleString('id-ID');
  const clip = (s, n) => { s = String(s || '').replace(/\s+/g, ' ').trim(); return s.length > n ? s.slice(0, n - 1) + '…' : s; };
  const BULAN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  const BULANL = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
  const HARI = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
  const dShort = d => { const t = new Date(d + 'T12:00:00'); return t.getDate() + ' ' + BULAN[t.getMonth()]; };
  const dLong = ms => { const t = new Date(ms); return HARI[t.getDay()] + ', ' + t.getDate() + ' ' + BULAN[t.getMonth()] + ' ' + t.getFullYear() + ' · ' + hm(ms); };
  const dDay = d => { const t = new Date(d + 'T12:00:00'); return HARI[t.getDay()] + ', ' + t.getDate() + ' ' + BULAN[t.getMonth()]; };
  const rel = d => d === today() ? 'Hari ini' : d === addDays(today(), -1) ? 'Kemarin' : dShort(d);
  const toast = m => { try { if (typeof window.showToast === 'function') window.showToast(m); } catch (e) { } };
  const ST = () => (typeof appState !== 'undefined' && appState) ? appState : null;
  const save = () => { try { if (typeof window.saveState === 'function') window.saveState(); } catch (e) { } };
  const uid = p => p + '_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  const fire = el => { try { el.dispatchEvent(new Event('input', { bubbles: true })); } catch (e) { } };
  const redraw = (...n) => n.forEach(f => { try { if (typeof window[f] === 'function') window[f](); } catch (e) { } });
  const replan = () => { try { if (window.LO_INGAT) LO_INGAT.plan(true); } catch (e) { } };
  const X = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg>';

  const PRAY = [['subuh', 'Subuh'], ['zuhur', 'Zuhur'], ['ashar', 'Asar'], ['maghrib', 'Magrib'], ['isya', 'Isya']];
  const EAT = [['sarapan_kr', 'Sarapan', 'Kukus/rebus'], ['siang_kr', 'Makan siang', 'Kukus/rebus'], ['malam', 'Makan malam', 'Free'],
    ['kopi', 'Kopi', 'Tidak lewat jam 4 sore'], ['sayur', 'Sayur + buah'], ['protein', 'Tinggi protein'], ['air', 'Air']];
  const EAT_OLD = [['sarapan', 'Sarapan'], ['siang', 'Makan siang']]; // centang 1.9.0, tanpa cara masak: tetap dibaca apa adanya
  const SELF = [['mandi', 'Mandi'], ['gigi', 'Sikat gigi'], ['skincare', 'Skincare'], ['rumah', 'Beres rumah'], ['laundry', 'Laundry']];
  // Tanda sudah makan hari ini (dasar "Makan"). Kopi dan air tidak dihitung; 'makan' = tombol versi 1.8.0.
  const ATE = ['sarapan_kr', 'siang_kr', 'malam', 'sayur', 'protein', 'sarapan', 'siang', 'makan'];
  const eatName = ([, t, x]) => x ? t + ' ' + x.toLowerCase() : t;
  const SPORT = ['Jalan kaki', 'Stretching', 'Lari', 'Senam', 'Sepeda', 'Lainnya'];
  const SPORT_MIN = [10, 20, 30, 45, 60];
  const WRITE = [['yapping', 'Catatan'], ['penting', 'Penting'], ['pribadi', 'Pribadi'], ['todo', 'To-do']];
  const CAPL = { yapping: 'Catatan', penting: 'Penting', pribadi: '🔒 Pribadi', issue: 'Issue', idea: 'Ide' };
  const DUR = [10, 20, 45];
  const BASIC = ['Shalat 5 waktu', 'Makan, mandi, tidur cukup', '1 aksi kecil untuk proyek', '1 baris catatan'];
  const PAUSED = 'jeda & lapor posisi, Revival Log, audit Tutup Hari (hectic, jam wajib aksi, Sesi Sistem), aplikasi terkunci, Zona Rumah & cek acak, pasal Hilang, serta denda kebiasaan & Bare Minimum';
  // Pertanyaan catatan ibadah: berganti tiap hari, bisa diganti; setelah yang terakhir ada pilihan catatan bebas.
  const IBQ = ['Bagaimana sesi ibadahmu hari ini?', 'Shalat mana yang paling terasa hadir hari ini? Apa bedanya?',
    'Apa yang paling mengganggu fokusmu saat ibadah tadi?', 'Ada tilawah, dzikir, atau doa hari ini? Bagaimana rasanya?',
    'Satu ayat, doa, atau nasihat yang menemanimu hari ini?', 'Apa yang ingin kamu syukuri hari ini?',
    'Ada shalat yang terlambat atau terlewat? Apa satu langkah kecil supaya besok lebih baik?',
    'Kapan hari ini kamu merasa paling dekat dengan Allah?', 'Doa apa yang paling ingin kamu panjatkan sekarang?',
    'Apa satu hal kecil yang ingin kamu perbaiki dari ibadahmu besok?', 'Ada pertanyaan soal ibadah yang ingin kamu cari tahu jawabannya?'];

  /* ------------------------------------------------------------------ data */
  const EMPTY = () => ({ on: false, spans: [], days: {}, goals: [] });
  function S(make) {
    const s = ST(); if (!s) return EMPTY();
    let x = s.dasar;
    if (!x || typeof x !== 'object') { if (!make) return EMPTY(); x = s.dasar = {}; }
    if (!Array.isArray(x.spans)) x.spans = [];
    if (!x.days || typeof x.days !== 'object') x.days = {};
    if (!Array.isArray(x.goals)) x.goals = [];
    return x;
  }
  const on = () => !!S().on;
  const cur = () => { const x = S(); if (!x.on) return null; for (let i = x.spans.length - 1; i >= 0; i--) if (x.spans[i] && x.spans[i].b == null) return x.spans[i]; return null; };
  // Apakah Mode Dasar menyala pada waktu t (dipakai kontrak untuk menahan pelanggaran).
  function activeAt(t) { return S().spans.some(p => p && p.a <= t && (p.b == null || t < p.b)); }
  // Apakah Mode Dasar menyala kapan pun pada hari d (dipakai untuk denda harian dan audit Tutup Hari).
  function dayActive(d) {
    const a = midnight(d), b = midnight(addDays(d, 1));
    return S().spans.some(p => p && p.a < b && (p.b == null ? now() >= a : p.b > a));
  }
  function spanOf(d) {
    const a = midnight(d), b = midnight(addDays(d, 1)), L = S().spans.filter(p => p && p.a < b && (p.b == null ? now() >= a : p.b > a));
    return L.length ? L[L.length - 1] : null;
  }
  // Hari ke-berapa Mode Dasar pada hari d (dihitung dari awal masa nyala yang mencakup hari itu).
  function dayNo(d) { const p = spanOf(d); if (!p) return 0; return diffDays(ymd(new Date(p.a)), d) + 1; }
  function dayRec(d, make) { const x = S(make); if (!x.days[d] && make) x.days[d] = {}; return x.days[d] || {}; }
  const listOf = (d, k) => { const v = dayRec(d)[k]; return Array.isArray(v) ? v.filter(Boolean) : []; };
  const target = () => { const t = +S().sleepTarget; return t >= 4 && t <= 12 ? t : 7; };
  function sleepOf(d) { const s = dayRec(d).sleep; return s && isHM(s.bed) && isHM(s.wake) ? { bed: s.bed, wake: s.wake, mins: sleepMin(s.bed, s.wake), at: s.at } : null; }
  function lastSleep(d) { for (let i = 1; i <= 21; i++) { const s = sleepOf(addDays(d, -i)); if (s) return s; } return null; }
  const orOf = d => listOf(d, 'olahraga').filter(o => o.kind);
  const catOf = (d, k) => listOf(d, k).filter(x => x.text);
  // Menu yang ditulis: daftar sejak 1.9.2; catatan tunggal dari versi sebelumnya dibaca sebagai baris pertama.
  function eatOf(d) { const e = dayRec(d).eatNote, L = catOf(d, 'makanCat'); return e ? [{ id: 'eat0', text: String(e), at: 0 }].concat(L) : L; }
  function eatFix(d) {
    const r = dayRec(d, true); if (!Array.isArray(r.makanCat)) r.makanCat = [];
    if (r.eatNote) { r.makanCat.unshift({ id: uid('mk'), text: String(r.eatNote), at: 0 }); delete r.eatNote; }
    return r.makanCat;
  }
  const goal = () => { const G = S().goals; for (let i = G.length - 1; i >= 0; i--) if (G[i] && !G[i].done) return G[i]; return null; };
  function goalEntries(g) {
    const out = [], D = S().days;
    Object.keys(D).forEach(d => { (Array.isArray(D[d].fokus) ? D[d].fokus : []).forEach(f => { if (f && f.text && f.goal === g.id) out.push(Object.assign({ d }, f)); }); });
    return out.sort((a, b) => (b.at || 0) - (a.at || 0));
  }
  function gStats(g) {
    const t0 = today(), total = diffDays(g.start, g.end) + 1, day = Math.min(total, Math.max(1, diffDays(g.start, t0) + 1)), E = goalEntries(g);
    const days = {}; E.forEach(e => { if (e.d >= g.start && e.d <= t0) days[e.d] = 1; });
    return { total, day, left: Math.max(0, diffDays(t0, g.end)), over: t0 > g.end, withP: Object.keys(days).length, E };
  }

  /* ------------------------------------------------------------------ empat dasar */
  function rutinRec(d, id) {
    try { const R = window.LO_RUTIN && LO_RUTIN.S ? LO_RUTIN.S() : null, r = R && R.days && R.days[d]; const x = r && r.it && r.it[id]; return x && x.at ? x : null; } catch (e) { return null; }
  }
  function rutinHas(d, id) { try { return !!(window.LO_RUTIN && LO_RUTIN.items && LO_RUTIN.items(d).some(it => it.id === id && it.type === 'pray')); } catch (e) { return false; } }
  function prayAt(d, id) { const r = dayRec(d).pray || {}; if (r[id]) return r[id]; const x = rutinRec(d, id); return x ? x.at : 0; }
  function logsOf(d) { const s = ST() || {}; return (s.logs || []).filter(l => l && l.date === d); }
  function capsOf(d) { const s = ST() || {}; return (s.quickCaptures || []).filter(q => q && q.date === d && q.cat !== 'cashflow' && q.cat !== 'deadline' && q.via !== 'ai'); }
  function basics(d) {
    const r = dayRec(d), c = r.care || {};
    const pray = PRAY.map(([id, n]) => ({ id, n, at: prayAt(d, id) }));
    const ate = ATE.reduce((a, k) => a || c[k] || 0, 0) || (eatOf(d).length ? 1 : 0); // menu yang ditulis juga berarti sudah makan
    const care = [{ id: 'makan', n: 'Makan', at: ate }, { id: 'mandi', n: 'Mandi', at: c.mandi || 0 }, { id: 'tidur', n: 'Tidur cukup', at: c.tidur || 0 }];
    const aksi = listOf(d, 'aksi').filter(a => a.text), logs = logsOf(d), caps = capsOf(d), fk = listOf(d, 'fokus').filter(f => f.text), ib = listOf(d, 'ibadah').filter(x => x.text);
    const ok = [pray.every(p => p.at), care.every(x => x.at), !!(aksi.length || logs.length || fk.length), !!(r.catat || caps.length || ib.length)];
    return { pray, care, ate, aksi, logs, caps, fk, ib, ok, n: ok.filter(Boolean).length };
  }
  // Satu baris untuk ringkasan Tutup Hari / laporan ke saksi (catatan ibadah dan tambahan catatan tidak ikut).
  function dayText(d) {
    if (!dayActive(d)) return '';
    const b = basics(d), yn = v => v ? '✓' : '–', s = sleepOf(d), or = orOf(d);
    const x = [];
    if (s) x.push('tidur ' + durS(s.mins) + ' (' + fromMin(toMin(s.bed)) + '–' + fromMin(toMin(s.wake)) + ')');
    if (or.length) x.push('olahraga ' + or.reduce((a, o) => a + (+o.min || 0), 0) + ' mnt');
    if (b.fk.length) x.push('fokus utama: ' + clip(b.fk.map(f => f.text + (f.done ? ' ✓' : '')).join('; '), 90));
    return 'hari ke-' + dayNo(d) + ' · dasar ' + b.n + '/4 (shalat ' + b.pray.filter(p => p.at).length + '/5; makan ' + yn(b.care[0].at) + ', mandi ' + yn(b.care[1].at) +
      ', tidur cukup ' + yn(b.care[2].at) + '; aksi kecil ' + yn(b.ok[2]) + '; catatan ' + yn(b.ok[3]) + ')' + (x.length ? ' · ' + x.join(' · ') : '');
  }
  // Rangkaian hari dalam masa nyala sekarang: berapa hari, berapa yang empat dasarnya penuh.
  function streak() {
    const p = cur(); if (!p) return { n: 0, full: 0, dots: [] };
    const t0 = today(), d0 = ymd(new Date(p.a)), n = Math.max(1, diffDays(d0, t0) + 1);
    let full = 0; const dots = [];
    for (let i = 0; i < n && i < 400; i++) { const d = addDays(d0, i), b = basics(d); if (b.n === 4) full++; if (i >= n - 7) dots.push({ d, n: b.n, t: d === t0 }); }
    return { n, full, dots };
  }

  /* ------------------------------------------------------------------ kontrak & saksi */
  function kOn() { try { return !!(window.LO_KONTRAK && LO_KONTRAK.state && LO_KONTRAK.state().active); } catch (e) { return false; } }
  function wName() { try { const k = LO_KONTRAK._t.K(); return (k && k.people && k.people.witness && k.people.witness.name) || 'saksi'; } catch (e) { return 'saksi'; } }
  function tellWitness(text) { if (!kOn()) return false; try { LO_KONTRAK.share(text, 'witness'); return true; } catch (e) { return false; } }
  // Tercatat juga sebagai update posisi: jeda mulai dihitung dari saat ini, bukan dari laporan sebelum Mode Dasar.
  function mark(text) { if (!kOn()) return; try { if (LO_KONTRAK.checkin) LO_KONTRAK.checkin(text, 'dasar'); } catch (e) { } }
  function kick() {
    try { if (window.LO_KONTRAK && LO_KONTRAK.onHome) LO_KONTRAK.onHome(); } catch (e) { }
    try { if (window.LO_KONTRAK && LO_KONTRAK.paint) LO_KONTRAK.paint(); } catch (e) { }
    try { if (window.LO_SOROT && LO_SOROT.render) LO_SOROT.render(true); } catch (e) { }
    try { if (window.LO_RUTIN && LO_RUTIN.plan) LO_RUTIN.plan(); } catch (e) { } // notifikasi cek acak langsung menyesuaikan
  }

  /* ------------------------------------------------------------------ nyala / mati */
  function enable(why) {
    const x = S(true); if (x.on) { show(); return; }
    const t = now(), w = String(why || '').trim().slice(0, 300);
    x.on = true; x.ask = today(); x.spans.push({ a: t, b: null, why: w });
    save(); mark('🌱 Mode Dasar nyala' + (w ? ': ' + w : '.')); kick();
    const sent = tellWitness('🌱 MODE DASAR NYALA\nMulai: ' + dLong(t) + '\nSampai kumatikan sendiri.\n' +
      'Tetap kujaga tiap hari: ' + BASIC.join('; ') + '.\nTetap dihitung kontrak: Buka/Tutup Hari.\n' +
      'Berhenti dulu tanpa denda: ' + PAUSED + '.' + (w ? '\nAlasan: ' + w : ''));
    toast(sent ? '🌱 Mode Dasar nyala. Kabar ke ' + wName() + ' disiapkan.' : '🌱 Mode Dasar nyala. Pelan, tapi tidak putus.');
    show();
  }
  function disable() {
    const x = S(true); if (!x.on) return;
    const p = cur(), t = now(), st = streak();
    if (p) p.b = t;
    x.on = false; save(); mark('✅ Mode Dasar selesai, kembali ke mode lengkap.'); kick();
    const sent = tellWitness('✅ MODE DASAR SELESAI\nNyala ' + (p ? dShort(ymd(new Date(p.a))) + ' – ' + dShort(today()) : '') + ' (' + st.n + ' hari, dasar penuh ' + st.full + ' hari).\n' +
      'Mulai sekarang kontrak penuh berlaku lagi.');
    hide(true);
    toast(sent ? '✅ Kembali ke mode lengkap. Kabar ke ' + wName() + ' disiapkan.' : '✅ Kembali ke mode lengkap.');
  }

  /* ------------------------------------------------------------------ aksi di layar */
  const abcEl = () => $('abcTarget');
  function abcVal() { const el = abcEl(), s = ST() || {}; return (el && el.value) || (!s.activeTimer && typeof s.abcDraft === 'string' ? s.abcDraft : '') || ''; }
  function setAbc(v) {
    const el = abcEl(), s = ST(); if (el && el.value !== v) { el.value = v; fire(el); }
    if (s && !s.activeTimer) s.abcDraft = v;
  }
  function projHint() {
    const s = ST() || {}, src = s.abcSource;
    if (src && src.text) return 'Dari ' + ({ todo: 'to-do', step: 'langkah proyek', sched: 'jadwal', qc: 'capture', pcap: 'catatan proyek', area: 'Area' }[src.type] || 'daftar') + ': ' + src.text;
    try { const sel = $('cockpitProjectSelect'); if (sel && sel.value && sel.selectedOptions && sel.selectedOptions[0]) return 'Proyek: ' + sel.selectedOptions[0].text.trim(); } catch (e) { }
    return '';
  }
  const curDur = () => dur || (DUR.indexOf(+(ST() || {}).selectedDurationMin) >= 0 ? +ST().selectedDurationMin : 20);
  function fokus() {
    const s = ST(), el = $('dsAksi'), txt = (el && el.value || '').trim();
    if (!s) return;
    if (!txt) { toast('Tulis dulu aksi kecilnya. Satu kalimat cukup.'); if (el) el.focus(); return; }
    if (s.activeTimer) { toast('⏱️ Sesi fokus masih berjalan.'); return; }
    if (s.pendingReport) { toast('Isi dulu laporan sesi sebelumnya di Kokpit.'); return; }
    if (typeof window.startAbcSession !== 'function') { toast('Kokpit belum siap.'); return; }
    setAbc(txt);
    const dd = $('abcDate'), tt = $('abcTime');
    if (dd) dd.value = today();
    if (tt) tt.value = nowHM();
    const prev = s.selectedDurationMin; s.selectedDurationMin = curDur();
    try { window.startAbcSession(); } catch (e) { } finally { s.selectedDurationMin = prev; }
    if (s.activeTimer) { s.activeTimer.dasar = true; save(); }
    render();
  }
  function aksiDone() {
    const s = ST(), el = $('dsAksi'), txt = (el && el.value || '').trim();
    if (!s) return;
    if (!txt) { toast('Tulis dulu aksi kecil yang sudah kamu kerjakan.'); if (el) el.focus(); return; }
    const d = today(), r = dayRec(d, true), src = s.abcSource, at = now(), g = goal(), toGoal = !!(g && S().aksiGoal);
    if (!Array.isArray(r.aksi)) r.aksi = [];
    r.aksi.push({ text: txt.slice(0, 300), at, src: src && src.type ? src.type + ':' + src.id : null });
    if (toGoal) { if (!Array.isArray(r.fokus)) r.fokus = []; r.fokus.push({ id: uid('fk'), text: txt.slice(0, 300), at, goal: g.id, via: 'aksi' }); }
    if (src && src.type && window.IT && typeof IT.setStatus === 'function') { try { IT.setStatus(src.type, src.id, 'selesai', true); } catch (e) { } }
    s.abcSource = null;
    setAbc('');
    save(); render();
    toast(toGoal ? '✅ Aksi kecil tercatat, juga di progres ' + clip(g.title, 30) + '.' : '✅ Aksi kecil tercatat. Itu sudah progres.');
  }
  function togglePray(id) {
    const d = today(), r = dayRec(d, true); if (!r.pray) r.pray = {};
    const ru = rutinRec(d, id);
    if (r.pray[id] || ru) {
      if (ru && ru.via !== 'dasar') { toast('Shalat ini dicentang dari tab Rutin. Ubah di sana kalau keliru.'); return; }
      delete r.pray[id];
      if (ru) { try { LO_RUTIN.untick(id); } catch (e) { } }
    } else {
      r.pray[id] = now();
      if (rutinHas(d, id) && window.LO_RUTIN && LO_RUTIN.tick) { try { LO_RUTIN.tick(id, { via: 'dasar' }); } catch (e) { } }
    }
    save(); render();
  }
  function toggleCare(id) {
    const r = dayRec(today(), true); if (!r.care) r.care = {};
    if (r.care[id]) delete r.care[id]; else r.care[id] = now();
    if (id === 'tidur' && r.sleep) delete r.sleep.auto; // diatur sendiri: tidak diubah otomatis lagi
    save(); render();
  }
  function tulis() {
    const s = ST(), ta = $('dsTulis'), txt = (ta && ta.value || '').trim();
    if (!s) return;
    if (!txt) { toast('Tulis dulu, satu baris cukup.'); if (ta) ta.focus(); return; }
    const d = today();
    if (wcat === 'todo') { if (!Array.isArray(s.todos)) s.todos = []; s.todos.unshift({ id: uid('td'), date: d, text: txt.slice(0, 500), estMin: 20, done: false, via: 'dasar' }); }
    else { if (!Array.isArray(s.quickCaptures)) s.quickCaptures = []; s.quickCaptures.unshift({ id: uid('qc'), cat: wcat, text: txt.slice(0, 4000), date: d, time: nowHM(), via: 'dasar' }); }
    dayRec(d, true).catat = now();
    ta.value = ''; delete dr.dsTulis;
    save();
    redraw('renderTodos', 'renderQuickCaptures', 'renderMonthCalendar'); replan();
    render();
    toast(wcat === 'todo' ? '📝 To-do hari ini tersimpan.' : '📝 Tersimpan di ' + (WRITE.find(w => w[0] === wcat) || ['', 'Capture'])[1] + '.');
  }
  function todosToday() {
    const s = ST() || {}, d = today();
    return (s.todos || []).filter(x => x && x.date === d && x.st !== 'batal');
  }
  function todoCheck(id) {
    const s = ST(), t = (s && s.todos || []).find(x => x.id === id); if (!t) return;
    if (window.IT && typeof IT.check === 'function') { try { IT.check('todo', id, !t.done); } catch (e) { } }
    else { t.done = !t.done; save(); redraw('renderTodos'); }
    render();
  }
  function todoToAksi(id) {
    const s = ST(), t = (s && s.todos || []).find(x => x.id === id); if (!t) return;
    if (s.activeTimer) { toast('⏱️ Sesi fokus masih berjalan.'); return; }
    if (typeof window.sendTodoToAbcById === 'function') { try { window.sendTodoToAbcById(id); } catch (e) { } }
    setAbc(t.text);
    render();
    const b = $('dsBody'); if (b) b.scrollTop = 0;
  }
  function openKokpit() {
    hide();
    setTimeout(() => {
      try { if (window.LO_COMPACT && LO_COMPACT.go && LO_COMPACT.go('cockpitSection')) return; } catch (e) { }
      const el = $('cockpitSection'); if (el) try { el.scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (e) { }
    }, 60);
  }
  function hari(kind) {
    try { if (window.AH19 && AH19[kind === 'buka' ? 'bukaHari' : 'tutupHari']) { AH19[kind === 'buka' ? 'bukaHari' : 'tutupHari'](); return; } } catch (e) { }
    toast('Buka dari kartu hari ini.');
  }
  const dayOf = d => ((((ST() || {}).days) || {})[d]) || {};
  const atOf = (d, v) => { const [h, m] = String(v || '').split(/[:.]/).map(Number); const x = new Date(d + 'T12:00:00'); x.setHours(h || 0, m || 0, 0, 0); return x.getTime(); };
  function openedAt(d) { const r = dayOf(d); return r.open && r.open.at ? atOf(d, r.open.at) : 0; }
  function closedAt(d) { const r = dayOf(d); if (!(r.close && r.close.at)) return 0; const c = atOf(d, r.close.at), o = openedAt(d); return o && c < o ? 0 : c; }

  /* ------------------------------------------------------------------ progres per area (1.9.0) */
  // Tiap hari mulai dari satu pertanyaan (bergilir); "Pertanyaan lain" memutar sisanya, lalu catatan bebas.
  const ibQ = d => { const n = IBQ.length, i = ibq % (n + 1); return i === n ? '' : IBQ[(Math.floor(midnight(d) / 86400000) + i) % n]; };
  function saveIbadah() {
    const d = today(), ta = $('dsIb'), txt = (ta && ta.value || '').trim();
    if (!txt) { toast('Tulis dulu catatan ibadahnya. Singkat saja boleh.'); if (ta) ta.focus(); return; }
    const r = dayRec(d, true); if (!Array.isArray(r.ibadah)) r.ibadah = [];
    r.ibadah.push({ id: uid('ib'), q: ibQ(d), text: txt.slice(0, 2000), at: now() });
    delete dr.dsIb; save(); render(); toast('🕌 Catatan ibadah tersimpan.');
  }
  function saveSleep() {
    const d = today(), bed = ($('dsBed') || {}).value || '', wake = ($('dsWake') || {}).value || '';
    if (!isHM(bed) || !isHM(wake)) { toast('Isi jam tidur dan jam bangun dulu.'); return; }
    const mins = sleepMin(bed, wake); if (!mins) { toast('Jam tidur dan jam bangun tidak boleh sama.'); return; }
    const r = dayRec(d, true), prev = r.sleep || {}; if (!r.care) r.care = {};
    r.sleep = { bed, wake, at: now() };
    // "Tidur cukup" ikut otomatis kalau durasinya sampai target; centang yang dipasang sendiri tidak diubah.
    if (mins >= target() * 60) { if (!r.care.tidur) { r.care.tidur = now(); r.sleep.auto = true; } else if (prev.auto) r.sleep.auto = true; }
    else if (r.care.tidur && prev.auto) delete r.care.tidur;
    delete dr.dsBed; delete dr.dsWake; save(); render();
    toast('🌙 Tidur ' + durS(mins) + ' tercatat.');
  }
  function saveEat() {
    const el = $('dsEat'), txt = (el && el.value || '').trim();
    if (!txt) { toast('Tulis dulu menunya, mis. nasi, sayur bayam, tempe.'); if (el) el.focus(); return; }
    eatFix(today()).push({ id: uid('mk'), text: txt.slice(0, 300), at: now() });
    delete dr.dsEat; save(); render(); toast('🍽️ Catatan makan tersimpan.');
  }
  function saveOlahraga() {
    const d = today(), note = (($('dsOrN') || {}).value || '').trim();
    if (!ork) { toast('Pilih jenis olahraganya dulu.'); return; }
    if (!orm) { toast('Pilih berapa menit.'); return; }
    const r = dayRec(d, true); if (!Array.isArray(r.olahraga)) r.olahraga = [];
    r.olahraga.push({ id: uid('or'), kind: ork, min: orm, note: note.slice(0, 200), at: now() });
    ork = ''; orm = 0; delete dr.dsOrN; save(); render(); toast('🏃 Olahraga tercatat.');
  }
  function setGoal() {
    const el = $('dsGoal'), title = (el && el.value || '').trim();
    if (!title) { toast('Tulis dulu fokus utamanya, mis. Belajar CPNS.'); if (el) el.focus(); return; }
    const x = S(true), g = gEdit ? goal() : null;
    if (g) { g.title = title.slice(0, 120); g.months = gm; g.end = addDays(monthsAdd(g.start, gm), -1); toast('🎯 Fokus utama diperbarui.'); }
    else { const t0 = today(); x.goals.push({ id: uid('gl'), title: title.slice(0, 120), start: t0, months: gm, end: addDays(monthsAdd(t0, gm), -1), at: now(), done: null }); toast('🎯 Fokus utama ditetapkan untuk ' + gm + ' bulan.'); }
    gEdit = false; delete dr.dsGoal; save(); render();
  }
  function saveFokus() {
    const g = goal(), el = $('dsFk'), txt = (el && el.value || '').trim();
    if (!g) return;
    if (!txt) { toast('Tulis progres hari ini, mis. 15 soal TIU.'); if (el) el.focus(); return; }
    const r = dayRec(today(), true); if (!Array.isArray(r.fokus)) r.fokus = [];
    r.fokus.push({ id: uid('fk'), text: txt.slice(0, 300), at: now(), goal: g.id });
    delete dr.dsFk; save(); render(); toast('🎯 Progres tercatat. Satu langkah lagi.');
  }
  function goalDone() { const g = goal(); if (!g) return; g.done = now(); save(); render(); toast('🏁 Fokus "' + clip(g.title, 40) + '" ditandai selesai.'); }
  function goalExtend() { const g = goal(); if (!g) return; g.months = (+g.months || 0) + 1; g.end = addDays(monthsAdd(g.start, g.months), -1); save(); render(); toast('🎯 Diperpanjang sampai ' + dShort(g.end) + '.'); }

  /* ------------------------------------------------------------------ kalender mini: deadline/event + pengeluaran */
  const schedOn = d => ((ST() || {}).scheduled || []).filter(x => x && x.date === d && x.st !== 'batal');
  const spendOn = d => ((ST() || {}).quickCaptures || []).filter(q => q && q.cat === 'cashflow' && q.cashType === 'out' && q.date === d);
  function saveEvent() {
    const s = ST(), el = $('dsEvT'), title = (el && el.value || '').trim(), tv = ($('dsEvH') || {}).value || '';
    if (!s) return;
    if (!title) { toast('Tulis dulu nama ' + (evKind === 'deadline' ? 'deadline' : 'event') + '-nya.'); if (el) el.focus(); return; }
    const date = calSel || today(), time = isHM(tv) ? tv : (evKind === 'deadline' ? '15:00' : ''), sid = uid('sc'), t = title.slice(0, 300);
    if (!Array.isArray(s.scheduled)) s.scheduled = [];
    s.scheduled.push({ id: sid, date, time, title: t, kind: evKind, via: 'dasar' });
    // Deadline dicatat seperti di aplikasi lengkap: jadwal + capture Deadline (pengingat deadline ikut jalan).
    if (evKind === 'deadline') { if (!Array.isArray(s.quickCaptures)) s.quickCaptures = []; s.quickCaptures.unshift({ id: uid('qc'), cat: 'deadline', text: t, date, time, deadlineDate: date, deadlineTime: time, via: 'dasar', sid }); }
    delete dr.dsEvT; delete dr.dsEvH; save();
    redraw('renderTodos', 'renderQuickCaptures', 'renderMonthCalendar'); replan(); render();
    toast((evKind === 'deadline' ? '⏰ Deadline' : '📅 Event') + ' ditandai ' + dShort(date) + '.');
  }
  function saveSpend() {
    const s = ST(), el = $('dsExA'), amt = Math.round(+String(el && el.value || '').replace(/[^\d]/g, '')) || 0, note = (($('dsExN') || {}).value || '').trim();
    if (!s) return;
    if (!amt) { toast('Isi nominal pengeluarannya.'); if (el) el.focus(); return; }
    if (!Array.isArray(s.quickCaptures)) s.quickCaptures = [];
    s.quickCaptures.unshift({ id: uid('qc'), cat: 'cashflow', cashType: 'out', amount: amt, text: note.slice(0, 300) || 'Pengeluaran', date: calSel || today(), time: nowHM(), via: 'dasar' });
    delete dr.dsExA; delete dr.dsExN; save();
    redraw('renderQuickCaptures', 'renderMonthCalendar'); render();
    toast('💸 Pengeluaran ' + rp(amt) + ' tercatat.');
  }

  /* ------------------------------------------------------------------ tiap baris: coret yang selesai + tambahan catatan (1.9.2) */
  const LST = { ib: 'ibadah', td: 'tidurCat', mk: 'makanCat', rw: 'rawatCat', or: 'olahraga', fk: 'fokus', ak: 'aksi' }; // milik Mode Dasar
  const APP = { todo: ['todos', 'todo'], sc: ['scheduled', 'sched'], cp: ['quickCaptures', 'qc'], ex: ['quickCaptures', 'qc'] }; // milik aplikasi lengkap
  const idOf = x => String(x.id || 'at' + x.at); // aksi kecil dari 1.8.0 tidak punya id
  function findE(k, id) {
    if (APP[k]) return (((ST() || {})[APP[k][0]]) || []).find(x => x && String(x.id) === id) || null;
    if (k === 'mk' && id === 'eat0') return eatFix(today())[0] || null;
    const key = LST[k], D = S().days; if (!key) return null;
    for (const d of Object.keys(D)) { const L = D[d] && D[d][key], x = Array.isArray(L) ? L.find(y => y && idOf(y) === id) : null; if (x) return x; }
    return null;
  }
  // Tambahan catatan sebuah baris. Di aplikasi lengkap berupa satu teks (note): satu baris teks = satu tambahan.
  function notesOf(k, it) {
    if (APP[k]) return String(it.note || '').split('\n').map((t, i) => ({ id: 'L' + i, text: t.trim(), at: 0 })).filter(n => n.text);
    return Array.isArray(it.notes) ? it.notes.filter(n => n && n.text) : [];
  }
  const keyOf = (k, id) => k + '|' + id;
  const appRedraw = () => { redraw('renderTodos', 'renderQuickCaptures', 'renderMonthCalendar'); replan(); };
  // Capture Deadline kembaran sebuah jadwal: ikut dicoret supaya pengingat deadline-nya berhenti.
  const twins = x => ((ST() || {}).quickCaptures || []).filter(q => q && q.cat === 'deadline' && (q.sid ? q.sid === x.id :
    (q.deadlineDate || q.date) === x.date && (q.deadlineTime || q.time || '') === (x.time || '') && String(q.text || '').trim() === String(x.title || '').trim()));
  function setDone(type, it, v) {
    if (!!it.done === v) return;
    if (window.IT && typeof IT.setStatus === 'function') { try { IT.setStatus(type, it.id, v ? 'selesai' : 'belum', true); return; } catch (e) { } }
    it.done = v; save();
  }
  function coret(k, id) {
    const it = findE(k, id); if (!it) return;
    if (APP[k]) {
      const v = !it.done; if (k === 'sc') twins(it).forEach(q => setDone('qc', q, v));
      setDone(APP[k][1], it, v); appRedraw();
    } else { if (it.done) delete it.done; else it.done = now(); save(); }
    render();
  }
  function saveNote() {
    if (!nt) return;
    const ta = $('dsNt'), txt = (ta && ta.value || '').trim(), k = nt.k, id = nt.id;
    if (!txt) { toast('Tulis dulu catatannya.'); if (ta) ta.focus(); return; }
    if (id === '+') { // catatan baru di area yang tidak punya kolom tulis sendiri (tidur, self care)
      const r = dayRec(today(), true), key = LST[k]; if (!Array.isArray(r[key])) r[key] = [];
      r[key].push({ id: uid(k), text: txt.slice(0, 1000), at: now() }); save();
    } else {
      const it = findE(k, id); if (!it) { nt = null; render(); return; }
      if (APP[k]) { it.note = (it.note ? String(it.note).replace(/\s+$/, '') + '\n' : '') + txt.replace(/\s*\n+\s*/g, ' · ').slice(0, 1000); save(); appRedraw(); }
      else { if (!Array.isArray(it.notes)) it.notes = []; it.notes.push({ id: uid('nt'), text: txt.slice(0, 1000), at: now() }); save(); }
    }
    delete ntD[keyOf(k, id)]; nt = null; render(); toast('📝 Catatan tersimpan.');
  }
  function dropNote(did) {
    const P = String(did).split('|'), k = P[0], nid = P[P.length - 1], it = findE(k, P.slice(1, -1).join('|')); if (!it) return;
    if (APP[k]) { const L = String(it.note || '').split('\n'); L.splice(+nid.slice(1), 1); const v = L.join('\n').trim(); if (v) it.note = v; else delete it.note; appRedraw(); }
    else { it.notes = (it.notes || []).filter(n => !(n && n.id === nid)); if (!it.notes.length) delete it.notes; }
  }

  /* ------------------------------------------------------------------ hapus (dua ketukan) */
  let del = null;
  function remove(k, id) {
    if (!(del && del.k === k && del.id === id && Date.now() < del.until)) { del = { k, id, until: Date.now() + 4000 }; render(); return; }
    del = null;
    const s = ST(), D = S().days;
    if (k === 'goal') { goalDone(); return; }
    if (k === 'nt') dropNote(id);
    else if (k === 'mk' && id === 'eat0') eatFix(today()).shift();
    else if (LST[k]) {
      const key = LST[k];
      Object.keys(D).forEach(d => { if (Array.isArray(D[d][key])) D[d][key] = D[d][key].filter(x => !(x && idOf(x) === id)); });
    } else if (k === 'cp' && s) { // catatan lain dihapus dari Tangkap di aplikasi lengkap
      s.quickCaptures = (s.quickCaptures || []).filter(q => !(q && q.id === id && q.via === 'dasar'));
      redraw('renderQuickCaptures', 'renderMonthCalendar');
    } else if (k === 'sc' && s) { // hanya yang dibuat dari Mode Dasar; lainnya diatur di aplikasi lengkap
      s.scheduled = (s.scheduled || []).filter(x => !(x && x.id === id && x.via === 'dasar'));
      s.quickCaptures = (s.quickCaptures || []).filter(q => !(q && q.cat === 'deadline' && q.via === 'dasar' && q.sid === id));
      redraw('renderTodos', 'renderQuickCaptures', 'renderMonthCalendar'); replan();
    } else if (k === 'ex' && s) {
      s.quickCaptures = (s.quickCaptures || []).filter(q => !(q && q.id === id && q.cat === 'cashflow' && q.via === 'dasar'));
      redraw('renderQuickCaptures', 'renderMonthCalendar');
    }
    save(); render(); toast('Dihapus.');
  }

  /* ------------------------------------------------------------------ layar */
  let shown = false, dismissed = false, hidAt = 0, offArm = 0, sig = '', timer = null;
  let openArea = null, dur = 0, wcat = 'yapping', ibq = 0, ork = '', orm = 0, gm = 3, gEdit = false, fkAll = false;
  let calDay = '', calM = '', calSel = '', calTab = 'ev', evKind = 'deadline';
  let nt = null; // { k, id } baris yang sedang diberi tambahan catatan
  const ntD = {}; let peek = {}; // draf tambahan catatan per baris; catatan pribadi yang sedang dibuka (tersembunyi lagi saat layar ditinggalkan)
  const dr = {}; // isian yang belum disimpan tetap ada walau layar digambar ulang
  const val = (id, def) => dr[id] != null ? dr[id] : def;
  const slpPreview = (bed, wake) => { const m = sleepMin(bed, wake); return m ? 'Durasi ' + durS(m) + (m >= target() * 60 ? ' · cukup' : ' · kurang dari target ' + target() + ' jam') : 'Isi jam tidur dan jam bangun.'; };
  function layer() {
    let m = $('dsLayer'); if (m) return m;
    m = document.createElement('div');
    m.id = 'dsLayer'; m.className = 'ds'; m.setAttribute('role', 'region'); m.setAttribute('aria-label', 'Mode Dasar');
    document.body.appendChild(m);
    m.addEventListener('click', onClick);
    m.addEventListener('input', e => {
      const t = e.target;
      if (t.id === 'dsAksi') setAbc(t.value);
      else if (t.id === 'dsNt') { if (nt) ntD[keyOf(nt.k, nt.id)] = t.value; }
      else if (t.id) dr[t.id] = t.value;
      if (t.id === 'dsBed' || t.id === 'dsWake') { const p = $('dsSlp'); if (p) p.textContent = slpPreview(($('dsBed') || {}).value, ($('dsWake') || {}).value); }
    });
    m.addEventListener('keydown', e => {
      if (e.key !== 'Enter' || e.isComposing) return;
      const map = { dsAksi: null, dsFk: saveFokus, dsGoal: setGoal, dsEvT: saveEvent, dsExN: saveSpend, dsEat: saveEat, dsOrN: saveOlahraga, dsNt: saveNote };
      if (e.target.id === 'dsExA') { e.preventDefault(); const n = $('dsExN'); if (n) n.focus(); return; }
      if (e.target.id in map) { e.preventDefault(); if (map[e.target.id]) map[e.target.id](); else e.target.blur(); }
    });
    return m;
  }
  function pill() {
    let p = $('dsPill'); if (p) return p;
    p = document.createElement('button'); p.type = 'button'; p.id = 'dsPill'; p.className = 'ds-pill';
    p.innerHTML = '🌱 <span>Mode Dasar</span>';
    p.addEventListener('click', () => show());
    document.body.appendChild(p); return p;
  }
  function paintPill() { const p = pill(); p.hidden = !(on() && !shown); }
  // force: buka juga saat Mode Dasar mati (isi progres tanpa menyalakan kontrak turun gigi).
  function show(force) {
    if (!on() && !force && !shown) return; // sudah terbuka = gambar ulang saja
    shown = true; dismissed = false;
    const m = layer(); m.classList.add('open'); document.documentElement.classList.add('ds-on');
    render(); paintPill();
    clearInterval(timer); timer = setInterval(tickUI, 1000);
  }
  function hide(off) {
    shown = false; dismissed = !off && on();
    const m = $('dsLayer'); if (m) m.classList.remove('open');
    document.documentElement.classList.remove('ds-on');
    clearInterval(timer); timer = null; offArm = 0; nt = null; peek = {};
    paintPill();
  }
  function stateSig() {
    const s = ST() || {}, d = today(), T = s.activeTimer, x = S();
    return [d, on(), T ? (T.endMs > Date.now() ? 'run' : 'end') : '', s.pendingReport ? 1 : 0, (s.logs || []).length, (s.quickCaptures || []).length,
      (s.todos || []).length, (s.scheduled || []).length, JSON.stringify([todosToday(), capsOf(d), calSel ? schedOn(calSel) : [], calSel ? spendOn(calSel) : []].map(L => L.map(q => [q.id, q.done, q.note]))), openedAt(d), closedAt(d), x.ask, JSON.stringify(dayRec(d)),
      JSON.stringify(x.goals), x.sleepTarget, x.sleepN, x.aksiGoal,
      (() => { try { const r = LO_RUTIN.S().days[d]; return r ? Object.keys(r.it || {}).join(',') : ''; } catch (e) { return ''; } })()].join('|');
  }
  function tickUI() {
    if (!shown) return;
    if (stateSig() !== sig) { render(); return; }
    const s = ST() || {}, T = s.activeTimer, c = $('dsCount');
    if (c && T && T.endMs) { const left = Math.max(0, Math.round((T.endMs - Date.now()) / 1000)); c.textContent = pad(Math.floor(left / 60)) + '.' + pad(left % 60); }
    if ((offArm && Date.now() > offArm) || (del && Date.now() > del.until)) { offArm = 0; del = null; render(); }
  }
  const chip = (act, id, label, on_) => '<button type="button" class="ds-c' + (on_ ? ' on' : '') + '" data-ds="' + act + '" data-id="' + esc(id) + '" aria-pressed="' + (on_ ? 'true' : 'false') + '">' + (on_ ? '✓ ' : '') + esc(label) + '</button>';
  const pick = (act, v, label, sel, cls) => '<button type="button" class="ds-c' + (cls ? ' ' + cls : '') + (sel ? ' on' : '') + '" data-ds="' + act + '" data-v="' + esc(v) + '" aria-pressed="' + (sel ? 'true' : 'false') + '">' + esc(label) + '</button>';
  function xBtn(k, id, what) {
    const armed = del && del.k === k && del.id === id && Date.now() < del.until;
    return '<button type="button" class="ds-x' + (armed ? ' arm' : '') + '" data-ds="del" data-k="' + k + '" data-id="' + esc(id) + '" aria-label="' + (armed ? 'Ketuk lagi untuk menghapus' : 'Hapus') + ' ' + what + '">' + (armed ? 'Hapus?' : '×') + '</button>';
  }
  const tS = t => (ymd(new Date(t)) === today() ? '' : dShort(ymd(new Date(t))) + ' ') + hm(t);
  function doneS(it) {
    if (typeof it.done === 'number') return 'selesai ' + tS(it.done);
    const m = /^(\d{4}-\d{2}-\d{2})[ T](\d{2})[:.](\d{2})/.exec(String(it.doneAt || ''));
    return m ? 'selesai ' + (m[1] === today() ? '' : dShort(m[1]) + ' ') + m[2] + '.' + m[3] : 'selesai';
  }
  const noteBox = (k, id, ph) => '<div class="ds-nb"><textarea id="dsNt" class="jb-ta" rows="2" maxlength="1000" enterkeyhint="done" aria-label="Tambahan catatan" placeholder="' + esc(ph) + '">' + esc(ntD[keyOf(k, id)] || '') + '</textarea>' +
    '<div class="ds-btns"><button type="button" class="jb-b jb-sec" data-ds="ntx"><span>Batal</span></button><button type="button" class="jb-b jb-pri" data-ds="nts"><span>Simpan</span></button></div></div>';
  const isNt = (k, id) => !!(nt && nt.k === k && nt.id === id);
  // Catatan baru untuk area tanpa kolom tulis sendiri.
  const addBox = (k, label, ph) => isNt(k, '+') ? noteBox(k, '+', ph) : '<button type="button" class="ds-mini ds-gap" data-ds="nt" data-k="' + k + '" data-id="+">+ ' + esc(label) + '</button>';
  // Satu baris catatan: kotak coret, isi, tambahan catatan, keterangan jam, dan hapus.
  // o: { name, pre, ex, meta, time, coret:false, mark, act, tail, del:false, hide }
  function row(k, it, html, o) {
    const id = idOf(it), canC = o.coret !== false, done = canC && !!it.done, N = o.hide ? [] : notesOf(k, it), ed = isNt(k, id), nm = esc(clip(o.name || it.text || it.title || 'baris ini', 50));
    const meta = [o.meta || '', o.time || '', done ? doneS(it) : ''].filter(Boolean).join(' · ');
    return '<li class="ds-e' + (done ? ' done' : '') + '">' +
      (canC ? '<button type="button" class="ds-tk' + (done ? ' on' : '') + '" data-ds="' + (o.act || 'coret') + '" data-k="' + k + '" data-id="' + esc(id) + '" aria-pressed="' + done + '" aria-label="' + (done ? 'Batalkan coretan: ' : 'Coret karena selesai: ') + nm + '">' + (done ? '✓' : '') + '</button>'
        : '<span class="ds-ck" aria-hidden="true">' + (o.mark || '') + '</span>') +
      '<div class="ds-li">' + (o.pre ? '<small>' + o.pre + '</small>' : '') + '<div class="ds-tx' + (o.hide ? ' hid' : '') + '">' + html + '</div>' + (o.ex ? '<small>' + o.ex + '</small>' : '') +
      (N.length ? '<div class="ds-nl">' + N.map(n => '<div class="ds-no"><span>' + esc(n.text) + '</span>' + (n.at ? '<em>' + tS(n.at) + '</em>' : '') + xBtn('nt', keyOf(k, id) + '|' + n.id, 'tambahan catatan') + '</div>').join('') + '</div>' : '') +
      '<div class="ds-mt">' + (meta ? '<span>' + esc(meta) + '</span>' : '') + (o.hide ? '<button type="button" class="ds-add" data-ds="peek" data-id="' + esc(id) + '">Lihat</button>' : ed ? '' :
        '<button type="button" class="ds-add" data-ds="nt" data-k="' + k + '" data-id="' + esc(id) + '" aria-label="Tambah catatan: ' + nm + '">+ Catatan</button>') + '</div>' +
      (ed && !o.hide ? noteBox(k, id, 'Tambahan catatan…') : '') + '</div>' + (o.tail || '') + (o.del === false ? '' : xBtn(k, id, nm)) + '</li>';
  }
  const rows = (k, L, f) => L.length ? '<ul class="ds-list">' + L.map(x => row(k, x, esc(x.text), Object.assign({ time: x.at ? hm(x.at) : '' }, f ? f(x) : {}))).join('') + '</ul>' : '';
  function nowCard(s, d, b) {
    const T = s.activeTimer, PR = s.pendingReport, g = goal();
    let h = '<section class="ds-card ds-now"><div class="ds-h"><span>Sekarang</span></div>';
    if (T && T.endMs > Date.now()) {
      const left = Math.max(0, Math.round((T.endMs - Date.now()) / 1000));
      h += '<div class="ds-run"><b>⏱️ Fokus berjalan</b><span id="dsCount" class="ds-count">' + pad(Math.floor(left / 60)) + '.' + pad(left % 60) + '</span></div>' +
        '<div class="ds-tg">' + esc(T.target || '') + '</div><div class="ds-btns"><button type="button" class="jb-b jb-sec" data-ds="kokpit"><span>Buka Kokpit</span></button></div>';
    } else if (T || PR) {
      h += '<div class="ds-run end"><b>⏰ Waktu fokus habis</b></div><div class="ds-tg">Isi laporan singkatnya di Kokpit supaya sesi ini tercatat.</div>' +
        '<div class="ds-btns"><button type="button" class="jb-b jb-pri" data-ds="kokpit"><span>Isi laporan</span></button></div>';
    } else {
      const ph = projHint();
      h += '<label class="ds-lbl" for="dsAksi">Satu aksi kecil untuk proyek</label>' +
        '<input id="dsAksi" class="jb-in" maxlength="200" autocomplete="off" enterkeyhint="done" placeholder="' + esc(g ? 'Mis. langkah kecil untuk ' + clip(g.title, 40) : 'Mis. buka file laporan, isi 3 baris') + '" value="' + esc(abcVal()) + '">' +
        (ph ? '<small class="ds-hint">' + esc(ph) + '</small>' : '') +
        '<div class="ds-dur" role="group" aria-label="Lama fokus">' + DUR.map(m => '<button type="button" class="ds-c' + (curDur() === m ? ' on' : '') + '" data-ds="dur" data-m="' + m + '" aria-pressed="' + (curDur() === m) + '">' + m + ' mnt</button>').join('') + '</div>' +
        (g ? '<div class="ds-chips ds-gap">' + chip('aksigoal', g.id, '🎯 Catat juga ke ' + clip(g.title, 28), !!S().aksiGoal) + '</div>' : '') +
        '<div class="ds-btns"><button type="button" class="jb-b jb-pri" data-ds="fokus"><span>▶ Fokus ' + curDur() + ' mnt</span></button>' +
        '<button type="button" class="jb-b jb-sec" data-ds="aksi"><span>✓ Sudah</span></button></div>';
    }
    if (b.aksi.length || b.logs.length) {
      h += '<ul class="ds-list ds-done">' + b.aksi.map(a => row('ak', a, esc(a.text), { coret: false, mark: '✓', time: hm(a.at), del: false })).join('') +
        (b.logs.length ? '<li class="ds-ses">⏱️ ' + b.logs.length + ' sesi fokus hari ini · ' + b.logs.reduce((x, l) => x + (+l.durationMin || 0), 0) + ' mnt</li>' : '') + '</ul>';
    }
    return h + '</section>';
  }
  function area(key, ic, title, meta, ok, sum, body, always) {
    const op = openArea === key;
    return '<div class="ds-ar' + (op ? ' op' : '') + (ok ? ' ok' : '') + '" data-ar="' + key + '">' +
      '<button type="button" class="ds-arh" data-ds="area" data-id="' + key + '" aria-expanded="' + op + '">' +
      '<span class="ds-ic" aria-hidden="true">' + ic + '</span><span class="ds-art"><b>' + esc(title) + '</b><small>' + sum + '</small></span>' +
      '<em>' + (ok ? '✓' : esc(meta || '')) + '</em><i class="ds-chev" aria-hidden="true"></i></button>' +
      (always || '') + (op ? '<div class="ds-arb">' + body + '</div>' : '') + '</div>';
  }
  function ibadahArea(d, b) {
    const pn = b.pray.filter(p => p.at).length, q = ibQ(d);
    const chips = '<div class="ds-chips ds-pad">' + b.pray.map(p => chip('pray', p.id, p.n, !!p.at)).join('') + '</div>';
    const body = '<div class="ds-q"><span>' + esc(q || 'Catatan bebas tentang ibadahmu hari ini.') + '</span><button type="button" class="ds-mini" data-ds="ibq">↻ Pertanyaan lain</button></div>' +
      '<textarea id="dsIb" class="jb-ta" rows="3" maxlength="2000" placeholder="' + (q ? 'Jawab dengan jujur. Singkat saja boleh.' : 'Tulis apa saja soal ibadahmu hari ini.') + '">' + esc(val('dsIb', '')) + '</textarea>' +
      '<div class="ds-btns"><button type="button" class="jb-b jb-pri" data-ds="ibsave"><span>Simpan catatan ibadah</span></button></div>' +
      rows('ib', b.ib, x => ({ pre: esc(x.q || '') }));
    return area('ibadah', '🕌', 'Ibadah', pn + '/5', b.ok[0], 'Shalat ' + pn + '/5 · ' + (b.ib.length ? b.ib.length + ' catatan ibadah' : 'ketuk untuk catatan ibadah'), body, chips);
  }
  function sleepChart() {
    const n = +S().sleepN === 14 ? 14 : 7, t0 = today(), tg = target() * 60, FULL = 600, days = [];
    for (let i = n - 1; i >= 0; i--) { const d = addDays(t0, -i); days.push({ d, s: sleepOf(d) }); }
    const got = days.filter(x => x.s);
    let stat = 'Belum ada data tidur ' + n + ' hari terakhir.';
    if (got.length) {
      const avg = got.reduce((a, x) => a + x.s.mins, 0) / got.length;
      const bedAvg = got.reduce((a, x) => { const m = toMin(x.s.bed); return a + (m >= 720 ? m - 1440 : m); }, 0) / got.length;
      const wakeAvg = got.reduce((a, x) => a + toMin(x.s.wake), 0) / got.length;
      stat = 'Rata-rata ' + durS(avg) + ' · tidur ± ' + fromMin(bedAvg) + ' · bangun ± ' + fromMin(wakeAvg) + ' · cukup ' + got.filter(x => x.s.mins >= tg).length + ' dari ' + got.length + ' malam';
    }
    return '<div class="ds-sub2 ds-row2"><span>Jejak tidur</span><span class="ds-chips">' + pick('slpn', 7, '7 hari', n === 7, 'sm') + pick('slpn', 14, '14 hari', n === 14, 'sm') + '</span></div>' +
      '<div class="ds-chart' + (n === 14 ? ' w14' : '') + '" role="img" aria-label="' + esc(stat) + '"><i class="ds-tline" style="bottom:calc(18px + (100% - 18px) * ' + (tg / FULL).toFixed(3) + ')"></i>' +
      days.map(({ d, s }) => '<div class="ds-bar' + (s ? (s.mins >= tg ? ' ok' : ' lo') : ' no') + (d === t0 ? ' td' : '') + '" title="' + esc(dShort(d) + (s ? ': ' + durS(s.mins) + ' (' + fromMin(toMin(s.bed)) + '–' + fromMin(toMin(s.wake)) + ')' : ': belum diisi')) + '">' +
        '<i style="height:' + (s ? Math.max(4, Math.min(100, Math.round(s.mins / FULL * 100))) : 0) + '%"></i><span>' + new Date(d + 'T12:00:00').getDate() + '</span></div>').join('') + '</div>' +
      '<small class="ds-hint">' + esc(stat) + '</small>';
  }
  function tidurArea(d) {
    const s = sleepOf(d), last = lastSleep(d), tg = target(), tidur = !!(dayRec(d).care || {}).tidur;
    const bed = val('dsBed', s ? s.bed : (last ? last.bed : '22:00')), wake = val('dsWake', s ? s.wake : (last ? last.wake : '05:00'));
    const sum = s ? fromMin(toMin(s.bed)) + ' → ' + fromMin(toMin(s.wake)) + ' · ' + durS(s.mins) : 'Semalam tidur jam berapa, bangun jam berapa?';
    const body = '<div class="ds-two"><label><span>Tidur semalam</span><input id="dsBed" type="time" class="jb-in" value="' + esc(bed) + '"></label>' +
      '<label><span>Bangun</span><input id="dsWake" type="time" class="jb-in" value="' + esc(wake) + '"></label></div>' +
      '<small class="ds-hint" id="dsSlp">' + esc(slpPreview(bed, wake)) + '</small>' +
      '<div class="ds-btns"><button type="button" class="jb-b jb-pri" data-ds="sleep"><span>' + (s ? 'Perbarui' : 'Simpan') + '</span></button></div>' +
      rows('td', catOf(d, 'tidurCat')) + addBox('td', 'Catatan tidur', 'Mis. terbangun jam 2, susah tidur lagi') +
      '<div class="ds-chips ds-gap">' + chip('care', 'tidur', 'Tidur cukup', tidur) + '</div>' +
      '<div class="ds-chips ds-gap"><span class="ds-sm">Target tidur</span>' + [6, 7, 8].map(h => pick('tgt', h, h + ' jam', tg === h, 'sm')).join('') + '</div>' +
      sleepChart();
    return area('tidur', '🌙', 'Tidur', s ? durS(s.mins) : '–', tidur, esc(sum), body);
  }
  function makanArea(d, b) {
    const c = dayRec(d).care || {}, eat = eatOf(d), nut = EAT.filter(([k]) => c[k]).length, self = SELF.filter(([k]) => c[k]).length;
    const sum = 'Nutrisi ' + nut + '/' + EAT.length + ' · self care ' + self + '/' + SELF.length + (eat.length ? ' · ' + esc(clip(eat.map(x => x.text).join('; '), 40)) : '');
    const tile = ([k, t, x]) => '<button type="button" class="ds-nt' + (c[k] ? ' on' : '') + '" data-ds="care" data-id="' + k + '" aria-pressed="' + !!c[k] + '"><span><b>' + esc(t) + '</b>' + (x ? '<small>' + esc(x) + '</small>' : '') + '</span>' + (c[k] ? '<em>✓</em>' : '') + '</button>';
    const body = '<div class="ds-sub2">Nutrisi</div><div class="ds-nut">' + EAT.map(tile).join('') + '</div>' +
      '<div class="ds-inl ds-gap"><input id="dsEat" class="jb-in" maxlength="300" enterkeyhint="done" placeholder="Makan apa hari ini?" value="' + esc(val('dsEat', '')) + '">' +
      '<button type="button" class="jb-b jb-sec" data-ds="eatnote"><span>Simpan</span></button></div>' + rows('mk', eat) +
      '<div class="ds-sub2">Self care</div><div class="ds-chips">' + SELF.map(([k, t]) => chip('care', k, t, !!c[k])).join('') + '</div>' +
      rows('rw', catOf(d, 'rawatCat')) + addBox('rw', 'Catatan self care', 'Mis. laundry tinggal dijemur');
    return area('makan', '🍽️', 'Makan & self care', (nut + self) + '/' + (EAT.length + SELF.length), !!b.ate && !!c.mandi, sum, body);
  }
  function olahragaArea(d) {
    const L = orOf(d), tot = L.reduce((a, o) => a + (+o.min || 0), 0), wk = [];
    for (let i = 6; i >= 0; i--) { const x = addDays(d, -i), o = orOf(x); wk.push({ d: x, m: o.reduce((a, y) => a + (+y.min || 0), 0) }); }
    const wn = wk.filter(w => w.m).length, wm = wk.reduce((a, w) => a + w.m, 0);
    const sum = L.length ? L.map(o => esc(o.kind) + ' ' + o.min + ' mnt').join(', ') : 'Belum hari ini · 7 hari terakhir ' + wn + '×';
    const body = '<div class="ds-sub2">Jenis</div><div class="ds-chips">' + SPORT.map(k => pick('ork', k, k, ork === k)).join('') + '</div>' +
      '<div class="ds-sub2">Berapa menit</div><div class="ds-chips">' + SPORT_MIN.map(m => pick('orm', m, m + ' mnt', orm === m)).join('') + '</div>' +
      '<input id="dsOrN" class="jb-in ds-gap" maxlength="200" enterkeyhint="done" placeholder="Catatan (opsional), mis. keliling kompleks" value="' + esc(val('dsOrN', '')) + '">' +
      '<div class="ds-btns"><button type="button" class="jb-b jb-pri" data-ds="orsave"><span>Simpan olahraga</span></button></div>' +
      (L.length ? '<ul class="ds-list">' + L.map(o => row('or', o, esc(o.kind) + ' · ' + o.min + ' mnt', { name: o.kind, ex: esc(o.note || ''), time: hm(o.at) })).join('') + '</ul>' : '') +
      '<div class="ds-wk" aria-label="Olahraga 7 hari terakhir">' + wk.map(w => '<i class="' + (w.m ? 'f' : '') + (w.d === d ? ' t' : '') + '" title="' + esc(dShort(w.d) + ': ' + (w.m ? w.m + ' mnt' : 'belum')) + '"></i>').join('') +
      '<span>7 hari terakhir: ' + wn + '× · ' + wm + ' mnt</span></div>';
    return area('olahraga', '🏃', 'Olahraga', tot ? tot + ' mnt' : '–', tot > 0, sum, body);
  }
  function fokusArea(d, b) {
    const g = goal(), G = S().goals;
    if (!g || gEdit) {
      const e = !!(gEdit && g), prev = G.filter(x => x && x.done).slice(-2).reverse();
      const body = '<label class="ds-lbl" for="dsGoal">Fokus utama untuk beberapa bulan ke depan</label>' +
        '<input id="dsGoal" class="jb-in" maxlength="120" enterkeyhint="done" placeholder="Mis. Belajar CPNS" value="' + esc(val('dsGoal', e ? g.title : '')) + '">' +
        '<div class="ds-sub2">Berapa lama</div><div class="ds-chips">' + [1, 3, 6].map(m => pick('gm', m, m + ' bulan', gm === m)).join('') + '</div>' +
        '<div class="ds-btns">' + (e ? '<button type="button" class="jb-b jb-sec" data-ds="gcancel"><span>Batal</span></button>' : '') +
        '<button type="button" class="jb-b jb-pri" data-ds="gset"><span>' + (e ? 'Simpan' : 'Tetapkan') + '</span></button></div>' +
        (prev.length ? '<small class="ds-hint">Sebelumnya: ' + prev.map(x => esc(x.title) + ' (selesai ' + dShort(ymd(new Date(x.done))) + ')').join(' · ') + '</small>' : '');
      return area('fokus', '🎯', 'Fokus utama', '', false, e ? 'Ubah fokus utama' : 'Belum ada · mis. Belajar CPNS selama 3 bulan', body);
    }
    const st = gStats(g), tdy = b.fk.filter(f => f.goal === g.id), last = tdy[tdy.length - 1], E = fkAll ? st.E : st.E.slice(0, 10), armG = del && del.k === 'goal' && Date.now() < del.until;
    let lastD = '';
    const list = E.map(e => { const head = e.d !== lastD ? '<li class="ds-lh">' + esc(rel(e.d)) + '</li>' : ''; lastD = e.d; return head + row('fk', e, esc(e.text), { ex: e.via === 'aksi' ? 'dari aksi kecil' : '', time: hm(e.at) }); }).join(''), nSel = st.E.filter(e => e.done).length;
    const body = '<div class="ds-goal"><b>🎯 ' + esc(g.title) + '</b><small>' + dShort(g.start) + ' – ' + dShort(g.end) + ' · ' + g.months + ' bulan · ' + (st.over ? 'periode selesai' : 'sisa ' + st.left + ' hari') + '</small>' +
      '<div class="ds-pg" aria-hidden="true"><i style="width:' + Math.round(st.day / st.total * 100) + '%"></i></div>' +
      '<small>Hari ke-' + st.day + ' dari ' + st.total + ' · ada progres ' + st.withP + ' hari · ' + st.E.length + ' catatan' + (nSel ? ' · ' + nSel + ' selesai' : '') + '</small></div>' +
      (st.over ? '<div class="ds-ask"><b>Periode ' + g.months + ' bulan sudah lewat (' + dShort(g.end) + ').</b><div class="ds-btns"><button type="button" class="jb-b jb-sec" data-ds="gext"><span>Perpanjang 1 bulan</span></button>' +
        '<button type="button" class="jb-b jb-pri" data-ds="del" data-k="goal" data-id="' + esc(g.id) + '"><span>' + (armG ? 'Yakin? Ketuk lagi' : 'Tandai selesai') + '</span></button></div></div>' : '') +
      '<label class="ds-lbl" for="dsFk">Progres hari ini</label><input id="dsFk" class="jb-in" maxlength="300" enterkeyhint="done" placeholder="Mis. 15 soal TIU, nonton 1 video pembahasan" value="' + esc(val('dsFk', '')) + '">' +
      '<div class="ds-btns"><button type="button" class="jb-b jb-pri" data-ds="fksave"><span>Simpan progres</span></button></div>' +
      (E.length ? '<ul class="ds-list">' + list + '</ul>' + (st.E.length > 10 ? '<button type="button" class="ds-mini" data-ds="fkall">' + (fkAll ? 'Tampilkan 10 terakhir' : 'Lihat semua (' + st.E.length + ')') + '</button>' : '') : '') +
      '<div class="ds-chips ds-gap"><button type="button" class="ds-c sm" data-ds="gedit">Ubah</button>' +
      (st.over ? '' : '<button type="button" class="ds-c sm' + (armG ? ' on' : '') + '" data-ds="del" data-k="goal" data-id="' + esc(g.id) + '">' + (armG ? 'Yakin selesai? Ketuk lagi' : 'Selesai / ganti fokus') + '</button>') + '</div>';
    return area('fokus', '🎯', 'Fokus utama', 'hari ' + st.day + '/' + st.total, tdy.length > 0, esc(g.title) + ' · ' + (last ? (last.done ? '<s>' + esc(clip(last.text, 50)) + '</s>' : esc(clip(last.text, 50))) : 'belum ada progres hari ini'), body);
  }
  function basicCard(d, b) {
    const L = [['ibadah', 'Shalat ' + b.pray.filter(p => p.at).length + '/5', b.ok[0]], ['makan', 'Makan·mandi·tidur ' + b.care.filter(c => c.at).length + '/3', b.ok[1]],
      ['aksi', 'Aksi kecil', b.ok[2]], ['catat', 'Catatan', b.ok[3]]];
    return '<section class="ds-card"><div class="ds-h"><span>Dasar hari ini</span><span class="ds-n' + (b.n === 4 ? ' full' : '') + '">' + b.n + ' dari 4</span></div>' +
      '<div class="ds-leg">' + L.map(([k, t, ok]) => '<button type="button" class="ds-lg' + (ok ? ' ok' : '') + '" data-ds="goto" data-id="' + k + '">' + (ok ? '✓ ' : '') + esc(t) + '</button>').join('') + '</div>' +
      ibadahArea(d, b) + tidurArea(d) + makanArea(d, b) + olahragaArea(d) + fokusArea(d, b) + '</section>';
  }
  function writeCard(b) {
    const td = todosToday(), open_ = td.filter(x => !x.done), done = td.filter(x => x.done), CP = b.caps;
    let h = '<section class="ds-card" id="dsWrite"><div class="ds-h"><span>Tulis</span>' + (b.ok[3] ? '<span class="ds-n full">✓ sudah menulis</span>' : '') + '</div>' +
      '<textarea id="dsTulis" class="jb-ta ds-ta" rows="2" maxlength="4000" placeholder="Apa saja: pikiran, hal penting, to-do…">' + esc(val('dsTulis', '')) + '</textarea>' +
      '<div class="ds-chips ds-wc" role="group" aria-label="Simpan sebagai">' + WRITE.map(([id, n]) => '<button type="button" class="ds-c' + (wcat === id ? ' on' : '') + '" data-ds="wcat" data-id="' + id + '" aria-pressed="' + (wcat === id) + '">' + (id === 'pribadi' ? '🔒 ' : '') + n + '</button>').join('') + '</div>' +
      '<div class="ds-btns"><button type="button" class="jb-b jb-pri" data-ds="save"><span>Simpan</span></button></div>';
    if (td.length) {
      h += '<div class="ds-h ds-h2"><span>To-do hari ini</span><span class="ds-n">' + done.length + '/' + td.length + '</span></div><ul class="ds-list ds-l0">' +
        open_.slice(0, 8).map(x => row('todo', x, esc(x.text), { act: 'todo', del: false, tail: '<button type="button" class="ds-to" data-ds="toaksi" data-id="' + esc(x.id) + '" aria-label="Jadikan aksi sekarang: ' + esc(clip(x.text, 50)) + '">→</button>' })).join('') +
        done.slice(0, 4).map(x => row('todo', x, esc(x.text), { act: 'todo', del: false })).join('') +
        '</ul>' + (open_.length > 8 ? '<small class="ds-hint">+' + (open_.length - 8) + ' to-do lain di daftar lengkap.</small>' : '');
    }
    if (CP.length) { // yang ditulis hari ini; isi catatan pribadi baru tampil setelah diketuk
      h += '<div class="ds-h ds-h2"><span>Catatan hari ini</span><span class="ds-n">' + CP.length + '</span></div><ul class="ds-list ds-l0">' +
        CP.slice(0, 5).map(q => { const hide = q.cat === 'pribadi' && !peek[q.id]; return row('cp', q, hide ? 'Catatan pribadi' : esc(q.text || '(tanpa teks)'), { name: q.cat === 'pribadi' ? 'catatan pribadi' : '', hide, meta: CAPL[q.cat] || 'Catatan', time: isHM(q.time) ? fromMin(toMin(q.time)) : '', del: q.via === 'dasar' ? undefined : false }); }).join('') +
        '</ul>' + (CP.length > 5 ? '<small class="ds-hint">+' + (CP.length - 5) + ' catatan lain di Tangkap.</small>' : '');
    }
    return h + '</section>';
  }
  function dayCard(d) {
    const o = openedAt(d), c = closedAt(d);
    let h = '<section class="ds-card ds-day">';
    if (!o) h += '<div class="ds-dl"><b>☀️ Hari belum dibuka</b><small>' + (kOn() ? 'Buka/Tutup Hari tetap dihitung kontrak.' : 'Buka hari supaya hari ini tercatat.') + '</small></div><button type="button" class="jb-b jb-pri" data-ds="buka"><span>Buka hari</span></button>';
    else if (!c) h += '<div class="ds-dl"><b>☀️ Dibuka ' + hm(o) + '</b><small>Tutup hari sebelum tidur.</small></div><button type="button" class="jb-b jb-sec" data-ds="tutup"><span>🌙 Tutup hari</span></button>';
    else h += '<div class="ds-dl"><b>🌙 Hari ditutup ' + hm(c) + '</b><small>Cukup untuk hari ini. Istirahat.</small></div>';
    return h + '</section>';
  }
  function calCard() {
    const t0 = today();
    const s = ST() || {}, Y = +calM.slice(0, 4), M = +calM.slice(5, 7), nDays = new Date(Y, M, 0).getDate(), lead = (new Date(Y, M - 1, 1).getDay() + 6) % 7;
    const inM = x => x && typeof x.date === 'string' && x.date.slice(0, 7) === calM;
    const ev = {}, ex = {};
    (s.scheduled || []).forEach(x => { if (inM(x) && x.st !== 'batal') ev[x.date] = 1; });
    let mTot = 0; (s.quickCaptures || []).forEach(q => { if (q && q.cat === 'cashflow' && q.cashType === 'out' && inM(q)) { ex[q.date] = 1; mTot += +q.amount || 0; } });
    let cells = '';
    for (let i = 0; i < lead; i++) cells += '<span></span>';
    for (let i = 1; i <= nDays; i++) {
      const d = calM + '-' + pad(i);
      cells += '<button type="button" class="ds-cd' + (d === t0 ? ' td' : '') + (d === calSel ? ' sel' : '') + '" data-ds="cal" data-id="' + d + '" aria-pressed="' + (d === calSel) + '" aria-label="' + esc(dDay(d) + (ev[d] ? ', ada jadwal' : '') + (ex[d] ? ', ada pengeluaran' : '')) + '">' +
        '<b>' + i + '</b><span class="ds-dt">' + (ev[d] ? '<i class="e"></i>' : '') + (ex[d] ? '<i class="x"></i>' : '') + '</span></button>';
    }
    const SC = schedOn(calSel).sort((a, b) => String(a.time || '').localeCompare(String(b.time || ''))), EX = spendOn(calSel), dTot = EX.reduce((a, q) => a + (+q.amount || 0), 0);
    const isDl = x => x.kind ? x.kind === 'deadline' : (s.quickCaptures || []).some(q => q && q.cat === 'deadline' && (q.deadlineDate || q.date) === x.date && String(q.text || '').trim() === String(x.title || '').trim());
    const dOnly = x => x.via === 'dasar' ? undefined : false; // hapus hanya untuk yang dibuat dari Mode Dasar
    const items = SC.map(x => row('sc', x, (isDl(x) ? '⏰ ' : '📅 ') + (isHM(x.time) ? '<b>' + esc(fromMin(toMin(x.time))) + '</b> ' : '') + esc(x.title || ''), { del: dOnly(x) })).join('') +
      EX.map(q => row('ex', q, '<b>' + esc(rp(q.amount)) + '</b> ' + esc(q.text || ''), { coret: false, mark: '💸', time: isHM(q.time) ? fromMin(toMin(q.time)) : '', del: dOnly(q) })).join('');
    const form = calTab === 'ev'
      ? '<div class="ds-chips">' + pick('evk', 'deadline', '⏰ Deadline', evKind === 'deadline') + pick('evk', 'event', '📅 Event', evKind === 'event') + '</div>' +
        '<input id="dsEvT" class="jb-in ds-gap" maxlength="300" enterkeyhint="done" placeholder="' + (evKind === 'deadline' ? 'Mis. Kumpulkan berkas' : 'Mis. Rapat, kajian, janji temu') + '" value="' + esc(val('dsEvT', '')) + '">' +
        '<div class="ds-inl ds-gap"><label class="ds-tl"><span>' + (evKind === 'deadline' ? 'Jam (kosong = 15.00)' : 'Jam (opsional)') + '</span><input id="dsEvH" type="time" class="jb-in" value="' + esc(val('dsEvH', '')) + '"></label>' +
        '<button type="button" class="jb-b jb-pri" data-ds="evsave"><span>Tandai ' + esc(dShort(calSel)) + '</span></button></div>'
      : '<div class="ds-inl"><input id="dsExA" class="jb-in ds-amt" inputmode="numeric" maxlength="12" enterkeyhint="next" placeholder="Nominal (Rp)" value="' + esc(val('dsExA', '')) + '">' +
        '<input id="dsExN" class="jb-in" maxlength="300" enterkeyhint="done" placeholder="Untuk apa?" value="' + esc(val('dsExN', '')) + '"></div>' +
        '<div class="ds-btns"><button type="button" class="jb-b jb-pri" data-ds="exsave"><span>Catat pengeluaran ' + esc(dShort(calSel)) + '</span></button></div>';
    return '<section class="ds-card ds-cal" id="dsCal"><div class="ds-h"><span>Kalender</span><span class="ds-n">Keluar ' + BULAN[M - 1] + ': ' + esc(rp(mTot)) + '</span></div>' +
      '<div class="ds-calh"><button type="button" class="ds-nav" data-ds="calm" data-m="-1" aria-label="Bulan sebelumnya">‹</button><b>' + BULANL[M - 1] + ' ' + Y + '</b>' +
      '<button type="button" class="ds-nav" data-ds="calm" data-m="1" aria-label="Bulan berikutnya">›</button></div>' +
      '<div class="ds-wd" aria-hidden="true"><span>Sen</span><span>Sel</span><span>Rab</span><span>Kam</span><span>Jum</span><span>Sab</span><span>Min</span></div>' +
      '<div class="ds-grid">' + cells + '</div>' +
      '<div class="ds-legend"><span><i class="e"></i>deadline/event</span><span><i class="x"></i>pengeluaran</span></div>' +
      '<div class="ds-calp"><div class="ds-sub2 ds-row2"><span>' + esc(dDay(calSel)) + '</span>' + (dTot ? '<span>Keluar ' + esc(rp(dTot)) + '</span>' : '') + '</div>' +
      (items ? '<ul class="ds-list">' + items + '</ul>' : '<small class="ds-hint">Belum ada jadwal atau pengeluaran di tanggal ini.</small>') +
      '<div class="ds-tabs" role="group" aria-label="Tambah">' + pick('calt', 'ev', 'Deadline / event', calTab === 'ev') + pick('calt', 'ex', 'Pengeluaran', calTab === 'ex') + '</div>' + form +
      '<small class="ds-hint">Masuk juga ke Jadwal & deadline dan Cashflow di aplikasi lengkap.</small></div></section>';
  }
  function render() {
    const m = $('dsLayer'); if (!m || !shown) return;
    const s = ST(); if (!s) return;
    const d = today();
    // Ganti hari: kalender kembali ke hari ini (pengeluaran tidak tercatat di tanggal kemarin) dan isian jam tidur kemarin dibuang.
    if (calDay !== d) { calDay = d; calM = d.slice(0, 7); calSel = d; delete dr.dsBed; delete dr.dsWake; nt = null; }
    const b = basics(d), st = streak(), isOn = on(), ae = document.activeElement, fid = ae && m.contains(ae) ? ae.id : '';
    const sel = fid && ae.setSelectionRange && /^(text|search|textarea)$/.test(ae.type || 'text') ? [ae.selectionStart, ae.selectionEnd] : null;
    const bodyEl = $('dsBody'), scroll = bodyEl ? bodyEl.scrollTop : 0;
    const dots = st.dots.map(x => '<i class="' + (x.n === 4 ? 'f' : x.n ? 'p' : '') + (x.t ? ' t' : '') + '" title="' + esc(dShort(x.d) + ': ' + x.n + '/4') + '"></i>').join('');
    const ask = isOn && S().ask !== d ? '<div class="ds-ask"><b>☀️ Hari baru. Masih butuh Mode Dasar hari ini?</b><small>Dua-duanya boleh. Progresmu tidak hilang.</small>' +
      '<div class="ds-btns"><button type="button" class="jb-b jb-pri" data-ds="stay"><span>Ya, tetap</span></button><button type="button" class="jb-b jb-sec" data-ds="off2"><span>Mode lengkap</span></button></div></div>' : '';
    const offb = !isOn ? '<div class="ds-ask ds-offb"><b>Mode Dasar sedang mati.</b><small>' + (kOn() ? 'Kontrak penuh berlaku. ' : '') + 'Progres di bawah tetap bisa kamu isi.</small>' +
      '<div class="ds-btns"><button type="button" class="jb-b jb-pri" data-ds="nyala"><span>🌱 Nyalakan Mode Dasar</span></button></div></div>' : '';
    const kn = isOn && kOn() ? '<div class="ds-k">🛡️ <span><b>Kontrak turun gigi.</b> Yang dihitung hanya Buka/Tutup Hari. Yang lain berhenti dulu tanpa denda.</span></div>' : '';
    m.innerHTML = '<div class="ds-top"><div class="ds-tt"><b>🌱 Mode Dasar</b><small>' + (isOn ? 'Hari ke-' + st.n + ' · dasar penuh ' + st.full + ' hari' : 'Sedang mati · progres tetap tercatat') + '</small>' +
      (dots ? '<div class="ds-dots" aria-label="Tujuh hari terakhir">' + dots + '</div>' : '') + '</div>' +
      (isOn ? '<button type="button" class="ds-full" data-ds="full" aria-label="Lihat aplikasi lengkap">Lengkap ›</button>' : '<button type="button" class="ds-full" data-ds="close" aria-label="Tutup Mode Dasar">Tutup</button>') + '</div>' +
      '<div class="ds-body" id="dsBody">' + ask + offb + nowCard(s, d, b) + basicCard(d, b) + writeCard(b) + dayCard(d) + calCard() + kn +
      (isOn ? '<button type="button" class="ds-off' + (offArm ? ' arm' : '') + '" data-ds="off">' + (offArm ? 'Yakin? Ketuk sekali lagi untuk kembali ke mode lengkap' : 'Kembali ke mode lengkap') + '</button>' +
        '<button type="button" class="ds-link" data-ds="full">Lihat aplikasi lengkap sebentar</button>' : '<button type="button" class="ds-link" data-ds="close">Tutup</button>') + '</div>';
    sig = stateSig();
    const nb = $('dsBody'); if (nb && scroll) nb.scrollTop = scroll;
    if (fid) { const el = $(fid); if (el) { try { el.focus({ preventScroll: true }); if (sel && el.setSelectionRange) el.setSelectionRange(sel[0], sel[1]); } catch (e) { } } }
  }
  function reveal(sel) { setTimeout(() => { const el = document.querySelector('#dsLayer ' + sel); if (el) try { el.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } catch (e) { } }, 30); }
  function onClick(e) {
    const b = e.target.closest('[data-ds]'); if (!b) return;
    const a = b.dataset.ds, id = b.dataset.id, v = b.dataset.v;
    if (a === 'full') return hide();
    if (a === 'close') return hide(true);
    if (a === 'nyala') return openSheet();
    if (a === 'stay') { S(true).ask = today(); save(); return render(); }
    if (a === 'off2') { S(true).ask = today(); return disable(); }
    if (a === 'off') { if (offArm && Date.now() <= offArm) { offArm = 0; return disable(); } offArm = Date.now() + 5000; return render(); }
    if (a === 'pray') return togglePray(id);
    if (a === 'care') return toggleCare(id);
    if (a === 'dur') { dur = +b.dataset.m || 20; return render(); }
    if (a === 'fokus') return fokus();
    if (a === 'aksi') return aksiDone();
    if (a === 'aksigoal') { const x = S(true); x.aksiGoal = !x.aksiGoal; save(); return render(); }
    if (a === 'kokpit') return openKokpit();
    if (a === 'wcat') { wcat = id; return render(); }
    if (a === 'save') return tulis();
    if (a === 'todo') return todoCheck(id);
    if (a === 'toaksi') return todoToAksi(id);
    if (a === 'buka' || a === 'tutup') return hari(a);
    if (a === 'coret') return coret(b.dataset.k, id);
    if (a === 'nt') { nt = { k: b.dataset.k, id }; render(); const el = $('dsNt'); if (el) { el.focus(); reveal('.ds-nb'); } return; }
    if (a === 'nts') return saveNote();
    if (a === 'ntx') { if (nt) delete ntD[keyOf(nt.k, nt.id)]; nt = null; return render(); }
    if (a === 'peek') { peek[id] = true; return render(); }
    if (a === 'area') { openArea = openArea === id ? null : id; nt = null; render(); if (openArea) reveal('[data-ar="' + id + '"]'); return; }
    if (a === 'goto') {
      if (id === 'aksi') { const bd = $('dsBody'), el = $('dsAksi'); if (bd) bd.scrollTop = 0; if (el) el.focus(); return; }
      if (id === 'catat') { const el = $('dsTulis'); if (el) el.focus({ preventScroll: true }); reveal('#dsWrite'); return; }
      const c = dayRec(today()).care || {}, key = id === 'makan' && basics(today()).ate && c.mandi && !c.tidur ? 'tidur' : id;
      openArea = key; render(); reveal('[data-ar="' + key + '"]'); return;
    }
    if (a === 'ibq') { ibq++; return render(); }
    if (a === 'ibsave') return saveIbadah();
    if (a === 'sleep') return saveSleep();
    if (a === 'tgt') { S(true).sleepTarget = +v || 7; save(); return render(); }
    if (a === 'slpn') { S(true).sleepN = +v === 14 ? 14 : 7; save(); return render(); }
    if (a === 'eatnote') return saveEat();
    if (a === 'ork') { ork = ork === v ? '' : v; return render(); }
    if (a === 'orm') { orm = orm === +v ? 0 : +v; return render(); }
    if (a === 'orsave') return saveOlahraga();
    if (a === 'gm') { gm = +v || 3; return render(); }
    if (a === 'gset') return setGoal();
    if (a === 'gedit') { const g = goal(); gEdit = true; gm = g ? (+g.months || 3) : 3; delete dr.dsGoal; return render(); }
    if (a === 'gcancel') { gEdit = false; delete dr.dsGoal; return render(); }
    if (a === 'gext') return goalExtend();
    if (a === 'fksave') return saveFokus();
    if (a === 'fkall') { fkAll = !fkAll; return render(); }
    if (a === 'del') return remove(b.dataset.k, id);
    if (a === 'cal') { calSel = id; nt = null; return render(); }
    if (a === 'calm') { const t = new Date(+calM.slice(0, 4), +calM.slice(5, 7) - 1 + (+b.dataset.m || 0), 1); calM = t.getFullYear() + '-' + pad(t.getMonth() + 1); calSel = calM === today().slice(0, 7) ? today() : calM + '-01'; return render(); }
    if (a === 'calt') { calTab = v === 'ex' ? 'ex' : 'ev'; return render(); }
    if (a === 'evk') { evKind = v === 'event' ? 'event' : 'deadline'; return render(); }
    if (a === 'evsave') return saveEvent();
    if (a === 'exsave') return saveSpend();
  }

  /* ------------------------------------------------------------------ lembar menyalakan */
  function sheet() {
    let m = $('dsSheet'); if (m) return m;
    m = document.createElement('div');
    m.id = 'dsSheet'; m.className = 'jb'; m.setAttribute('role', 'dialog'); m.setAttribute('aria-modal', 'true'); m.setAttribute('aria-labelledby', 'dsSTitle');
    document.body.appendChild(m);
    m.addEventListener('click', e => {
      const b = e.target.closest('[data-dss]'); if (!b) return;
      if (b.dataset.dss === 'close') return closeSheet();
      if (b.dataset.dss === 'go') { const w = ($('dsWhy') || {}).value || ''; closeSheet(); enable(w); }
    });
    return m;
  }
  function openSheet() {
    const m = sheet(), k = kOn();
    m.innerHTML = '<div class="jb-top"><button type="button" class="jb-x" data-dss="close" aria-label="Tutup">' + X + '</button><div class="jb-tt"><b id="dsSTitle">🌱 Mode Dasar</b><small>Versi paling minimal. Progres tetap jalan.</small></div></div>' +
      '<div class="jb-body"><p class="ds-lead">Untuk hari-hari yang berat. Bukan berhenti: cukup jaga yang paling dasar sampai kamu siap kembali.</p>' +
      '<span class="jb-h">Yang tetap jalan</span><ul class="ds-ul"><li>Shalat 5 waktu</li><li>Makan, mandi, tidur cukup</li><li>1 aksi kecil untuk proyek, bisa langsung fokus</li>' +
      '<li>1 baris catatan, plus simpan to-do dan capture</li><li>Progres ibadah, tidur, makan & self care, olahraga, dan fokus utama</li><li>Kalender mini untuk deadline, event, dan pengeluaran</li><li>Buka dan Tutup Hari</li></ul>' +
      (k ? '<span class="jb-h">Kontrak turun gigi</span><ul class="ds-ul"><li><b>Tetap dihitung:</b> Buka/Tutup Hari dan perlindungan hapus.</li><li><b>Berhenti dulu, tanpa denda:</b> ' + PAUSED + '.</li></ul>' : '') +
      '<span class="jb-h">Alasan (opsional)</span><textarea id="dsWhy" class="jb-ta" rows="2" maxlength="300" placeholder="Mis. lagi keluar jalur, butuh pelan dulu"></textarea>' +
      '<span class="jb-hint">Menyala sampai kamu matikan. Tiap hari baru kamu ditanya: masih butuh Mode Dasar?</span>' +
      (k ? '<div class="jb-info">📨 <span>' + esc(wName()) + ' (saksi) dikabari lewat WhatsApp begitu Mode Dasar nyala, dan lagi saat kamu kembali ke mode lengkap.</span></div>' : '') +
      '</div><div class="jb-foot"><button type="button" class="jb-b jb-sec" data-dss="close"><span>Batal</span></button><button type="button" class="jb-b jb-pri" data-dss="go"><span>Nyalakan</span></button></div>';
    m.classList.add('open'); document.documentElement.classList.add('jb-on');
    setTimeout(() => { const x = m.querySelector('.jb-x'); if (x) x.focus(); }, 30);
  }
  const sheetOpen = () => { const m = $('dsSheet'); return !!(m && m.classList.contains('open')); };
  function closeSheet() { const m = $('dsSheet'); if (m) { m.classList.remove('open'); m.innerHTML = ''; } if (!document.querySelector('.jb.open')) document.documentElement.classList.remove('jb-on'); }
  // Dari Semua fitur: saat mati, layar dibuka untuk isi progres; menyalakan Mode Dasar lewat tombol di atasnya.
  function open() { show(true); }

  /* ------------------------------------------------------------------ Bawa ke AI */
  function hasData(r) {
    if (!r) return false;
    const any = o => !!o && typeof o === 'object' && Object.keys(o).length > 0, arr = v => Array.isArray(v) && v.length > 0;
    return any(r.pray) || any(r.care) || arr(r.aksi) || !!r.catat || arr(r.ibadah) || !!r.sleep || arr(r.olahraga) || arr(r.fokus) || !!r.eatNote || arr(r.makanCat) || arr(r.tidurCat) || arr(r.rawatCat);
  }
  // Tanda selesai + tambahan catatan ikut dibawa: sebagai teks dan sebagai field (hanya kalau ada).
  const nT = (k, it) => notesOf(k, it).map(n => n.text);
  const exT = (k, it, t) => { const N = nT(k, it); return t + (it.done ? ' [selesai]' : '') + (N.length ? ' (catatan: ' + N.join('; ') + ')' : ''); };
  const exF = (k, it, o) => { const N = nT(k, it); if (it.done) o.selesai = true; if (N.length) o.catatanTambahan = N; return o; };
  const hayT = (k, L) => L.map(it => [it.text || '', it.note || ''].concat(nT(k, it)).join('\n')).join('\n');
  function records(inR, t0) {
    const x = S(), ds = {}, out = [];
    const gl = id => ((x.goals.find(g => g && g.id === id) || {}).title) || '';
    Object.keys(x.days || {}).forEach(d => { ds[d] = 1; });
    x.spans.forEach(p => { if (!p) return; let d = ymd(new Date(p.a)); const end = p.b ? ymd(new Date(p.b)) : t0; for (let i = 0; i < 400 && d <= end; i++) { ds[d] = 1; d = addDays(d, 1); } });
    Object.keys(ds).filter(d => /^\d{4}-\d{2}-\d{2}$/.test(d) && d <= t0 && inR(d) && (dayActive(d) || hasData(x.days[d]))).sort().forEach(d => {
      try {
        const r = dayRec(d), c = r.care || {}, b = basics(d), p = spanOf(d), act = dayActive(d), yn = v => v ? 'x' : ' ', sl = sleepOf(d), or = orOf(d);
        const pr = b.pray.filter(q => q.at).map(q => q.n), ak = b.aksi.map(a => a.text), eatL = eatOf(d), tdL = catOf(d, 'tidurCat'), rwL = catOf(d, 'rawatCat');
        const eatS = eatL.map(x => exT('mk', x, x.text)).join('; '), tdS = tdL.map(x => exT('td', x, x.text)), rwS = rwL.map(x => exT('rw', x, x.text)), akN = b.aksi.filter(a => nT('ak', a).length);
        const old = EAT_OLD.filter(([k]) => c[k]).map(([, t]) => t), eat = EAT.filter(([k]) => c[k]).map(eatName).concat(old), self = SELF.filter(([k]) => c[k]).map(([, t]) => t);
        const text = [(act ? 'Mode Dasar hari ke-' + dayNo(d) + (p ? ' (nyala sejak ' + dShort(ymd(new Date(p.a))) + ')' : '') : 'Progres dasar (Mode Dasar sedang mati)') + '. Dasar terpenuhi ' + b.n + ' dari 4.',
          '- [' + yn(b.ok[0]) + '] Shalat 5 waktu (' + pr.length + '/5' + (pr.length ? ': ' + pr.join(', ') : '') + ')' + (b.ib.length ? ', ' + b.ib.length + ' catatan ibadah (terpisah, kategori C)' : ''),
          '- [' + yn(b.ok[1]) + '] Makan, mandi, tidur cukup (' + b.care.map(q => q.n.toLowerCase() + ' ' + (q.at ? '✓' : '–')).join(', ') + ')',
          '- [' + yn(b.ok[2]) + '] 1 aksi kecil untuk proyek' + (ak.length ? ': ' + b.aksi.map(a => exT('ak', a, a.text)).join('; ') : b.logs.length ? ' (' + b.logs.length + ' sesi fokus)' : b.fk.length ? ' (progres fokus utama)' : ''),
          '- [' + yn(b.ok[3]) + '] 1 baris catatan',
          sl ? 'Tidur: ' + fromMin(toMin(sl.bed)) + ' → ' + fromMin(toMin(sl.wake)) + ' (' + durS(sl.mins) + ', target ' + target() + ' jam)' : '',
          tdS.length ? 'Catatan tidur: ' + tdS.join('; ') : '',
          eat.length || eatS ? 'Nutrisi: ' + (eat.length ? eat.join(', ') : '–') + (eatS ? ' · ' + eatS : '') : '',
          self.length || rwS.length ? 'Self care: ' + (self.length ? self.join(', ') : '–') + (rwS.length ? ' · ' + rwS.join('; ') : '') : '',
          or.length ? 'Olahraga: ' + or.map(o => exT('or', o, o.kind + ' ' + o.min + ' mnt' + (o.note ? ' (' + o.note + ')' : ''))).join('; ') : '',
          b.fk.length ? 'Progres fokus utama: ' + b.fk.map(f => exT('fk', f, (gl(f.goal) ? gl(f.goal) + ': ' : '') + f.text)).join('; ') : '',
          act && p && p.why ? 'Alasan turun gigi: ' + p.why : '',
          act ? 'Catatan untuk AI: pengguna sedang di Mode Dasar. Sarankan paling banyak 1 aksi kecil per hari dan jangan menambah beban.' : ''].filter(Boolean).join('\n');
        out.push({ ref: 'dasar:' + d, from: 'ops', type: 'dasar', title: act ? 'Mode Dasar' : 'Progres dasar', date: d, scan: 'eh',
          hay: [hayT('ak', b.aksi), hayT('fk', b.fk), hayT('or', or), hayT('mk', eatL), hayT('td', tdL), hayT('rw', rwL), act && p && p.why ? p.why : ''].join('\n'),
          fields: { date: d, modeDasar: act, day: act ? dayNo(d) : null, since: act && p ? ymd(new Date(p.a)) : null, met: b.n, of: 4,
            basics: Object.assign({ shalat: pr, makan: !!b.care[0].at, mandi: !!b.care[1].at, tidurCukup: !!b.care[2].at, aksiKecil: ak, sesiFokus: b.logs.length, catatan: b.ok[3] },
              akN.length ? { aksiCatatan: akN.map(a => ({ aksi: a.text, catatanTambahan: nT('ak', a) })) } : {}),
            tidur: sl || tdS.length ? Object.assign(sl ? { jamTidur: sl.bed, bangun: sl.wake, durasiMenit: sl.mins, targetJam: target() } : {}, tdS.length ? { catatan: tdS } : {}) : null,
            makanNutrisi: Object.assign({ sarapanKukusRebus: !!c.sarapan_kr, makanSiangKukusRebus: !!c.siang_kr, makanMalam: !!c.malam, kopiTidakLewatJam4Sore: !!c.kopi, sayurBuah: !!c.sayur, tinggiProtein: !!c.protein, air: !!c.air, catatan: eatS || null },
              old.length ? { tanpaCaraMasak: old } : {}),
            selfCare: Object.assign({ mandi: !!c.mandi, sikatGigi: !!c.gigi, skincare: !!c.skincare, beresRumah: !!c.rumah, laundry: !!c.laundry }, rwS.length ? { catatan: rwS } : {}),
            olahraga: or.map(o => exF('or', o, { jenis: o.kind, menit: +o.min || 0, catatan: o.note || null })),
            fokusUtama: b.fk.map(f => exF('fk', f, { fokus: gl(f.goal) || null, progres: f.text })),
            reason: act && p && p.why ? p.why : null },
          text });
        if (b.ib.length) out.push({ ref: 'ibadah:' + d, from: 'raw', type: 'ibadah', title: 'Catatan ibadah', date: d, sens: ['ibadah & spiritual'],
          fields: { date: d, shalat: pr, catatan: b.ib.map(i => exF('ib', i, { pertanyaan: i.q || null, jawaban: i.text, jam: hm(i.at) })) },
          text: b.ib.map(i => (i.q ? 'Pertanyaan: ' + i.q + '\nJawaban: ' : '') + exT('ib', i, i.text)).join('\n\n') });
      } catch (e) { }
    });
    x.goals.forEach(g => {
      try {
        if (!g || !g.title) return;
        const st = gStats(g), E = st.E.filter(e => e.d <= t0 && inR(e.d));
        if (!E.length && (g.done || g.start > t0)) return;
        out.push({ ref: 'fokus:' + g.id, from: 'ops', type: 'fokus', title: 'Fokus utama: ' + g.title, date: E.length ? E[0].d : t0, hay: hayT('fk', E),
          fields: { judul: g.title, mulai: g.start, selesai: g.end, bulan: g.months, status: g.done ? 'selesai' : st.over ? 'periode lewat' : 'berjalan', hariKe: st.day, totalHari: st.total,
            hariAdaProgres: st.withP, progres: E.slice().reverse().map(e => exF('fk', e, { date: e.d, text: e.text })) },
          text: 'Fokus utama: ' + g.title + ' (' + dShort(g.start) + ' – ' + dShort(g.end) + ', ' + g.months + ' bulan' + (g.done ? ', selesai' : '') + '). Hari ke-' + st.day + ' dari ' + st.total + '. Ada progres ' + st.withP + ' hari.' +
            (E.length ? '\nProgres:\n' + E.slice().reverse().map(e => '- ' + dShort(e.d) + ': ' + exT('fk', e, e.text)).join('\n') : '') +
            '\nCatatan untuk AI: bantu jaga langkahnya kecil dan konsisten; usulkan satu langkah kecil berikutnya yang realistis.' });
      } catch (e) { }
    });
    return out;
  }

  /* ------------------------------------------------------------------ siklus aplikasi */
  const prevBack = window.AH_back;
  window.AH_back = function () {
    if (sheetOpen()) { closeSheet(); return true; }
    if (shown && nt && !document.querySelector('.modal-backdrop.open, .jb.open')) { nt = null; render(); return true; } // tutup kotak catatan, drafnya tetap ada
    if (typeof prevBack === 'function' && prevBack()) return true;
    // Saat Mode Dasar mati, layar ini hanya halaman progres: tombol kembali menutupnya (kalau tidak ada jendela lain di atasnya).
    if (shown && !on() && !document.querySelector('.modal-backdrop.open')) { hide(true); return true; }
    return false;
  };
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && sheetOpen()) { e.preventDefault(); closeSheet(); } });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { hidAt = Date.now(); peek = nt && peek[nt.id] ? { [nt.id]: true } : {}; return; }
    if (shown) { render(); return; }
    if (on() && dismissed && hidAt && Date.now() - hidAt > 10 * 60000) show();
    else paintPill();
  });
  function boot() { try { if (on()) show(); else paintPill(); } catch (e) { } }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => setTimeout(boot, 450)); else setTimeout(boot, 450);

  window.LO_DASAR = { on, open, show, hide, enable, disable, openSheet, activeAt, dayActive, dayText, records, isShown: () => shown,
    _t: { S, basics, streak, dayNo, cur, stateSig, sleepOf, goal, gStats, ibQ, eatOf, findE, notesOf, PAUSED, BASIC, IBQ } };
})();
