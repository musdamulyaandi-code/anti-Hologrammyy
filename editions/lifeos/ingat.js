/* LIFE OS — 🔔 Pengingat (sejak 1.6.0): notifikasi HP untuk jadwal, deadline, ringkasan pagi, kirim laporan ke Drive,
   dan pengingat buatan sendiri (sekali, setiap hari, hari kerja, atau hari tertentu). Semuanya dijadwalkan di HP lewat
   LocalNotifications (id 6000–6059), tetap muncul walau LIFE OS tertutup, dan dihitung ulang setiap data berubah.
   Pengaturan di localStorage lo_ingat_v1. Ketuk notifikasi "Kirim laporan" = Bawa ke AI terbuka dengan preset harian. */
(function () {
  'use strict';
  const $ = id => document.getElementById(id);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const pad = n => String(n).padStart(2, '0');
  const now = () => (typeof window.__loNow === 'function' ? window.__loNow() : Date.now());
  const ymd = t => t.getFullYear() + '-' + pad(t.getMonth() + 1) + '-' + pad(t.getDate());
  const today = () => ymd(new Date(now()));
  const addDays = (d, n) => { const t = new Date(d + 'T12:00:00'); t.setDate(t.getDate() + n); return ymd(t); };
  const hmS = s => String(s || '').replace(':', '.');
  const hm = t => { const d = new Date(t); return pad(d.getHours()) + '.' + pad(d.getMinutes()); };
  const atHM = (d, t) => { const [h, m] = String(t || '00:00').split(/[:.]/).map(Number); const x = new Date(d + 'T12:00:00'); x.setHours(h || 0, m || 0, 0, 0); return x.getTime(); };
  const DAYL = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'], DAYS = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
  const toast = m => { try { if (typeof window.showToast === 'function') window.showToast(m); } catch (e) { } };
  const plug = n => { try { return window.Capacitor && Capacitor.Plugins ? Capacitor.Plugins[n] : null; } catch (e) { return null; } };
  const native = () => { try { return !!(window.Capacitor && Capacitor.isNativePlatform && Capacitor.isNativePlatform()); } catch (e) { return false; } };
  const ST = () => (typeof appState !== 'undefined' && appState) ? appState : {};
  const uid = p => p + '_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

  const KEY = 'lo_ingat_v1', SENT = 'lo_jb_sent', ID0 = 6000, MAXN = 60, AHEAD = 7, TEST_ID = 6099;
  const DEF = () => ({ on: true, jadwal: { on: true, lead: 30 }, deadline: { on: true, lead: 60 }, pagi: { on: true, time: '06:30' }, kirim: { on: true, time: '19:00' }, custom: [] });
  const REP = { sekali: 'Sekali', harian: 'Setiap hari', kerja: 'Hari kerja (Sen–Jum)', hari: 'Hari tertentu' };
  const okTime = t => /^\d{1,2}[:.]\d{2}$/.test(String(t || '')) ? String(t).replace('.', ':').padStart(5, '0') : null;
  function conf() {
    const d = DEF();
    try {
      const c = JSON.parse(localStorage.getItem(KEY) || '{}') || {};
      return {
        on: c.on !== false,
        jadwal: { on: !(c.jadwal && c.jadwal.on === false), lead: [10, 15, 30, 60].indexOf(c.jadwal && +c.jadwal.lead) >= 0 ? +c.jadwal.lead : d.jadwal.lead },
        deadline: { on: !(c.deadline && c.deadline.on === false), lead: [30, 60, 120, 1440].indexOf(c.deadline && +c.deadline.lead) >= 0 ? +c.deadline.lead : d.deadline.lead },
        pagi: { on: !(c.pagi && c.pagi.on === false), time: okTime(c.pagi && c.pagi.time) || d.pagi.time },
        kirim: { on: !(c.kirim && c.kirim.on === false), time: okTime(c.kirim && c.kirim.time) || d.kirim.time },
        custom: Array.isArray(c.custom) ? c.custom.filter(r => r && r.text && okTime(r.time)) : []
      };
    } catch (e) { return d; }
  }
  function saveConf(c) { try { localStorage.setItem(KEY, JSON.stringify(c)); } catch (e) { } plan(true); }
  const sentToday = () => { try { return localStorage.getItem(SENT) === today(); } catch (e) { return false; } };
  const leadTxt = m => m >= 1440 ? 'besok' : m >= 60 ? (m / 60) + ' jam lagi' : m + ' menit lagi';
  function occurs(r, d) {
    if (r.on === false) return false;
    const wd = new Date(d + 'T12:00:00').getDay();
    if (r.rep === 'sekali') return r.date === d;
    if (r.rep === 'kerja') return wd >= 1 && wd <= 5;
    if (r.rep === 'hari') return Array.isArray(r.days) && r.days.indexOf(wd) >= 0;
    return true;
  }
  const deadlines = s => (s.quickCaptures || []).filter(x => x && x.cat === 'deadline' && !x.done && x.st !== 'batal');
  function digest(d) {
    const s = ST(), dl = deadlines(s).filter(x => (x.deadlineDate || x.date) === d);
    const keys = new Set(dl.map(x => (x.deadlineTime || x.time || '') + '|' + String(x.text || '').trim()));
    const sc = (s.scheduled || []).filter(x => x && x.date === d && !x.done && x.st !== 'batal' && !keys.has((x.time || '') + '|' + String(x.title || '').trim()));
    const td = (s.todos || []).filter(x => x && x.date === d && !x.done && x.st !== 'batal');
    const parts = [];
    if (dl.length) parts.push('Deadline: ' + dl.slice(0, 3).map(x => String(x.text || '').trim() + (x.deadlineTime ? ' ' + hmS(x.deadlineTime) : '')).join(', ') + (dl.length > 3 ? ', +' + (dl.length - 3) : ''));
    if (sc.length) parts.push(sc.length + ' jadwal' + (sc[0] && sc[0].time ? ' (pertama ' + hmS(sc.slice().sort((a, b) => String(a.time).localeCompare(String(b.time)))[0].time) + ')' : ''));
    if (td.length) parts.push(td.length + ' to-do');
    return parts.join(' · ');
  }
  // Daftar notifikasi yang diinginkan dari sekarang sampai 7 hari ke depan.
  function want(t) {
    const c = conf(); if (!c.on) return [];
    const s = ST(), out = [], end = t + AHEAD * 864e5, d0 = ymd(new Date(t));
    const add = (at, title, body, extra) => { if (at > t + 20000 && at <= end) out.push({ at, title: String(title).slice(0, 90), body: String(body).slice(0, 220), extra: Object.assign({ lo: 'ingat' }, extra || {}) }); };
    const dl = deadlines(s), dlKey = new Set(dl.map(x => (x.deadlineDate || x.date) + '|' + (x.deadlineTime || x.time || '') + '|' + String(x.text || '').trim()));
    if (c.jadwal.on) (s.scheduled || []).forEach(x => {
      if (!x || x.done || x.st === 'batal' || !x.date || !okTime(x.time)) return;
      if (dlKey.has(x.date + '|' + x.time + '|' + String(x.title || '').trim())) return; // deadline punya pengingat sendiri
      add(atHM(x.date, x.time) - c.jadwal.lead * 60000, '📅 ' + String(x.title || 'Jadwal'), 'Mulai ' + hmS(x.time) + ' · ' + leadTxt(c.jadwal.lead), { open: 'kal', d: x.date });
    });
    if (c.deadline.on) dl.forEach(x => {
      const d = x.deadlineDate || x.date, tm = okTime(x.deadlineTime || x.time) || '23:59';
      if (!d) return;
      add(atHM(d, tm) - c.deadline.lead * 60000, '⏰ Deadline ' + hmS(tm) + (c.deadline.lead >= 1440 ? ' besok' : '') + ': ' + String(x.text || ''), c.deadline.lead >= 1440 ? 'Besok, ' + DAYL[new Date(d + 'T12:00:00').getDay()] + ' ' + hmS(tm) + '.' : 'Jatuh tempo ' + leadTxt(c.deadline.lead) + '.', { open: 'kal', d });
    });
    for (let i = 0; i <= AHEAD; i++) {
      const d = addDays(d0, i);
      if (c.pagi.on) { const b = digest(d); if (b) add(atHM(d, c.pagi.time), '☀️ ' + (i === 0 ? 'Hari ini' : DAYL[new Date(d + 'T12:00:00').getDay()]), b, { open: 'kal', d }); }
      if (c.kirim.on && !(i === 0 && sentToday())) add(atHM(d, c.kirim.time), '📤 Kirim laporan LIFE OS', 'Ketuk untuk membuka Bawa ke AI. Pilih maksud, lalu bagikan ke Drive.', { open: 'jb' });
      c.custom.forEach(r => { if (occurs(r, d)) add(atHM(d, r.time), '🔔 ' + r.text, r.note || 'Pengingat LIFE OS · ' + REP[r.rep || 'harian'], { open: 'fokus' }); });
    }
    out.sort((a, b) => a.at - b.at);
    return out.slice(0, MAXN).map((x, i) => Object.assign(x, { id: ID0 + i }));
  }

  /* ------------------------------------------------------------------ menjadwalkan */
  let planT = 0, planSig = '', ready = false;
  async function setup() {
    const L = plug('LocalNotifications'); if (!L || ready) return;
    ready = true;
    try { await L.createChannel({ id: 'lo-ingat', name: 'Pengingat jadwal & deadline', description: 'Jadwal, deadline, ringkasan pagi, kirim laporan, pengingatmu sendiri', importance: 4, visibility: 1, vibration: true }); } catch (e) { }
    try { L.addListener('localNotificationActionPerformed', ev => { const x = ev && ev.notification && ev.notification.extra; if (x && x.lo === 'ingat') setTimeout(() => act(x), 350); }); } catch (e) { }
  }
  function plan(force) { clearTimeout(planT); if (force) planSig = ''; planT = setTimeout(doPlan, force ? 300 : 1500); }
  async function doPlan() {
    const L = plug('LocalNotifications'); if (!L || !native()) return;
    await setup();
    const list = want(now()), sig = JSON.stringify(list.map(x => [x.id, Math.round(x.at / 60000), x.title, x.body]));
    if (sig === planSig) return;
    planSig = sig;
    try { const ids = []; for (let i = 0; i < MAXN; i++) ids.push({ id: ID0 + i }); await L.cancel({ notifications: ids }); } catch (e) { }
    if (!list.length) return;
    try {
      await L.schedule({ notifications: list.map(x => ({ id: x.id, title: x.title, body: x.body, schedule: { at: new Date(x.at), allowWhileIdle: true }, channelId: 'lo-ingat', smallIcon: 'ic_stat_ah', autoCancel: true, extra: x.extra })) });
    } catch (e) { planSig = ''; }
  }
  function act(x) {
    try {
      if (x.open === 'jb' && window.LO_JEMBATAN) return LO_JEMBATAN.open({ preset: 'harian' });
      if (window.AH18 && AH18.setTab) AH18.setTab('fokus', { force: true, restore: false, quiet: true });
      if (x.open === 'kal' && x.d) {
        const s = ST(); s.selectedDate = x.d; s.calendarYm = String(x.d).slice(0, 7);
        ['renderTodos', 'renderMonthCalendar', 'renderSelectedDaySummary'].forEach(n => { try { if (typeof window[n] === 'function') window[n](); } catch (e) { } });
        if (window.LO_SOROT && LO_SOROT.openRow) LO_SOROT.openRow('todo');
        else { const t = $('todoSection'); if (t) t.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
      }
    } catch (e) { }
  }

  /* ------------------------------------------------------------------ tampilan */
  let perm = '', draft = null;
  function sheet() {
    let m = $('igSheet'); if (m) return m;
    m = document.createElement('div');
    m.id = 'igSheet'; m.className = 'jb'; m.setAttribute('role', 'dialog'); m.setAttribute('aria-modal', 'true'); m.setAttribute('aria-labelledby', 'igTitle');
    m.innerHTML = '<div class="jb-top"><button type="button" class="jb-x" data-ig="close" aria-label="Tutup"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg></button>' +
      '<div class="jb-tt"><b id="igTitle">Pengingat</b><small>Notifikasi HP, tetap muncul walau LIFE OS tertutup</small></div></div><div class="jb-body" id="igBody"></div>';
    document.body.appendChild(m);
    m.addEventListener('click', onClick);
    m.addEventListener('change', onChange);
    return m;
  }
  const sw = (on, attrs, label) => '<button type="button" class="jb-sw' + (on ? ' on' : '') + '" role="switch" aria-checked="' + !!on + '" aria-label="' + esc(label) + '" ' + attrs + '><i></i></button>';
  const chips = (vals, cur, attr) => '<div class="jb-chips">' + vals.map(v => '<button type="button" class="jb-chip' + (String(v[0]) === String(cur) ? ' on' : '') + '" aria-pressed="' + (String(v[0]) === String(cur)) + '" ' + attr + ' data-v="' + v[0] + '">' + v[1] + '</button>').join('') + '</div>';
  const card = (k, title, desc, on, extra) => '<div class="jb-cat' + (on ? ' on' : '') + '"><div class="jb-cat-t"><b>' + title + '</b>' + sw(on, 'data-ig="tog" data-k="' + k + '"', title) + '</div><p>' + desc + '</p>' + (on ? extra : '') + '</div>';
  function paint() {
    const c = conf(), b = $('igBody'); if (!b) return;
    const up = want(now()).slice(0, 12);
    const P = perm === 'granted' ? '<div class="jb-note">Notifikasi diizinkan. <button type="button" class="jb-lk" data-ig="test">Kirim notifikasi tes</button></div>'
      : perm ? '<div class="jb-warn"><span>Notifikasi belum diizinkan, jadi pengingat tidak akan muncul. <button type="button" class="jb-lk" data-ig="perm">Izinkan notifikasi</button></span></div>' : '';
    const D = draft || { text: '', time: '19:00', rep: 'harian', date: today(), days: [1, 2, 3, 4, 5] };
    b.innerHTML = P +
      '<div class="jb-row" style="margin-top:6px">' + sw(c.on, 'data-ig="tog" data-k="on"', 'Semua pengingat LIFE OS') + '<span><b>Semua pengingat LIFE OS</b><br><small>Matikan untuk menghentikan semuanya sekaligus.</small></span></div>' +
      (c.on ? card('jadwal', 'Jadwal & acara', 'Muncul sebelum jadwal di kalender LIFE OS dimulai.', c.jadwal.on, chips([[10, '10 menit'], [15, '15 menit'], [30, '30 menit'], [60, '1 jam']], c.jadwal.lead, 'data-ig="lead" data-k="jadwal"')) +
        card('deadline', 'Deadline', 'Muncul sebelum deadline jatuh tempo.', c.deadline.on, chips([[30, '30 menit'], [60, '1 jam'], [120, '2 jam'], [1440, 'H-1']], c.deadline.lead, 'data-ig="lead" data-k="deadline"')) +
        card('pagi', 'Ringkasan pagi', 'Deadline, jadwal, dan jumlah to-do hari itu dalam satu notifikasi.', c.pagi.on, '<label class="ig-tm">Jam <input type="time" id="igPagi" class="jb-in" value="' + c.pagi.time + '"></label>') +
        card('kirim', 'Kirim laporan ke Drive', 'Ketuk notifikasinya untuk langsung membuka Bawa ke AI. Dilewati kalau hari itu sudah kamu bagikan.', c.kirim.on, '<label class="ig-tm">Jam <input type="time" id="igKirim" class="jb-in" value="' + c.kirim.time + '"></label>') +
        '<div class="jb-h">Pengingatmu sendiri</div>' +
        (c.custom.length ? '<div class="jb-g">' + c.custom.map((r, i) => '<div class="jb-rd">' + sw(r.on !== false, 'data-ig="ctog" data-n="' + i + '"', r.text) + '<span class="jb-rv">' + esc(r.text) + '<br><small>' + hmS(r.time) + ' · ' + esc(r.rep === 'sekali' ? 'Sekali, ' + r.date : r.rep === 'hari' ? (r.days || []).map(x => DAYS[x]).join(', ') : REP[r.rep || 'harian']) + '</small></span><button type="button" class="jb-lk" data-ig="cdel" data-n="' + i + '" aria-label="Hapus ' + esc(r.text) + '">Hapus</button></div>').join('') + '</div>' : '<div class="jb-empty">Belum ada. Contoh: "Update catatan keuangan" setiap hari jam 19.00.</div>') +
        '<div class="jb-g ig-add"><input id="igText" class="jb-in" type="text" maxlength="80" placeholder="Mau diingatkan tentang apa?" value="' + esc(D.text) + '">' +
        '<div class="ig-row"><label class="ig-tm">Jam <input type="time" id="igTime" class="jb-in" value="' + D.time + '"></label>' + (D.rep === 'sekali' ? '<label class="ig-tm">Tanggal <input type="date" id="igDate" class="jb-in" value="' + D.date + '"></label>' : '') + '</div>' +
        chips(Object.keys(REP).map(k => [k, REP[k]]), D.rep, 'data-ig="rep"') +
        (D.rep === 'hari' ? chips([1, 2, 3, 4, 5, 6, 0].map(x => [x, DAYS[x]]), '', 'data-ig="day"').replace(/data-v="(\d)"/g, (m, v) => m + (D.days.indexOf(+v) >= 0 ? ' data-on="1"' : '')) : '') +
        '<button type="button" class="jb-b jb-pri ig-save" data-ig="cadd">Tambah pengingat</button></div>' +
        '<div class="jb-h">Yang akan muncul</div>' +
        (up.length ? '<div class="jb-g">' + up.map(x => '<div class="jb-rd"><span class="jb-ph">' + esc(DAYS[new Date(x.at).getDay()] + ' ' + hm(x.at)) + '</span><span class="jb-rv">' + esc(x.title) + '<br><small>' + esc(x.body) + '</small></span></div>').join('') + '</div>' : '<div class="jb-empty">Belum ada pengingat dalam 7 hari ke depan.</div>')
        : '');
    b.querySelectorAll('[data-ig="day"]').forEach(x => { const on = x.hasAttribute('data-on'); x.classList.toggle('on', on); x.setAttribute('aria-pressed', on); });
  }
  function readDraft() {
    const D = draft || { text: '', time: '19:00', rep: 'harian', date: today(), days: [1, 2, 3, 4, 5] };
    const t = $('igText'), tm = $('igTime'), dt = $('igDate');
    if (t) D.text = t.value; if (tm) D.time = tm.value || D.time; if (dt) D.date = dt.value || D.date;
    draft = D; return D;
  }
  function onChange(e) {
    const c = conf(), id = e.target.id;
    if (id === 'igPagi' && okTime(e.target.value)) { c.pagi.time = okTime(e.target.value); saveConf(c); paint(); }
    if (id === 'igKirim' && okTime(e.target.value)) { c.kirim.time = okTime(e.target.value); saveConf(c); paint(); }
  }
  async function onClick(e) {
    const b = e.target.closest('[data-ig]'); if (!b) return;
    const a = b.getAttribute('data-ig'), k = b.getAttribute('data-k'), v = b.getAttribute('data-v'), n = +b.getAttribute('data-n'), c = conf();
    if (a === 'close') return close();
    if (a === 'tog') { if (k === 'on') c.on = !c.on; else c[k].on = !c[k].on; saveConf(c); return paint(); }
    if (a === 'lead') { c[k].lead = +v; saveConf(c); return paint(); }
    if (a === 'ctog') { if (c.custom[n]) c.custom[n].on = c.custom[n].on === false; saveConf(c); return paint(); }
    if (a === 'cdel') { c.custom.splice(n, 1); saveConf(c); return paint(); }
    if (a === 'rep') { readDraft().rep = v; return paint(); }
    if (a === 'day') { const D = readDraft(), x = +v, i = D.days.indexOf(x); if (i >= 0) D.days.splice(i, 1); else D.days.push(x); return paint(); }
    if (a === 'cadd') {
      const D = readDraft(), text = D.text.trim(), time = okTime(D.time);
      if (!text) { toast('Tulis dulu mau diingatkan tentang apa.'); const t = $('igText'); if (t) t.focus(); return; }
      if (!time) { toast('Jamnya belum benar.'); return; }
      if (D.rep === 'hari' && !D.days.length) { toast('Pilih minimal satu hari.'); return; }
      add({ text, time, rep: D.rep, date: D.rep === 'sekali' ? D.date : undefined, days: D.rep === 'hari' ? D.days.slice().sort() : undefined });
      draft = null; toast('Pengingat ditambahkan: ' + hmS(time) + ' ' + text); return paint();
    }
    if (a === 'perm') { const L = plug('LocalNotifications'); try { const r = L && await L.requestPermissions(); perm = (r && r.display) || perm; } catch (x) { } plan(true); return paint(); }
    if (a === 'test') {
      const L = plug('LocalNotifications'); await setup();
      try { await L.schedule({ notifications: [{ id: TEST_ID, title: '🔔 Tes pengingat LIFE OS', body: 'Kalau ini muncul, pengingat sudah bekerja.', schedule: { at: new Date(Date.now() + 5000), allowWhileIdle: true }, channelId: 'lo-ingat', smallIcon: 'ic_stat_ah', autoCancel: true, extra: { lo: 'ingat', open: 'fokus' } }] }); toast('Notifikasi tes muncul dalam 5 detik.'); } catch (x) { toast('Gagal menjadwalkan notifikasi tes.'); }
    }
  }
  // Dipakai Terima dari AI: menambah/menghapus pengingat buatan sendiri.
  function add(r) {
    const c = conf(), x = { id: r.id || uid('ig'), text: String(r.text || '').trim().slice(0, 80), time: okTime(r.time) || '09:00', rep: REP[r.rep] ? r.rep : 'harian', on: true };
    if (x.rep === 'sekali') x.date = r.date || today();
    if (x.rep === 'hari') x.days = Array.isArray(r.days) ? r.days : [1, 2, 3, 4, 5];
    if (r.note) x.note = String(r.note).slice(0, 120);
    c.custom.push(x); saveConf(c); return x.id;
  }
  function remove(id) { const c = conf(), n = c.custom.length; c.custom = c.custom.filter(r => r.id !== id); if (c.custom.length !== n) saveConf(c); }

  async function open() {
    sheet().classList.add('open'); document.documentElement.classList.add('jb-on');
    const L = plug('LocalNotifications');
    if (L && native()) { try { const r = await L.checkPermissions(); perm = (r && r.display) || ''; } catch (e) { perm = ''; } }
    paint();
  }
  function isOpen() { const m = $('igSheet'); return !!(m && m.classList.contains('open')); }
  function close() { const m = $('igSheet'); if (m) m.classList.remove('open'); if (!document.querySelector('.jb.open')) document.documentElement.classList.remove('jb-on'); draft = null; }
  const prevBack = window.AH_back;
  window.AH_back = function () { if (isOpen()) { close(); return true; } return typeof prevBack === 'function' ? !!prevBack() : false; };

  // Hitung ulang saat data berubah, aplikasi dibuka lagi, atau hari berganti.
  function hook() {
    const prev = window.saveState;
    if (typeof prev === 'function' && !prev.__ig) { const w = function () { const r = prev.apply(this, arguments); plan(); return r; }; w.__ig = 1; window.saveState = w; }
  }
  function boot() { hook(); setTimeout(() => plan(true), 2500); document.addEventListener('visibilitychange', () => { if (!document.hidden) plan(true); }); setInterval(() => plan(), 30 * 60000); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();

  window.LO_INGAT = { open, close, isOpen, plan, add, remove, conf, _t: { want, digest, occurs, act, doPlan, ID0, MAXN } };
})();
