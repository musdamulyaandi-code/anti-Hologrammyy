/* LIFE OS — Refleksi: Starting Day (pagi, opsional) dan Jurnal Vomit · Struthless (Kamis, opsional, privat).
   Data di appState.refleksi, jadi ikut backup. Tidak menambah aturan kontrak: dilewati = nol penalti.
   Waktu mengisinya dihitung sebagai aktivitas oleh kontrak.js (lihat activity()).
   Disisipkan oleh prepare-web setelah kontrak.js. */
(function () {
  'use strict';
  const $ = id => document.getElementById(id);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const pad = n => String(n).padStart(2, '0');
  const now = () => (typeof window.__loNow === 'function' ? window.__loNow() : Date.now());
  const ymd = t => t.getFullYear() + '-' + pad(t.getMonth() + 1) + '-' + pad(t.getDate());
  const today = () => ymd(new Date(now()));
  const addDays = (d, n) => { const t = new Date(d + 'T12:00:00'); t.setDate(t.getDate() + n); return ymd(t); };
  const DAYN = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'], MON = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  const longDate = d => { const t = new Date(d + 'T12:00:00'); return DAYN[t.getDay()] + ', ' + t.getDate() + ' ' + MON[t.getMonth()] + ' ' + t.getFullYear(); };
  const shortDate = d => { const t = new Date(d + 'T12:00:00'); return t.getDate() + ' ' + MON[t.getMonth()]; };
  const toast = m => { try { showToast(m); } catch (e) { } };
  const save = () => { try { saveState(); } catch (e) { } };
  const lines = s => String(s || '').split('\n').map(x => x.trim()).filter(Boolean);
  const HOUR = 3600000;
  let seq = 0;
  const uid = p => p + '_' + now().toString(36) + (seq++).toString(36);

  const Q = ['Sebenarnya sekarang saya berada di fase seperti apa?', 'Apa yang sedang saya bangun?', 'Jika hari ini menjadi satu bagian kecil dari perjalanan itu, apa yang hari ini bisa digerakkan?',
    'Sebenarnya apa yang benar-benar saya inginkan sekarang?', 'Sekarang saya sendiri bagaimana (kondisi, keadaan, posisi)?', 'Apa yang membuat saya sulit bergerak?', 'Apa yang saya butuhkan?',
    'Bagaimana saya ingin hariku berjalan (Ideal)?', 'Bagaimana realitanya hari ini berjalan (Reality)?', 'Apa yang masih mungkin saya bawa dari Ideal ke Reality?'];
  // [nama klaster, indeks awal, indeks akhir (eksklusif)] — Q1–3, Q4–7, Q8–10.
  const CL = [['Fase & Arah', 0, 3], ['Kondisi, Hambatan & Kebutuhan', 3, 7], ['Jembatan Ideal vs Reality', 7, 10]];
  const LABELS = ['Important', 'Impactful', 'Urgent', 'Non-Negotiable (NNG)', 'Big Deals', 'Issue', 'Big Frog', 'Pareto'];
  const ACT = { prio: '🎯 Prioritas hari ini', tunda: '⏸️ Tunda', pecah: '🧩 Pecah sub-task' };
  const DIR = { dekat: ['🧭', 'Mendekatkan ke Tujuan'], netral: ['🌀', 'Netral / Hanya Sibuk'], jauh: ['↩️', 'Menjauhkan dari Tujuan'] };
  const VQ = [['q1', 'Apa yang membuatku bersemangat hari ini?', 'Pemberi energi'], ['q2', 'Apa yang menguras energiku?', 'Penguras energi'], ['q3', 'Apa yang kupelajari hari ini?', 'Pembelajaran']];
  const STATUS = { hijau: '🟢 Berjalan', kuning: '🟡 Tersendat', merah: '🔴 Terhenti' };

  function R() {
    const r = appState.refleksi = appState.refleksi || {};
    ['sd', 'vm'].forEach(k => { r[k] = r[k] || {}; });
    r.skip = r.skip || { sd: {}, vm: {} }; r.skip.sd = r.skip.sd || {}; r.skip.vm = r.skip.vm || {};
    r.labels = r.labels || []; r.inbox = r.inbox || [];
    return r;
  }
  const allLabels = () => LABELS.concat(R().labels);
  const newItem = text => ({ id: uid('bd'), text, labels: [], note: '', act: '', subs: '' });
  function sdRec(d, make) {
    const r = R();
    if (!r.sd[d] && make) r.sd[d] = { at: now(), done: false, items: [], q: {}, lev: [{ name: '', move: '' }, { name: '', move: '' }], start: '' };
    const s = r.sd[d];
    // Tindak lanjut dari Jurnal Vomit yang menunggu Starting Day berikutnya.
    if (s && make && !s.done && r.inbox.length) { r.inbox.forEach(t => s.items.push(newItem(t))); r.inbox = []; save(); }
    return s;
  }

  /* ------------------------------------------------------------ kata berulang */
  const STOP = new Set(('yang dan di ke dari ini itu untuk dengan saya aku kamu ada tidak gak nggak ngga enggak tak juga sudah udah belum akan bisa mau ingin lagi masih karena jadi sama atau ' +
    'tapi tetapi kalau kalo jika apa bagaimana gimana seperti kayak dalam pada oleh buat biar agar supaya harus perlu lebih sangat banget terlalu hari sekarang nanti tadi saja aja pun ' +
    'lah kah nya yg dgn utk dll dsb the and to of is dia mereka kita kami para setiap semua banyak sedikit satu dua sedang punya bikin membuat dapat hal sih deh kok yaa oke jg krn tdk ' +
    'sdh blm bgt cuma hanya begitu gitu benar benar-benar sebenarnya apakah bahwa adalah ialah maka saat ketika waktu kemarin besok soal tentang biasa terus sambil sampai setelah sebelum ' +
    'mungkin rasanya rasa merasa jadinya hal-hal sesuatu orang beberapa diri sendiri bagian').split(/\s+/));
  function words(text) {
    const m = String(text || '').toLowerCase().match(/[\p{L}][\p{L}-]{2,}/gu) || [];
    return m.map(w => (w.length > 6 && w.endsWith('nya') ? w.slice(0, -3) : w)).filter(w => !STOP.has(w));
  }
  // entries: [{ day, text }] → kata yang muncul di minDays hari atau lebih, urut dari yang paling sering.
  function keywords(entries, minDays, max) {
    const m = new Map();
    entries.forEach(e => words(e.text).forEach(w => { const x = m.get(w) || { w, days: new Set(), n: 0 }; x.days.add(e.day); x.n++; m.set(w, x); }));
    return [...m.values()].filter(x => x.days.size >= minDays).sort((a, b) => b.days.size - a.days.size || b.n - a.n || a.w.localeCompare(b.w)).slice(0, max || 10)
      .map(x => ({ w: x.w, days: x.days.size, n: x.n }));
  }
  const kwHtml = (list, empty) => list.length ? '<div class="lok-chips rf-kw">' + list.map(x => '<span class="rf-pill">' + esc(x.w) + ' <b>×' + x.days + '</b></span>').join('') + '</div>' : '<p class="muted rf-empty">' + esc(empty) + '</p>';

  /* --------------------------------------------------------------- modal */
  const onClose = {};
  function modal(id, html) {
    let m = $(id);
    if (!m) { m = document.createElement('div'); m.id = id; m.addEventListener('click', e => { if (e.target === m || (e.target.closest && e.target.closest('[data-close]'))) close(id); }); }
    m.className = 'modal-backdrop lok-modal rf-modal';
    m.innerHTML = '<div class="modal-box">' + html + '</div>';
    document.body.appendChild(m); m.classList.add('open');
    return m;
  }
  function close(id) { const f = onClose[id]; if (f) { try { f(); } catch (e) { } } const m = $(id); if (m) m.classList.remove('open'); paint(); }
  const head = (t, id) => '<div class="modal-sticky-top"><div class="card-title">' + t + '</div><button type="button" class="btn btn-xs" data-close="' + id + '" aria-label="Tutup">✕</button></div>';
  const ta = (attr, val, ph, rows) => '<textarea class="lok-in ag" data-multi="1" rows="' + (rows || 2) + '" ' + attr + ' placeholder="' + esc(ph || '') + '">' + esc(val || '') + '</textarea>';

  /* =============================================================== STARTING DAY */
  let fl = '', openIt = '';
  function flushDump(d, all) {
    const el = $('rfDump'); if (!el) return 0;
    const parts = el.value.split('\n'), rest = all ? '' : parts.pop();
    const add = lines(parts.join('\n')), s = sdRec(d);
    add.forEach(t => s.items.push(newItem(t)));
    el.value = rest;
    if (add.length) save();
    return add.length;
  }
  function openSD(d) {
    d = d || today();
    const s = sdRec(d, true); save();
    const m = modal('rfSd', head('🌅 Starting Day', 'rfSd') +
      '<p class="sheet-sub">' + esc(longDate(d)) + ' · opsional, tanpa penalti. Kalau dijalankan, bagian C wajib diisi.</p>' +
      '<div class="lok-h3">A · Braindump</div><p class="lok-note">Tumpahkan keresahan, hal berat, sisa task kemarin, keinginan, ide, atau issue. Setiap baris otomatis jadi satu item di bagian C.</p>' +
      ta('id="rfDump"', '', 'Satu baris satu hal, tekan Enter untuk baris baru…', 3) + '<button type="button" class="btn btn-block" data-go="dump">+ Masukkan ke daftar</button>' +
      '<details class="rf-det"' + (Object.keys(s.q).some(k => s.q[k]) ? ' open' : '') + '><summary class="lok-h3">B · Reflection <small>opsional, 10 pertanyaan</small></summary>' +
      CL.map(c => '<div class="rf-cl">' + esc(c[0]) + '</div>' + Q.slice(c[1], c[2]).map((q, i) => '<label class="lok-lbl">' + (c[1] + i + 1) + '. ' + esc(q) + '</label>' + ta('data-q="' + (c[1] + i + 1) + '"', s.q[c[1] + i + 1])).join('')).join('') + '</details>' +
      '<div class="lok-h3">C · Matter Most</div><div class="rf-sub">1 · Tinjau & olah braindump</div><div id="rfFilt"></div><div id="rfList" class="rf-list"></div>' +
      '<div class="lok-row2"><input type="text" class="lok-in" id="rfNew" placeholder="+ Item yang terlewat"><button type="button" class="btn" data-go="new">Tambah</button></div>' +
      '<div class="rf-sub">2 · ⚡ Top 2 Leverage</div><p class="lok-note">Apa maksimal 2 hal yang jika bergerak hari ini akan membuat hidupku benar-benar bergerak dan/atau jadi lebih mudah dijalani?</p>' +
      s.lev.map((l, i) => '<div class="rf-lev"><input type="text" class="lok-in" data-lev="' + i + '" data-f="name" placeholder="' + (i + 1) + '. Nama hal" value="' + esc(l.name) + '">' + ta('data-lev="' + i + '" data-f="move"', l.move, 'Bentuk konkret & movement-nya hari ini', 1) + '</div>').join('') +
      '<div class="rf-sub">3 · ▶️ START HERE</div><input type="text" class="lok-in" id="rfStart" placeholder="Task pertama yang paling konkret" value="' + esc(s.start) + '">' +
      '<button type="button" class="btn btn-primary btn-block lok-gap-top" data-go="save">' + (s.done ? 'Perbarui To-Do hari ini' : 'Simpan & masukkan ke To-Do') + '</button>' +
      (s.done ? '<button type="button" class="btn btn-block" data-go="share">📤 Kirim ringkasan (opsional)</button>' : ''));
    onClose.rfSd = () => flushDump(d, true);
    paintList(d);
    m.oninput = e => {
      const t = e.target;
      if (t.id === 'rfDump') { if (t.value.indexOf('\n') >= 0 && flushDump(d)) paintList(d); return; }
      if (t.dataset.q) s.q[t.dataset.q] = t.value;
      else if (t.dataset.lev) s.lev[+t.dataset.lev][t.dataset.f] = t.value;
      else if (t.id === 'rfStart') s.start = t.value;
      else if (t.dataset.note) { const it = s.items.find(x => x.id === t.dataset.note); if (it) it.note = t.value; }
      else if (t.dataset.subs) { const it = s.items.find(x => x.id === t.dataset.subs); if (it) it.subs = t.value; }
      else return;
      save();
    };
    m.onclick = e => {
      const b = e.target.closest('button'); if (!b) return;
      const g = b.dataset.go, it = b.dataset.id ? s.items.find(x => x.id === b.dataset.id) : null;
      if (g === 'dump') { if (!flushDump(d, true)) { toast('Tulis dulu isi braindump-nya.'); return; } }
      else if (g === 'new') { const v = $('rfNew').value.trim(); if (!v) return; s.items.push(newItem(v)); $('rfNew').value = ''; }
      else if (g === 'fl') fl = fl === b.dataset.v ? '' : b.dataset.v;
      else if (g === 'lab') { const v = ($('rfLab').value || '').trim(); if (!v || allLabels().indexOf(v) >= 0) return; R().labels.push(v); }
      else if (g === 'open' && it) openIt = openIt === it.id ? '' : it.id;
      else if (g === 'tl' && it) { const i = it.labels.indexOf(b.dataset.v); if (i >= 0) it.labels.splice(i, 1); else it.labels.push(b.dataset.v); }
      else if (g === 'act' && it) it.act = it.act === b.dataset.v ? '' : b.dataset.v;
      else if (g === 'arch' && it) { it.arch = !it.arch; openIt = ''; }
      else if (g === 'save') { flushDump(d, true); return finishSD(d); }
      else if (g === 'share') return shareSD(d);
      else return;
      save(); paintList(d);
    };
  }
  function paintList(d) {
    const s = sdRec(d), labs = allLabels();
    $('rfFilt').innerHTML = '<div class="lok-chips">' + ['', ...labs, '__arsip'].map(v => '<button type="button" class="lok-chip rf-chip' + (fl === v ? ' on' : '') + '" data-go="fl" data-v="' + esc(v) + '">' + (v === '' ? 'Semua' : v === '__arsip' ? '🗄️ Arsip' : esc(v)) + '</button>').join('') + '</div>' +
      '<div class="lok-row2 rf-labadd"><input type="text" class="lok-in" id="rfLab" placeholder="Label kustom"><button type="button" class="btn btn-sm" data-go="lab">+ Label</button></div>';
    const vis = s.items.filter(it => fl === '__arsip' ? it.arch : !it.arch && (!fl || it.labels.indexOf(fl) >= 0));
    $('rfList').innerHTML = vis.length ? vis.map(it => '<div class="rf-it' + (it.arch ? ' arch' : '') + '"><button type="button" class="rf-it-h" data-go="open" data-id="' + it.id + '"><span class="rf-it-t">' + esc(it.text) + '</span>' +
      (it.act ? '<span class="rf-pill act">' + ACT[it.act] + '</span>' : '') + it.labels.map(l => '<span class="rf-pill">' + esc(l) + '</span>').join('') + (it.note ? '<small class="rf-it-n">' + esc(it.note) + '</small>' : '') + '</button>' +
      (openIt === it.id ? '<div class="rf-ed"><div class="lok-chips">' + labs.map(l => '<button type="button" class="lok-chip rf-chip' + (it.labels.indexOf(l) >= 0 ? ' on' : '') + '" data-go="tl" data-id="' + it.id + '" data-v="' + esc(l) + '">' + esc(l) + '</button>').join('') + '</div>' +
        '<input type="text" class="lok-in" data-note="' + it.id + '" placeholder="Catatan / feedback" value="' + esc(it.note) + '">' +
        '<div class="lok-chips">' + Object.keys(ACT).map(a => '<button type="button" class="lok-chip' + (it.act === a ? ' on' : '') + '" data-go="act" data-id="' + it.id + '" data-v="' + a + '">' + ACT[a] + '</button>').join('') + '</div>' +
        (it.act === 'pecah' ? ta('data-subs="' + it.id + '"', it.subs, 'Sub-task, satu per baris', 3) : '') +
        '<button type="button" class="btn btn-sm" data-go="arch" data-id="' + it.id + '">' + (it.arch ? '↩️ Keluarkan dari arsip' : '🗄️ Coret / arsipkan') + '</button></div>' : '') + '</div>').join('')
      : '<p class="muted rf-empty">' + (s.items.length ? 'Tidak ada item di filter ini.' : 'Belum ada item. Isi Braindump di atas, atau tambah item yang terlewat.') + '</p>';
  }
  function upsertTodo(d, src, text, top) {
    const T = appState.todos = appState.todos || [];
    let t = T.find(x => x.src === src && x.date === d);
    if (t) { if (!t.done) t.text = text; }
    else { t = { id: 'td_' + now() + '_' + (seq++), date: d, text, estMin: 20, done: false, src }; T.unshift(t); }
    if (top) { T.splice(T.indexOf(t), 1); T.unshift(t); }
  }
  function finishSD(d) {
    const s = sdRec(d);
    s.start = ($('rfStart').value || '').trim();
    const lev = s.lev.filter(l => l.name.trim());
    if (!lev.length) { toast('⚠️ Isi minimal satu Top Leverage.'); return; }
    if (!s.start) { toast('⚠️ Isi START HERE: satu task pertama.'); return; }
    s.pushed = s.pushed || [];
    const want = new Set();
    const put = (src, text, top) => { want.add(src); upsertTodo(d, src, text, top); };
    s.items.filter(it => !it.arch).forEach(it => {
      if (it.act === 'prio') put('sd:' + it.id, '🎯 ' + it.text + (it.note ? ' — ' + it.note : ''));
      if (it.act === 'pecah') lines(it.subs).forEach((x, i) => put('sd:' + it.id + ':' + i, '🧩 [' + it.text + '] ' + x));
      if (it.act === 'tunda' && s.pushed.indexOf(it.id) < 0) {
        const t = new Date(now());
        appState.quickCaptures = appState.quickCaptures || [];
        appState.quickCaptures.unshift({ id: 'qc_' + now() + '_' + (seq++), cat: 'idea', text: '⏸️ ' + it.text + (it.note ? ' — ' + it.note : ''), date: d, time: pad(t.getHours()) + ':' + pad(t.getMinutes()) });
        s.pushed.push(it.id);
      }
    });
    s.lev.forEach((l, i) => { if (l.name.trim()) put('sd:lev' + i, '⚡ ' + l.name.trim() + (l.move.trim() ? ' — ' + l.move.trim().replace(/\n+/g, ' ') : '')); });
    put('sd:start', '▶️ START HERE: ' + s.start, true);
    // Item yang tidak lagi dipilih (diarsipkan / tindakannya diganti) dan belum selesai dikeluarkan dari To-Do.
    appState.todos = appState.todos.filter(t => !(t.date === d && t.src && t.src.indexOf('sd:') === 0 && !t.done && !want.has(t.src)));
    // START HERE juga jadi Target ABC kalau Kokpit sedang kosong.
    const abc = $('abcTarget');
    if (d === today() && abc && !abc.value.trim() && !appState.activeTimer) { abc.value = s.start; try { abc.dispatchEvent(new Event('input', { bubbles: true })); } catch (e) { } }
    s.done = true; s.doneAt = s.doneAt || now(); s.updAt = now();
    save();
    ['renderTodos', 'renderQuickCaptures'].forEach(n => { try { window[n](); } catch (e) { } });
    toast('✅ Starting Day tersimpan. START HERE paling atas di To-Do.');
    openSD(d);
  }
  function sdText(d) {
    const s = sdRec(d), w = (k, v) => '*' + k + ' :* ' + (lines(v).map(x => '_' + x + '_').join('\n') || '-');
    const prio = s.items.filter(it => !it.arch && (it.act === 'prio' || it.act === 'pecah')).map(it => it.text).join('\n');
    return '*STARTING DAY · ' + longDate(d) + '*\n' + w('START HERE', s.start) + '\n' +
      w('TOP 2 LEVERAGE', s.lev.filter(l => l.name.trim()).map((l, i) => (i + 1) + '. ' + l.name.trim() + (l.move.trim() ? ' — ' + l.move.trim().replace(/\n+/g, ' ') : '')).join('\n')) +
      (prio ? '\n' + w('PRIORITAS', prio) : '');
  }
  function shareSD(d) {
    const t = sdText(d), K = window.LO_KONTRAK;
    if (K && K.share) K.share(t, 'partner', null);
    else try { window.open('https://wa.me/?text=' + encodeURIComponent(t), '_blank'); } catch (e) { }
  }

  /* =============================================================== JURNAL VOMIT · STRUTHLESS */
  function openVM(d) {
    d = d || today();
    const r = R(), opened = now(), v = Object.assign({ dump: '', dir: '', dirNote: '', q1: '', q2: '', q3: '' }, r.vm[d] || {});
    const m = modal('rfVm', head('📓 Jurnal Vomit · Struthless', 'rfVm') +
      '<p class="sheet-sub">' + esc(longDate(d)) + ' · 🔒 privat, tidak ikut laporan mana pun. Supaya kamu bukan cuma sibuk, tapi bergerak ke hal yang penting.</p>' +
      '<div class="lok-h3">1 · Vomit dump <small>opsional</small></div>' + ta('data-k="dump"', v.dump, 'Kuras isi kepala dulu, tanpa disaring…', 5) +
      '<div class="lok-h3">2 · Direction</div><p class="lok-note">Apakah tindakanmu mendekatkan atau menjauhkanmu dari tujuan?</p>' +
      '<div class="lok-chips">' + Object.keys(DIR).map(k => '<button type="button" class="lok-chip' + (v.dir === k ? ' on' : '') + '" data-dir="' + k + '">' + DIR[k][0] + ' ' + DIR[k][1] + '</button>').join('') + '</div>' +
      ta('data-k="dirNote"', v.dirNote, 'Kenapa? Tindakan apa yang mendekatkan atau menjauhkan?', 2) +
      '<div class="lok-h3">3 · Day-to-day</div>' + VQ.map(q => '<label class="lok-lbl">' + esc(q[1]) + ' <small class="muted">(' + esc(q[2]) + ')</small></label>' + ta('data-k="' + q[0] + '"', v[q[0]])).join('') +
      '<button type="button" class="btn btn-primary btn-block lok-gap-top" data-go="save">Simpan jurnal</button>' +
      '<div class="lok-h3">Koreksi arah / tindak lanjut <small>opsional</small></div>' + ta('id="rfFol"', '', 'Satu baris satu tindak lanjut', 2) +
      '<div class="lok-row2"><button type="button" class="btn" data-go="bd">→ Braindump</button><button type="button" class="btn" data-go="todo">→ To-Do hari ini</button></div>');
    const put = () => { const was = r.vm[d]; r.vm[d] = Object.assign(was || { at: opened }, v, { at: (was && was.at) || opened, savedAt: now() }); save(); };
    m.oninput = e => { const k = e.target.dataset.k; if (k) v[k] = e.target.value; };
    m.onclick = e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.dir) { v.dir = v.dir === b.dataset.dir ? '' : b.dataset.dir; m.querySelectorAll('[data-dir]').forEach(x => x.classList.toggle('on', x.dataset.dir === v.dir)); return; }
      const g = b.dataset.go; if (!g) return;
      if (g === 'save') { put(); close('rfVm'); toast('📓 Jurnal tersimpan (privat).'); return; }
      const f = lines($('rfFol').value);
      if (!f.length) { toast('Tulis tindak lanjutnya dulu.'); return; }
      if (g === 'bd') {
        const s = sdRec(today());
        if (s && !s.done) f.forEach(t => s.items.push(newItem(t))); else r.inbox.push(...f);
        $('rfFol').value = ''; save(); toast('🧠 ' + f.length + ' item masuk Braindump' + (s && !s.done ? ' Starting Day hari ini.' : ' Starting Day berikutnya.'));
      } else if (g === 'todo') {
        const td = today(); f.forEach((t, i) => upsertTodo(td, 'vm:' + td + ':' + now() + ':' + i, '🧭 ' + t));
        $('rfFol').value = ''; save(); try { renderTodos(); } catch (x) { } toast('✅ ' + f.length + ' tindak lanjut masuk To-Do.');
      }
    };
  }

  /* =============================================================== REKAP & ANALISIS */
  let rTab = 'sd', rCl = 'all', rFrom = '', rTo = '';
  const inRange = d => d >= rFrom && d <= rTo;
  const ans = (s, n) => String((s.q || {})[n] || '').trim();
  const sdTodos = d => (appState.todos || []).filter(t => t.date === d && t.src && t.src.indexOf('sd:') === 0);
  const tdMark = (d, src) => { const t = (appState.todos || []).find(x => x.src === src && x.date === d); return t ? (t.done ? '✅' : '⏳') : '·'; };
  const closeOf = d => ((appState.days || {})[d] || {}).close || null;
  const weekStart = d => { const t = new Date(d + 'T12:00:00'); return addDays(d, -((t.getDay() + 6) % 7)); };
  const li = (label, text) => text ? '<li><small>' + esc(label) + '</small><br>' + esc(text) + '</li>' : '';

  function rekapSD(r) {
    const ds = Object.keys(r.sd).filter(inRange).sort().reverse(), done = ds.filter(d => r.sd[d].done);
    let startOk = 0, levAll = 0, levOk = 0;
    done.forEach(d => {
      const s = r.sd[d]; if (tdMark(d, 'sd:start') === '✅') startOk++;
      s.lev.forEach((l, i) => { if (l.name.trim()) { levAll++; if (tdMark(d, 'sd:lev' + i) === '✅') levOk++; } });
    });
    let h = '<div class="lok-chips">' + [['all', 'Semua']].concat(CL.map((c, i) => [String(i), c[0]])).map(x => '<button type="button" class="lok-chip rf-chip' + (rCl === x[0] ? ' on' : '') + '" data-cl="' + x[0] + '">' + esc(x[1]) + '</button>').join('') + '</div>';
    if (!ds.length) return h + '<p class="muted">Belum ada Starting Day di rentang ini.</p>';
    h += '<div class="rf-cnt"><div><b>' + done.length + '</b><small>hari Starting Day</small></div><div><b>' + startOk + '/' + done.length + '</b><small>START HERE tuntas</small></div><div><b>' + levOk + '/' + levAll + '</b><small>Leverage tuntas</small></div></div>';
    if (rCl === 'all' || rCl === '1') {
      const e = n => ds.map(d => ({ day: d, text: ans(r.sd[d], n) })).filter(x => x.text);
      h += '<div class="rf-sub">🔁 Pola berulang lintas hari</div>' +
        '<div class="rf-cl">Q6 · Yang membuat sulit bergerak</div>' + kwHtml(keywords(e(6), 2, 10), 'Belum ada kata yang muncul di 2 hari atau lebih.') +
        '<div class="rf-cl">Q7 · Yang saya butuhkan</div>' + kwHtml(keywords(e(7), 2, 10), 'Belum ada kata yang muncul di 2 hari atau lebih.') +
        (rCl === 'all' ? '<div class="rf-cl">Semua jawaban</div>' + kwHtml(keywords(ds.flatMap(d => Object.keys(r.sd[d].q || {}).map(n => ({ day: d, text: ans(r.sd[d], n) }))), 2, 12), 'Belum cukup data.') : '');
    }
    if (rCl === 'all' || rCl === '2') {
      const rows = ds.filter(d => ans(r.sd[d], 8) || ans(r.sd[d], 9) || ans(r.sd[d], 10) || closeOf(d));
      h += '<div class="rf-sub">🌉 Ideal vs Reality vs Tutup Hari</div>' + (rows.length ? rows.map(d => {
        const s = r.sd[d], c = closeOf(d), td = sdTodos(d);
        return '<div class="rf-day" data-day="' + d + '"><div class="rf-row"><b>' + esc(longDate(d)) + '</b><button type="button" class="btn btn-xs" data-sd="' + d + '">Buka</button></div><ul class="lok-ul">' +
          li('Ideal (Q8)', ans(s, 8)) + li('Reality pagi (Q9)', ans(s, 9)) + li('Yang dibawa (Q10)', ans(s, 10)) + '</ul>' +
          '<div class="rf-th">' + (c ? '🌙 Tutup Hari ' + esc(c.at || '') + ': <b>' + esc(STATUS[c.status] || c.status || '-') + '</b>' + (c.bug ? '<br>Mengganggu: ' + esc(c.bug) : '') : '🌙 Hari belum ditutup.') +
          (s.done ? '<br>' + tdMark(d, 'sd:start') + ' START HERE: ' + esc(s.start) + ' · To-Do Starting Day ' + td.filter(t => t.done).length + '/' + td.length : '') + '</div></div>';
      }).join('') : '<p class="muted">Belum ada jawaban Q8–Q10 di rentang ini.</p>');
    }
    if (rCl !== '2') {
      const cls = rCl === 'all' ? [0, 1] : [+rCl];
      const body = ds.map(d => {
        const s = r.sd[d], parts = cls.map(ci => { const c = CL[ci], a = Q.slice(c[1], c[2]).map((q, i) => li((c[1] + i + 1) + '. ' + q, ans(s, c[1] + i + 1))).join(''); return a ? '<div class="rf-cl">' + esc(c[0]) + '</div><ul class="lok-ul">' + a + '</ul>' : ''; }).join('');
        return parts ? '<div class="rf-day"><div class="rf-row"><b>' + esc(longDate(d)) + '</b><button type="button" class="btn btn-xs" data-sd="' + d + '">Buka</button></div>' + (s.start ? '<div class="rf-it-n">▶️ ' + esc(s.start) + '</div>' : '') + parts + '</div>' : '';
      }).join('');
      h += '<div class="rf-sub">🗒️ Jawaban per hari</div>' + (body || '<p class="muted">Belum ada jawaban di klaster ini.</p>');
    }
    return h;
  }
  function rekapVM(r) {
    const ds = Object.keys(r.vm).filter(inRange).sort(), cnt = { dekat: 0, netral: 0, jauh: 0 };
    ds.forEach(d => { if (cnt[r.vm[d].dir] != null) cnt[r.vm[d].dir]++; });
    if (!ds.length) return '<p class="muted">Belum ada Jurnal Vomit di rentang ini.</p>';
    const tot = cnt.dekat + cnt.netral + cnt.jauh, pct = n => tot ? Math.round(n * 100 / tot) + '%' : '-';
    const e = k => ds.map(d => ({ day: d, text: r.vm[d][k] })).filter(x => String(x.text || '').trim());
    const learn = e('q3'), weeks = {};
    learn.forEach(x => { const w = weekStart(x.day); (weeks[w] = weeks[w] || []).push(x); });
    return '<div class="rf-sub">🧭 Direction</div><div class="rf-cnt">' + Object.keys(DIR).map(k => '<div><b>' + cnt[k] + '</b><small>' + DIR[k][0] + ' ' + esc(DIR[k][1]) + ' · ' + pct(cnt[k]) + '</small></div>').join('') + '</div>' +
      '<div class="rf-trend" aria-label="Tren arah">' + ds.slice(-20).map(d => '<span title="' + esc(longDate(d)) + '">' + (DIR[r.vm[d].dir] ? DIR[r.vm[d].dir][0] : '·') + '</span>').join('') + '</div>' +
      '<details class="rf-det"><summary class="lok-lbl">Catatan arah per hari</summary><ul class="lok-ul">' + ds.slice().reverse().map(d => li(shortDate(d) + ' · ' + (DIR[r.vm[d].dir] ? DIR[r.vm[d].dir][1] : 'tanpa status'), r.vm[d].dirNote)).join('') + '</ul></details>' +
      '<div class="rf-sub">⚡ Pola energi</div>' +
      '<div class="rf-cl">Pemberi energi</div>' + kwHtml(keywords(e('q1'), 2, 10), 'Pola muncul setelah kata yang sama tertulis di 2 jurnal atau lebih.') +
      '<div class="rf-cl">Penguras energi</div>' + kwHtml(keywords(e('q2'), 2, 10), 'Pola muncul setelah kata yang sama tertulis di 2 jurnal atau lebih.') +
      VQ.slice(0, 2).map(q => '<details class="rf-det"><summary class="lok-lbl">Semua jawaban ' + esc(q[2].toLowerCase()) + '</summary><ul class="lok-ul">' + e(q[0]).reverse().map(x => li(shortDate(x.day), x.text)).join('') + '</ul></details>').join('') +
      '<div class="rf-sub">📚 Pembelajaran</div>' + (learn.length ? Object.keys(weeks).sort().reverse().map(w => '<div class="rf-cl">Pekan ' + esc(shortDate(w)) + '–' + esc(shortDate(addDays(w, 6))) + '</div><ul class="lok-ul">' + weeks[w].slice().reverse().map(x => li(shortDate(x.day), x.text)).join('') + '</ul>').join('') : '<p class="muted">Belum ada.</p>');
  }
  function openRekap(tab) {
    if (tab) rTab = tab;
    const r = R(); rTo = rTo || today(); rFrom = rFrom || addDays(today(), -29);
    const m = modal('rfRek', head('🗂️ Rekap & Analisis Refleksi', 'rfRek') +
      '<div class="lok-tabs"><button type="button" class="lok-tab' + (rTab === 'sd' ? ' on' : '') + '" data-t="sd">🌅 Starting Day</button><button type="button" class="lok-tab' + (rTab === 'vm' ? ' on' : '') + '" data-t="vm">🧭 Arah & Energi Struthless</button></div>' +
      '<div class="lok-row2"><input class="lok-in" type="date" id="rfFrom" value="' + rFrom + '" aria-label="Dari tanggal"><input class="lok-in" type="date" id="rfTo" value="' + rTo + '" aria-label="Sampai tanggal"></div>' +
      '<div id="rfRekBody">' + (rTab === 'sd' ? rekapSD(r) : rekapVM(r)) + '</div>');
    m.onclick = e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.t) openRekap(b.dataset.t);
      else if (b.dataset.cl) { rCl = b.dataset.cl; openRekap(); }
      else if (b.dataset.sd) openSD(b.dataset.sd);
    };
    m.onchange = e => { if (e.target.id === 'rfFrom') rFrom = e.target.value || addDays(today(), -29); else if (e.target.id === 'rfTo') rTo = e.target.value || today(); else return; openRekap(); };
  }

  /* =============================================================== beranda, Jejak, Tutup Hari */
  function bannerHtml() {
    const d = today(), r = R(), t = new Date(now()), s = r.sd[d], v = r.vm[d], out = [];
    if (s && s.done) out.push('<div class="rf-row"><span>🌅 Starting Day ✓ · <b>' + esc(s.start) + '</b></span><button type="button" class="btn btn-xs" data-rf="sd">Lihat</button></div>');
    else if (t.getHours() < 8 && !r.skip.sd[d]) out.push('<div class="rf-row"><span>🌅 <b>Starting Day</b> · opsional sebelum 08.00' + (s ? ' (draf)' : '') + '</span><span class="rf-btns"><button type="button" class="btn btn-xs" data-rf="skip-sd">Lewati</button><button type="button" class="btn btn-xs btn-primary" data-rf="sd">' + (s ? 'Lanjutkan' : 'Mulai') + '</button></span></div>');
    if (t.getDay() === 4) {
      if (v) out.push('<div class="rf-row"><span>📓 Jurnal Kamis ✓ <small class="muted">privat</small></span><button type="button" class="btn btn-xs" data-rf="vm">Lihat</button></div>');
      else if (!r.skip.vm[d]) out.push('<div class="rf-row"><span>📓 <b>Jurnal Vomit</b> · Kamis, opsional & privat</span><span class="rf-btns"><button type="button" class="btn btn-xs" data-rf="skip-vm">Lewati</button><button type="button" class="btn btn-xs btn-primary" data-rf="vm">Mulai Jurnal</button></span></div>');
    }
    return out.join('');
  }
  function place(id, cls, tg, html, after) {
    let el = $(id);
    if (!html) { if (el) el.remove(); return; }
    if (!el) {
      const ref = after(); if (!ref) return;
      el = document.createElement('section'); el.id = id; el.className = cls; el.setAttribute('data-tg', tg);
      ref.insertAdjacentElement('afterend', el); el.addEventListener('click', onClick);
    }
    if (el._h !== html) { el.innerHTML = html; el._h = html; }
  }
  function paint() {
    try {
      place('rfBanner', 'card rf-banner', 'fokus', bannerHtml(), () => $('heroSection'));
      place('rfCard', 'card rf-card', 'jejak', '<div class="card-title">🪞 Refleksi & Jurnal</div><p class="lok-note">Opsional, tanpa penalti. Jurnal Vomit privat, tidak ikut laporan.</p><div class="rf-btn3"><button type="button" class="btn btn-sm" data-rf="sd">🌅 Starting Day</button><button type="button" class="btn btn-sm" data-rf="vm">📓 Jurnal Vomit</button><button type="button" class="btn btn-sm" data-rf="rekap">🗂️ Rekap</button></div>', () => $('auditLaporSection') || $('monthOverviewSection'));
    } catch (e) { }
  }
  function onClick(e) {
    const b = e.target.closest('[data-rf]'); if (!b) return;
    const a = b.dataset.rf, d = today();
    if (a === 'sd') openSD(); else if (a === 'vm') openVM(); else if (a === 'rekap') openRekap();
    else if (a === 'skip-sd' || a === 'skip-vm') { R().skip[a.slice(5)][d] = 1; save(); paint(); toast('Dilewati. Tidak ada penalti.'); }
  }
  // Ringkasan Starting Day di lembar Tutup Hari.
  function thInfo() {
    const m = $('thModal'); if (!m || !m.classList.contains('open')) return;
    const d = today(), s = R().sd[d];
    let el = $('rfTh');
    if (!s || !s.done) { if (el) el.remove(); return; }
    const td = sdTodos(d);
    const html = '<div class="rf-cl">🌅 Starting Day pagi ini</div><div>' + tdMark(d, 'sd:start') + ' START HERE: ' + esc(s.start) + '</div>' +
      s.lev.map((l, i) => l.name.trim() ? '<div>' + tdMark(d, 'sd:lev' + i) + ' ⚡ ' + esc(l.name) + '</div>' : '').join('') +
      '<div class="muted">To-Do dari Starting Day: ' + td.filter(t => t.done).length + '/' + td.length + ' selesai</div>' +
      (ans(s, 8) ? '<div><small class="muted">Ideal pagi tadi:</small> ' + esc(ans(s, 8)) + '</div>' : '') +
      (ans(s, 10) ? '<div><small class="muted">Yang mau dibawa ke Reality:</small> ' + esc(ans(s, 10)) + '</div>' : '');
    if (!el) { el = document.createElement('div'); el.id = 'rfTh'; el.className = 'rf-th'; const ref = $('thSum'); if (!ref) return; ref.insertAdjacentElement('afterend', el); }
    el.innerHTML = html;
  }
  // Rentang yang dipakai kontrak.js sebagai bukti aktivitas (maksimal 60 menit sebelum simpan).
  function activity(day) {
    const r = R(), out = [], s = r.sd[day], v = r.vm[day];
    if (s && s.done && s.doneAt) { out.push([Math.max(s.at || s.doneAt, s.doneAt - HOUR), s.doneAt]); if (s.updAt && s.updAt !== s.doneAt) out.push([s.updAt, s.updAt]); }
    if (v && v.savedAt) out.push([Math.max(v.at || v.savedAt, v.savedAt - HOUR), v.savedAt]);
    return out;
  }
  function start() {
    R(); paint();
    const m = $('thModal'); if (m) new MutationObserver(thInfo).observe(m, { attributes: true, attributeFilter: ['class'] });
    setInterval(paint, 30000);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) paint(); });
  }
  window.LO_REFLEKSI = { openSD, openVM, openRekap, paint, sdText, R, activity, _t: { keywords, words, finishSD, flushDump, bannerHtml, rekapSD, rekapVM } };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => setTimeout(start, 300)); else setTimeout(start, 300);
})();
