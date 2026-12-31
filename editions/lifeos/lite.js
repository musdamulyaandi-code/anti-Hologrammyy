/* =====================================================================
   LIFE OS · Layar kunci Lite (v1.3.0)
   - Kartu di layar kunci: ringkasan yang selalu terbaru (jeda, Rutin, to-do, deadline)
     dengan tombol Update · Tambah · Buka Lite. Menggantikan "kartu status" lama.
   - Layar Lite (lite.html) tampil di atas layar kunci tanpa membuka kunci HP.
   Aplikasi mengirim ringkasan ke Android (plugin AhLite). Catatan yang dibuat dari layar kunci
   disimpan di HP sebagai antrean, lalu diterapkan di sini saat aplikasi berjalan.
   ===================================================================== */
(function () {
  'use strict';
  if (window.LO_LITE) return;
  const KEY = 'lo_lite_v1';            // '0' = kartu mati; selain itu aktif
  const OLD = 'ah_notif';               // kartu status lama (bawaan)
  const OLD_PREV = 'lo_lite_oldnotif';  // kartu status lama aktif sebelum diganti
  const $ = id => document.getElementById(id);
  const pad = n => String(n).padStart(2, '0');
  const ymd = dt => dt.getFullYear() + '-' + pad(dt.getMonth() + 1) + '-' + pad(dt.getDate());
  const hm = ms => { const t = new Date(ms); return pad(t.getHours()) + '.' + pad(t.getMinutes()); };
  const hhmm = ms => { const t = new Date(ms); return pad(t.getHours()) + ':' + pad(t.getMinutes()); };
  const now = () => Date.now();
  const today = () => { try { return getTodayStr(); } catch (e) { return ymd(new Date()); } };
  const addDays = (ds, n) => { const p = String(ds).split('-').map(Number); return ymd(new Date(p[0], p[1] - 1, p[2] + n)); };
  const atHM = (ds, s) => { const p = String(ds).split('-').map(Number), q = String(s || '00:00').split(':').map(Number); return new Date(p[0], p[1] - 1, p[2], q[0] || 0, q[1] || 0).getTime(); };
  const cap = () => window.Capacitor || null;
  const native = () => { const c = cap(); return !!(c && c.isNativePlatform && c.isNativePlatform()); };
  const plug = n => {
    const c = cap(); if (!c) return null;
    try { if (typeof c.isPluginAvailable === 'function' && !c.isPluginAvailable(n)) return null; } catch (e) { }
    return (c.Plugins && c.Plugins[n]) || null;
  };
  const P = () => (native() ? plug('AhLite') : null);
  const on = () => { try { return localStorage.getItem(KEY) !== '0'; } catch (e) { return true; } };
  const setOn = v => { try { localStorage.setItem(KEY, v ? '1' : '0'); } catch (e) { } };
  const toast = m => { try { showToast(m); } catch (e) { } };
  const S = () => (typeof appState !== 'undefined' && appState ? appState : null);
  const clip = (s, n) => { s = String(s == null ? '' : s).replace(/\s+/g, ' ').trim(); return s.length > n ? s.slice(0, n - 1) + '…' : s; };
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));

  /* ------------------------------------------------------------ ringkasan */
  const DAYN = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
  const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  function dayLbl(ds, d) {
    if (ds === d) return 'Hari ini';
    if (ds === addDays(d, 1)) return 'Besok';
    if (ds === addDays(d, 2)) return 'Lusa';
    const p = String(ds).split('-').map(Number), dt = new Date(p[0], p[1] - 1, p[2]);
    return DAYN[dt.getDay()] + ', ' + p[2] + ' ' + MON[p[1] - 1];
  }
  function todoInfo(d) {
    const s = S(), L = ((s && s.todos) || []).filter(t => t && t.date === d && t.st !== 'batal');
    const open = L.filter(t => !t.done), done = L.filter(t => t.done);
    return { done: done.length, total: L.length, items: open.concat(done).slice(0, 12).map(t => ({ id: t.id, n: clip(t.text, 90), done: !!t.done })) };
  }
  function dlInfo(d) {
    const s = S(), L = ((s && s.scheduled) || []).filter(x => x && x.date && x.date >= d && !x.done && x.st !== 'batal');
    L.sort((a, b) => (a.date + (a.time || '99:99')).localeCompare(b.date + (b.time || '99:99')));
    return L.slice(0, 3).map(x => ({ id: x.id, n: clip(x.title, 70), lbl: dayLbl(x.date, d) + (x.time ? ' ' + String(x.time).replace(':', '.') : ''), d: x.date }));
  }
  const rutinInfo = () => { try { return window.LO_RUTIN && LO_RUTIN.liteData ? LO_RUTIN.liteData() : null; } catch (e) { return null; } };
  const kInfo = () => { try { return window.LO_KONTRAK && LO_KONTRAK.state ? LO_KONTRAK.state() : null; } catch (e) { return null; } };
  const gapPlan = () => { try { return window.LO_KONTRAK && LO_KONTRAK.gapPlan ? LO_KONTRAK.gapPlan() : null; } catch (e) { return null; } };
  function pendSince(pr) {
    if (pr.pendingSince) return pr.pendingSince;
    if (pr.endMs && pr.endMs <= now()) return pr.endMs;
    return now();
  }
  function info() {
    const d = today();
    return { d, k: kInfo(), rutin: rutinInfo(), todo: todoInfo(d), dl: dlInfo(d) };
  }

  /* ------------------------------------------------------------ kartu layar kunci */
  const A = { reply: { k: 'reply', t: 'Update' }, add: { k: 'add', t: 'Tambah' }, lite: { k: 'lite', t: 'Buka Lite' } };
  const app = (t, aksi) => ({ k: 'app', t, aksi });
  function countsTxt(I) {
    const p = ['To-do ' + I.todo.done + '/' + I.todo.total];
    if (I.rutin && I.rutin.W) p.push('Rutin ' + I.rutin.label + ' ' + I.rutin.w + '/' + I.rutin.W);
    return p.join(' · ');
  }
  function linesFor(I, first) {
    const out = first ? [first] : [];
    const r = I.rutin;
    if (r && r.rows && r.rows.length) {
      const nx = r.rows.find(x => !x.done);
      out.push(['Rutin', nx ? clip(nx.n, 40) + (nx.s ? ' · ' + clip(nx.s, 26) : '') : r.label + ' beres semua']);
    }
    const td = I.todo;
    if (td.total) { const nx = td.items.find(x => !x.done); out.push(['To-do', td.done + '/' + td.total + (nx ? ' · ' + clip(nx.n, 40) : ' · semua beres')]); }
    else out.push(['To-do', 'belum ada to-do hari ini']);
    if (I.dl.length) out.push(['Deadline', clip(I.dl[0].n, 36) + ' · ' + I.dl[0].lbl]);
    return out.slice(0, 4);
  }
  // Isi kartu pada waktu t (dipakai juga untuk menyiapkan pergantian kartu saat aplikasi tertutup).
  function cardAt(t, I) {
    const s = S(), pr = s.pendingReport, T = s.activeTimer, d = ymd(new Date(t)), h = new Date(t).getHours();
    const day = (s.days || {})[d] || {}, k = I.k, same = d === I.d;
    const lines = first => (same ? linesFor(I, first) : (I.dl.length ? [['Deadline', clip(I.dl[0].n, 36) + ' · ' + dayLbl(I.dl[0].d, d)]] : []));
    const cnt = same ? countsTxt(I) : 'Buka LIFE OS untuk ringkasan hari ini.';
    if (pr || (T && T.endMs && t >= T.endMs)) {
      const since = pr ? pendSince(pr) : T.endMs, tg = (pr || T).target || 'Sesi fokus';
      return { t: 'Laporan menunggu sejak ' + hm(since), x: clip(tg, 90), l: lines(['Sesi', clip(tg, 44)]), ch: { b: since, d: 0 }, a: [app('Jalan', 'q-jalan'), app('Kepotong', 'q-kepotong'), A.lite] };
    }
    if (T && T.endMs) {
      const tg = T.target || 'Sesi fokus';
      return { t: clip(tg, 70), x: 'Fokus sampai ' + hm(T.endMs) + ' · ' + cnt, l: lines(['Fokus', 'sampai ' + hm(T.endMs) + ' · alarm aktif']), ch: { b: T.endMs, d: 1 }, a: [app('Selesai', 'selesai'), A.add, A.lite] };
    }
    const hx = window.AH19 && AH19.hectic && AH19.hectic();
    if (hx && same) return { t: clip((AH19.hxBandText && AH19.hxBandText()) || 'Mode hectic', 70), x: 'Saat HP di tangan, catat posisi. ' + cnt, l: lines(), a: [A.reply, A.add, A.lite] };
    if (h >= 4 && h < 18 && !day.open) return { t: 'Hari ini belum dibuka', x: cnt, l: lines(), a: [app('Buka hari', 'buka'), A.add, A.lite] };
    if (same && k && k.active && k.dasar && k.opened && !k.closed && t < (k.closeBy || Infinity)) return { t: '🌱 Mode Dasar', x: 'Jeda tidak dihitung · ' + cnt, l: lines(), a: [A.add, A.lite] };
    if (same && k && k.active && k.opened && !k.closed && k.last && t < (k.closeBy || Infinity)) {
      return { t: 'Update terakhir ' + hm(k.last), x: (k.lim ? 'Batas jeda ' + k.lim + ' m · ' : '') + cnt, l: lines(), ch: { b: k.last, d: 0 }, a: [A.reply, A.add, A.lite], g: 1 };
    }
    if (h >= 18 && !day.close) return { t: 'Waktunya Tutup Hari', x: 'Status hari ini dan langkah pertama besok.', l: lines(), a: [app('Tutup hari', 'tutup'), A.add, A.lite] };
    const next = same ? ((($('abcTarget') || {}).value || '').trim()) : '';
    return { t: next ? 'Berikutnya: ' + clip(next, 60) : 'LIFE OS siap', x: cnt, l: lines(), a: [A.reply, A.add, A.lite] };
  }
  function segs(I) {
    const t0 = now(), s = S(), T = s.activeTimer, k = I.k, out = [{ f: 0, c: cardAt(t0, I) }];
    const cand = [atHM(I.d, '18:00'), atHM(addDays(I.d, 1), '04:00')];
    if (T && T.endMs) cand.push(T.endMs);
    if (k && k.closeBy) cand.push(k.closeBy);
    let last = JSON.stringify(out[0].c);
    cand.filter(c => c > t0 + 30000 && c < t0 + 18 * 3600000).sort((a, b) => a - b).forEach(c => {
      const card = cardAt(c, I), sig = JSON.stringify(card);
      if (sig !== last) { out.push({ f: c, c: card }); last = sig; }
    });
    return out;
  }

  /* ------------------------------------------------------------ data Layar Lite */
  function liteData(I) {
    const s = S(), pr = s.pendingReport, T = s.activeTimer, k = I.k, d = I.d, t = now(), h = new Date(t).getHours();
    const day = (s.days || {})[d] || {};
    let n;
    if (pr || (T && T.endMs && t >= T.endMs)) n = { m: 'lapor', target: clip((pr || T).target || 'Sesi fokus', 140), since: pr ? pendSince(pr) : T.endMs };
    else if (T && T.endMs) n = { m: 'fokus', target: clip(T.target || 'Sesi fokus', 140), endMs: T.endMs, dur: (+T.durationSec || 0) * 1000 };
    else n = { m: 'idle' };
    n.gap = k && k.active && k.opened && !k.closed && k.last ? { last: k.last, lim: k.lim || 0 } : null;
    n.day = h >= 4 && h < 18 && !day.open ? 'buka' : (h >= 18 && !day.close ? 'tutup' : '');
    n.hx = !!(window.AH19 && AH19.hectic && AH19.hectic());
    const ck = ((s.checkins || []).filter(c => c && c.date === d).slice(-1)[0]) || null;
    if (ck) n.note = clip((ck.label || '') + (ck.label && ck.note ? ': ' : '') + (ck.note || ''), 70);
    n.next = clip((($('abcTarget') || {}).value || '').trim(), 90);
    // Sorotan pilihan pengguna (1.4.0): Layar Lite ikut membesarkan bagian yang sama kalau diizinkan.
    let so = null, ak = null;
    try { if (window.LO_SOROT) { so = LO_SOROT.conf(); ak = LO_SOROT.nextAction(); } } catch (e) { }
    return {
      d, now: n, rutin: I.rutin, todo: I.todo, dl: I.dl,
      sorot: so && so.lite ? { t: so.t, size: so.size } : null,
      aksi: ak ? { text: clip(ak.text, 140), k: clip(ak.k, 60) } : null
    };
  }
  function snapshot() {
    const I = info();
    return { v: 1, on: on(), day: I.d, segs: segs(I), gap: gapPlan(), lite: liteData(I) };
  }

  /* ------------------------------------------------------------ kirim ke Android */
  let lastSig = '', pushT = 0;
  async function push(force) {
    const p = P(); if (!p || !S()) return false;
    let snap; try { snap = snapshot(); } catch (e) { return false; }
    const sig = JSON.stringify(snap);
    if (!force && sig === lastSig) return false;
    lastSig = sig;
    snap.at = now();
    try { await p.update({ snap: JSON.stringify(snap) }); return true; } catch (e) { lastSig = ''; return false; }
  }
  const soon = () => { clearTimeout(pushT); pushT = setTimeout(() => push(), 800); };

  /* ------------------------------------------------------------ antrean dari layar kunci */
  function uniq(pre, t, list) {
    let v = Math.round(+t || now());
    const has = id => list.some(x => x && x.id === id);
    while (has(pre + v)) v++;
    return pre + v;
  }
  function applyAll(items) {
    const s = S(); if (!s || !Array.isArray(items)) return 0;
    let n = 0, rTodo = false, rQc = false, rCal = false;
    items.slice().sort((a, b) => (+a.at || 0) - (+b.at || 0)).forEach(q => {
      if (!q || typeof q !== 'object') return;
      const at = +q.at || now();
      try {
        switch (q.k) {
          case 'pos': {
            const text = clip(q.text, 300); if (!text) return;
            if (window.LO_KONTRAK && LO_KONTRAK.checkin) LO_KONTRAK.checkin(text, 'lite', at);
            else {
              if (!Array.isArray(s.checkins)) s.checkins = [];
              s.checkins.push({ id: uniq('ck_', at, s.checkins), date: ymd(new Date(at)), time: hhmm(at), label: '', note: text, via: 'lite', media: [] });
            }
            n++; break;
          }
          case 'todo': {
            const text = clip(q.text, 300); if (!text) return;
            if (!Array.isArray(s.todos)) s.todos = [];
            const date = /^\d{4}-\d{2}-\d{2}$/.test(q.date || '') ? q.date : ymd(new Date(at));
            s.todos.unshift({ id: uniq('td_', at, s.todos), date, text, estMin: 20, done: false, via: 'lite' });
            rTodo = true; n++; break;
          }
          case 'cap': {
            const text = clip(q.text, 1000); if (!text) return;
            const cat = ['penting', 'idea', 'issue'].indexOf(q.cat) >= 0 ? q.cat : 'penting';
            if (!Array.isArray(s.quickCaptures)) s.quickCaptures = [];
            s.quickCaptures.unshift({ id: uniq('qc_', at, s.quickCaptures), cat, text, date: ymd(new Date(at)), time: hhmm(at), via: 'lite' });
            rQc = true; n++; break;
          }
          case 'dl': {
            const text = clip(q.text, 300); if (!text) return;
            const date = /^\d{4}-\d{2}-\d{2}$/.test(q.date || '') ? q.date : ymd(new Date(at));
            const time = /^\d{2}:\d{2}$/.test(q.time || '') ? q.time : '15:00';
            if (!Array.isArray(s.quickCaptures)) s.quickCaptures = [];
            if (!Array.isArray(s.scheduled)) s.scheduled = [];
            s.quickCaptures.unshift({ id: uniq('qc_', at, s.quickCaptures), cat: 'deadline', text, date, time, deadlineDate: date, deadlineTime: time, via: 'lite' });
            s.scheduled.push({ id: uniq('sc_', at, s.scheduled), date, time, title: text });
            rTodo = rQc = rCal = true; n++; break;
          }
          case 'tdone': {
            const t = (s.todos || []).find(x => x && x.id === q.id); if (!t || !!t.done === !!q.done) return;
            if (window.IT && IT.check) IT.check('todo', q.id, !!q.done); else t.done = !!q.done;
            rTodo = true; n++; break;
          }
          case 'rdone': {
            if (window.LO_RUTIN && LO_RUTIN.liteTick && LO_RUTIN.liteTick(String(q.id || ''), !!q.done, at)) n++;
            break;
          }
        }
      } catch (e) { }
    });
    try { saveState(); } catch (e) { }
    if (rTodo) { try { renderTodos(); } catch (e) { } }
    if (rQc) { try { renderQuickCaptures(); } catch (e) { } }
    if (rCal) { try { renderMonthCalendar(); } catch (e) { } }
    return n;
  }
  let draining = false;
  async function drain() {
    const p = P(); if (!p || draining || !S()) return 0;
    draining = true;
    let items = [];
    try {
      const r = await p.takeQueue();
      items = r && r.items ? r.items : [];
      if (typeof items === 'string') items = JSON.parse(items);
    } catch (e) { items = []; }
    draining = false;
    if (!Array.isArray(items) || !items.length) return 0;
    const n = applyAll(items);
    if (n) toast('🔒 ' + n + ' catatan dari layar kunci sudah masuk.');
    push(true);
    return n;
  }

  /* ------------------------------------------------------------ kartu status lama */
  function replaceOld() {
    if (!native() || !on()) return;
    try { if (localStorage.getItem(OLD) === '1') { localStorage.setItem(OLD_PREV, '1'); localStorage.setItem(OLD, '0'); } } catch (e) { }
    const L = plug('LocalNotifications'); if (!L) return;
    try { L.cancel({ notifications: [{ id: 1 }] }).catch(() => { }); } catch (e) { }
    try { L.removeDeliveredNotifications({ notifications: [{ id: 1, title: '', body: '' }] }).catch(() => { }); } catch (e) { }
  }
  function restoreOld() {
    try { if (localStorage.getItem(OLD_PREV) === '1') { localStorage.setItem(OLD, '1'); localStorage.removeItem(OLD_PREV); } } catch (e) { }
    try { if (window.AH20 && AH20.notifSync) AH20.notifSync(true); } catch (e) { }
  }

  /* ------------------------------------------------------------ pengaturan (Semua fitur › Layar kunci) */
  async function notifOk() {
    const L = plug('LocalNotifications'); if (!L) return true;
    try { const r = await L.checkPermissions(); return !r || r.display === 'granted'; } catch (e) { return true; }
  }
  function closeSheet() { const m = $('loLiteSet'); if (m) m.classList.remove('open'); }
  async function paintSheet() {
    const b = $('loLiteSetBody'); if (!b) return;
    const nat = !!P(), act = on(), ok = nat ? await notifOk() : true;
    let h = '';
    if (!nat) {
      h += '<p class="lo-lite-p">Kartu layar kunci dan Layar Lite hanya ada di aplikasi Android LIFE OS.</p>';
    } else {
      h += '<div class="lo-lite-st' + (act ? ' on' : '') + '"><b>Kartu layar kunci: ' + (act ? 'aktif' : 'mati') + '</b><span>' +
        (act ? 'Ringkasan jeda, Rutin, to-do, dan deadline tampil di layar kunci dan panel notifikasi.' : 'Kartu tidak tampil. Kartu status lama dipakai lagi kalau sebelumnya aktif.') + '</span></div>';
      if (act && !ok) h += '<div class="lo-lite-warn">Izin notifikasi belum diberikan, jadi kartu belum bisa tampil.<button type="button" class="btn btn-sm" data-ll="perm">Izinkan notifikasi</button></div>';
      h += '<div class="lo-lite-row">' +
        '<button type="button" class="btn btn-block' + (act ? '' : ' btn-primary') + '" data-ll="toggle">' + (act ? 'Matikan kartu' : 'Nyalakan kartu') + '</button>' +
        '<button type="button" class="btn btn-block btn-primary" data-ll="lite"' + (act ? '' : ' disabled') + '>Buka Layar Lite</button></div>';
    }
    h += '<ul class="lo-lite-ul">' +
      '<li>Ketuk kartunya di layar kunci untuk membuka <b>Layar Lite</b> tanpa membuka kunci HP.</li>' +
      '<li>Di Layar Lite: update posisi, centang Rutin dan to-do, tambah tangkapan, to-do, atau deadline.</li>' +
      '<li>Mulai fokus, lapor sesi, dan Buka/Tutup Hari tetap di aplikasi penuh, yang minta buka kunci.</li>' +
      '<li>Catatan dari layar kunci disimpan di HP, lalu masuk ke LIFE OS saat aplikasi dibuka.</li></ul>';
    b.innerHTML = h;
  }
  function openSheet() {
    let m = $('loLiteSet');
    if (!m) {
      m = document.createElement('div');
      m.id = 'loLiteSet'; m.className = 'modal-backdrop lo-lite-modal';
      m.setAttribute('role', 'dialog'); m.setAttribute('aria-modal', 'true'); m.setAttribute('aria-label', 'Layar kunci');
      m.innerHTML = '<div class="modal-box"><div class="modal-sticky-top"><div class="card-title">🔒 Layar kunci</div>' +
        '<button type="button" class="btn btn-xs" data-ll="close" aria-label="Tutup">✕</button></div><div id="loLiteSetBody"></div></div>';
      m.addEventListener('click', async e => {
        if (e.target === m) { closeSheet(); return; }
        const b = e.target.closest && e.target.closest('[data-ll]'); if (!b) return;
        const a = b.dataset.ll;
        if (a === 'close') closeSheet();
        else if (a === 'toggle') {
          const v = !on(); setOn(v);
          if (v) { replaceOld(); await push(true); toast('🔒 Kartu layar kunci aktif. Cek layar kunci atau panel notifikasi.'); }
          else { await push(true); restoreOld(); toast('Kartu layar kunci dimatikan.'); }
          paintSheet();
        } else if (a === 'lite') {
          const p = P(); if (!p) return;
          await push(true);
          try { await p.openLite({}); } catch (e2) { toast('Layar Lite belum bisa dibuka.'); }
        } else if (a === 'perm') {
          const L = plug('LocalNotifications');
          try { if (L) await L.requestPermissions(); } catch (e2) { }
          await push(true); paintSheet();
        }
      });
    }
    document.body.appendChild(m);
    m.classList.add('open');
    paintSheet();
  }

  /* ------------------------------------------------------------ Tampilan: kartu status lama diganti */
  function patchLook() {
    const nb = $('appNotifBtn'); if (!nb || !P() || !on()) return;
    const st = nb.previousElementSibling, k = st && st.previousElementSibling;
    if (k && k.classList.contains('app-k')) k.textContent = '🔒 Kartu layar kunci';
    if (st && st.classList.contains('app-st')) st.textContent = 'Kartu status diganti kartu layar kunci: ringkasan jeda, Rutin, to-do, dan deadline, plus Layar Lite.';
    nb.textContent = 'Atur layar kunci';
    nb.className = 'btn btn-block';
    nb.onclick = () => { try { closeModal('lookModal'); } catch (e) { } openSheet(); };
  }
  (function wrapLook() {
    const o = window.openLook; if (typeof o !== 'function') return;
    window.openLook = function () { const r = o.apply(this, arguments); setTimeout(patchLook, 0); return r; };
  })();

  /* ------------------------------------------------------------ gaya kecil untuk sheet */
  (function style() {
    const css = '.lo-lite-modal .modal-box{max-width:440px}' +
      '.lo-lite-st{display:flex;flex-direction:column;gap:3px;padding:12px 14px;border-radius:14px;background:var(--card-2,rgba(0,0,0,.04));margin:4px 0 10px}' +
      '.lo-lite-st b{font-size:14px}.lo-lite-st span{font-size:12.5px;color:var(--muted,#666);line-height:1.45}' +
      '.lo-lite-st.on b::before{content:"";display:inline-block;width:8px;height:8px;border-radius:50%;background:#2FBF71;margin-right:7px;vertical-align:1px}' +
      '.lo-lite-warn{display:flex;flex-direction:column;gap:8px;padding:10px 12px;border-radius:12px;background:var(--amb-bg,#FFEDD3);color:var(--ink-amb,#844200);font-size:12.5px;margin-bottom:10px}' +
      '.lo-lite-row{display:grid;grid-template-columns:1fr 1fr;gap:8px}' +
      '.lo-lite-ul{margin:12px 0 2px;padding-left:18px;font-size:12.5px;line-height:1.5;color:var(--muted,#666)}.lo-lite-ul li{margin:3px 0}' +
      '.lo-lite-p{font-size:13px;line-height:1.5;margin:4px 0 8px}';
    const el = document.createElement('style'); el.id = 'loLiteCss'; el.textContent = css; document.head.appendChild(el);
  })();

  /* ------------------------------------------------------------ pemicu */
  (function wrapSave() {
    const o = window.saveState; if (typeof o !== 'function') return;
    window.saveState = function () { const r = o.apply(this, arguments); soon(); return r; };
  })();
  // Aksi dari Layar Lite yang membuka aplikasi penuh (selain yang sudah ditangani aplikasi).
  try {
    if (navigator.serviceWorker && navigator.serviceWorker.addEventListener) {
      navigator.serviceWorker.addEventListener('message', e => {
        const d = (e && e.data) || {};
        if (d.type === 'aksi' && d.aksi === 'lo-rutin') setTimeout(() => { try { LO_RUTIN.open(); } catch (x) { } }, 250);
      });
    }
  } catch (e) { }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) push(true);
    else { drain(); soon(); }
  });
  function boot() {
    const p = P(); if (!p) return;
    try { p.addListener('queue', () => { drain(); }); } catch (e) { }
    replaceOld();
    drain().then(() => push(true));
    setInterval(() => { if (!document.hidden) push(); }, 60000);
  }
  if (document.readyState === 'complete') setTimeout(boot, 1500);
  else window.addEventListener('load', () => setTimeout(boot, 1500));

  window.LO_LITE = { open: openSheet, push, drain, snapshot, isOn: on, _t: { cardAt, applyAll, todoInfo, dlInfo, info, segs, liteData } };
})();
