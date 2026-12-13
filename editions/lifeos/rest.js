/* LIFE OS — Rest: istirahat yang benar-benar memulihkan, dengan bukti.
   😴 Microsleep     : alarm di Jam HP wajib dipasang sebelum mulai (plus alarm cadangan LIFE OS). Bangun → laporan jujur
                       ("benar-benar tidur, bukan scroll?") dengan bukti otomatis aktivitas HP → sikat gigi, cuci muka, touch-up.
   📖 Rest + Qur'an  : baring/duduk sambil membaca Al-Qur'an dan terjemahannya. Wajib setor rekaman; rekaman tetap jalan
                       di latar (layanan perekam native) walau pindah ke aplikasi Al-Qur'an digital.
   🗣️ Baring + Yapping: rebahan sambil yapping. Wajib rekaman; hasilnya masuk Capture › Yapping.
   Selama Rest, hitungan jeda Penjaga Komitmen berhenti (kontrak.js membaca LO_REST.activity). Data di appState.rest. */
(function () {
  'use strict';
  const $ = id => document.getElementById(id);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const pad = n => String(n).padStart(2, '0');
  const now = () => (typeof window.__loNow === 'function' ? window.__loNow() : Date.now());
  const ymd = t => t.getFullYear() + '-' + pad(t.getMonth() + 1) + '-' + pad(t.getDate());
  const today = () => ymd(new Date(now()));
  const fmt = ms => { const t = new Date(ms); return pad(t.getHours()) + '.' + pad(t.getMinutes()); };
  const mmss = s => { s = Math.max(0, Math.round(s)); return Math.floor(s / 60) + ':' + pad(s % 60); };
  const durTxt = m => { m = Math.max(0, Math.round(m)); return m < 60 ? m + ' menit' : Math.floor(m / 60) + ' jam' + (m % 60 ? ' ' + (m % 60) + ' menit' : ''); };
  const toast = m => { try { showToast(m); } catch (e) { } };
  const save = () => { try { saveState(); } catch (e) { } };
  let seq = 0;
  const uid = p => p + '_' + now().toString(36) + (seq++).toString(36);

  const TYPES = {
    micro: { ic: '😴', name: 'Microsleep', min: 5, max: 30, dflt: 20, chips: [10, 15, 20, 25],
      def: 'Tidur sebentar untuk memulihkan energi. Alarm di Jam HP dipasang dulu supaya tidak bablas. Bangun: sikat gigi, cuci muka, touch-up.' },
    quran: { ic: '📖', name: "Rest + Qur'an", min: 5, max: 60, dflt: 15, chips: [10, 15, 20, 30],
      def: "Baring atau duduk sambil membaca Al-Qur'an dan terjemahannya. Wajib setor rekaman bacaan. Rekaman tetap jalan walau kamu membuka aplikasi Al-Qur'an." },
    yap: { ic: '🗣️', name: 'Baring + Yapping', min: 5, max: 30, dflt: 15, chips: [10, 15, 20, 30],
      def: 'Boleh rebahan, asal sambil yapping: ngomong memproses isi kepala. Wajib ada rekaman; hasilnya masuk Capture › Yapping.' }
  };
  const FRESH = [['gigi', '🪥 Sikat gigi'], ['muka', '💦 Cuci muka'], ['touch', '✨ Touch-up']];
  const POS = [['baring', '🛋️ Baring'], ['duduk', '🪑 Duduk']];
  const MIN_REC = 60; // detik: rekaman minimal untuk setor
  const NIDS = [2801, 2802, 2803];
  const CLOCK_LABEL = 'LIFE OS · Bangun microsleep';

  /* ------------------------------------------------------------------ data & platform */
  function R() {
    if (!appState.rest || typeof appState.rest !== 'object') appState.rest = { cur: null, log: [] };
    if (!Array.isArray(appState.rest.log)) appState.rest.log = [];
    return appState.rest;
  }
  const C = () => window.Capacitor;
  const native = () => { try { return !!(C() && C().isNativePlatform && C().isNativePlatform()); } catch (e) { return false; } };
  const W = () => { try { return native() ? C().Plugins.AhWidget : null; } catch (e) { return null; } };
  const LN = () => { try { return native() ? C().Plugins.LocalNotifications : null; } catch (e) { return null; } };
  const kick = () => { try { if (window.LO_KONTRAK) LO_KONTRAK.onHome(); } catch (e) { } };
  function addLog(e) {
    const r = R(), cut = now() - 180 * 864e5;
    r.log = r.log.filter(x => (x.start || 0) >= cut); r.log.push(e); save(); kick();
  }
  // Rentang Rest dihitung aktivitas (jeda berhenti) sampai waktu yang direncanakan habis.
  function activity(day) {
    const r = R(), t = now(), out = [];
    r.log.forEach(e => { if (e.day === day && e.start) out.push([e.start, Math.min(e.end || e.plan, e.plan || e.end)]); });
    if (r.cur && r.cur.day === day) out.push([r.cur.start, Math.min(t, r.cur.end)]);
    return out;
  }
  function counts(list) {
    const c = { micro: 0, quran: 0, yap: 0, fake: 0, total: list.length };
    list.forEach(e => { c[e.type] = (c[e.type] || 0) + 1; if (e.type === 'micro' && e.honest === false) c.fake++; });
    c.text = '😴 Microsleep ' + c.micro + '× · 📖 Qur\'an ' + c.quran + '× · 🗣️ Yapping ' + c.yap + '×' + (c.fake ? ' (' + c.fake + '× bukan microsleep)' : '');
    c.short = '😴' + c.micro + ' · 📖' + c.quran + ' · 🗣️' + c.yap + (c.fake ? ' (' + c.fake + '× bukan tidur)' : '');
    return c;
  }
  const dayCounts = d => counts(R().log.filter(e => e.day === d));

  /* ------------------------------------------------------------------ alarm & notifikasi */
  async function setClock(at) {
    const w = W(); if (!w) return false;
    const d = new Date(at);
    try { await w.setClockAlarm({ hour: d.getHours(), minutes: d.getMinutes(), message: CLOCK_LABEL, skipUi: true }); return true; } catch (e) { return false; }
  }
  async function dismissClock() { const w = W(); if (!w) return false; try { await w.dismissClockAlarm({ message: CLOCK_LABEL }); return true; } catch (e) { return false; } }
  async function planNotif(cur) {
    const L = LN(); if (!L) return;
    try {
      await L.cancel({ notifications: NIDS.map(id => ({ id })) });
      const T = TYPES[cur.type];
      const list = cur.type === 'micro'
        ? [[2801, cur.end, '⏰ Bangun! Microsleep selesai', 'Sikat gigi, cuci muka, touch-up. Lalu lapor di LIFE OS.'],
          [2802, cur.end + 2 * 60000, '⏰ Masih tidur? Bangun sekarang', 'Microsleep sudah lewat 2 menit.'],
          [2803, cur.end + 5 * 60000, '🚨 Bablas? Bangun!', 'Microsleep lewat 5 menit; hitungan jeda sudah jalan.']]
        : [[2801, cur.end, T.ic + ' Waktu ' + T.name + ' habis', 'Buka LIFE OS: hentikan rekaman lalu setor.'],
          [2802, cur.end + 5 * 60000, '⏺ Rekaman masih jalan', 'Selesaikan Rest dan setor rekamannya.']];
      const due = list.filter(x => x[1] > now() + 2000); if (!due.length) return;
      try { await L.createChannel({ id: 'ah-alarm', name: 'Alarm fokus & laporan', description: 'Bunyi saat sesi fokus selesai dan pengingat laporan', importance: 5, visibility: 1, sound: 'ah_alarm.wav', vibration: true }); } catch (e) { }
      await L.schedule({ notifications: due.map(x => ({ id: x[0], title: x[2], body: x[3], channelId: 'ah-alarm', autoCancel: true, smallIcon: 'ic_stat_ah', extra: { aksi: 'fokus' }, schedule: { at: new Date(x[1]), allowWhileIdle: true } })) });
    } catch (e) { }
  }
  async function cancelNotif() { const L = LN(); if (!L) return; try { await L.cancel({ notifications: NIDS.map(id => ({ id })) }); } catch (e) { } }

  /* ------------------------------------------------------------------ perekam */
  let webRec = null;
  async function recStart(cur) {
    const w = W(), T = TYPES[cur.type];
    if (w) {
      const r = await w.recStart({ name: 'rest-' + cur.type, title: T.name + ' · LIFE OS merekam', maxMin: cur.mins + 30 });
      if (!r || !r.on) throw new Error((r && r.error) || 'rekaman tidak mulai');
      return { native: true, path: r.path, startedAt: r.startedAt || now() };
    }
    // Versi browser: rekaman hanya jalan selama halaman ini terbuka.
    if (!navigator.mediaDevices || !window.MediaRecorder) throw new Error('perekam tidak tersedia');
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    const mr = new MediaRecorder(stream), chunks = [];
    mr.ondataavailable = e => { if (e.data && e.data.size) chunks.push(e.data); };
    mr.start(1000);
    webRec = { mr, chunks, stream, startedAt: now() };
    return { native: false, startedAt: webRec.startedAt };
  }
  // Hentikan rekaman dan ambil berkasnya sebagai Blob: { blob, dur } atau { error }.
  async function recStop(cur) {
    const w = W(), rec = cur.rec || {};
    if (rec.native && w) {
      let r = null;
      try { r = await w.recStop(); } catch (e) { r = null; }
      const path = (r && r.path) || rec.path;
      if (!path) return { error: 'Berkas rekaman tidak ditemukan.' };
      const dur = r && r.startedAt && r.stoppedAt && r.stoppedAt > r.startedAt ? (r.stoppedAt - r.startedAt) / 1000 : (now() - (rec.startedAt || cur.start)) / 1000;
      try {
        const url = C().convertFileSrc ? C().convertFileSrc(path) : path;
        const blob = await (await fetch(url)).blob();
        if (!blob || blob.size < 2000) return { error: 'Rekaman kosong atau rusak.', path };
        return { blob: blob.type && /audio|mp4|m4a/.test(blob.type) ? blob : new Blob([blob], { type: 'audio/mp4' }), dur, path };
      } catch (e) { return { error: 'Rekaman tidak bisa dibaca.', path }; }
    }
    if (webRec) {
      const x = webRec; webRec = null;
      await new Promise(res => { x.mr.onstop = res; try { x.mr.stop(); } catch (e) { res(); } });
      try { x.stream.getTracks().forEach(t => t.stop()); } catch (e) { }
      const blob = new Blob(x.chunks, { type: x.mr.mimeType || 'audio/webm' });
      return blob.size ? { blob, dur: (now() - x.startedAt) / 1000 } : { error: 'Rekaman kosong.' };
    }
    return { error: 'Rekaman tidak berjalan (aplikasi sempat ditutup?).' };
  }
  async function recDelete(path) { const w = W(); if (w && path) { try { await w.recDelete({ path }); } catch (e) { } } }

  // Bukti otomatis untuk microsleep: layar menyala, kunci dibuka, aplikasi dibuka, LIFE OS dibuka.
  async function evidence(cur) {
    const w = W(), from = cur.start + 60000, to = Math.min(now(), cur.end) - 30000;
    const ev = { ok: false, screen: 0, unlock: 0, apps: [], peeks: (cur.peeks || []).filter(t => t > from && t < to).length };
    if (w && to > from) {
      try {
        const r = await w.usageActivity({ from, to });
        ev.ok = !!(r && r.ok);
        ((r && r.screen) || []).forEach(x => { if (x.type === 'unlock') ev.unlock++; else ev.screen++; });
        ev.apps = ((r && r.apps) || []).map(a => ({ label: a.label || a.pkg, at: a.at }));
      } catch (e) { }
    }
    ev.any = ev.screen + ev.unlock + ev.apps.length + ev.peeks;
    return ev;
  }

  /* ------------------------------------------------------------------ modal */
  const onClose = {};
  function modal(id, html) {
    let m = $(id);
    if (!m) { m = document.createElement('div'); m.id = id; m.addEventListener('click', e => { if (e.target === m || (e.target.closest && e.target.closest('[data-close]'))) close(id); }); }
    m.className = 'modal-backdrop lok-modal rest-modal';
    const box = m.querySelector('.modal-box'), keep = box ? box.scrollTop : 0;
    // Gambar ulang tanpa kehilangan kursor di kolom yang sedang diketik.
    const a = document.activeElement, fk = a && m.contains(a) && a.dataset ? a.dataset.k : null, pos = fk && typeof a.selectionStart === 'number' ? a.selectionStart : null;
    m.innerHTML = '<div class="modal-box">' + html + '</div>';
    document.body.appendChild(m); m.classList.add('open');
    if (box) m.querySelector('.modal-box').scrollTop = keep;
    if (fk) { const el = m.querySelector('[data-k="' + fk + '"]'); if (el) { try { el.focus({ preventScroll: true }); if (pos != null && el.setSelectionRange && el.type !== 'number') el.setSelectionRange(pos, pos); } catch (e) { } } }
    return m;
  }
  function close(id) { const f = onClose[id]; if (f) { onClose[id] = null; try { f(); } catch (e) { } } const m = $(id); if (m) m.classList.remove('open'); }
  const head = (t, id, noClose) => '<div class="modal-sticky-top"><div class="card-title">' + t + '</div>' + (noClose ? '' : '<button type="button" class="btn btn-xs" data-close="' + id + '" aria-label="Tutup">✕</button>') + '</div>';
  const chips = (k, list, sel, multi) => '<div class="lok-chips" data-chips="' + k + '"' + (multi ? ' data-multi="1"' : '') + '>' + list.map(x => {
    const on = multi ? (sel || []).indexOf(String(x[0])) >= 0 : String(sel) === String(x[0]);
    return '<button type="button" class="lok-chip' + (on ? ' on' : '') + '" data-v="' + esc(x[0]) + '" aria-pressed="' + on + '">' + esc(x[1]) + '</button>';
  }).join('') + '</div>';
  function bind(m, st, rerender, onGo) {
    m.oninput = e => { const k = e.target.dataset && e.target.dataset.k; if (k) { st[k] = e.target.type === 'checkbox' ? e.target.checked : e.target.value; if (e.target.dataset.re) rerender(k); } };
    m.onchange = e => { const k = e.target.dataset && e.target.dataset.k; if (k && e.target.type === 'checkbox') { st[k] = e.target.checked; rerender(); } };
    m.onclick = e => {
      const c = e.target.closest('[data-chips] [data-v]');
      if (c) {
        const box = c.closest('[data-chips]'), k = box.dataset.chips, v = c.dataset.v;
        if (box.dataset.multi) { const a = st[k] = st[k] || []; const i = a.indexOf(v); if (i >= 0) a.splice(i, 1); else a.push(v); }
        else st[k] = /^\d+$/.test(v) ? +v : v;
        rerender(k); return;
      }
      const b = e.target.closest('[data-go]'); if (b) onGo(b.dataset.go, b);
    };
  }

  /* ------------------------------------------------------------------ pilih Rest */
  function openPick() {
    const r = R();
    if (r.cur) { finish(); return; }
    const c = dayCounts(today());
    const m = modal('restPick', head('🛌 Rest · pilih cara istirahat', 'restPick') +
      '<p class="sheet-sub">Istirahat boleh, asal benar-benar memulihkan dan ada buktinya. Selama Rest, hitungan jeda berhenti sampai waktunya habis.</p>' +
      '<div class="sos-opts">' + Object.keys(TYPES).map(k => '<button type="button" class="sos-opt rest-opt rest-' + k + '" data-rest="' + k + '"><span class="sos-ic">' + TYPES[k].ic + '</span><span class="sos-tx"><b>' + esc(TYPES[k].name) + '</b><small>' + esc(TYPES[k].def) + '</small><em>' + TYPES[k].min + '–' + TYPES[k].max + ' menit →</em></span></button>').join('') + '</div>' +
      (c.total ? '<p class="sos-week">Hari ini: ' + esc(c.short) + '</p>' : ''));
    m.onclick = e => { const b = e.target.closest('[data-rest]'); if (b) { close('restPick'); openStart(b.dataset.rest); } };
  }

  /* ------------------------------------------------------------------ mulai */
  function openStart(type) {
    const T = TYPES[type];
    const st = { mins: T.dflt, pos: 'baring', commit: false, alarmAt: 0, alarmOk: false, manualAlarm: false, busy: false };
    const roundMin = x => Math.round(x / 60000) * 60000;
    const endAt = () => st.alarmOk && st.alarmAt ? st.alarmAt : roundMin(now() + st.mins * 60000);
    const render = changed => {
      if (changed === 'mins') { st.alarmOk = false; st.alarmAt = 0; }
      const isMicro = type === 'micro', canClock = !!W();
      const ready = isMicro ? ((st.alarmOk || st.manualAlarm) && st.commit) : true;
      const m = modal('restStart', head(T.ic + ' ' + esc(T.name), 'restStart') +
        '<p class="sheet-sub">' + esc(T.def) + '</p>' +
        (type === 'quran' ? '<div class="rest-step"><b><i>1</i>Posisi</b>' + chips('pos', POS, st.pos) + '</div>' : '') +
        '<div class="rest-step"><b><i>' + (type === 'quran' ? 2 : 1) + '</i>Berapa menit?</b>' + chips('mins', T.chips.map(x => [x, x + ' menit']), st.mins) +
          '<div class="rest-type"><span>atau ketik</span><input type="number" inputmode="numeric" class="lok-in" id="restMinIn" data-k="mins" min="' + T.min + '" max="' + T.max + '" value="' + esc(st.mins) + '"><span>menit (' + T.min + '–' + T.max + ')</span></div>' +
          '<p class="lok-note">' + (isMicro ? 'Bangun' : 'Selesai') + ' jam <b id="restEndT">' + fmt(endAt()) + '</b>.</p></div>' +
        (isMicro
          ? '<div class="rest-step"><b><i>2</i>Pasang alarm dulu</b>' +
              (st.alarmOk ? '<div class="rest-ok">✅ Alarm ' + fmt(st.alarmAt) + ' terpasang di Jam HP.</div>'
                : (canClock ? '<button type="button" class="btn btn-block btn-primary" data-go="clock">⏰ Pasang alarm bangun ' + fmt(endAt()) + ' di Jam HP</button>' : '') +
                  '<label class="rest-chk"><input type="checkbox" data-k="manualAlarm"' + (st.manualAlarm ? ' checked' : '') + '> Aku sudah memasang alarm sendiri di HP</label>') +
              '<p class="lok-note">LIFE OS juga membunyikan alarm cadangan di ' + fmt(endAt()) + ', +2, dan +5 menit sampai kamu lapor bangun.</p></div>' +
            '<div class="rest-step"><b><i>3</i>Komitmen</b><label class="rest-chk"><input type="checkbox" data-k="commit"' + (st.commit ? ' checked' : '') + '> Aku akan benar-benar tidur / memejamkan mata. HP kutaruh, tidak scroll.</label></div>'
          : '<div class="rest-step rest-recinfo"><b><i>' + (type === 'quran' ? 3 : 2) + '</i>Rekaman wajib</b><p class="lok-note">' +
              (W() ? 'Rekaman berjalan di latar: notifikasi ⏺ tampil selama merekam, dan rekaman tetap jalan walau kamu ' + (type === 'quran' ? "membuka aplikasi Al-Qur'an" : 'mematikan layar') + '.'
                : 'Di versi browser, rekaman berhenti kalau pindah aplikasi atau layar mati. ' + (type === 'quran' ? 'Baca dari mushaf, atau pakai versi APK.' : 'Biarkan halaman ini tetap terbuka.')) +
              '</p></div>') +
        '<button type="button" class="btn btn-primary btn-block" data-go="start"' + (ready && !st.busy ? '' : ' disabled') + '>' +
          (isMicro ? '😴 Mulai microsleep' : '⏺ Mulai rekam & ' + (type === 'quran' ? 'rest' : 'yapping')) + '</button>' +
        (isMicro && !ready ? '<p class="lok-note rest-need">Pasang alarm dan centang komitmen dulu.</p>' : ''));
      // Saat mengetik menit: perbarui jam bangun saja (gambar ulang penuh setelah selesai mengetik).
      const mi = $('restMinIn');
      if (mi) {
        mi.addEventListener('input', () => {
          if (st.alarmOk) { st.alarmOk = false; st.alarmAt = 0; st.stale = true; }
          const v = Math.round(+mi.value || 0), el = $('restEndT');
          if (el && v >= T.min && v <= T.max) el.textContent = fmt(roundMin(now() + v * 60000));
          m.querySelectorAll('[data-chips="mins"] [data-v]').forEach(c => c.classList.toggle('on', +c.dataset.v === v));
        });
        // Gambar ulang hanya kalau alarm yang sudah terpasang jadi tidak berlaku (supaya ketukan tombol tidak hilang).
        mi.addEventListener('change', () => { if (st.stale) { st.stale = false; render('mins'); } });
      }
      bind(m, st, render, async g => {
        const v = Math.round(+st.mins || 0);
        if (st.stale) { st.stale = false; render('mins'); return; }
        if (g === 'clock') {
          if (v < T.min || v > T.max) { toast('⚠️ Isi ' + T.min + '–' + T.max + ' menit.'); return; }
          const at = roundMin(now() + v * 60000); // dibulatkan ke menit terdekat (jam alarm tanpa detik)
          st.busy = true; render();
          const ok = await setClock(at);
          st.busy = false;
          if (ok) { st.alarmOk = true; st.alarmAt = at; toast('⏰ Alarm ' + fmt(at) + ' terpasang di Jam HP.'); }
          else toast('⚠️ Alarm tidak bisa dipasang otomatis. Pasang sendiri di aplikasi Jam, lalu centang.');
          render(); return;
        }
        if (g !== 'start') return;
        if (v < T.min || v > T.max) { toast('⚠️ Isi ' + T.min + '–' + T.max + ' menit.'); return; }
        const t = now();
        const cur = { id: uid('rs'), type, day: today(), start: t, mins: v, end: t + v * 60000, pos: type === 'quran' ? st.pos : (type === 'yap' ? 'baring' : ''), peeks: [] };
        if (type === 'micro') {
          if (!(st.alarmOk || st.manualAlarm) || !st.commit) return;
          if (st.alarmOk && st.alarmAt > t + 2 * 60000) { cur.end = st.alarmAt; cur.mins = Math.round((st.alarmAt - t) / 60000); }
          cur.alarm = st.alarmOk ? { clock: true, at: st.alarmAt } : { clock: false, manual: true };
        } else {
          st.busy = true; render();
          try { cur.rec = await recStart(cur); }
          catch (e) { st.busy = false; render(); toast('⚠️ Rekaman tidak bisa dimulai: ' + ((e && e.message) || 'izin mikrofon?')); return; }
        }
        R().cur = cur; save(); planNotif(cur); paintBar(); kick();
        close('restStart');
        toast(type === 'micro' ? '😴 Microsleep sampai ' + fmt(cur.end) + '. Taruh HP-nya.' : '⏺ Merekam. ' + (type === 'quran' ? "Silakan buka aplikasi Al-Qur'an." : 'Silakan yapping.'));
      });
    };
    render();
  }

  /* ------------------------------------------------------------------ selesai */
  function finish() {
    const cur = R().cur; if (!cur) return;
    if (cur.type === 'micro') openWake(); else openDone();
  }
  function endCur(entry) {
    const r = R();
    r.cur = null;
    addLog(entry);
    cancelNotif(); paintBar();
  }
  function backToWork() {
    try { if (window.AH18 && AH18.setTab) AH18.setTab('fokus', { restore: false, quiet: true }); } catch (e) { }
    try { const c = $('cockpitSection'); if (c) c.scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (e) { }
  }

  // 😴 Laporan bangun microsleep
  async function openWake() {
    const cur = R().cur; if (!cur || cur.type !== 'micro') return;
    const st = { honest: '', fresh: [], ev: null };
    const early = now() < cur.end;
    const render = () => {
      const ev = st.ev, mins = Math.max(1, Math.round((Math.min(now(), cur.end) - cur.start) / 60000));
      let evHtml = '<p class="lok-note">Mengecek aktivitas HP…</p>';
      if (ev) {
        const bits = [];
        if (ev.screen) bits.push('layar menyala ' + ev.screen + '×');
        if (ev.unlock) bits.push('kunci layar dibuka ' + ev.unlock + '×');
        if (ev.peeks) bits.push('LIFE OS dibuka ' + ev.peeks + '×');
        evHtml = (ev.ok && !ev.any ? '<div class="rest-ok">📵 Tidak ada aktivitas HP selama microsleep.</div>'
          : ev.any ? '<div class="lok-warnbox">⚠️ Selama microsleep: ' + esc(bits.join(', ')) + (ev.apps.length ? (bits.length ? '; ' : '') + 'aplikasi dibuka: ' + esc(ev.apps.slice(0, 5).map(a => a.label + ' ' + fmt(a.at)).join(', ')) : '') + '.</div>'
          : '<p class="lok-note">Tidak ada catatan LIFE OS dibuka selama microsleep.</p>') +
          (!ev.ok ? '<p class="lok-note">Bukti otomatis lebih lengkap (layar menyala, aplikasi dibuka) butuh izin Akses penggunaan.' + (W() ? ' <button type="button" class="btn btn-xs" data-go="usage">Izinkan</button>' : '') + '</p>' : '');
      }
      const m = modal('restWake', head('😴 Laporan microsleep', 'restWake', true) +
        '<p class="sheet-sub">' + fmt(cur.start) + '–' + fmt(Math.min(now(), cur.end)) + ' · ' + durTxt(mins) + (early ? ' · bangun lebih awal' : '') + '</p>' +
        '<div class="lok-ev"><b>Bukti otomatis</b>' + evHtml + '</div>' +
        (early && cur.alarm && cur.alarm.clock ? '<button type="button" class="btn btn-sm btn-block" data-go="dismiss">🔕 Matikan alarm ' + fmt(cur.alarm.at) + ' di Jam HP</button>' : '') +
        '<div class="rest-step"><b><i>1</i>Benar-benar microsleep?</b>' + chips('honest', [['ya', '😴 Ya, tidur / pejam mata'], ['tidak', '📱 Tidak, malah scroll / rebahan']], st.honest) + '</div>' +
        (st.honest === 'tidak'
          ? '<div class="lok-warnbox">Tercatat jujur: microsleep ini dihitung waktu terbuang. Rebut kembali sekarang.</div><button type="button" class="btn btn-primary btn-block" data-go="wasted">🕳️ Catat & rebut kembali (Wasted)</button>'
          : st.honest === 'ya'
            ? '<div class="rest-step"><b><i>2</i>Langsung segarkan diri</b>' + chips('fresh', FRESH, st.fresh, true) + '<p class="lok-note">Ketiganya wajib sebelum kembali aksi.</p></div>' +
              '<button type="button" class="btn btn-primary btn-block" data-go="done"' + (st.fresh.length === FRESH.length ? '' : ' disabled') + '>✅ Segar, kembali aksi</button>'
            : ''));
      bind(m, st, render, async g => {
        if (g === 'usage') { try { await W().openUsageSettings(); } catch (e) { } return; }
        if (g === 'dismiss') { const ok = await dismissClock(); toast(ok ? '🔕 Membuka Jam HP untuk mematikan alarm.' : '⚠️ Matikan alarmnya di aplikasi Jam.'); return; }
        const t = now(), base = { id: cur.id, type: 'micro', day: cur.day, start: cur.start, plan: cur.end, end: Math.min(t, cur.end), wokeAt: t, mins: cur.mins, alarm: cur.alarm || null, ev: st.ev ? { ok: st.ev.ok, screen: st.ev.screen, unlock: st.ev.unlock, apps: st.ev.apps.slice(0, 10), peeks: st.ev.peeks } : null };
        if (g === 'wasted') {
          endCur(Object.assign(base, { honest: false }));
          close('restWake');
          const mins = Math.max(1, Math.round((Math.min(t, cur.end) - cur.start) / 60000));
          try { if (window.LO_SOS && LO_SOS.wasted) LO_SOS.wasted({ what: ['scroll'], mins: pickMins(mins), note: 'Microsleep ' + fmt(cur.start) + ' ternyata tidak tidur' }); } catch (e) { }
          return;
        }
        if (g === 'done') {
          if (st.fresh.length < FRESH.length) { toast('⚠️ Sikat gigi, cuci muka, dan touch-up dulu.'); return; }
          endCur(Object.assign(base, { honest: true, fresh: st.fresh.slice() }));
          close('restWake');
          toast('✨ Segar. Kembali ke aksi nyata.');
          backToWork();
        }
      });
    };
    render();
    st.ev = await evidence(cur);
    if ($('restWake') && $('restWake').classList.contains('open')) render();
  }
  const pickMins = m => [10, 15, 30, 45, 60, 90, 120, 180].reduce((a, b) => Math.abs(b - m) < Math.abs(a - m) ? b : a);

  // 📖 / 🗣️ Hentikan rekaman lalu setor
  async function openDone() {
    const cur = R().cur; if (!cur || cur.type === 'micro') return;
    const T = TYPES[cur.type];
    const st = { surah: '', note: '', media: (cur.media || []).slice(), err: '', dur: cur.dur || 0, path: cur.path || '', stopping: !(cur.media && cur.media.length), saving: false };
    const render = () => {
      const t = now(), ok = st.media.length && st.dur >= MIN_REC;
      const m = modal('restDone', head(T.ic + ' ' + (cur.type === 'quran' ? "Setor Rest + Qur'an" : 'Simpan Yapping'), 'restDone', true) +
        '<p class="sheet-sub">' + fmt(cur.start) + '–' + fmt(Math.min(t, cur.end)) + (cur.pos ? ' · ' + esc((POS.find(p => p[0] === cur.pos) || ['', ''])[1]) : '') + '</p>' +
        (st.stopping ? '<p class="lok-note">⏹️ Menghentikan rekaman…</p>'
          : '<div class="rest-step"><b><i>1</i>Rekaman</b>' +
            (st.media.length ? (window.AHM ? AHM.strip(st.media) : '') + '<p class="lok-note">Durasi ' + mmss(st.dur) + (st.dur < MIN_REC ? ' · terlalu pendek (minimal 1 menit)' : ' ✓') + '</p>' : '') +
            (st.err ? '<div class="lok-warnbox">⚠️ ' + esc(st.err) + '</div>' : '') +
            (!ok ? '<button type="button" class="btn btn-block" data-go="rerec">⏺ Rekam di sini sekarang</button>' : '') + '</div>' +
            (cur.type === 'quran'
              ? '<div class="rest-step"><b><i>2</i>Yang dibaca</b><input type="text" class="lok-in" data-k="surah" value="' + esc(st.surah) + '" placeholder="Surah & ayat, mis. Al-Mulk 1–15">' +
                '<label class="lok-lbl">Dari terjemahannya, yang kudapat <small>opsional</small></label><textarea class="lok-in ag" rows="2" data-k="note" placeholder="Satu kalimat pesan yang menempel">' + esc(st.note) + '</textarea></div>'
              : '<div class="rest-step"><b><i>2</i>Intinya apa? <small>opsional</small></b><textarea class="lok-in ag" rows="2" data-k="note" placeholder="Bisa ditranskrip nanti di Capture › Yapping">' + esc(st.note) + '</textarea></div>') +
            '<button type="button" class="btn btn-primary btn-block" data-go="save"' + (ok && !st.saving ? '' : ' disabled') + '>' + (cur.type === 'quran' ? '✅ Setor & kembali aksi' : '✅ Simpan ke Capture & kembali aksi') + '</button>' +
            (ok && W() ? '<button type="button" class="btn btn-block" data-go="share">📤 ' + (cur.type === 'quran' ? 'Setor rekaman ke grup' : 'Kirim rekaman') + '</button>' : '')));
      bind(m, st, render, async g => {
        if (g === 'rerec') {
          if (!window.AHM || !AHM.recordAudio) { toast('⚠️ Perekam tidak tersedia.'); return; }
          const d = await AHM.recordAudio({ title: cur.type === 'quran' ? "Rekam bacaan Al-Qur'an" : 'Rekam yapping' });
          if (d) { st.media = [d]; st.dur = d.dur || 0; st.err = d.dur && d.dur < MIN_REC ? 'Rekaman hanya ' + mmss(d.dur) + '. Setoran butuh minimal 1 menit.' : ''; const c2 = R().cur; if (c2) { c2.media = [d]; c2.dur = st.dur; save(); } }
          render(); return;
        }
        if (g === 'share') { shareAudio(cur, st); return; }
        if (g !== 'save') return;
        if (cur.type === 'quran' && !String(st.surah).trim()) { toast('⚠️ Tulis surah & ayat yang dibaca.'); return; }
        if (!(st.media.length && st.dur >= MIN_REC)) return;
        st.saving = true;
        const t = now(), e = { id: cur.id, type: cur.type, day: cur.day, start: cur.start, plan: cur.end, end: Math.min(t, cur.end), mins: cur.mins, pos: cur.pos || '', dur: Math.round(st.dur), note: String(st.note || '').trim() };
        if (cur.type === 'quran') { e.surah = String(st.surah).trim(); e.media = st.media.slice(); }
        else {
          // Yapping masuk Capture › Yapping (rekaman ada di sana; log Rest menyimpan rujukannya).
          const qc = { id: 'qc_' + t, cat: 'yapping', text: e.note || '🗣️ Yapping saat rebahan (belum ditranskrip)', date: today(), time: pad(new Date(t).getHours()) + ':' + pad(new Date(t).getMinutes()), media: st.media.slice() };
          appState.quickCaptures = appState.quickCaptures || []; appState.quickCaptures.unshift(qc); e.qc = qc.id;
          try { renderQuickCaptures(); } catch (x) { }
        }
        endCur(e);
        if (st.path) recDelete(st.path);
        close('restDone');
        toast(cur.type === 'quran' ? '📖 Tersetor. Kembali ke aksi nyata.' : '🗣️ Yapping tersimpan di Capture. Kembali ke aksi nyata.');
        backToWork();
      });
    };
    render();
    if (!st.stopping) { if (st.dur < MIN_REC) st.err = 'Rekaman hanya ' + mmss(st.dur) + '. Setoran butuh minimal 1 menit.'; render(); return; }
    const r = await recStop(cur);
    st.stopping = false;
    if (r.blob && window.AHM && AHM.storeBlob) {
      try {
        const ext = /webm/.test(r.blob.type) ? 'webm' : 'm4a';
        const d = await AHM.storeBlob(r.blob, 'audio', { dur: r.dur, name: 'rest-' + cur.type + '-' + cur.day + '-' + fmt(cur.start).replace('.', '') + '.' + ext });
        st.media = [d]; st.dur = r.dur || 0; st.path = r.path || '';
        if (st.dur < MIN_REC) st.err = 'Rekaman hanya ' + mmss(st.dur) + '. Setoran butuh minimal 1 menit.';
      } catch (e) { st.err = 'Rekaman tidak bisa disimpan (penyimpanan penuh?).'; }
    } else st.err = r.error || 'Rekaman tidak ditemukan.';
    // Rekaman sudah berhenti dan tersimpan: ingat di sesi supaya tidak hilang kalau layar ini ditutup dulu.
    const c2 = R().cur;
    if (c2 && c2.id === cur.id) { c2.media = st.media.slice(); c2.dur = st.dur; c2.path = st.path; c2.rec = Object.assign({}, c2.rec || {}, { stopped: true }); save(); }
    render();
  }
  async function shareAudio(cur, st) {
    const w = W(), d = st.media[0]; if (!w || !d || !window.AHM) return;
    try {
      const rec = await AHM.idbGet(d.id); if (!rec || !rec.blob) { toast('⚠️ Rekaman tidak ditemukan.'); return; }
      const b64 = await new Promise((res, rej) => { const fr = new FileReader(); fr.onload = () => res(String(fr.result).split(',')[1] || ''); fr.onerror = rej; fr.readAsDataURL(rec.blob); });
      const sh = (appState.kontrak && appState.kontrak.share) || {}, PK = { wab: 'com.whatsapp.w4b', wa: 'com.whatsapp', discord: 'com.discord' };
      const txt = cur.type === 'quran' ? "*SETOR REST + QUR'AN* · " + fmt(cur.start) + '\n_' + (st.surah || '-') + '_' + (st.note ? '\n' + st.note : '') : '*YAPPING* · ' + fmt(cur.start) + (st.note ? '\n_' + st.note + '_' : '');
      await w.shareContent({ text: txt, base64: b64, mime: rec.blob.type || 'audio/mp4', name: (d.name || 'rekaman.m4a'), pkg: PK[sh.app || 'wab'] || null, jid: null });
      try { if (window.LO_KUNCI) LO_KUNCI.mark(); } catch (x) { } // terhitung laporan (pasal Hilang = Hangus)
    } catch (e) { toast('⚠️ Gagal membagikan rekaman.'); }
  }

  /* ------------------------------------------------------------------ bilah status di kartu sapaan */
  let barTick = 0, wakeShown = '';
  function paintBar() {
    const cur = R().cur;
    let bar = $('restBar');
    if (!cur) { if (bar) bar.remove(); clearInterval(barTick); barTick = 0; return; }
    const host = $('sosRow') || $('heroTiles'); if (!host) return;
    if (!bar) { host.insertAdjacentHTML('afterend', '<div class="rest-bar" id="restBar" role="status"></div>'); bar = $('restBar'); bar.addEventListener('click', e => { if (e.target.closest('[data-rest-go]')) finish(); }); }
    const T = TYPES[cur.type], t = now(), left = (cur.end - t) / 1000, over = left <= 0;
    bar.className = 'rest-bar rest-' + cur.type + (over ? ' over' : '');
    const info = cur.type === 'micro'
      ? (over ? '⏰ Waktunya bangun (' + fmt(cur.end) + ')' : 'bangun ' + fmt(cur.end) + ' · sisa ' + mmss(left))
      : cur.rec && cur.rec.stopped ? '⏹️ Rekaman tersimpan · belum disetor'
      : '⏺ ' + mmss((t - ((cur.rec && cur.rec.startedAt) || cur.start)) / 1000) + (over ? ' · waktu habis' : ' · sisa ' + mmss(left));
    bar.innerHTML = '<span class="rest-bar-ic">' + T.ic + '</span><span class="rest-bar-tx"><b>' + esc(T.name) + '</b><small>' + info + '</small></span>' +
      '<button type="button" class="btn btn-sm' + (over ? ' btn-primary' : '') + '" data-rest-go="1">' + (cur.type === 'micro' ? (over ? 'Lapor bangun' : 'Bangun sekarang') : 'Selesai & setor') + '</button>';
    if (!barTick) barTick = setInterval(() => { if (!R().cur) { paintBar(); return; } if (!document.hidden) paintBar(); autoWake(); }, 1000);
  }
  // Setelah waktu microsleep habis, laporan bangun langsung muncul saat aplikasi dibuka.
  function autoWake() {
    const cur = R().cur;
    if (!cur || cur.type !== 'micro' || document.hidden || now() < cur.end || wakeShown === cur.id) return;
    if (document.querySelector('.modal-backdrop.open')) return;
    wakeShown = cur.id; openWake();
  }

  /* ------------------------------------------------------------------ pasang */
  function patch() {
    const row = $('sosRow');
    if (row && !row.querySelector('[data-rest-open]')) {
      row.insertAdjacentHTML('beforeend', '<button type="button" class="sos-q rest-q" data-rest-open="1"><span class="sos-qi" aria-hidden="true">🛌</span> Rest</button>');
      row.classList.add('has-rest');
      row.querySelector('[data-rest-open]').addEventListener('click', e => { e.stopPropagation(); openPick(); });
    }
    if (R().cur && !$('restBar')) paintBar();
  }
  document.addEventListener('visibilitychange', () => {
    const cur = R().cur;
    if (!document.hidden && cur && cur.type === 'micro' && now() > cur.start + 60000 && now() < cur.end) { cur.peeks = (cur.peeks || []).concat(now()); save(); }
    if (!document.hidden) { paintBar(); setTimeout(autoWake, 600); }
  });
  function boot() {
    try { R(); patch(); paintBar(); } catch (e) { console.error('[rest]', e); }
    setInterval(() => { try { patch(); } catch (e) { } }, 5000);
  }
  window.LO_REST = { open: openPick, start: openStart, finish, activity, dayCounts, patch, _t: { R, counts, evidence, recStop, endCur, pickMins, paintBar } };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
