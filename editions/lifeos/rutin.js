/* LIFE OS — Rutin: Bare Minimum harian + aturan Zona Rumah.
   Tab 🌱 Rutin (sebelum Fokus). Data di appState.rutin, jadi ikut backup.
   Tersambung ke kontrak (kontrak.js):
   - centang item, timer quick clean, dan izin Zona Rumah terhitung aktivitas (jeda);
   - item wajib yang masih kosong (atau telat) saat hari ditutup = denda kecil per item, seperti kebiasaan;
   - di hari kerja, dari berangkat sampai jam batas: telat turun dari zona rumah atau naik tanpa izin
     = pelanggaran penuh 'rumah' (bisa banding ke saksi);
   - cek acak: di jam Zona, pada jam acak (jumlahnya per hari juga acak), HP meminta posisi, foto kamera,
     dan lagi ngapain (tulis atau rekam suara) untuk LF. Tidak dijawab tepat waktu = pelanggaran penuh 'cek'
     (bisa diatur jadi denda kecil atau catatan saja);
   - Tutup Hari menanyakan Matter Most besok; besok muncul di tab ini dan masuk Starting Day.
   Perubahan pengaturan yang melonggarkan berlaku besok (sama seperti aturan kontrak). */
(function () {
  'use strict';
  const $ = id => document.getElementById(id);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const now = () => (typeof window.__loNow === 'function' ? window.__loNow() : Date.now());
  const pad = n => String(n).padStart(2, '0');
  const ymd = dt => dt.getFullYear() + '-' + pad(dt.getMonth() + 1) + '-' + pad(dt.getDate());
  const today = () => ymd(new Date(now()));
  const addDays = (d, n) => { const t = new Date(d + 'T12:00:00'); t.setDate(t.getDate() + n); return ymd(t); };
  const midnight = d => new Date(d + 'T00:00:00').getTime();
  const hmMin = s => { const m = /^(\d{1,2})[:.](\d{2})$/.exec(String(s || '').trim()); return m ? +m[1] * 60 + +m[2] : null; };
  const atHM = (d, hm) => midnight(d) + (hmMin(hm) || 0) * 60000;
  const atMin = (d, m) => midnight(d) + Math.round(m) * 60000;
  const fmt = ms => { const t = new Date(ms); return pad(t.getHours()) + '.' + pad(t.getMinutes()); };
  const dot = hm => String(hm || '').replace(':', '.');
  const mmss = s => { s = Math.max(0, Math.round(s)); return Math.floor(s / 60) + ':' + pad(s % 60); };
  const minTxt = m => { m = Math.round(m); return m < 60 ? m + ' menit' : Math.floor(m / 60) + ' jam' + (m % 60 ? ' ' + (m % 60) + ' menit' : ''); };
  const rp = n => 'Rp' + String(Math.round(+n || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  const uid = p => p + '_' + now().toString(36) + Math.random().toString(36).slice(2, 6);
  const clone = o => JSON.parse(JSON.stringify(o));
  const toast = m => { try { showToast(m); } catch (e) { } };
  const save = () => { try { saveState(); } catch (e) { } };
  const DAYN = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'], DAYS = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
  const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  const wd = d => new Date(d + 'T12:00:00').getDay();
  const longDate = d => { const t = new Date(d + 'T12:00:00'); return DAYN[t.getDay()] + ', ' + t.getDate() + ' ' + MON[t.getMonth()]; };
  const K = () => window.LO_KONTRAK || null;
  const api = () => (K() && K().api) || null;
  const plug = n => (window.Capacitor && Capacitor.Plugins && Capacitor.Plugins[n]) || null;
  const native = () => !!(window.Capacitor && Capacitor.isNativePlatform && Capacitor.isNativePlatform());

  /* ------------------------------------------------------------------ bawaan */
  // [id, blok, ikon, nama, wajib, jenis, opsi]
  // jenis: tick (centang), pray (waktu shalat), timer (quick clean), photo (foto + kirim LF), leave (berangkat, ada batas jam),
  //        sd (Starting Day), rest (microsleep), grind (sesi fokus), permit (lewat izin zona), close (Tutup Hari), sleep (tidur)
  const ITEMS = [
    ['bangun', 'pagi', '🪥', 'Sikat gigi + ambil wudhu', 1, 'tick', { hint: 'segera setelah bangun' }],
    ['tahajud', 'pagi', '🌙', 'Shalat tahajud', 0, 'tick', { before: 'fajr' }],
    ['sahur', 'pagi', '🍽️', 'Sahur (kalau puasa)', 0, 'tick', { before: 'fajr' }],
    ['subuh', 'pagi', '🕌', 'Shalat Subuh', 1, 'pray', { p: 'fajr' }],
    ['olahraga', 'pagi', '🏃', 'Olahraga', 0, 'tick'],
    ['sd', 'pagi', '🌅', 'Starting Day', 0, 'sd'],
    ['clean1', 'pagi', '🧹', 'Quick clean rumah', 1, 'timer'],
    ['bekal1', 'pagi', '🥚', 'Bekal high protein', 0, 'tick'],
    ['groom', 'pagi', '🚿', 'Mandi + skincare + grooming rapi', 1, 'photo', { hint: 'foto bukti ke LF sebelum keluar' }],
    ['berangkat', 'pagi', '🚗', 'Berangkat: antar keluarga / ke kantor', 1, 'leave', { work: true }],
    ['jemput', 'siang', '🚗', 'Jemput keluarga', 0, 'tick', { work: true, hint: 'sekitar 10.00–11.00' }],
    ['bekal2', 'siang', '🥚', 'Bekal makan siang', 0, 'permit', { work: true, purpose: 'bekal', mins: 45 }],
    ['zuhur', 'siang', '🕌', 'Zuhur di masjid', 1, 'pray', { p: 'dhuhr', work: true }],
    ['micro', 'siang', '😴', 'Microsleep kalau ngantuk', 0, 'rest', { work: true }],
    ['grind', 'siang', '💪', 'Grind project / belajar / deadline sampai Ashar', 0, 'grind', { work: true }],
    ['ashar', 'siang', '🕌', 'Ashar di masjid', 1, 'pray', { p: 'asr', work: true }],
    ['kantor', 'siang', '🧽', 'Bersihkan kantor, lalu absen pulang', 1, 'tick', { work: true }],
    ['maghrib', 'siang', '🕌', 'Maghrib di masjid', 1, 'pray', { p: 'maghrib', work: true }],
    ['isya', 'siang', '🕌', 'Isya di masjid', 0, 'pray', { p: 'isha', work: true }],
    ['makan', 'malam', '🍽️', 'Makan malam', 0, 'tick'],
    ['clean2', 'malam', '🧹', 'Quick clean rumah', 1, 'timer'],
    ['mandi', 'malam', '🚿', 'Mandi + skincare', 1, 'tick'],
    ['tutup', 'malam', '🌙', 'Tutup Hari + Matter Most besok', 1, 'close'],
    ['tidur', 'malam', '💤', 'Tidur', 0, 'sleep']
  ];
  const BLOK = { pagi: '🌅 Pagi', siang: '🏢 Siang', malam: '🌙 Malam' };
  const PURP = [['micro', '😴', 'Microsleep'], ['print', '🖨️', 'Print dokumen'], ['bersih', '🧹', 'Bersihkan rumah'], ['bekal', '🥚', 'Bikin bekal'], ['lain', '✍️', 'Lainnya']];
  const DEFC = { on: true, work: [1, 2, 3, 4, 5, 6], leave: '07:30', zone: '18:00', zoneName: 'atas rumah', sleep: '21:00', remind: '20:30', clean: 10, fine: 2000, cekMax: 3, cekWin: 10, cekMode: 'vio', cekFine: 5000 };
  const NIDS = { timer: 2901, p5: 2902, p0: 2903, leave: 2904, sleep: 2905 };
  const CEK_IDS = [2906, 2907, 2908, 2909], CEKW_IDS = [2910, 2911, 2912, 2913];
  const CEKM = { vio: 'Pelanggaran penuh', denda: 'Denda kecil', catat: 'Catatan saja' };
  const POS = [['kantor', '🏢', 'Kantor'], ['masjid', '🕌', 'Masjid'], ['luar', '🚶', 'Di luar'], ['bawah', '🏡', ''], ['atas', '⬆️', '']];

  /* ------------------------------------------------------------------ data */
  function S() {
    const r = appState.rutin = (appState.rutin && typeof appState.rutin === 'object') ? appState.rutin : {};
    if (!r.v) { r.v = 1; r.since = addDays(today(), 1); } // denda mulai besok; hari ini untuk mencoba
    if (!r.cekSince) r.cekSince = addDays(today(), 1); // akibat cek acak juga mulai besok sejak fitur ini pertama ada
    if (!r.cfg) r.cfg = clone(DEFC);
    Object.keys(DEFC).forEach(k => { if (r.cfg[k] == null) r.cfg[k] = clone(DEFC[k]); });
    if (!r.items || typeof r.items !== 'object') r.items = {};
    if (!Array.isArray(r.custom)) r.custom = [];
    if (!r.days || typeof r.days !== 'object') r.days = {};
    if (!Array.isArray(r.permits)) r.permits = [];
    if (!r.mm || typeof r.mm !== 'object') r.mm = {};
    if (r.next && r.next.from <= today()) { r.cfg = r.next.cfg; r.items = r.next.items; r.custom = r.next.custom; r.next = null; save(); }
    return r;
  }
  // Aturan yang berlaku untuk hari d (perubahan longgar yang dijadwalkan baru berlaku mulai tanggalnya).
  function conf(d) { const r = S(); return r.next && d >= r.next.from ? r.next : r; }
  const isWork = (d, C) => (C || conf(d)).cfg.work.indexOf(wd(d)) >= 0;
  function items(d) {
    const C = conf(d), out = [];
    ITEMS.forEach(([id, blok, ic, name, wajib, type, o]) => {
      const u = C.items[id] || {};
      if (u.hide) return;
      o = o || {};
      if (o.work && !isWork(d, C)) return;
      const w = u.wajib != null ? !!u.wajib : !!wajib;
      out.push({ id, blok, ic, name: u.name || name, base: name, wajib: w, fine: w ? (u.fine != null ? +u.fine : (type === 'close' ? 0 : +C.cfg.fine)) : 0, type, o });
    });
    C.custom.forEach(c => {
      if (c.hide || (c.work && !isWork(d, C))) return;
      out.push({ id: c.id, blok: c.blok || 'siang', ic: c.ic || '⭐', name: c.name, base: c.name, wajib: !!c.wajib, fine: c.wajib ? +c.fine || 0 : 0, type: 'tick', o: { work: !!c.work }, custom: true });
    });
    return out;
  }
  function dayRec(d, make) { const r = S(); if (!r.days[d] && make) r.days[d] = { it: {} }; return r.days[d] || { it: {} }; }
  function pt(d) { try { const a = api(); return a && a.prayer ? a.prayer(d) : null; } catch (e) { return null; } }
  const sdOf = d => { const r = appState.refleksi; return r && r.sd ? r.sd[d] : null; };
  const restLogs = d => ((appState.rest && appState.rest.log) || []).filter(l => l && l.type === 'micro' && l.day === d && l.honest !== false);
  const closedAt = d => { try { const a = api(); if (a && a.closed) return a.closed(d); } catch (e) { } const r = ((appState.days || {})[d]) || {}; return r.close && r.close.at ? atHM(d, r.close.at) : 0; };
  function grindOf(d) {
    const p = pt(d), a = p ? atMin(d, p.dhuhr) : atHM(d, '12:00'), b = p ? atMin(d, p.asr) : atHM(d, '15:30');
    const L = (appState.logs || []).filter(l => l && l.date === d && hmMin(l.startTime) != null).filter(l => { const s = atHM(d, l.startTime); return s >= a - 30 * 60000 && s < b; });
    return { n: L.length, min: L.reduce((s, l) => s + (+l.durationMin || 0), 0), first: L.length ? Math.min.apply(null, L.map(l => atHM(d, l.startTime))) : 0 };
  }
  // Status satu item pada hari d: { done, at, late?, wait? }
  function status(d, it) {
    const x = dayRec(d).it[it.id];
    if (it.type === 'close') { const c = closedAt(d); return c ? { done: true, at: c } : { done: false }; }
    if (!x) {
      if (it.type === 'sd') { const s = sdOf(d); if (s && s.done) return { done: true, at: s.at, auto: true }; }
      if (it.type === 'rest') { const l = restLogs(d); if (l.length) return { done: true, at: l[0].start, auto: true }; }
      if (it.type === 'grind') { const g = grindOf(d); if (g.n) return { done: true, at: g.first, auto: true }; }
      if (it.type === 'permit') { const p = S().permits.find(q => q.day === d && q.purpose === it.o.purpose && q.down && !q.self); if (p) return { done: true, at: p.down, auto: true }; }
      return { done: false };
    }
    const st = { done: true, at: x.at, x };
    if (it.type === 'leave' && x.at > atHM(d, conf(d).cfg.leave) + 59999) st.late = 'telat ' + minTxt((x.at - atHM(d, conf(d).cfg.leave)) / 60000);
    if (it.type === 'photo') {
      if (!x.sent) { st.done = false; st.wait = 'belum terkirim ke LF'; }
      const lv = dayRec(d).it.berangkat; if (lv && x.at > lv.at) st.late = 'setelah berangkat';
    }
    return st;
  }
  // Item wajib yang kosong atau telat (untuk denda saat Tutup Hari).
  function missed(d) {
    const r = S(); if (!conf(d).cfg.on) return [];
    const out = !r.since || d < r.since ? [] : items(d).filter(it => it.wajib && it.fine > 0 && it.type !== 'close').map(it => ({ it, s: status(d, it) }))
      .filter(x => !x.s.done || x.s.late).map(x => ({ id: x.it.id, name: x.it.name, amt: x.it.fine, why: x.s.late ? x.s.late : x.s.wait || 'kosong' }));
    return out.concat(cekFines(d)); // cek acak yang terlewat, kalau akibatnya diatur "denda kecil"
  }
  function counts(d) {
    const L = items(d), w = L.filter(i => i.wajib), o = L.filter(i => !i.wajib);
    const ok = i => { const s = status(d, i); return s.done && !s.late; };
    return { w: w.filter(ok).length, W: w.length, o: o.filter(i => status(d, i).done).length, O: o.length };
  }

  /* ------------------------------------------------------------------ zona rumah */
  function zone(d) {
    const C = conf(d); if (!C.cfg.on || !isWork(d, C)) return null;
    const lv = dayRec(d).it.berangkat, a = Math.min(lv ? lv.at : Infinity, atHM(d, C.cfg.leave)), b = atHM(d, C.cfg.zone);
    return a < b ? { a, b, name: C.cfg.zoneName || 'atas rumah', until: C.cfg.zone } : null;
  }
  const zoneOn = t => { const z = zone(ymd(new Date(t))); return !!(z && t >= z.a && t < z.b); };
  const activePermit = () => S().permits.find(p => !p.down && !p.self) || null;
  const zname = d => (zone(d || today()) || {}).name || conf(d || today()).cfg.zoneName || 'atas rumah';
  // Izin yang melewati jam batas zona berakhir sendiri tanpa pelanggaran (setelah jam itu memang bebas).
  function autoEnd(t) {
    let ch = false;
    S().permits.forEach(p => { if (p.down || p.self) return; const z = zone(p.day); const end = z ? z.b : midnight(addDays(p.day, 1)); if (p.est >= end && t >= end) { p.down = end; p.auto = true; ch = true; } });
    if (ch) save();
  }
  // Dipanggil kontrak.evaluate: telat turun = pelanggaran penuh (satu per izin).
  function zoneVio(t) {
    autoEnd(t);
    const out = [];
    S().permits.forEach(p => {
      if (p.self) return;
      const lab = '"' + p.label + '"', zn = zname(p.day);
      if (!p.down && t > p.est + 60000) out.push({ key: 'rumah|' + p.id, at: p.est, text: 'Izin naik ke ' + zn + ' (' + lab + ') sampai ' + fmt(p.est) + ', belum lapor turun.' });
      else if (p.down && !p.auto && p.down > p.est + 60000) out.push({ key: 'rumah|' + p.id, at: p.est, text: 'Izin naik ke ' + zn + ' (' + lab + ') sampai ' + fmt(p.est) + ', turun ' + fmt(p.down) + ' (telat ' + minTxt((p.down - p.est) / 60000) + ').' });
    });
    return out.concat(cekVio(t));
  }
  // Rentang aktivitas untuk hitungan jeda kontrak.
  function activity(d) {
    const r = S(), t = now(), out = [];
    Object.keys(dayRec(d).it).forEach(k => { const x = dayRec(d).it[k]; if (x && x.at) out.push([x.at, x.at]); });
    if (dayRec(d).sleep) out.push([dayRec(d).sleep, dayRec(d).sleep]);
    r.permits.forEach(p => { if (p.day === d && !p.self) out.push([p.start, Math.min(p.down || t, p.est)]); });
    if (r.timer && r.timer.day === d) out.push([r.timer.start, Math.min(t, r.timer.end)]);
    (dayRec(d).cek || []).forEach(c => { if (c.sentA) out.push([c.sentA, c.sentA]); if (c.sentV) out.push([c.sentV, c.sentV]); });
    return out;
  }

  /* ------------------------------------------------------------------ cek acak (Zona Rumah) */
  // Jam cek dan jumlahnya per hari diacak dan tidak pernah ditampilkan sebelum waktunya.
  // Selama sesi kontrak (sholat, berkendara, rapat, dll.) atau Rest, cek menunggu sampai sesinya selesai (paling lama 2 jam).
  // Kalau saat itu sedang izin naik, cek dilewati.
  const cekCfg = d => {
    const C = conf(d).cfg;
    return { max: Math.max(0, Math.min(4, Math.round(+C.cekMax || 0))), win: Math.max(3, Math.min(30, Math.round(+C.cekWin || 10))), mode: CEKM[C.cekMode] ? C.cekMode : 'vio', fine: Math.max(0, Math.round(+C.cekFine || 0)) };
  };
  const cekOn = d => { const r = S(); return !!(r.cekSince && d >= r.cekSince); }; // hari pertama fitur ini: masa coba tanpa akibat
  function genCek(d) {
    try { if (window.LO_DASAR && LO_DASAR.on()) return; } catch (e) { } // Mode Dasar: tidak ada cek acak baru
    const rec = dayRec(d); if (rec.cekN != null && (rec.cek || []).length >= rec.cekN) return;
    const z = zone(d), cc = cekCfg(d); if (!z || !cc.max) return;
    const R = dayRec(d, true); if (!Array.isArray(R.cek)) R.cek = [];
    if (R.cekN == null) R.cekN = 1 + Math.floor(Math.random() * cc.max);
    const C = conf(d).cfg, t = now(), lo = Math.max(atHM(d, C.leave) + 30 * 60000, t + 10 * 60000), hi = z.b - (15 + cc.win) * 60000;
    let free = hi - lo >= 60000 ? [[lo, hi]] : [];
    const p = pt(d);
    // tidak di sekitar Zuhur dan Ashar (biasanya di masjid)
    if (p) ['dhuhr', 'asr'].forEach(k => {
      if (p[k] == null) return;
      const m = atMin(d, p[k]), a = m - 10 * 60000, b = m + 35 * 60000;
      free = free.reduce((o, [x, y]) => o.concat(b <= x || a >= y ? [[x, y]] : [[x, Math.min(y, a)], [Math.max(x, b), y]].filter(([u, v]) => v - u >= 60000)), []);
    });
    const total = free.reduce((s, [x, y]) => s + y - x, 0);
    const pick = () => { let q = Math.random() * total; for (const [x, y] of free) { if (q < y - x) return x + q; q -= y - x; } return free[free.length - 1][1]; };
    while (total >= 60000 && R.cek.length < R.cekN) {
      let at = 0;
      for (const gap of [75, 40, 15]) { for (let i = 0; i < 40 && !at; i++) { const c = Math.floor(pick() / 60000) * 60000; if (R.cek.every(o => Math.abs(o.at - c) >= gap * 60000)) at = c; } if (at) break; }
      if (!at) break;
      R.cek.push({ id: uid('ck'), at });
    }
    R.cekN = R.cek.length; // yang tidak muat hari ini tidak dicoba lagi
    R.cek.sort((a, b) => a.at - b.at); save();
  }
  function cekOf(d) { if (d === today()) genCek(d); return dayRec(d).cek || []; }
  // Rentang sesi yang menunda cek: sesi kontrak (sholat, makan, berkendara, rapat, ...) dan Rest.
  function pauses(t) {
    const out = [], k = appState.kontrak, rs = appState.rest;
    if (k) { (k.sessLog || []).forEach(s => { if (s && s.start && s.end) out.push([s.start, s.end]); }); if (k.sess && k.sess.start) out.push([k.sess.start, k.sess.end]); }
    if (rs) { (rs.log || []).forEach(e => { if (e && e.start && e.end) out.push([e.start, e.end]); }); if (rs.cur && rs.cur.start) out.push([rs.cur.start, rs.cur.end || t]); }
    return out;
  }
  function cekStart(c, t) {
    if (c.s) return c.s;
    let s = c.at; const cap = c.at + 120 * 60000, P = pauses(t);
    for (let i = 0; i < 12; i++) { const iv = P.find(([a, b]) => a <= s && s < b); if (!iv) break; s = Math.min(iv[1], cap); if (s >= cap) break; }
    if (s <= t) c.s = s; // sudah mulai: jam mulainya tidak bergeser lagi
    return s;
  }
  const dasarAt = t => { try { return !!(window.LO_DASAR && LO_DASAR.activeAt(t)); } catch (e) { return false; } };
  // Status satu cek: wait (belum waktunya) · due (sedang berlangsung) · ok · late (dijawab telat) · miss (terlewat) · skip
  function cekSt(d, c, t) {
    t = t || now();
    const s = cekStart(c, t), dl = s + cekCfg(d).win * 60000, z = zone(d);
    if (c.ans) return { st: c.ans > dl + 30000 ? 'late' : 'ok', s, dl };
    if (c.sentA && t < dl) return { st: 'due', s, dl };
    if (dasarAt(s) || dasarAt(dl)) return { st: 'skip', why: 'Mode Dasar', s, dl }; // termasuk cek yang sudah dijadwalkan sebelum Mode Dasar dinyalakan
    if (z && s >= z.b) return { st: 'skip', why: 'Zona sudah selesai', s, dl };
    if (S().permits.some(p => p.day === d && !p.self && p.start <= s && (!p.down || p.down > s))) return { st: 'skip', why: 'sedang izin naik', s, dl };
    if (t < s) return { st: 'wait', s, dl };
    return { st: t < dl ? 'due' : 'miss', s, dl };
  }
  const cekDue = t => { const d = today(); for (const c of cekOf(d)) { const x = cekSt(d, c, t); if (x.st === 'due' && !c.ans) return { c, x }; } return null; };
  const recentDays = () => Object.keys(S().days).filter(d => d >= addDays(today(), -3) && d <= today());
  // Dipanggil lewat zoneVio (kontrak.evaluate): cek yang tidak dijawab tepat waktu = pelanggaran penuh 'cek'.
  function cekVio(t) {
    const out = [];
    recentDays().forEach(d => {
      if (!cekOn(d) || cekCfg(d).mode !== 'vio') return;
      (dayRec(d).cek || []).forEach(c => {
        const x = cekSt(d, c, t);
        if (x.st === 'miss') out.push({ key: 'cek|' + c.id, rule: 'cek', at: x.dl, text: 'Cek acak ' + fmt(x.s) + ': posisi, foto, dan keterangan tidak terkirim sampai ' + fmt(x.dl) + '.' });
        else if (x.st === 'late') out.push({ key: 'cek|' + c.id, rule: 'cek', at: x.dl, text: 'Cek acak ' + fmt(x.s) + ': baru dijawab ' + fmt(c.ans) + ' (telat ' + minTxt((c.ans - x.dl) / 60000) + ').' });
      });
    });
    return out;
  }
  // Untuk denda Tutup Hari (lewat missed) kalau akibatnya diatur "denda kecil".
  function cekFines(d) {
    const cc = cekCfg(d); if (!cekOn(d) || cc.mode !== 'denda' || !cc.fine) return [];
    return (dayRec(d).cek || []).map(c => ({ c, x: cekSt(d, c, now()) })).filter(o => o.x.st === 'miss' || o.x.st === 'late')
      .map(o => ({ id: 'cek-' + o.c.id, name: 'Cek acak ' + fmt(o.x.s), amt: cc.fine, why: o.x.st === 'late' ? 'dijawab telat' : 'tidak dijawab' }));
  }
  const cap1 = s => s.charAt(0).toUpperCase() + s.slice(1);
  function posLabel(id, d) {
    const zn = zname(d), P = POS.find(x => x[0] === id);
    if (!P) return id || '-';
    if (id === 'atas') return P[1] + ' ' + cap1(zn);
    if (id === 'bawah') return P[1] + ' ' + (/^atas\s/i.test(zn) ? cap1(zn.replace(/^atas/i, 'bawah')) : 'Di rumah, bukan ' + zn);
    return P[1] + ' ' + P[2];
  }

  /* ------------------------------------------------------------------ kirim ke LF */
  async function shareLF(text, media) {
    const w = plug('AhWidget'), d = media && media[0];
    if (native() && w && w.shareContent) {
      try {
        let b64 = null, mime = null, name = null;
        if (d && window.AHM) {
          const rec = await AHM.idbGet(d.id);
          if (rec && rec.blob) {
            b64 = await new Promise((res, rej) => { const fr = new FileReader(); fr.onload = () => res(String(fr.result).split(',')[1] || ''); fr.onerror = rej; fr.readAsDataURL(rec.blob); });
            mime = (rec.blob.type || 'image/jpeg').split(';')[0];
            const ext = /webm/.test(mime) ? 'webm' : /ogg/.test(mime) ? 'ogg' : /audio\/(mp4|m4a|aac)/.test(mime) ? 'm4a' : /png/.test(mime) ? 'png' : 'jpg';
            name = d.name && /\.[a-z0-9]{2,4}$/i.test(d.name) ? d.name : 'bukti-' + today() + '-' + fmt(now()).replace('.', '') + '.' + ext;
          }
        }
        // Tujuan sama dengan laporan kontrak (aplikasi + grup pilih sendiri atau langsung ke nomor partner).
        const sh = (appState.kontrak && appState.kontrak.share) || {}, PK = { wab: 'com.whatsapp.w4b', wa: 'com.whatsapp', discord: 'com.discord' };
        let to = { pkg: PK[sh.app || 'wab'] || null, jid: null };
        try { const A = api(); if (A && A.shareTo) to = A.shareTo('partner'); } catch (e) { }
        await w.shareContent({ text, base64: b64, mime, name, pkg: to.pkg, jid: to.jid });
        try { if (window.LO_KUNCI) LO_KUNCI.mark(); } catch (e) { } // terhitung laporan (pasal Hilang = Hangus)
        return true;
      } catch (e) { }
    }
    try { if (K() && K().share) { await K().share(text, 'witness'); return true; } } catch (e) { }
    return false;
  }
  const waL = (k, v) => '*' + k + ' :* _' + String(v || '-') + '_';

  /* ------------------------------------------------------------------ aksi item */
  function tick(id, extra) {
    const d = today(), rec = dayRec(d, true);
    rec.it[id] = Object.assign({ at: now() }, extra || {});
    save(); kick();
  }
  function untick(id) { const rec = dayRec(today(), true); delete rec.it[id]; save(); kick(); }
  function startTimer(id) {
    const r = S(), mins = Math.max(1, +conf(today()).cfg.clean || 10);
    if (r.timer) { toast('⏱️ Timer ' + itemName(r.timer.id) + ' masih jalan.'); return; }
    r.timer = { id, day: today(), start: now(), end: now() + mins * 60000, mins };
    save(); kick(); toast('🧹 ' + mins + ' menit dimulai. Gerak!');
  }
  function endTimer(early) {
    const r = S(), T = r.timer; if (!T) return;
    const t = Math.min(now(), T.end), m = Math.max(0, Math.round((t - T.start) / 60000));
    r.timer = null;
    dayRec(T.day, true).it[T.id] = { at: t, mins: early ? m : T.mins };
    save(); kick();
    toast(early ? '🧹 Selesai ' + minTxt(m) + '.' : '🧹 Quick clean ' + T.mins + ' menit selesai ✓');
  }
  const itemName = id => { const it = items(today()).find(i => i.id === id) || ITEMS.find(i => i[0] === id); return it ? (it.name || it[3]) : id; };
  function leaveNow() {
    const d = today(), g = status(d, items(d).find(i => i.id === 'groom') || { id: 'groom', type: 'photo' });
    tick('berangkat');
    const late = status(d, { id: 'berangkat', type: 'leave' }).late;
    toast((late ? '⚠️ Berangkat ' + fmt(now()) + ' (' + late + ').' : '🚗 Berangkat ' + fmt(now()) + '. Zona Rumah aktif sampai ' + dot(conf(d).cfg.zone) + '.') + (g.done ? '' : ' Foto grooming belum terkirim.'));
  }
  function sleepNow() {
    const t = now(), h = new Date(t).getHours(), d = h < 4 ? addDays(today(), -1) : today();
    dayRec(d, true).sleep = t; dayRec(d, true).it.tidur = { at: t }; save(); kick();
    const lim = atHM(d, conf(d).cfg.sleep), over = Math.round((t - lim) / 60000);
    toast(over > 0 ? '💤 Tidur ' + fmt(t) + ', lewat ' + minTxt(over) + ' dari target.' : '💤 Tidur ' + fmt(t) + '. Sesuai target, selamat istirahat.');
  }
  function goTab(t) { try { if (window.AH18 && AH18.setTab) AH18.setTab(t, { restore: false, quiet: true }); } catch (e) { } }

  /* ------------------------------------------------------------------ lembar (modal) */
  const onClose = {};
  function modal(id, html) {
    let m = $(id);
    if (!m) { m = document.createElement('div'); m.id = id; m.addEventListener('click', e => { if (e.target === m || e.target.closest('[data-close]')) closeM(id); }); }
    m.className = 'modal-backdrop lok-modal rt-modal';
    const f = document.activeElement, key = f && m.contains(f) && f.dataset ? f.dataset.k : null, pos = key && f.selectionStart != null ? f.selectionStart : null;
    m.innerHTML = '<div class="modal-box">' + html + '</div>';
    document.body.appendChild(m); m.classList.add('open');
    if (key) { const g = m.querySelector('[data-k="' + key + '"]'); if (g) { g.focus(); try { if (pos != null) g.setSelectionRange(pos, pos); } catch (e) { } } }
    try { if (window.AHM) AHM.paint(); } catch (e) { }
    return m;
  }
  function closeM(id) { const f = onClose[id]; if (f) { delete onClose[id]; try { f(); } catch (e) { } } const m = $(id); if (m) m.classList.remove('open'); }
  const head = (t, id) => '<div class="modal-sticky-top"><div class="card-title">' + t + '</div><button type="button" class="btn btn-xs" data-close="' + id + '" aria-label="Tutup">✕</button></div>';
  const mediaHtml = (list, hint) => '<div class="lok-media"><div class="lok-media-list">' + ((window.AHM && list.length) ? AHM.strip(list) : '<span class="muted">' + esc(hint) + '</span>') + '</div>' +
    '<button type="button" class="btn btn-sm btn-block" data-act="photo">📷 ' + (list.length ? 'Ganti foto' : 'Ambil foto') + '</button></div>';
  async function takePhoto(list, title, fresh) {
    if (!window.AHM) { toast('⚠️ Kamera/lampiran tidak tersedia'); return false; }
    const pr = AHM.capturePhoto({ title: title || 'Foto bukti' });
    // Cek acak: harus foto baru dari kamera, bukan dari galeri.
    if (fresh) { const g = document.querySelector('#ahmCam [data-act="gallery"]'); if (g) g.remove(); }
    const d = await pr;
    if (!d) return false;
    list.splice(0, list.length, d); return true;
  }

  // Bukti grooming: foto + kirim ke LF.
  function openGroom() {
    const d = today(), x = dayRec(d).it.groom, st = { media: x && x.media ? x.media.slice() : [], note: x ? x.note || '' : '' };
    const render = () => {
      const m = modal('rtGroom', head('🚿 Bukti grooming', 'rtGroom') +
        '<p class="sheet-sub">Sudah mandi, skincare, dan tampil rapi. Foto buktinya terkirim ke LF sebelum kamu keluar rumah.</p>' +
        (x && x.sent ? '<div class="rt-ok">✓ Terkirim ' + fmt(x.sent) + '</div>' : '') +
        mediaHtml(st.media, 'Wajib 1 foto.') +
        '<label class="lok-lbl">Catatan (opsional)</label><input type="text" class="lok-in" data-k="note" placeholder="Misal: siap antar keluarga" value="' + esc(st.note) + '">' +
        '<button type="button" class="btn btn-primary btn-block lok-gap-top" data-act="send"' + (st.media.length ? '' : ' disabled') + '>📤 ' + (x && x.sent ? 'Kirim ulang ke LF' : 'Kirim ke LF & centang') + '</button>');
      m.oninput = e => { if (e.target.dataset.k === 'note') st.note = e.target.value; };
      m.onclick = async e => {
        const b = e.target.closest('[data-act]'); if (!b) return;
        if (b.dataset.act === 'photo') { if (await takePhoto(st.media, 'Foto grooming')) render(); }
        if (b.dataset.act === 'send') {
          if (!st.media.length) return;
          const t = now();
          dayRec(d, true).it.groom = { at: x && x.at && x.sent ? x.at : t, media: st.media.slice(), note: st.note.trim(), sent: t };
          save();
          await shareLF('*🚿 GROOMING · ' + fmt(t) + '*\n' + waL('Status', 'Sudah mandi, skincare, rapi') + (st.note.trim() ? '\n' + waL('Catatan', st.note.trim()) : ''), st.media);
          closeM('rtGroom'); kick(); toast('🚿 Bukti grooming terkirim ✓');
        }
      };
    };
    render();
  }

  // Izin naik ke zona rumah.
  function openPermit(pre) {
    const d = today(), t0 = now(), z = zone(d);
    if (!z || t0 < z.a || t0 >= z.b) { toast(z ? (t0 < z.a ? 'Zona Rumah aktif setelah berangkat.' : 'Sudah lewat ' + dot(z.until) + ': bebas, tidak perlu izin.') : 'Hari ini tidak ada aturan Zona Rumah.'); return; }
    if (activePermit()) { openDown(); return; }
    const st = { p: (pre && pre.purpose) || '', other: '', mins: (pre && pre.mins) || 30, media: [] };
    const label = () => st.p === 'lain' ? st.other.trim() : ((PURP.find(x => x[0] === st.p) || [])[2] || '');
    const ok = () => !!(st.p && label() && st.mins >= 5 && st.mins <= 120 && st.media.length);
    const render = () => {
      const est = now() + st.mins * 60000;
      const m = modal('rtPermit', head('🏠 Izin naik ke ' + esc(z.name), 'rtPermit') +
        '<p class="sheet-sub">Sampai ' + dot(z.until) + ' hanya boleh dengan izin. Foto saat naik dan saat turun ikut terkirim ke LF. Telat turun = pelanggaran.</p>' +
        '<label class="lok-lbl">Untuk keperluan apa?</label><div class="lok-chips" data-g="p">' + PURP.map(x => '<button type="button" class="lok-chip' + (st.p === x[0] ? ' on' : '') + '" data-v="' + x[0] + '">' + x[1] + ' ' + x[2] + '</button>').join('') + '</div>' +
        (st.p === 'lain' ? '<input type="text" class="lok-in" data-k="other" placeholder="Tulis keperluannya" value="' + esc(st.other) + '">' : '') +
        '<label class="lok-lbl">Kapan turun lagi?</label><div class="lok-chips" data-g="mins">' + [15, 30, 45, 60].map(v => '<button type="button" class="lok-chip' + (st.mins === v ? ' on' : '') + '" data-v="' + v + '">' + v + ' menit</button>').join('') + '</div>' +
        '<div class="rt-type"><span>atau ketik</span><input type="number" inputmode="numeric" class="lok-in" data-k="mins" min="5" max="120" value="' + st.mins + '"><span>menit</span></div>' +
        '<p class="lok-note">Turun paling lambat <b id="rtEst">' + fmt(est) + '</b>.</p>' +
        '<label class="lok-lbl">Foto saat naik <small>wajib</small></label>' + mediaHtml(st.media, 'Foto keperluanmu (misal printer, dapur).') +
        '<p class="lok-note">Bahas framework kerjaan/project boleh. Urusan sistem tetap lewat Sesi Sistem.</p>' +
        '<button type="button" class="btn btn-primary btn-block lok-gap-top" data-act="go"' + (ok() ? '' : ' disabled') + '>🏠 Mulai izin & kirim ke LF</button>');
      m.oninput = e => {
        const k = e.target.dataset.k;
        if (k === 'other') { st.other = e.target.value; const b = m.querySelector('[data-act="go"]'); if (b) b.disabled = !ok(); }
        if (k === 'mins') { const v = Math.round(+e.target.value || 0); if (v >= 5 && v <= 120) { st.mins = v; const el = $('rtEst'); if (el) el.textContent = fmt(now() + v * 60000); m.querySelectorAll('[data-g="mins"] [data-v]').forEach(c => c.classList.toggle('on', +c.dataset.v === v)); } const b = m.querySelector('[data-act="go"]'); if (b) b.disabled = !ok(); }
      };
      m.onclick = async e => {
        const c = e.target.closest('[data-g] [data-v]');
        if (c) { const g = c.closest('[data-g]').dataset.g; if (g === 'p') st.p = c.dataset.v; else st.mins = +c.dataset.v; render(); return; }
        const b = e.target.closest('[data-act]'); if (!b) return;
        if (b.dataset.act === 'photo') { if (await takePhoto(st.media, 'Foto saat naik')) render(); }
        if (b.dataset.act === 'go' && ok()) {
          const t = now(), p = { id: uid('zr'), day: today(), purpose: st.p, label: label(), mins: st.mins, start: t, est: t + st.mins * 60000, up: st.media.slice(), down: 0, dmedia: [] };
          S().permits.push(p); save();
          await shareLF('*🏠 IZIN NAIK KE ' + zname().toUpperCase() + ' · ' + fmt(t) + '*\n' + waL('Keperluan', p.label) + '\n' + waL('Turun paling lambat', fmt(p.est) + ' (' + p.mins + ' menit)'), p.up);
          closeM('rtPermit'); kick();
          toast('🏠 Izin sampai ' + fmt(p.est) + '. Lapor turun sebelum waktunya.');
          if (p.purpose === 'micro' && window.LO_REST) setTimeout(() => { try { LO_REST.start('micro'); } catch (x) { } }, 400);
        }
      };
    };
    render();
  }
  // Lapor sudah turun / keluar.
  function openDown() {
    const p = activePermit(); if (!p) return;
    const st = { media: [], note: '' };
    const render = () => {
      const t = now(), late = t > p.est + 60000;
      const m = modal('rtDown', head('⬇️ Lapor sudah turun', 'rtDown') +
        '<p class="sheet-sub">' + esc(p.label) + ' · naik ' + fmt(p.start) + ', turun paling lambat ' + fmt(p.est) + '.</p>' +
        (late ? '<div class="lok-warnbox">Sudah lewat ' + minTxt((t - p.est) / 60000) + ' dari estimasi. Pelanggaran tetap tercatat; tetap lapor turun sekarang.</div>' : '') +
        '<label class="lok-lbl">Foto saat sudah turun / keluar <small>wajib</small></label>' + mediaHtml(st.media, 'Foto di bawah atau di luar rumah.') +
        '<label class="lok-lbl">Catatan (opsional)</label><input type="text" class="lok-in" data-k="note" placeholder="Misal: dokumen sudah dicetak" value="' + esc(st.note) + '">' +
        '<button type="button" class="btn btn-primary btn-block lok-gap-top" data-act="go"' + (st.media.length ? '' : ' disabled') + '>⬇️ Sudah turun & kirim ke LF</button>');
      m.oninput = e => { if (e.target.dataset.k === 'note') st.note = e.target.value; };
      m.onclick = async e => {
        const b = e.target.closest('[data-act]'); if (!b) return;
        if (b.dataset.act === 'photo') { if (await takePhoto(st.media, 'Foto saat turun')) render(); }
        if (b.dataset.act === 'go' && st.media.length) {
          const t = now(), lateM = Math.max(0, Math.round((t - p.est) / 60000));
          p.down = t; p.dmedia = st.media.slice(); p.note = st.note.trim(); save();
          await shareLF('*⬇️ SUDAH TURUN · ' + fmt(t) + '*\n' + waL('Keperluan', p.label) + '\n' + waL('Naik / turun', fmt(p.start) + ' / ' + fmt(t) + ' (estimasi ' + fmt(p.est) + ')') + '\n' + waL('Status', t > p.est + 60000 ? 'TELAT ' + minTxt(lateM) : 'Tepat waktu') + (p.note ? '\n' + waL('Catatan', p.note) : ''), p.dmedia);
          closeM('rtDown'); kick();
          toast(t > p.est + 60000 ? '⚠️ Turun telat ' + minTxt(lateM) + ': tercatat sebagai pelanggaran.' : '✅ Turun tepat waktu ' + fmt(t) + '.');
          try { if (K() && K()._t && K()._t.tick) setTimeout(() => K()._t.tick(), 300); } catch (x) { }
        }
      };
    };
    render();
  }
  // Jujur: tadi naik tanpa izin.
  function openSelf() {
    const d = today(), z = zone(d); if (!z) { toast('Hari ini tidak ada aturan Zona Rumah.'); return; }
    const st = { at: fmt(now()).replace('.', ':'), why: '' };
    const render = () => {
      const m = modal('rtSelf', head('🙋 Naik tanpa izin', 'rtSelf') +
        '<p class="sheet-sub">Terima kasih sudah jujur. Ini dicatat sebagai pelanggaran Zona Rumah (sama seperti aturan lain: bisa diterima atau dibanding ke saksi).</p>' +
        '<label class="lok-lbl">Jam berapa naik?</label><input type="time" class="lok-in" data-k="at" value="' + esc(st.at) + '">' +
        '<label class="lok-lbl">Untuk apa / kenapa?</label><input type="text" class="lok-in" data-k="why" placeholder="Tulis jujur" value="' + esc(st.why) + '">' +
        '<button type="button" class="btn btn-primary btn-block lok-gap-top" data-act="go"' + (st.why.trim() ? '' : ' disabled') + '>Catat pelanggaran</button>');
      m.oninput = e => { const k = e.target.dataset.k; if (k) st[k] = e.target.value; const b = m.querySelector('[data-act="go"]'); if (b) b.disabled = !st.why.trim(); };
      m.onclick = e => {
        const b = e.target.closest('[data-act="go"]'); if (!b || !st.why.trim()) return;
        const at = Math.min(now(), atHM(d, st.at || fmt(now()).replace('.', ':'))), p = { id: uid('zr'), day: d, self: true, label: st.why.trim(), start: at, est: at, down: at, up: [], dmedia: [] };
        S().permits.push(p); save();
        const A = api(); let v = null;
        try { if (A && A.active && A.active() && A.vio) v = A.vio('rumah|' + p.id, 'rumah', at, 'Naik ke ' + z.name + ' tanpa izin jam ' + fmt(at) + ': ' + p.label + ' (diakui sendiri).'); } catch (x) { }
        closeM('rtSelf'); kick();
        toast(v ? '📝 Pelanggaran dicatat. Pilih terima atau banding.' : '📝 Tercatat.');
        try { if (v && K()._t && K()._t.openViolation) setTimeout(() => K()._t.openViolation(true), 400); } catch (x) { }
      };
    };
    render();
  }

  // 📍 Jawab cek acak: posisi + lagi ngapain (tulis, atau rekam suara kalau buru-buru) + foto kamera → LF.
  const cekSheet = { render: null };
  function openCek(id) {
    const d = today(), c = cekOf(d).find(x => x.id === id); if (!c) return;
    const st = { pos: c.pos || '', note: c.note || '', media: (c.media || []).slice(), voice: (c.voice || []).slice() };
    const zn = zname(d);
    const lateTxt = () => !cekOn(d) ? 'Masa coba: belum ada akibat.' : ({ vio: 'Pelanggaran tetap tercatat (bisa banding ke saksi).', denda: 'Kena denda ' + rp(cekCfg(d).fine) + ' saat Tutup Hari.', catat: 'Tercatat telat di laporan.' })[cekCfg(d).mode];
    const render = cekSheet.render = () => {
      const t = now(), x = cekSt(d, c, t), left = (x.dl - t) / 1000, P = activePermit(), selfUp = st.pos === 'atas' && !P;
      const ready = !!(st.pos && st.media.length && (st.note.trim() || st.voice.length));
      let h = head('📍 Cek acak · ' + fmt(x.s), 'rtCek');
      if (!c.sentA) {
        h += '<p class="sheet-sub">' + (left > 0 ? 'Kirim posisi, lagi ngapain, dan foto sebelum <b>' + fmt(x.dl) + '</b> · sisa <b><span class="rt-cd" data-cd="' + x.dl + '">' + mmss(left) + '</span></b>.'
          : '<span class="rt-bad">Lewat ' + minTxt(Math.max(1, -left / 60)) + ' dari batas ' + fmt(x.dl) + '.</span> Tetap kirim. ' + esc(lateTxt())) + '</p>' +
          '<label class="lok-lbl">1 · Di mana kamu sekarang?</label><div class="lok-chips" data-g="pos">' + POS.map(([k]) => '<button type="button" class="lok-chip' + (st.pos === k ? ' on' : '') + '" data-v="' + k + '">' + esc(posLabel(k, d)) + '</button>').join('') + '</div>' +
          (selfUp ? '<div class="lok-warnbox">Naik ke ' + esc(zn) + ' tanpa izin = pelanggaran Zona Rumah. Lapor jujur di sini: tercatat dan bisa dibanding ke saksi.</div>' : '') +
          (st.pos === 'atas' && P ? '<p class="lok-note">Sedang izin: ' + esc(P.label) + ' sampai ' + fmt(P.est) + '.</p>' : '') +
          '<label class="lok-lbl">2 · Lagi ngapain?</label><textarea class="lok-in ag" rows="2" data-k="note" placeholder="Tulis singkat, mis. susun laporan bab 3">' + esc(st.note) + '</textarea>' +
          (st.voice.length
            ? '<div class="rt-voice">' + (window.AHM ? AHM.strip(st.voice) : '🎙️ Rekaman') + '<button type="button" class="btn btn-xs" data-act="rec">🔁 Rekam ulang</button></div>'
            : '<button type="button" class="btn btn-block" data-act="rec">🎙️ Buru-buru? Rekam suara saja</button>') +
          '<label class="lok-lbl">3 · Foto tempatmu sekarang <small>kamera, wajib</small></label>' + mediaHtml(st.media, 'Foto sekitarmu: meja kerja, masjid, jalan, dll.') +
          '<button type="button" class="btn btn-primary btn-block lok-gap-top" data-act="send"' + (ready ? '' : ' disabled') + '>' + (selfUp ? '📤 Lapor jujur & kirim ke LF' : '📤 Kirim ke LF') + '</button>';
      } else {
        h += '<div class="rt-ok">✓ Posisi & foto terkirim ' + fmt(c.sentA) + '</div>' +
          (c.ans ? '<p class="sheet-sub">Rekaman suaranya bisa dikirim juga.</p>'
            : '<p class="sheet-sub">Langkah terakhir: kirim rekaman suaranya. Cek baru terjawab setelah ini' + (left > 0 ? ' · sisa <b><span class="rt-cd" data-cd="' + x.dl + '">' + mmss(left) + '</span></b>' : '') + '.</p>') +
          '<div class="rt-voice">' + (window.AHM ? AHM.strip(c.voice || []) : '🎙️ Rekaman') + '</div>' +
          '<button type="button" class="btn btn-primary btn-block lok-gap-top" data-act="voice">🎙️ Kirim rekaman ke LF</button>';
      }
      const m = modal('rtCek', h);
      m.oninput = e => { if (e.target.dataset.k === 'note') { st.note = e.target.value; const b = m.querySelector('[data-act="send"]'); if (b) b.disabled = !(st.pos && st.media.length && (st.note.trim() || st.voice.length)); } };
      m.onclick = async e => {
        const ch = e.target.closest('[data-g="pos"] [data-v]'); if (ch) { st.pos = ch.dataset.v; render(); return; }
        const b = e.target.closest('[data-act]'); if (!b || b.disabled) return;
        const a = b.dataset.act;
        if (a === 'photo') { if (await takePhoto(st.media, 'Foto tempatmu sekarang', true)) render(); return; }
        if (a === 'rec') {
          if (!window.AHM || !AHM.recordAudio) { toast('⚠️ Perekam tidak tersedia.'); return; }
          const v = await AHM.recordAudio({ title: 'Lagi ngapain?' }); if (v) { st.voice = [v]; render(); } return;
        }
        if (a === 'send') {
          if (!(st.pos && st.media.length && (st.note.trim() || st.voice.length))) return;
          b.disabled = true;
          const t = now(), x = cekSt(d, c, t), up = st.pos === 'atas', perm = activePermit();
          Object.assign(c, { pos: st.pos, note: st.note.trim(), media: st.media.slice(), voice: st.voice.slice(), sentA: t });
          if (c.note) c.ans = t;
          let v = null;
          if (up && !perm) { // jujur: sedang di atas tanpa izin
            const p = { id: uid('zr'), day: d, self: true, label: 'Cek acak ' + fmt(x.s) + ': ' + (c.note || 'rekaman suara'), start: t, est: t, down: t, up: [], dmedia: [] };
            S().permits.push(p); c.self = p.id;
            const A = api();
            try { if (A && A.active && A.active() && A.vio) v = A.vio('rumah|' + p.id, 'rumah', t, 'Cek acak ' + fmt(x.s) + ': sedang di ' + zn + ' tanpa izin (diakui sendiri).'); } catch (y) { }
          }
          save();
          const lateM = (t - x.dl) / 60000;
          await shareLF('*📍 CEK ACAK · ' + fmt(t) + '*\n' + waL('Diminta', fmt(x.s) + ' · ' + (lateM > 0.5 ? 'TELAT ' + minTxt(lateM) : 'dijawab ' + Math.max(0, Math.round((t - x.s) / 60000)) + ' menit')) + '\n' +
            waL('Posisi', posLabel(c.pos, d).replace(/^\S+\s/, '') + (up ? (perm ? ' (sedang izin: ' + perm.label + ')' : ' (TANPA IZIN, diakui)') : '')) + '\n' +
            waL('Lagi ngapain', c.note || '🎙️ rekaman suara (menyusul setelah ini)'), c.media);
          kick();
          if (c.voice.length) render(); else { closeM('rtCek'); toast(lateM > 0.5 ? '📍 Terkirim, tapi telat ' + minTxt(lateM) + '.' : '📍 Cek acak terjawab ✓'); }
          try { if (v && K()._t && K()._t.openViolation) setTimeout(() => K()._t.openViolation(true), 500); } catch (y) { }
          try { if (K() && K()._t && K()._t.tick) setTimeout(() => K()._t.tick(), 300); } catch (y) { }
          return;
        }
        if (a === 'voice') {
          b.disabled = true;
          await shareLF('*🎙️ CEK ACAK ' + fmt(cekSt(d, c, now()).s) + ' · lagi ngapain*', c.voice || []);
          const t = now(); c.sentV = t; if (!c.ans) c.ans = t; save(); kick();
          closeM('rtCek');
          const x = cekSt(d, c, t); toast(x.st === 'late' ? '📍 Terjawab, tapi telat.' : '📍 Cek acak terjawab ✓');
          try { if (K() && K()._t && K()._t.tick) setTimeout(() => K()._t.tick(), 300); } catch (y) { }
        }
      };
    };
    render();
  }

  // Pengaturan rutinitas. Yang melonggarkan berlaku besok kalau kontrak aktif.
  function openSet() {
    // Kalau ada perubahan yang sudah dijadwalkan untuk besok, itu yang disunting (supaya tidak hilang).
    const r = S(), cur = r.next || conf(today()), st = { cfg: clone(cur.cfg), items: clone(cur.items), custom: clone(cur.custom), nn: '', nb: 'siang', nw: false };
    const val = (id, k, dflt) => { const u = st.items[id] || {}; return u[k] != null ? u[k] : dflt; };
    const render = () => {
      const m = modal('rtSet', head('⚙️ Atur rutinitas', 'rtSet') +
        '<p class="sheet-sub">Ganti nama item sesuai hidupmu (misal "antar mama"). Kalau kontrak aktif, perubahan yang melonggarkan baru berlaku besok.</p>' +
        (r.next ? '<div class="lok-warnbox">Ini pengaturan yang berlaku mulai ' + esc(longDate(r.next.from)) + '.</div>' : '') +
        '<label class="rt-sw"><input type="checkbox" data-k="on"' + (st.cfg.on ? ' checked' : '') + '> <span>Rutin aktif</span></label>' +
        '<label class="lok-lbl">Hari kerja (ada berangkat & Zona Rumah)</label><div class="lok-chips" data-g="work">' + [1, 2, 3, 4, 5, 6, 0].map(i => '<button type="button" class="lok-chip' + (st.cfg.work.indexOf(i) >= 0 ? ' on' : '') + '" data-v="' + i + '">' + DAYS[i] + '</button>').join('') + '</div>' +
        '<div class="rt-grid2"><label class="lok-lbl">Berangkat paling lambat<input type="time" class="lok-in" data-k="leave" value="' + esc(st.cfg.leave) + '"></label>' +
        '<label class="lok-lbl">Zona Rumah sampai<input type="time" class="lok-in" data-k="zone" value="' + esc(st.cfg.zone) + '"></label>' +
        '<label class="lok-lbl">Target tidur<input type="time" class="lok-in" data-k="sleep" value="' + esc(st.cfg.sleep) + '"></label>' +
        '<label class="lok-lbl">Pengingat tidur<input type="time" class="lok-in" data-k="remind" value="' + esc(st.cfg.remind) + '"></label>' +
        '<label class="lok-lbl">Quick clean (menit)<input type="number" inputmode="numeric" class="lok-in" data-k="clean" min="1" max="60" value="' + esc(st.cfg.clean) + '"></label>' +
        '<label class="lok-lbl">Denda bawaan item wajib (Rp)<input type="number" inputmode="numeric" class="lok-in" data-k="fine" min="0" step="500" value="' + esc(st.cfg.fine) + '"></label></div>' +
        '<label class="lok-lbl">Nama zona<input type="text" class="lok-in" data-k="zoneName" value="' + esc(st.cfg.zoneName) + '" placeholder="atas rumah"></label>' +
        '<div class="lok-h3">📍 Cek acak Zona Rumah</div><p class="lok-note">Di jam Zona, pada jam acak, HP meminta posisi, lagi ngapain (tulis atau rekam suara), dan foto kamera untuk LF. Jumlahnya per hari juga acak, jadi tidak bisa ditebak.</p>' +
        '<label class="lok-lbl">Berapa kali per hari kerja</label><div class="lok-chips" data-g="cekMax">' + [[0, 'Mati'], [2, '1–2×'], [3, '1–3×'], [4, '1–4×']].map(([v, l]) => '<button type="button" class="lok-chip' + (+st.cfg.cekMax === v ? ' on' : '') + '" data-v="' + v + '">' + l + '</button>').join('') + '</div>' +
        (+st.cfg.cekMax ? '<label class="lok-lbl">Batas menjawab</label><div class="lok-chips" data-g="cekWin">' + [5, 10, 15].map(v => '<button type="button" class="lok-chip' + (+st.cfg.cekWin === v ? ' on' : '') + '" data-v="' + v + '">' + v + ' menit</button>').join('') + '</div>' +
          '<label class="lok-lbl">Kalau tidak dijawab tepat waktu</label><div class="lok-chips" data-g="cekMode">' + Object.keys(CEKM).map(k => '<button type="button" class="lok-chip' + (st.cfg.cekMode === k ? ' on' : '') + '" data-v="' + k + '">' + CEKM[k] + '</button>').join('') + '</div>' +
          (st.cfg.cekMode === 'denda' ? '<label class="lok-lbl">Denda per cek terlewat (Rp)<input type="number" inputmode="numeric" class="lok-in" data-k="cekFine" min="0" step="500" value="' + esc(st.cfg.cekFine) + '"></label>' : '') : '') +
        Object.keys(BLOK).map(b => '<div class="lok-h3">' + BLOK[b] + '</div>' +
          ITEMS.filter(x => x[1] === b).map(([id, , ic, name, wajib, type]) => {
            const w = val(id, 'wajib', !!wajib), hide = !!val(id, 'hide', false);
            return '<div class="rt-srow' + (hide ? ' off' : '') + '"><span class="rt-sic">' + ic + '</span><input type="text" class="lok-in" data-it="' + id + '" data-f="name" value="' + esc(val(id, 'name', name)) + '">' +
              '<div class="rt-sopt"><button type="button" class="btn btn-xs' + (w ? ' rt-on' : '') + '" data-it="' + id + '" data-f="wajib">' + (w ? 'Wajib' : 'Opsional') + '</button>' +
              (w && type !== 'close' ? '<input type="number" inputmode="numeric" class="lok-in rt-fine" data-it="' + id + '" data-f="fine" min="0" step="500" value="' + esc(val(id, 'fine', st.cfg.fine)) + '" aria-label="Denda ' + esc(name) + '">' : '') +
              '<button type="button" class="btn btn-xs" data-it="' + id + '" data-f="hide">' + (hide ? 'Tampilkan' : 'Sembunyikan') + '</button></div></div>';
          }).join('') +
          st.custom.filter(c => (c.blok || 'siang') === b).map(c => '<div class="rt-srow' + (c.hide ? ' off' : '') + '"><span class="rt-sic">' + esc(c.ic || '⭐') + '</span><input type="text" class="lok-in" data-cu="' + c.id + '" data-f="name" value="' + esc(c.name) + '">' +
            '<div class="rt-sopt"><button type="button" class="btn btn-xs' + (c.wajib ? ' rt-on' : '') + '" data-cu="' + c.id + '" data-f="wajib">' + (c.wajib ? 'Wajib' : 'Opsional') + '</button>' +
            (c.wajib ? '<input type="number" inputmode="numeric" class="lok-in rt-fine" data-cu="' + c.id + '" data-f="fine" min="0" step="500" value="' + esc(c.fine || 0) + '">' : '') +
            '<button type="button" class="btn btn-xs" data-cu="' + c.id + '" data-f="hide">' + (c.hide ? 'Tampilkan' : 'Sembunyikan') + '</button></div></div>').join('')).join('') +
        '<div class="lok-h3">➕ Item baru</div><input type="text" class="lok-in" data-k="nn" placeholder="Nama item" value="' + esc(st.nn) + '">' +
        '<div class="lok-chips" data-g="nb">' + Object.keys(BLOK).map(b => '<button type="button" class="lok-chip' + (st.nb === b ? ' on' : '') + '" data-v="' + b + '">' + BLOK[b] + '</button>').join('') +
        '<button type="button" class="lok-chip' + (st.nw ? ' on' : '') + '" data-nw="1">' + (st.nw ? 'Wajib' : 'Opsional') + '</button></div>' +
        '<button type="button" class="btn btn-block" data-act="add">+ Tambah item</button>' +
        '<button type="button" class="btn btn-primary btn-block lok-gap-top" data-act="save">Simpan pengaturan</button>');
      m.onchange = e => {
        const t = e.target, f = t.dataset.f;
        if (t.dataset.k === 'on') st.cfg.on = t.checked;
        else if (t.dataset.k && t.dataset.k !== 'nn') st.cfg[t.dataset.k] = t.type === 'number' ? Math.max(0, Math.round(+t.value || 0)) : t.value;
        else if (t.dataset.it && (f === 'name' || f === 'fine')) { const u = st.items[t.dataset.it] = st.items[t.dataset.it] || {}; u[f] = f === 'fine' ? Math.max(0, Math.round(+t.value || 0)) : (t.value.trim() || undefined); }
        else if (t.dataset.cu && (f === 'name' || f === 'fine')) { const c = st.custom.find(x => x.id === t.dataset.cu); if (c) c[f] = f === 'fine' ? Math.max(0, Math.round(+t.value || 0)) : (t.value.trim() || c.name); }
      };
      m.oninput = e => { if (e.target.dataset.k === 'nn') st.nn = e.target.value; };
      m.onclick = e => {
        const c = e.target.closest('[data-g] [data-v]');
        if (c) {
          const g = c.closest('[data-g]').dataset.g;
          if (g === 'work') { const v = +c.dataset.v, i = st.cfg.work.indexOf(v); if (i >= 0) st.cfg.work.splice(i, 1); else st.cfg.work.push(v); }
          if (g === 'nb') st.nb = c.dataset.v;
          if (g === 'cekMax' || g === 'cekWin') st.cfg[g] = +c.dataset.v;
          if (g === 'cekMode') st.cfg.cekMode = c.dataset.v;
          render(); return;
        }
        if (e.target.closest('[data-nw]')) { st.nw = !st.nw; render(); return; }
        const b = e.target.closest('[data-f]');
        if (b && b.tagName === 'BUTTON') {
          if (b.dataset.it) { const id = b.dataset.it, u = st.items[id] = st.items[id] || {}, def = ITEMS.find(x => x[0] === id); if (b.dataset.f === 'wajib') u.wajib = !(u.wajib != null ? u.wajib : !!def[4]); if (b.dataset.f === 'hide') u.hide = !u.hide; }
          if (b.dataset.cu) { const x = st.custom.find(y => y.id === b.dataset.cu); if (x) { if (b.dataset.f === 'wajib') { x.wajib = !x.wajib; if (x.wajib && !x.fine) x.fine = st.cfg.fine; } if (b.dataset.f === 'hide') x.hide = !x.hide; } }
          render(); return;
        }
        const a = e.target.closest('[data-act]'); if (!a) return;
        if (a.dataset.act === 'add') {
          const n = st.nn.trim(); if (!n) { toast('Tulis nama itemnya dulu.'); return; }
          st.custom.push({ id: uid('rc'), name: n, blok: st.nb, ic: '⭐', wajib: st.nw, fine: st.nw ? st.cfg.fine : 0, work: st.nb === 'siang' });
          st.nn = ''; render(); return;
        }
        if (a.dataset.act === 'save') saveSet(st);
      };
    };
    render();
  }
  // Apakah perubahan ini melonggarkan aturan?
  function looser(a, b) {
    const ca = a.cfg, cb = b.cfg;
    if (ca.on && !cb.on) return true;
    if (ca.work.some(x => cb.work.indexOf(x) < 0)) return true;
    if ((hmMin(cb.leave) || 0) > (hmMin(ca.leave) || 0) || (hmMin(cb.zone) || 0) < (hmMin(ca.zone) || 0)) return true;
    if (+cb.clean < +ca.clean || +cb.fine < +ca.fine) return true;
    // cek acak: lebih jarang, batas lebih lama, akibat lebih ringan, atau denda lebih kecil
    const RANK = { catat: 0, denda: 1, vio: 2 }, ma = ca.cekMode || 'vio', mb = cb.cekMode || 'vio';
    if (+(cb.cekMax || 0) < +(ca.cekMax || 0)) return true;
    if (+ca.cekMax && (+(cb.cekWin || 0) > +(ca.cekWin || 0) || RANK[mb] < RANK[ma])) return true;
    if (+ca.cekMax && ma === 'denda' && mb === 'denda' && +cb.cekFine < +ca.cekFine) return true;
    const eff = (C, id, def) => { const u = C.items[id] || {}; const w = u.wajib != null ? !!u.wajib : !!def[4]; return { w: w && !u.hide, f: u.fine != null ? +u.fine : +C.cfg.fine }; };
    for (const def of ITEMS) { const x = eff(a, def[0], def), y = eff(b, def[0], def); if (x.w && (!y.w || (def[5] !== 'close' && y.f < x.f))) return true; }
    for (const c of a.custom) { if (!c.wajib || c.hide) continue; const y = b.custom.find(z => z.id === c.id); if (!y || !y.wajib || y.hide || (+y.fine || 0) < (+c.fine || 0)) return true; }
    return false;
  }
  async function saveSet(st) {
    const r = S(), cur = { cfg: r.cfg, items: r.items, custom: r.custom }, nw = { cfg: st.cfg, items: st.items, custom: st.custom };
    if (!st.cfg.leave || !st.cfg.zone || !st.cfg.sleep) { toast('⚠️ Jam tidak boleh kosong.'); return; }
    const A = api(), act = !!(A && A.active && A.active()), KC = window.LO_KUNCI;
    if (act && looser(cur, nw) && KC && KC.hasPledge()) {
      // Kunci komitmen: mematikan Rutin lewat permintaan resmi (ketik ulang + jeda 24 jam);
      // melonggarkan yang lain cukup ketik ulang kalimat, lalu berlaku besok.
      if (cur.cfg.on && !nw.cfg.on) { closeM('rtSet'); await KC.request('rutin', clone(nw)); return; }
      if (!(await KC.confirm('Melonggarkan pengaturan Rutin', 'Perubahan yang melonggarkan baru berlaku besok.'))) return;
    }
    if (act && looser(cur, nw)) {
      r.next = { from: addDays(today(), 1), cfg: nw.cfg, items: nw.items, custom: nw.custom };
      // yang tidak melonggarkan (nama, item baru) tetap langsung dipakai hari ini
      Object.keys(nw.items).forEach(id => { const u = nw.items[id]; if (u && u.name) { r.items[id] = r.items[id] || {}; r.items[id].name = u.name; } });
      toast('🔒 Ada perubahan yang melonggarkan: berlaku besok (' + longDate(r.next.from) + ').');
    } else { r.cfg = nw.cfg; r.items = nw.items; r.custom = nw.custom; r.next = null; toast('✅ Pengaturan rutinitas disimpan.'); }
    save(); closeM('rtSet'); kick();
  }

  // Permintaan resmi "Matikan Rutin" yang sudah lewat jeda 24 jam (kunci.js): pakai pengaturan yang diminta.
  function applySet(p) {
    const r = S();
    if (p && p.cfg) { r.cfg = p.cfg; r.items = p.items || r.items; r.custom = p.custom || r.custom; } else r.cfg.on = false;
    r.next = null; save(); kick();
  }

  /* ------------------------------------------------------------------ Matter Most dari Tutup Hari */
  const mmToday = () => S().mm[today()] || null;
  function mmStep() {
    const th = $('thModal'), nx = $('thNext'); if (!th || !nx || $('rtMMStep')) return;
    const step = nx.closest('.bh-step'); if (!step) return;
    step.insertAdjacentHTML('beforebegin', '<div class="bh-step" id="rtMMStep"><label class="bh-k" for="rtMM">🎯 Matter Most besok <small>kelanjutan kerjaan / project / deadline</small></label><textarea rows="1" id="rtMM" class="ag" placeholder="Hal yang besok dikerjakan duluan"></textarea></div>');
    $('rtMM').addEventListener('input', e => { const d = today(), nd = addDays(d, 1), v = e.target.value.trim(), r = S(); if (v) r.mm[nd] = Object.assign({}, r.mm[nd] || {}, { text: v, from: d, at: now() }); else delete r.mm[nd]; save(); });
    new MutationObserver(() => { if (th.classList.contains('open')) fillMM(); }).observe(th, { attributes: true, attributeFilter: ['class'] });
  }
  function fillMM() {
    const st = $('rtMMStep'), ta = $('rtMM'); if (!st || !ta) return;
    st.hidden = !S().cfg.on;
    const m = S().mm[addDays(today(), 1)];
    if (document.activeElement !== ta) ta.value = m && m.text ? m.text : '';
  }
  // Untuk kontrak: alasan Tutup Hari belum boleh disimpan (atau null).
  function closeCheck() {
    if (!S().cfg.on) return null;
    const ta = $('rtMM'); if (!ta) return null;
    return ta.value.trim() ? null : '🎯 Isi Matter Most besok dulu: kelanjutan kerjaan, project, atau deadline.';
  }
  function finalizeMM(day) {
    const r = S(), nd = addDays(day, 1), m = r.mm[nd]; if (!m || !m.text || m.pushed) return;
    const nx = $('thNext'); if (nx && nx.value.trim() && !m.first) m.first = nx.value.trim();
    try {
      const R = window.LO_REFLEKSI && LO_REFLEKSI.R ? LO_REFLEKSI.R() : null;
      if (R) R.inbox.push({ id: uid('mm'), text: '🎯 Matter Most: ' + m.text + (m.first ? ' → mulai: ' + m.first : ''), from: day });
    } catch (e) { }
    m.pushed = true; save();
  }
  // Starting Day pagi ini: Top Leverage #1 dan START HERE terisi dari Matter Most semalam.
  function prefillSD(d, make) {
    const m = S().mm[d]; if (!m || !m.text) return;
    let s = sdOf(d);
    if (!s && make && window.LO_REFLEKSI && LO_REFLEKSI.R) { const R = LO_REFLEKSI.R(); s = R.sd[d] = { at: now(), done: false, items: [], q: {}, lev: [{ name: '', move: '' }, { name: '', move: '' }], start: '' }; }
    if (!s || s.done || s._mm) return;
    if (s.lev && s.lev[0] && !s.lev[0].name) s.lev[0].name = m.text;
    if (!s.start && m.first) s.start = m.first;
    s._mm = 1; save();
  }

  /* ------------------------------------------------------------------ tampilan tab */
  let sec = null;
  function ensureSec() {
    if (sec && document.body.contains(sec)) return sec;
    const main = document.querySelector('main.container'); if (!main) return null;
    sec = document.createElement('section');
    sec.className = 'card rt-card'; sec.id = 'rutinSection'; sec.dataset.tg = 'rutin'; sec.setAttribute('aria-label', 'Rutin harian');
    main.insertBefore(sec, main.firstChild);
    sec.addEventListener('click', onSec);
    return sec;
  }
  const tag = (t, cls) => '<span class="rt-tag ' + (cls || '') + '">' + t + '</span>';
  function rowHtml(d, it, t) {
    const s = status(d, it), x = s.x || {}, p = pt(d), C = conf(d).cfg;
    const cls = 'rt-row' + (s.done ? ' done' : '') + (s.late ? ' late' : '') + (it.wajib ? '' : ' opt');
    let sub = [], act = '';
    if (it.o.hint && !s.done) sub.push(it.o.hint);
    if (it.type === 'pray' && p && p[it.o.p] != null) sub.push(dot(fmt(atMin(d, p[it.o.p]))));
    if (it.o.before && p && !s.done) sub.push('sebelum ' + fmt(atMin(d, p.fajr)));
    if (s.done && s.at) sub.push((s.auto ? 'otomatis ' : '') + fmt(s.at));
    if (s.late) sub.push(s.late);
    if (s.wait) sub.push(s.wait);
    const T = S().timer;
    switch (it.type) {
      case 'timer':
        if (T && T.id === it.id) act = '<button type="button" class="btn btn-xs" data-act="tstop">⏹️ <span class="rt-cd" data-cd="' + T.end + '">' + mmss((T.end - t) / 1000) + '</span></button>';
        else if (!s.done) act = '<button type="button" class="btn btn-xs" data-act="tstart" data-id="' + it.id + '">▶️ ' + C.clean + ' menit</button>';
        if (x.mins != null && x.mins < C.clean) sub.push(x.mins + ' dari ' + C.clean + ' menit');
        break;
      case 'photo': act = '<button type="button" class="btn btn-xs' + (s.done ? '' : ' rt-hot') + '" data-act="groom">' + (s.done ? '🖼️ Lihat' : '📷 Foto & kirim') + '</button>'; break;
      case 'leave': if (!s.done) act = '<button type="button" class="btn btn-xs rt-hot" data-act="leave">🚗 Berangkat</button>'; else sub.push('Zona Rumah aktif sampai ' + dot(C.zone)); if (!s.done) sub.push('paling lambat ' + dot(C.leave)); break;
      case 'sd': if (!s.done) act = '<button type="button" class="btn btn-xs" data-act="sd">🌅 Buka</button>'; break;
      case 'rest': act = '<button type="button" class="btn btn-xs" data-act="micro">😴 Mulai</button>'; break;
      case 'grind': { const g = grindOf(d); if (g.n) sub.push(g.n + ' sesi · ' + minTxt(g.min)); act = '<button type="button" class="btn btn-xs" data-act="fokus">💪 Fokus</button>'; break; }
      case 'permit': if (!s.done) act = '<button type="button" class="btn btn-xs" data-act="permit" data-purpose="' + esc(it.o.purpose) + '" data-mins="' + (it.o.mins || 30) + '">🏠 Izin ' + (it.o.mins || 30) + ' menit</button>'; break;
      case 'close': if (!s.done) act = '<button type="button" class="btn btn-xs" data-act="close">🌙 Tutup</button>'; break;
      case 'sleep': {
        const sl = dayRec(d).sleep, lim = atHM(d, C.sleep);
        if (sl) { const o = Math.round((sl - lim) / 60000); sub.splice(0, sub.length, fmt(sl) + (o > 0 ? ' · lewat ' + minTxt(o) : ' · sesuai target')); }
        else { sub.push('target ' + dot(C.sleep)); act = '<button type="button" class="btn btn-xs" data-act="sleep">💤 Tidur sekarang</button>'; }
        break;
      }
    }
    const checkable = ['tick', 'pray', 'timer', 'sd', 'rest', 'grind', 'permit'].indexOf(it.type) >= 0 || it.custom;
    const chk = it.type === 'photo' ? '<button type="button" class="rt-chk" data-act="groom" aria-label="' + esc(it.name) + '"></button>'
      : it.type === 'leave' ? '<button type="button" class="rt-chk" data-act="' + (s.done ? 'none' : 'leave') + '" aria-label="' + esc(it.name) + '"></button>'
        : it.type === 'close' || it.type === 'sleep' ? '<span class="rt-chk" aria-hidden="true"></span>'
          : '<button type="button" class="rt-chk" data-act="' + (checkable ? 'tick' : 'none') + '" data-id="' + it.id + '" aria-pressed="' + !!s.done + '" aria-label="Tandai ' + esc(it.name) + '"></button>';
    return '<div class="' + cls + '" data-row="' + it.id + '">' + chk +
      '<div class="rt-tx"><div class="rt-t"><span class="rt-ic" aria-hidden="true">' + it.ic + '</span>' + esc(it.name) + (it.type === 'timer' ? ' ' + C.clean + ' menit' : '') + ' ' + (it.wajib ? tag('wajib', 'w') : tag('opsional')) + '</div>' +
      (sub.length ? '<div class="rt-s">' + sub.map(esc).join(' · ') + '</div>' : '') + '</div>' + (act ? '<div class="rt-act">' + act + '</div>' : '') + '</div>';
  }
  function zoneHtml(d, t) {
    const z = zone(d); if (!z) return '';
    const P = activePermit(), list = S().permits.filter(p => p.day === d);
    let h = '<div class="rt-zone' + (P ? ' up' : '') + '">';
    if (P) {
      const left = (P.est - t) / 1000, over = left < 0;
      h += '<div class="rt-zt">🏠 Di ' + esc(z.name) + ': <b>' + esc(P.label) + '</b></div><div class="rt-zs">naik ' + fmt(P.start) + ' · turun paling lambat ' + fmt(P.est) + ' · <span class="' + (over ? 'rt-bad' : '') + '">' + (over ? 'LEWAT ' : 'sisa ') + '<span class="rt-cd" data-cd="' + P.est + '" data-over="1">' + mmss(Math.abs(left)) + '</span></span></div>' +
        '<button type="button" class="btn btn-primary btn-block" data-act="down">⬇️ Saya sudah turun</button>';
    } else if (t < z.a) h += '<div class="rt-zt">🏢 Zona Rumah</div><div class="rt-zs">Aktif setelah berangkat (paling lambat ' + fmt(z.a) + ') sampai ' + dot(z.until) + '. Stay di kantor atau di luar rumah.</div>';
    else if (t >= z.b) h += '<div class="rt-zt">🏢 Zona Rumah selesai</div><div class="rt-zs">Sudah lewat ' + dot(z.until) + ': bebas.</div>';
    else h += '<div class="rt-zt">🏢 Zona Rumah aktif sampai ' + dot(z.until) + '</div><div class="rt-zs">Stay di kantor atau di luar rumah. Naik ke ' + esc(z.name) + ' wajib izin dulu; telat turun = pelanggaran.</div>' +
      '<button type="button" class="btn btn-block rt-zbtn" data-act="permit">🏠 Izin naik ke ' + esc(z.name) + '</button>';
    if (list.length) h += '<ul class="rt-zl">' + list.map(p => '<li>' + (p.self ? '🙋 ' + fmt(p.start) + ' tanpa izin · ' + esc(p.label) : fmt(p.start) + '–' + (p.down ? fmt(p.down) : '…') + ' · ' + esc(p.label) + ' · ' + (!p.down ? 'sedang di ' + esc(z.name) : p.auto ? 'selesai ' + dot(z.until) : p.down > p.est + 60000 ? '<span class="rt-bad">telat ' + minTxt((p.down - p.est) / 60000) + '</span>' : '✅ tepat waktu')) + '</li>').join('') + '</ul>';
    if (t >= z.a && t < z.b && !P) h += '<button type="button" class="rt-self" data-act="self">🙋 Lapor: tadi naik tanpa izin</button>';
    return h + cekHtml(d, t, z) + '</div>';
  }
  // Riwayat cek acak hari ini (jam cek yang belum tiba tidak pernah ditampilkan).
  function cekHtml(d, t, z) {
    const cc = cekCfg(d); if (!cc.max) return '';
    const L = cekOf(d).map(c => ({ c, x: cekSt(d, c, t) })).filter(o => o.x.st !== 'wait');
    if (t >= z.b && !L.length) return '';
    const btn = (id, l) => ' <button type="button" class="rt-self" data-act="cek" data-id="' + id + '">' + l + '</button>';
    const row = ({ c, x }) => '<li>' + fmt(x.s) + ' · ' + (
      x.st === 'ok' ? '✅ dijawab ' + fmt(c.ans) + ' · ' + esc(posLabel(c.pos, d))
        : x.st === 'late' ? '<span class="rt-bad">dijawab telat ' + fmt(c.ans) + '</span> · ' + esc(posLabel(c.pos, d))
          : x.st === 'due' ? '<b>sekarang</b>' + btn(c.id, c.sentA ? 'Kirim rekaman' : 'Jawab')
            : x.st === 'miss' ? '<span class="rt-bad">' + (c.sentA ? 'rekaman belum terkirim' : 'terlewat') + '</span>' + (d === today() ? btn(c.id, c.sentA ? 'Kirim rekaman (telat)' : 'Jawab (telat)') : '')
              : 'dilewati, ' + esc(x.why)) + '</li>';
    return '<div class="rt-cekz"><div class="rt-zs">📍 <b>Cek acak</b> ' + (t < z.b ? 'bisa datang kapan saja sampai ' + dot(z.until) + '. Jawab dalam ' + cc.win + ' menit: posisi, lagi ngapain, dan foto.' : 'hari ini:') +
      (cekOn(d) ? '' : ' <i>Hari ini masa coba.</i>') + '</div>' + (L.length ? '<ul class="rt-zl">' + L.map(row).join('') + '</ul>' : '') + '</div>';
  }
  function render() {
    const s = ensureSec(); if (!s) return;
    const r = S(), d = today(), t = now(), C = conf(d).cfg;
    if (!C.on) {
      s.innerHTML = '<div class="rt-head"><div><div class="card-title">🌱 Bare Minimum</div><div class="rt-sub">Rutin sedang nonaktif.</div></div><button type="button" class="btn btn-xs" data-act="set" aria-label="Atur rutinitas">⚙️</button></div>';
      paintTab(); return;
    }
    prefillSD(d, false);
    const c = counts(d), work = isWork(d), m = mmToday(), A = api(), money = !!(A && A.hasMoney && A.hasMoney());
    const L = items(d), due = cekDue(t);
    let h = (due ? '<div class="rt-cekdue" role="alert"><div class="rt-cdt"><b>📍 Cek acak sekarang</b><span>' + (due.c.sentA ? 'Tinggal kirim rekaman suaranya' : 'Posisi, lagi ngapain, dan foto') + ' · sisa <span class="rt-cd" data-cd="' + due.x.dl + '">' + mmss((due.x.dl - t) / 1000) + '</span></span></div>' +
      '<button type="button" class="btn btn-sm btn-primary" data-act="cek" data-id="' + due.c.id + '">Jawab</button></div>' : '') +
      '<div class="rt-head"><div><div class="card-title">🌱 Bare Minimum</div><div class="rt-sub">' + esc(longDate(d)) + ' · ' + (work ? 'hari kerja' : 'hari libur: pagi & malam') + '</div></div>' +
      '<button type="button" class="btn btn-xs" data-act="set" aria-label="Atur rutinitas">⚙️ Atur</button></div>' +
      '<div class="rt-prog"><div class="rt-bar"><i style="width:' + (c.W ? Math.round(c.w / c.W * 100) : 0) + '%"></i></div><div class="rt-pt"><b>' + c.w + '/' + c.W + '</b> wajib · ' + c.o + '/' + c.O + ' opsional</div></div>' +
      (r.since && d < r.since ? '<p class="rt-note">Hari ini masa coba. Denda item wajib mulai ' + esc(longDate(r.since)) + '.</p>'
        : '<p class="rt-note">Item wajib yang masih kosong saat Tutup Hari: denda ' + (money ? 'dipotong dari deposit' : 'masuk tagihan') + ' (' + rp(C.fine) + '/item, bisa diatur).</p>') +
      (r.next ? '<p class="rt-note">🔒 Pengaturan baru berlaku ' + esc(longDate(r.next.from)) + '.</p>' : '') +
      (m && m.text ? '<div class="rt-mm"><div class="rt-mmk">🎯 Matter Most hari ini <small>dari Tutup Hari ' + esc(longDate(m.from)) + '</small></div><div class="rt-mmt">' + esc(m.text) + '</div>' + (m.first ? '<div class="rt-mms">▶️ Mulai: ' + esc(m.first) + '</div>' : '') +
        '<div class="rt-mmb"><button type="button" class="btn btn-xs btn-primary" data-act="mmgo">▶️ Jadikan Target ABC</button><button type="button" class="btn btn-xs" data-act="sd">🌅 Starting Day</button></div></div>' : '');
    Object.keys(BLOK).forEach(b => {
      const rows = L.filter(i => i.blok === b);
      if (!rows.length && !(b === 'siang' && work)) return;
      const sub = b === 'pagi' ? (work ? 'berangkat paling lambat ' + dot(C.leave) : 'tanpa berangkat') : b === 'siang' ? 'Zona Rumah sampai ' + dot(C.zone) : 'target tidur ' + dot(C.sleep);
      h += '<div class="rt-blk"><div class="rt-bh">' + BLOK[b] + ' <small>' + esc(sub) + '</small></div>' + (b === 'siang' ? zoneHtml(d, t) : '') + rows.map(it => rowHtml(d, it, t)).join('') + '</div>';
    });
    if (isLC()) h = compactHtml(d, t, C, c, work, m, money, L, due, r);
    s.innerHTML = h;
    paintTab();
  }
  // Tampilan Compact (tema lo-compact*): ring progres, legenda titik, dan pilihan blok Pagi/Siang/Malam.
  const isLC = () => document.documentElement.classList.contains('lc');
  let blkSel = null, blkDay = '';
  function autoBlk(d, t, C, L) {
    const work = isWork(d);
    if (!work) return t >= atHM(d, '12:00') ? 'malam' : 'pagi';
    if (t >= atHM(d, C.zone)) return 'malam';
    const lv = L.find(i => i.type === 'leave');
    if (lv && status(d, lv).done) return 'siang';
    return t < atHM(d, C.leave) + 3600000 ? 'pagi' : 'siang';
  }
  function pickBlk(b) { blkSel = b; blkDay = today(); render(); }
  // Untuk layar kunci (lite.js): blok yang sedang aktif beserta itemnya.
  function liteData() {
    const d = today(), t = now(), cf = conf(d).cfg, L = items(d), p = pt(d), rec = dayRec(d);
    const blk = blkSel && blkDay === d ? blkSel : autoBlk(d, t, cf, L);
    const rows = L.filter(it => it.blok === blk).map(it => {
      const s = status(d, it), sub = [];
      if (it.o.hint && !s.done) sub.push(it.o.hint);
      if (it.type === 'pray' && p && p[it.o.p] != null) sub.push(dot(fmt(atMin(d, p[it.o.p]))));
      if (it.o.before && p && !s.done) sub.push('sebelum ' + fmt(atMin(d, p.fajr)));
      if (s.done && s.at) sub.push((s.auto ? 'otomatis ' : '') + fmt(s.at));
      const can = ['tick', 'pray', 'timer', 'sd', 'rest', 'grind', 'permit'].indexOf(it.type) >= 0 || !!it.custom;
      return { id: it.id, n: it.name, s: sub.join(' · '), done: !!s.done, w: !!it.wajib, can: can && (!s.done || !!rec.it[it.id]) };
    });
    const W = rows.filter(r => r.w);
    return { day: d, blk, label: String(BLOK[blk] || blk).replace(/^\S+\s/, ''), w: W.filter(r => r.done).length, W: W.length, rows };
  }
  // Centang dari layar kunci: hanya untuk hari yang sama, dengan jam aslinya.
  function liteTick(id, done, at) {
    const d = today(); if (at && ymd(new Date(at)) !== d) return false;
    const it = items(d).find(i => i.id === id); if (!it) return false;
    const has = !!dayRec(d).it[id];
    if (done && !has) tick(id, { at: at || now(), via: 'lite' });
    else if (!done && has) untick(id);
    return true;
  }
  function compactHtml(d, t, C, c, work, m, money, L, due, r) {
    const blks = Object.keys(BLOK).filter(b => L.some(i => i.blok === b) || (b === 'siang' && work));
    if (blkDay !== d) { blkSel = null; blkDay = d; }
    let sel = blkSel && blks.indexOf(blkSel) >= 0 ? blkSel : autoBlk(d, t, C, L);
    if (blks.indexOf(sel) < 0) sel = blks[0];
    const R = 23, CI = 2 * Math.PI * R, pr = c.W ? c.w / c.W : 0;
    const ring = '<div class="rt-ring" role="img" aria-label="' + c.w + ' dari ' + c.W + ' item wajib selesai"><svg viewBox="0 0 54 54" aria-hidden="true"><circle cx="27" cy="27" r="' + R + '" class="rt-ring-t"/>' +
      (pr > 0 ? '<circle cx="27" cy="27" r="' + R + '" class="rt-ring-v" stroke-dasharray="' + (CI * pr).toFixed(1) + ' ' + CI.toFixed(1) + '" transform="rotate(-90 27 27)"/>' : '') + '</svg><b>' + c.w + '/' + c.W + '</b></div>';
    let h = (due ? '<div class="rt-cekdue" role="alert"><div class="rt-cdt"><b>📍 Cek acak sekarang</b><span>' + (due.c.sentA ? 'Tinggal kirim rekaman suaranya' : 'Posisi, lagi ngapain, dan foto') + ' · sisa <span class="rt-cd" data-cd="' + due.x.dl + '">' + mmss((due.x.dl - t) / 1000) + '</span></span></div>' +
      '<button type="button" class="btn btn-sm btn-primary" data-act="cek" data-id="' + due.c.id + '">Jawab</button></div>' : '') +
      '<div class="rt-head rt-lch"><div><div class="card-title">Bare Minimum</div><div class="rt-sub">' + esc(longDate(d)) + ' · ' + (work ? 'hari kerja' : 'hari libur') + '</div></div>' +
      '<div class="rt-hr">' + ring + '<button type="button" class="btn rt-set" data-act="set" aria-label="Atur rutinitas">⚙️</button></div></div>' +
      '<div class="rt-leg"><span><i class="w"></i>wajib</span><span><i></i>opsional ' + c.o + '/' + c.O + '</span>' +
      '<button type="button" class="rt-legb" data-act="fineinfo">ℹ️ Denda ' + rp(C.fine) + '</button></div>' +
      (r.since && d < r.since ? '<p class="rt-note">Hari ini masa coba. Denda item wajib mulai ' + esc(longDate(r.since)) + '.</p>' : '') +
      (r.next ? '<p class="rt-note">🔒 Pengaturan baru berlaku ' + esc(longDate(r.next.from)) + '.</p>' : '') +
      (m && m.text ? '<div class="rt-mm"><div class="rt-mmk">🎯 Matter Most hari ini <small>dari Tutup Hari ' + esc(longDate(m.from)) + '</small></div><div class="rt-mmt">' + esc(m.text) + '</div>' + (m.first ? '<div class="rt-mms">▶️ Mulai: ' + esc(m.first) + '</div>' : '') +
        '<div class="rt-mmb"><button type="button" class="btn btn-xs btn-primary" data-act="mmgo">▶️ Jadikan Target ABC</button><button type="button" class="btn btn-xs" data-act="sd">🌅 Starting Day</button></div></div>' : '');
    h += '<div class="rt-seg" role="tablist" aria-label="Blok waktu">' + blks.map(b => {
      const W = L.filter(i => i.blok === b && i.wajib), dn = W.filter(i => status(d, i).done).length;
      return '<button type="button" role="tab" class="rt-sg' + (b === sel ? ' on' : '') + (W.length && dn === W.length ? ' full' : '') + '" aria-selected="' + (b === sel) + '" data-act="blk" data-b="' + b + '">' +
        '<span class="rt-sgl">' + BLOK[b] + '</span><small>' + dn + '/' + W.length + '</small></button>';
    }).join('') + '</div>';
    const rows = L.filter(i => i.blok === sel);
    const sub = sel === 'pagi' ? (work ? 'Berangkat paling lambat ' + dot(C.leave) : 'Hari libur: tanpa berangkat') : sel === 'siang' ? '' : 'Target tidur ' + dot(C.sleep);
    if (sub) h += '<p class="rt-bsub">' + esc(sub) + '</p>';
    if (sel === 'siang') h += zoneHtml(d, t);
    h += rows.length ? '<div class="rt-list">' + rows.map(it => rowHtml(d, it, t)).join('') + '</div>' : '<p class="rt-note">Tidak ada item di blok ini.</p>';
    return h;
  }
  function paintTab() {
    const dotEl = $('rtDot'); if (!dotEl) return;
    const P = activePermit(), T = S().timer, due = conf(today()).cfg.on ? cekDue(now()) : null;
    dotEl.hidden = !(P || T || due);
    dotEl.classList.toggle('pend', !!((P && now() > P.est) || due));
  }
  function onSec(e) {
    const b = e.target.closest('[data-act]'); if (!b || b.disabled) return;
    const a = b.dataset.act, d = today();
    if (a === 'tick') { const id = b.dataset.id; if (dayRec(d).it[id]) untick(id); else tick(id); return; }
    if (a === 'tstart') return startTimer(b.dataset.id);
    if (a === 'tstop') return endTimer(true);
    if (a === 'groom') return openGroom();
    if (a === 'leave') return leaveNow();
    if (a === 'sd') { prefillSD(d, true); try { LO_REFLEKSI.openSD(d); } catch (x) { toast('Starting Day belum tersedia.'); } return; }
    if (a === 'micro') { try { LO_REST.start('micro'); } catch (x) { } return; }
    if (a === 'fokus') return goTab('fokus');
    if (a === 'permit') return openPermit(b.dataset.purpose ? { purpose: b.dataset.purpose, mins: +b.dataset.mins || 30 } : null);
    if (a === 'down') return openDown();
    if (a === 'self') return openSelf();
    if (a === 'cek') return openCek(b.dataset.id);
    if (a === 'close') { try { if (window.AH19 && AH19.tutupHari) AH19.tutupHari(); else openModal('thModal'); } catch (x) { } return; }
    if (a === 'sleep') return sleepNow();
    if (a === 'set') return openSet();
    if (a === 'blk') return pickBlk(b.dataset.b);
    if (a === 'fineinfo') { const C = conf(d).cfg, A = api(), money = !!(A && A.hasMoney && A.hasMoney()); toast('Item wajib yang masih kosong saat Tutup Hari: denda ' + (money ? 'dipotong dari deposit' : 'masuk tagihan') + ' (' + rp(C.fine) + '/item, bisa diatur).'); return; }
    if (a === 'mmgo') {
      const m = mmToday(); if (!m) return;
      if (appState.activeTimer || appState.pendingReport) { toast('Selesaikan sesi yang sedang berjalan dulu.'); return; }
      const tg = $('abcTarget'); if (tg) { tg.value = m.first || m.text; try { tg.dispatchEvent(new Event('input', { bubbles: true })); } catch (x) { } }
      goTab('fokus'); try { const c = $('cockpitSection'); if (c) c.scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (x) { }
      toast('🎯 Matter Most jadi Target ABC.');
    }
  }

  /* ------------------------------------------------------------------ waktu & notifikasi */
  let lastSig = '', tickT = 0;
  function kick() { render(); planNotifs(); }
  function every() {
    const r = S(), t = now();
    if (r.timer && t >= r.timer.end) endTimer(false);
    autoEnd(t);
    // hitung mundur tanpa menggambar ulang semuanya
    document.querySelectorAll('#rutinSection .rt-cd, #rtCek .rt-cd').forEach(el => { const end = +el.dataset.cd, s = (end - t) / 1000; el.textContent = mmss(Math.abs(s)); });
    paintTab();
    const d = today(); if (d !== every.d) { every.d = d; render(); planNotifs(); }
    // cek acak: gambar ulang saat statusnya berubah, buka lembarnya saat waktunya tiba
    if (conf(d).cfg.on) {
      let sig = '';
      cekOf(d).forEach(c => { sig += c.id + ':' + cekSt(d, c, t).st + (c.sentA ? 'a' : '') + (c.ans ? 'j' : '') + '|'; });
      if (sig !== every.cs) {
        const first = every.cs == null; every.cs = sig; save();
        if (!first) { render(); planNotifs(); const m = $('rtCek'); if (m && m.classList.contains('open') && cekSheet.render) cekSheet.render(); }
      }
      autoCek(t);
    }
    // sesi kontrak/Rest yang baru dimulai bisa menggeser jam cek: jadwal notifikasi disegarkan berkala
    if (t - (every.pn || 0) > 20000) { every.pn = t; planNotifs(); }
  }
  const shownCek = {};
  function autoCek(t) {
    if (document.hidden) return;
    const due = cekDue(t); if (!due || due.c.sentA || shownCek[due.c.id]) return;
    if (document.querySelector('.modal-backdrop.open, .ahm-sheet.open')) return; // tunggu lembar lain ditutup
    shownCek[due.c.id] = 1;
    openCek(due.c.id);
  }
  function want() {
    const r = S(), t = now(), d = today(), C = conf(d).cfg, out = [];
    const add = (id, at, title, body, loud) => { if (at > t + 5000) out.push({ id, at, title, body, loud }); };
    if (!C.on) return out;
    if (r.timer) add(NIDS.timer, r.timer.end, '🧹 ' + r.timer.mins + ' menit selesai', 'Quick clean beres. Lanjut item berikutnya.', true);
    const P = activePermit();
    if (P) { add(NIDS.p5, P.est - 5 * 60000, '🏠 5 menit lagi turun', P.label + ': turun paling lambat ' + fmt(P.est) + '.'); add(NIDS.p0, P.est, '🏠 Waktunya turun', 'Lapor turun sekarang; lewat dari ini = pelanggaran.', true); }
    if (isWork(d) && !dayRec(d).it.berangkat) {
      const g = status(d, { id: 'groom', type: 'photo' });
      add(NIDS.leave, atHM(d, C.leave) - 15 * 60000, '🚗 15 menit lagi batas berangkat ' + dot(C.leave), g.done ? 'Bukti grooming sudah terkirim. Siap berangkat.' : 'Foto grooming belum terkirim ke LF.');
    }
    if (!dayRec(d).sleep) add(NIDS.sleep, atHM(d, C.remind), '💤 Target tidur ' + dot(C.sleep), 'Tutup Hari, quick clean, mandi + skincare, lalu tidur.');
    const win = cekCfg(d).win;
    cekOf(d).forEach((c, i) => {
      if (i >= CEK_IDS.length || c.ans) return;
      const x = cekSt(d, c, t);
      if (x.st === 'wait') add(CEK_IDS[i], x.s, '📍 Cek acak', 'Kirim posisi, lagi ngapain, dan foto dalam ' + win + ' menit.', true);
      if (x.st === 'wait' || x.st === 'due') add(CEKW_IDS[i], x.dl - 3 * 60000, '📍 Cek acak: sisa 3 menit', 'Kirim sebelum ' + fmt(x.dl) + '.', true);
    });
    return out;
  }
  async function planNotifs() {
    const L = plug('LocalNotifications'); if (!L || !native()) return;
    const list = want(), sig = JSON.stringify(list.map(x => [x.id, Math.round(x.at / 60000), x.title]));
    if (sig === lastSig) return; lastSig = sig;
    try { await L.cancel({ notifications: Object.values(NIDS).concat(CEK_IDS, CEKW_IDS).map(id => ({ id })) }); } catch (e) { }
    if (!list.length) return;
    try {
      await L.schedule({ notifications: list.map(x => ({ id: x.id, title: x.title, body: x.body, schedule: { at: new Date(x.at), allowWhileIdle: true }, channelId: x.loud ? 'ah-alarm' : 'lo-kontrak', smallIcon: 'ic_stat_ah', autoCancel: true, extra: { aksi: 'rutin' } })) });
    } catch (e) { lastSig = ''; }
  }

  /* ------------------------------------------------------------------ buka otomatis di pagi hari */
  let autoKey = '';
  function autoOpen() {
    try {
      if (document.hidden || !window.AH18 || !AH18.tab) return;
      const d = today(), t = now(), C = conf(d).cfg; if (!C.on) return;
      const key = d + '|' + (autoOpen.n = (autoOpen.n || 0) + 1);
      if (autoKey && autoKey.split('|')[0] === d && autoOpen.shown) return; // sekali per hari
      if (AH18.tab() !== 'fokus' || appState.activeTimer || appState.pendingReport) return;
      if (t > atHM(d, C.leave) + 60 * 60000) return;
      const pend = items(d).filter(i => i.blok === 'pagi' && i.wajib).some(i => !status(d, i).done);
      if (!pend) return;
      autoKey = key; autoOpen.shown = true;
      AH18.setTab('rutin', { restore: false, quiet: true });
    } catch (e) { }
  }

  /* ------------------------------------------------------------------ pasang */
  function boot() {
    try {
      S();
      ensureSec(); render(); mmStep();
      // Tutup Hari tanpa kontrak aktif: Matter Most tetap wajib kalau Rutin aktif.
      document.addEventListener('click', e => {
        const b = e.target.closest && e.target.closest('#thGo'); if (!b) return;
        const A = api(); if (A && A.active && A.active()) return; // kontrak yang memeriksa
        const why = closeCheck(); if (why && document.querySelector('#thStatus > button.on')) { e.stopImmediatePropagation(); e.preventDefault(); toast(why); }
      }, true);
      // Langkah pertama besok (kolom bawaan Tutup Hari) ikut jadi START HERE besok.
      document.addEventListener('click', e => {
        if (!(e.target.closest && e.target.closest('#thGo'))) return;
        const m = S().mm[addDays(today(), 1)], nx = $('thNext'); if (m && nx) { m.first = nx.value.trim(); save(); }
      }, true);
      document.addEventListener('click', e => { if (e.target.closest && e.target.closest('#thGo')) { const d = today(); setTimeout(() => { if (closedAt(d)) { finalizeMM(d); kick(); } }, 900); } });
      document.addEventListener('visibilitychange', () => { if (!document.hidden) { render(); planNotifs(); setTimeout(autoOpen, 600); } });
      clearInterval(tickT); tickT = setInterval(every, 1000);
      planNotifs();
      setTimeout(autoOpen, 1200);
    } catch (e) { console.error('[rutin]', e); }
  }
  window.LO_RUTIN = {
    render, pickBlk, open: () => goTab('rutin'), openPermit, openDown, openSelf, openGroom, openSet, openCek, tick, untick, leaveNow, sleepNow, startTimer, endTimer,
    activity, missed, counts, zoneVio, zone, activePermit, closeCheck, finalizeMM, prefillSD, status, items, S, liteData, liteTick, plan: planNotifs,
    dayText(d) {
      const c = counts(d), P = S().permits.filter(p => p.day === d), late = P.filter(p => !p.self && !p.auto && p.down && p.down > p.est + 60000).length, self = P.filter(p => p.self).length, open = P.filter(p => !p.down).length;
      const parts = [];
      if (P.length) parts.push((P.length - self) + '× izin naik' + (late ? ', ' + late + ' telat' : '') + (self ? ', ' + self + ' tanpa izin' : '') + (open ? ', ' + open + ' belum turun' : ''));
      const X = (dayRec(d).cek || []).map(k => cekSt(d, k, now())).filter(x => x.st !== 'wait' && x.st !== 'skip' && x.st !== 'due');
      if (X.length) { const ok = X.filter(x => x.st === 'ok').length, lt = X.filter(x => x.st === 'late').length, ms = X.length - ok - lt; parts.push('cek acak ' + ok + '/' + X.length + ' tepat waktu' + (lt ? ', ' + lt + ' telat' : '') + (ms ? ', ' + ms + ' terlewat' : '')); }
      return { bm: c.W ? c.w + '/' + c.W + ' wajib · ' + c.o + '/' + c.O + ' opsional' : '', zone: parts.join(' · '), on: !!conf(d).cfg.on };
    },
    _t: { ITEMS, conf, looser, every, want, autoOpen, grindOf, fillMM, cekOf, cekSt, cekDue, genCek, cekCfg, posLabel, applySet }
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
