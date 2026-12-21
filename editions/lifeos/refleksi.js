/* LIFE OS — Refleksi: Starting Day (pagi, opsional) dan Jurnal VOMIT → CLARITY (mingguan, opsional, privat).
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
  const LABELS = ['Important', 'Impactful', 'Urgent', 'Non-Negotiable (NNG)', 'Big Deals', 'Issue', 'Big Frog', 'Pareto', 'Quick Win'];
  // Tindak lanjut tiap item braindump. Yang masuk To-Do hari ini: prio, pecah, delegasi, pantau.
  const ACT = { prio: '🎯 Prioritas hari ini', pecah: '🧩 Pecah sub-task', delegasi: '🤝 Delegasikan', pantau: '⏳ Tunggu respons', besok: '➡️ Bawa ke besok', tunda: '⏸️ Tunda (simpan di Tangkap)' };
  const ACT_HINT = { delegasi: 'Ke siapa? Tulis di catatan. Masuk To-Do sebagai tugas menghubungi orangnya.', pantau: 'Masuk To-Do untuk dicek ulang hari ini.', besok: 'Muncul lagi di Braindump Starting Day besok.', tunda: 'Disimpan sebagai ide di Tangkap.' };
  const DIR = { dekat: ['🧭', 'Mendekatkan ke Tujuan'], netral: ['🌀', 'Netral / Hanya Sibuk'], jauh: ['↩️', 'Menjauhkan dari Tujuan'] };
  const VQ = [['q1', 'Apa yang membuatku bersemangat?', 'Pemberi energi'], ['q2', 'Apa yang menguras energiku?', 'Penguras energi'], ['q3', 'Apa yang kupelajari?', 'Pembelajaran']];
  const AREAS = ['Pekerjaan', 'Organisasi', 'Keluarga', 'Keuangan', 'Kesehatan', 'Pribadi', 'Ibadah'];
  // Reality Filter ide: [kunci, label, positif?]
  const RF = [['wenang', 'Kewenanganku', 1], ['info', 'Info jelas', 1], ['murah', 'Murah & realistis', 1], ['buka', 'Buka hambatan', 1], ['izin', 'Perlu persetujuan', 0]];
  const VSEC = [['v', 'V', 'Vent'], ['o', 'O', 'Obligations'], ['m', 'M', 'Mindset'], ['i', 'I', 'Ideation'], ['t', 'T', 'Trajectory']];
  const DAYS_ID = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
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
    // Antrean untuk Starting Day berikutnya (dari Jurnal VOMIT atau item "Bawa ke besok").
    if (s && make && !s.done && r.inbox.length) {
      const take = r.inbox.filter(x => typeof x === 'string' || !x.from || x.from < d);
      if (take.length) {
        take.forEach(x => { const it = newItem(typeof x === 'string' ? x : x.text); if (x.from) it.carry = x.from; s.items.push(it); });
        r.inbox = r.inbox.filter(x => take.indexOf(x) < 0); save();
      }
    }
    return s;
  }
  // Sisa To-Do 7 hari terakhir yang belum selesai (termasuk yang sudah dipindah Buka Hari ke hari ini).
  function leftovers(d) {
    const s = sdRec(d), have = new Set((s ? s.items : []).map(it => it.td).filter(Boolean)), from = addDays(d, -7);
    return (appState.todos || []).filter(t => t && !t.done && t.st !== 'batal' && !have.has(t.id) && !(t.src && /^(sd|vm)/.test(t.src)) &&
      ((t.date < d && t.date >= from) || (t.date === d && t.from && t.from < d)));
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
      '<div id="rfLeft"></div>' +
      '<details class="rf-det"' + (Object.keys(s.q).some(k => s.q[k]) ? ' open' : '') + '><summary class="lok-h3">B · Reflection <small>opsional, 10 pertanyaan</small></summary>' +
      CL.map(c => '<div class="rf-cl">' + esc(c[0]) + '</div>' + Q.slice(c[1], c[2]).map((q, i) => '<label class="lok-lbl">' + (c[1] + i + 1) + '. ' + esc(q) + '</label>' + ta('data-q="' + (c[1] + i + 1) + '"', s.q[c[1] + i + 1])).join('')).join('') + '</details>' +
      '<div class="lok-h3">C · Matter Most <small>wajib</small></div><div class="rf-sub">1 · Tinjau & olah braindump</div>' +
      '<p class="rf-ask">Dari semua list ini, apa saja yang paling layak dapat perhatianku hari ini?</p>' +
      '<p class="lok-note">Ketuk item untuk memberi label, catatan/feedback, dan tindak lanjut. Coret yang tidak relevan. Tambahkan yang terlewat di bawah.</p>' +
      '<div id="rfFilt"></div><div id="rfList" class="rf-list"></div>' +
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
      else if (g === 'pull') {
        const L = leftovers(d); if (!L.length) return;
        L.forEach(t => { const x = newItem(t.text); x.td = t.id; x.carry = t.from || t.date; s.items.push(x); });
        toast('↩️ ' + L.length + ' sisa task masuk daftar.');
      }
      else if (g === 'save') { flushDump(d, true); return finishSD(d); }
      else if (g === 'share') return shareSD(d);
      else return;
      save(); paintList(d);
    };
  }
  function paintList(d) {
    const s = sdRec(d), labs = allLabels(), L = leftovers(d), lb = $('rfLeft');
    if (lb) lb.innerHTML = L.length ? '<button type="button" class="btn btn-block rf-pull" data-go="pull">↩️ Tarik ' + L.length + ' sisa task yang belum selesai</button>' +
      '<p class="lok-note">' + L.slice(0, 3).map(t => esc(t.text)).join(' · ') + (L.length > 3 ? ' · …' : '') + '</p>' : '';
    $('rfFilt').innerHTML = '<div class="lok-chips">' + ['', ...labs, '__arsip'].map(v => '<button type="button" class="lok-chip rf-chip' + (fl === v ? ' on' : '') + '" data-go="fl" data-v="' + esc(v) + '">' + (v === '' ? 'Semua' : v === '__arsip' ? '🗄️ Arsip' : esc(v)) + '</button>').join('') + '</div>' +
      '<div class="lok-row2 rf-labadd"><input type="text" class="lok-in" id="rfLab" placeholder="Label kustom"><button type="button" class="btn btn-sm" data-go="lab">+ Label</button></div>';
    const vis = s.items.filter(it => fl === '__arsip' ? it.arch : !it.arch && (!fl || it.labels.indexOf(fl) >= 0));
    $('rfList').innerHTML = vis.length ? vis.map(it => '<div class="rf-it' + (it.arch ? ' arch' : '') + '"><button type="button" class="rf-it-h" data-go="open" data-id="' + it.id + '"><span class="rf-it-t">' + esc(it.text) + '</span>' +
      (it.carry ? '<span class="rf-pill">↩️ ' + esc(shortDate(it.carry)) + '</span>' : '') +
      (it.act ? '<span class="rf-pill act">' + ACT[it.act] + '</span>' : '') + it.labels.map(l => '<span class="rf-pill">' + esc(l) + '</span>').join('') + (it.note ? '<small class="rf-it-n">' + esc(it.note) + '</small>' : '') + '</button>' +
      (openIt === it.id ? '<div class="rf-ed"><div class="lok-chips">' + labs.map(l => '<button type="button" class="lok-chip rf-chip' + (it.labels.indexOf(l) >= 0 ? ' on' : '') + '" data-go="tl" data-id="' + it.id + '" data-v="' + esc(l) + '">' + esc(l) + '</button>').join('') + '</div>' +
        '<input type="text" class="lok-in" data-note="' + it.id + '" placeholder="Catatan / feedback" value="' + esc(it.note) + '">' +
        '<div class="lok-chips">' + Object.keys(ACT).map(a => '<button type="button" class="lok-chip' + (it.act === a ? ' on' : '') + '" data-go="act" data-id="' + it.id + '" data-v="' + a + '">' + ACT[a] + '</button>').join('') + '</div>' +
        (it.act === 'pecah' ? ta('data-subs="' + it.id + '"', it.subs, 'Sub-task / alur langkah, satu per baris', 3) : '') +
        (ACT_HINT[it.act] ? '<p class="lok-note">' + esc(ACT_HINT[it.act]) + '</p>' : '') +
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
    const r = R(), tmr = addDays(d, 1), withNote = it => it.text + (it.note ? ' — ' + it.note : '');
    // Item yang ditarik dari To-Do lama: dicoret = dibatalkan, prioritas = dipindah ke hari ini, bawa ke besok = dipindah ke besok.
    s.items.forEach(it => {
      const T0 = it.td ? (appState.todos || []).find(x => x.id === it.td) : null;
      if (!T0 || T0.done) return;
      if (it.arch && T0.st !== 'batal') { T0.st = 'batal'; it.tdBatal = true; }
      else if (!it.arch && it.tdBatal) { delete T0.st; it.tdBatal = false; }
      const mv = !it.arch && it.act === 'prio' ? d : !it.arch && it.act === 'besok' ? tmr : '';
      if (mv && T0.date !== mv) { T0.from = T0.from || T0.date; T0.date = mv; }
    });
    const moved = it => { const T0 = it.td && (appState.todos || []).find(x => x.id === it.td); return !!(T0 && !T0.done); };
    // "Bawa ke besok" untuk item biasa: antre di Braindump Starting Day besok. Diganti tindakannya = antrean dibatalkan.
    r.inbox = r.inbox.filter(x => !(x && x.sd === d && !s.items.some(it => it.id === x.id && !it.arch && it.act === 'besok')));
    s.items.filter(it => !it.arch).forEach(it => {
      if (it.act === 'prio' && !moved(it)) put('sd:' + it.id, '🎯 ' + withNote(it));
      if (it.act === 'pecah') lines(it.subs).forEach((x, i) => put('sd:' + it.id + ':' + i, '🧩 [' + it.text + '] ' + x));
      if (it.act === 'delegasi') put('sd:' + it.id, '🤝 Delegasikan: ' + withNote(it));
      if (it.act === 'pantau') put('sd:' + it.id, '⏳ Pantau respons: ' + withNote(it));
      if (it.act === 'besok' && !moved(it) && !r.inbox.some(x => x && x.id === it.id)) r.inbox.push({ id: it.id, sd: d, from: d, text: withNote(it) });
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

  /* =============================================================== JURNAL VOMIT → CLARITY (mingguan) */
  // Satu jurnal per pekan (Senin–Minggu). Pengingat muncul mulai hari pilihan (bawaan Kamis) sampai akhir pekan.
  const weekStart = d => { const t = new Date(d + 'T12:00:00'); return addDays(d, -((t.getDay() + 6) % 7)); };
  const vmDay = () => { const v = R().vmDay; return v == null ? 4 : +v; };
  const ordOf = d => (new Date(d + 'T12:00:00').getDay() + 6) % 7;
  const vmOf = ws => { const r = R(); return Object.keys(r.vm).filter(x => r.vm[x] && weekStart(x) === ws).sort().map(x => [x, r.vm[x]]); };
  const vmSaved = ws => vmOf(ws).find(e => !e[1].draft) || null;
  const vmDraft = ws => vmOf(ws).find(e => e[1].draft) || null;
  const vmSkipped = ws => { const sk = R().skip.vm; return Object.keys(sk).some(x => sk[x] && weekStart(x) === ws); };
  const VDEF = () => ({ mode: 'full', prob: '', dump: '', oItems: [], bm: '', ki: '', mThought: '', mFact: '', mAssume: '', mOther: '', mReframe: '', mBecause: '', mInvert: '', mFriend: '', mBelief: '', mFix: '',
    iQ: '', ideas: [], iPick: '', tGoal: '', dir: '', dirNote: '', tNear: '', tFar: '', q1: '', q2: '', q3: '', tKeep: '', tFix: '', tStop: '', tEval: '' });
  const VH = {
    v: ['Apa yang sedang menggangguku?', 'Apa yang membuatku kesal, takut, sedih, atau frustrasi?', 'Apa yang terus kupikirkan berulang-ulang?', 'Apa yang sebenarnya ingin kukatakan tapi belum bisa kukeluarkan?', 'Apa yang membuatku merasa hidupku sedang berantakan?'],
    o: ['Harus dikerjakan', 'Pernah dijanjikan', 'Belum selesai', 'Harus dipantau', 'Menunggu keputusan atau respons', 'Ingin dilakukan tapi terus tertunda']
  };
  const filled = x => Array.isArray(x) ? x.length > 0 : !!String(x || '').trim();
  const SECK = { v: ['dump'], o: ['oItems', 'bm', 'ki'], m: ['mThought', 'mFact', 'mAssume', 'mOther', 'mReframe', 'mBecause', 'mInvert', 'mFriend', 'mBelief', 'mFix'], i: ['iQ', 'ideas'], t: ['tGoal', 'dir', 'dirNote', 'tNear', 'tFar', 'q1', 'q2', 'q3', 'tKeep', 'tFix', 'tStop', 'tEval'] };
  const secDone = (v, k) => SECK[k].some(f => filled(v[f]));
  const vmHas = v => !!v && (filled(v.prob) || Object.keys(SECK).some(k => secDone(v, k)));
  const rfScore = it => RF.filter(c => c[2] && it.f && it.f.indexOf(c[0]) >= 0).length;
  const anyTodo = src => (appState.todos || []).find(x => x.src === src);
  const doneMark = src => { const t = anyTodo(src); return t ? (t.done ? '✅' : '⏳') : ''; };

  let vmTick = 0;
  function vmKey(d) {
    if (d) return d;
    const t = today(), e = vmSaved(weekStart(t)) || vmDraft(weekStart(t));
    return e ? e[0] : t;
  }
  function openVM(d) {
    d = vmKey(d);
    const r = R(), was = r.vm[d], v = Object.assign(VDEF(), was ? JSON.parse(JSON.stringify(was)) : {});
    if (!was) { v.at = now(); v.draft = true; }
    const ps = v.mode === 'ps', P = (full, prob) => ps ? prob : full;
    let storeT = 0;
    const store = force => { clearTimeout(storeT); if (!force && !vmHas(v) && !r.vm[d]) return; r.vm[d] = JSON.parse(JSON.stringify(v)); save(); };
    const soon = () => { clearTimeout(storeT); storeT = setTimeout(() => store(), 500); };
    const fld = (k, label, ph, rows) => '<label class="lok-lbl">' + label + '</label>' + ta('data-k="' + k + '"', v[k], ph, rows);
    const hints = list => '<details class="rf-det rf-hint"><summary class="lok-lbl">Pertanyaan pemandu</summary><ul class="lok-ul">' + list.map(q => '<li>' + esc(q) + '</li>').join('') + '</ul></details>';
    const sec = (k, title, sub, body) => '<details class="rf-sec" id="rfVs-' + k + '" open><summary><span class="rf-sl">' + k.toUpperCase() + '</span>' + title + '</summary>' + (sub ? '<p class="lok-note">' + sub + '</p>' : '') + body + '</details>';
    const anyTech = ['mReframe', 'mBecause', 'mInvert', 'mFriend'].some(k => filled(v[k]));
    const m = modal('rfVm', head('📓 Jurnal VOMIT → CLARITY', 'rfVm') +
      '<p class="sheet-sub">' + esc(longDate(d)) + ' · sekali seminggu, opsional & 🔒 privat. Dari pikiran yang menumpuk menjadi pemahaman, keputusan, dan tindakan.</p>' +
      '<div class="lok-chips">' + [['full', '🗓️ Full Brain Dump'], ['ps', '🎯 Problem-Solving']].map(x => '<button type="button" class="lok-chip' + (v.mode === x[0] ? ' on' : '') + '" data-mode="' + x[0] + '">' + x[1] + '</button>').join('') + '</div>' +
      '<p class="lok-note">' + P('Full: kelima bagian, untuk evaluasi pekanan atau saat pikiran penuh. Versi harian sudah ada di Starting Day.', 'Problem-Solving: bedah satu masalah spesifik sampai ada keputusan dan tindakan berikutnya.') + '</p>' +
      (ps ? fld('prob', '🎯 Masalah yang mau dibedah', 'Rumuskan masalahnya dalam satu-dua kalimat', 2) : '') +
      '<div class="rf-nav" id="rfVmNav"></div>' +
      sec('v', 'Vent · keluarkan isi kepala', P('Mental unloading. Mulai dari yang paling mengganggu. Jangan buru-buru dirapikan.', 'Apa yang membuatku terganggu soal masalah ini?'),
        hints(VH.v) + ta('data-k="dump"', v.dump, 'Tulis apa saja, tanpa disaring…', 5) + '<p class="lok-note">Hasilnya: pemahaman awal soal beban pikiran dan perasaan. Belum jadi daftar tugas.</p>') +
      sec('o', 'Obligations · keluarkan & atur tanggung jawab', P('', 'Tanggung jawab apa yang berkaitan dengan masalah ini?'),
        '<div class="rf-cl">A · Obligation dump</div>' + hints(VH.o) + ta('id="rfODump"', '', 'Satu baris satu kewajiban, Enter untuk berikutnya…', 3) +
        '<button type="button" class="btn btn-block" data-go="odump">+ Masukkan ke daftar</button>' +
        '<div class="rf-cl">B · Kelompokkan & C · Prioritaskan</div><p class="rf-ask">Dari semua ini, jika satu hal diselesaikan, hal apa yang membuat hal-hal lain jadi lebih mudah?</p>' +
        '<p class="lok-note">Pilih area tiap kewajiban, lalu tandai ⭐ satu pengungkit.</p><div id="rfOList"></div>' +
        '<div class="rf-cl">D · Bare minimum vs Killing it</div>' +
        fld('bm', '🛟 Bare minimum · realistis untuk hari berat, tidak boleh dianggap gagal', 'Hasil minimum yang menjaga tanggung jawab utama') +
        fld('ki', '🔥 Killing it · kalau kapasitas lebih, tidak wajib tiap hari', 'Hasil tambahan yang mengembangkan') +
        '<div class="lok-row2"><button type="button" class="btn" data-go="o2bd">📥 Kewajiban → Braindump</button><button type="button" class="btn" data-go="o2todo">⭐ Pengungkit → To-Do</button></div>') +
      sec('m', 'Mindset · periksa cara berpikir', P('Pola pikir mana yang membantu, mana yang menghambat?', 'Asumsi atau pola pikir apa yang memengaruhi masalah ini?'),
        fld('mThought', 'Pikiran awal', 'mis. "Aku tidak mampu menjalankan tanggung jawab ini."') +
        fld('mFact', 'Fakta · yang benar-benar terjadi (termasuk fakta lain yang sering terlupa)', 'mis. Ada pekerjaan belum selesai. Tapi aku sudah belajar prosedurnya dan sudah koordinasi.') +
        fld('mAssume', 'Asumsi · kesimpulan yang belum tentu benar', 'mis. Karena belum semua selesai, berarti aku tidak mampu.') +
        fld('mOther', 'Perspektif lain', 'mis. Aku sedang dalam proses belajar yang memang butuh waktu.') +
        '<details class="rf-det"' + (anyTech ? ' open' : '') + '><summary class="lok-lbl">Teknik tambahan <small>pilih yang perlu</small></summary>' +
        fld('mReframe', 'Reframing · bagaimana cara lain melihat situasi ini?') +
        fld('mBecause', 'Because statement · bukti apa yang mendukung hal baik yang ingin kupercayai tentang diriku?') +
        fld('mInvert', 'Inversion · kalau aku ingin terus gagal, apa yang akan kulakukan?', 'mis. Menunda komunikasi, mengumpulkan info tanpa memutuskan, merencanakan ulang tanpa bertindak…') +
        fld('mFriend', 'Perspective · kalau sahabatku mengalami ini, apa nasihatku?') + '</details>' +
        '<div class="rf-cl">Hasil</div>' + fld('mBelief', '💡 Keyakinan yang lebih realistis') + fld('mFix', '🔧 Perilaku yang perlu diperbaiki') +
        '<p class="lok-note">Reframing bukan memaksa diri melihat semuanya positif. Tujuannya melihat situasi secara lebih akurat.</p>') +
      sec('i', 'Ideation · temukan kemungkinan', P('Hasilkan banyak alternatif dulu, saring belakangan.', 'Apa saja alternatif solusinya?'),
        fld('iQ', 'Pertanyaan', ps ? 'Pertanyaan solusi untuk masalah di atas' : 'mis. "Bagaimana aku bisa mempercepat …?"', 2) +
        '<div class="rf-row rf-ihead"><span>Ide <b id="rfICnt"></b></span><button type="button" class="btn btn-xs" data-go="itimer" id="rfITm">⏱️ 30 jawaban · 5 menit</button></div>' +
        '<p class="lok-note">Tulis tanpa mengedit. Coba juga: "Bagaimana [tokoh atau pihak tertentu] akan menyelesaikan ini?"</p>' +
        ta('id="rfIDump"', '', 'Satu baris satu ide, Enter untuk berikutnya…', 3) + '<button type="button" class="btn btn-block" data-go="idump">+ Masukkan ide</button>' +
        '<div class="rf-cl">Reality Filter</div><p class="lok-note">Tandai yang berlaku untuk tiap ide, lalu pilih ⭐ satu yang akan diuji.</p><div id="rfIList"></div>') +
      sec('t', 'Trajectory · tentukan arah', P('Supaya bukan cuma sibuk, tapi bergerak ke hal yang penting.', 'Solusi mana yang akan diuji, dan bagaimana mengevaluasinya?'),
        fld('tGoal', '🎯 Tujuan yang sedang kukejar', 'mis. Kerja tenang, keuangan rapi, keluarga terurus', 2) +
        '<div class="rf-cl">Direction</div><p class="lok-note">Apakah tindakanku mendekatkan atau menjauhkan dari tujuan?</p>' +
        '<div class="lok-chips">' + Object.keys(DIR).map(k => '<button type="button" class="lok-chip' + (v.dir === k ? ' on' : '') + '" data-dir="' + k + '">' + DIR[k][0] + ' ' + DIR[k][1] + '</button>').join('') + '</div>' +
        fld('tNear', 'Yang mendekatkan') + fld('tFar', 'Yang menjauhkan') + (filled(v.dirNote) ? fld('dirNote', 'Catatan arah') : '') +
        '<div class="rf-cl">Day-to-day</div>' + VQ.map(q => fld(q[0], esc(q[1]) + ' <small class="muted">(' + esc(q[2]) + ')</small>')).join('') +
        (ps ? fld('tEval', '📏 Cara mengevaluasi hasil uji', 'Kapan dicek, dan tanda berhasilnya apa?') : '') +
        '<div class="rf-cl">Keputusan</div>' + fld('tKeep', '✅ Dipertahankan') + fld('tFix', '🔧 Diperbaiki') + fld('tStop', '⛔ Dihentikan')) +
      '<button type="button" class="btn btn-primary btn-block lok-gap-top" data-go="save">Simpan jurnal</button>' +
      '<div class="lok-h3">Koreksi arah / tindak lanjut <small>opsional</small></div>' + ta('id="rfFol"', '', 'Satu baris satu tindak lanjut', 2) +
      '<div class="lok-row2"><button type="button" class="btn" data-go="bd">→ Braindump</button><button type="button" class="btn" data-go="todo">→ To-Do hari ini</button></div>' +
      '<label class="lok-lbl">Ingatkan setiap hari</label><select class="lok-in" id="rfVmDay">' + [1, 2, 3, 4, 5, 6, 0].map(i => '<option value="' + i + '"' + (vmDay() === i ? ' selected' : '') + '>' + DAYS_ID[i] + '</option>').join('') + '</select>' +
      '<p class="lok-note">Pengingat muncul mulai hari itu sampai Minggu, selama jurnal pekan ini belum diisi.</p>');

    const nav = () => { const el = $('rfVmNav'); if (el) el.innerHTML = VSEC.map(s => '<button type="button" class="rf-navb' + (secDone(v, s[0]) ? ' ok' : '') + '" data-nav="' + s[0] + '"><b>' + s[1] + '</b><small>' + s[2] + '</small></button>').join(''); };
    const paintO = () => {
      const el = $('rfOList'); if (!el) return;
      const cnt = {}; v.oItems.forEach(it => { const a = it.area || '—'; cnt[a] = (cnt[a] || 0) + 1; });
      el.innerHTML = v.oItems.length ? '<div class="lok-chips rf-areas">' + Object.keys(cnt).sort((a, b) => cnt[b] - cnt[a]).map(a => '<span class="rf-pill">' + esc(a === '—' ? 'Belum dikelompokkan' : a) + ' ' + cnt[a] + '</span>').join('') + '</div>' +
        '<div class="rf-list">' + v.oItems.map(it => '<div class="rf-oi' + (it.lev ? ' lev' : '') + '"><button type="button" class="rf-star" data-go="ostar" data-id="' + it.id + '" aria-label="Pengungkit">' + (it.lev ? '⭐' : '☆') + '</button>' +
          '<span class="rf-oi-t">' + esc(it.text) + (it.sent ? ' <small class="muted">📥</small>' : '') + '</span>' +
          '<select class="lok-in rf-area" data-oarea="' + it.id + '" aria-label="Area"><option value="">Area…</option>' + AREAS.concat(it.area && AREAS.indexOf(it.area) < 0 ? [it.area] : []).map(a => '<option' + (it.area === a ? ' selected' : '') + '>' + esc(a) + '</option>').join('') + '</select>' +
          '<button type="button" class="btn btn-xs" data-go="odel" data-id="' + it.id + '" aria-label="Hapus">✕</button></div>').join('') + '</div>'
        : '<p class="muted rf-empty">Belum ada kewajiban.</p>';
    };
    const paintI = () => {
      const el = $('rfIList'), c = $('rfICnt'); if (c) c.textContent = v.ideas.length + '/30';
      if (!el) return;
      el.innerHTML = v.ideas.length ? '<div class="rf-list">' + v.ideas.map(it => '<div class="rf-ii' + (v.iPick === it.id ? ' pick' : '') + '"><div class="rf-row"><span class="rf-oi-t">' + esc(it.text) + '</span><span class="rf-btns">' +
          '<b class="rf-score" title="Skor filter">' + rfScore(it) + '/4</b><button type="button" class="rf-star" data-go="ipick" data-id="' + it.id + '" aria-label="Pilih untuk diuji">' + (v.iPick === it.id ? '⭐' : '☆') + '</button>' +
          '<button type="button" class="btn btn-xs" data-go="idel" data-id="' + it.id + '" aria-label="Hapus">✕</button></span></div>' +
          '<div class="lok-chips">' + RF.map(c2 => '<button type="button" class="lok-chip rf-chip rf-f' + (c2[2] ? '' : ' neg') + ((it.f || []).indexOf(c2[0]) >= 0 ? ' on' : '') + '" data-go="irf" data-id="' + it.id + '" data-v="' + c2[0] + '">' + esc(c2[1]) + '</button>').join('') + '</div></div>').join('') + '</div>' +
        '<div class="lok-row2"><button type="button" class="btn" data-go="isort">↕️ Urutkan menurut skor</button><button type="button" class="btn btn-primary" data-go="itest">🧪 Uji ide ⭐ → To-Do</button></div>'
        : '<p class="muted rf-empty">Belum ada ide.</p>';
    };
    const flush = (id, arr, mk, all) => {
      const el = $(id); if (!el) return 0;
      const parts = el.value.split('\n'), rest = all ? '' : parts.pop(), add = lines(parts.join('\n'));
      add.forEach(t => arr.push(mk(t))); el.value = rest; return add.length;
    };
    const flushO = all => flush('rfODump', v.oItems, t => ({ id: uid('ob'), text: t, area: '', lev: false }), all);
    const flushI = all => flush('rfIDump', v.ideas, t => ({ id: uid('id'), text: t, f: [] }), all);
    const stopTimer = () => { clearInterval(vmTick); vmTick = 0; const b = $('rfITm'); if (b) b.textContent = '⏱️ 30 jawaban · 5 menit'; };
    nav(); paintO(); paintI();
    onClose.rfVm = () => { stopTimer(); const n = flushO(true) + flushI(true); if (n) soon(); store(); };
    m.oninput = e => {
      const t = e.target, k = t.dataset.k;
      if (k) { v[k] = t.value; soon(); nav(); return; }
      if (t.id === 'rfODump' && t.value.indexOf('\n') >= 0 && flushO()) { paintO(); nav(); soon(); }
      if (t.id === 'rfIDump' && t.value.indexOf('\n') >= 0 && flushI()) { paintI(); nav(); soon(); }
    };
    m.onchange = e => {
      const t = e.target;
      if (t.dataset.oarea) { const it = v.oItems.find(x => x.id === t.dataset.oarea); if (it) { it.area = t.value; paintO(); soon(); } }
      else if (t.id === 'rfVmDay') { R().vmDay = +t.value; save(); paint(); toast('🔔 Pengingat Jurnal VOMIT tiap ' + DAYS_ID[+t.value] + '.'); }
    };
    m.onclick = e => {
      const nb = e.target.closest('.rf-navb');
      if (nb) { const s = $('rfVs-' + nb.dataset.nav); if (s) { s.open = true; s.scrollIntoView({ behavior: 'smooth', block: 'start' }); } return; }
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.mode) { if (v.mode === b.dataset.mode) return; flushO(true); flushI(true); v.mode = b.dataset.mode; store(true); openVM(d); return; }
      if (b.dataset.dir) { v.dir = v.dir === b.dataset.dir ? '' : b.dataset.dir; m.querySelectorAll('[data-dir]').forEach(x => x.classList.toggle('on', x.dataset.dir === v.dir)); nav(); soon(); return; }
      const g = b.dataset.go, id = b.dataset.id; if (!g) return;
      const oi = id ? v.oItems.find(x => x.id === id) : null, ii = id ? v.ideas.find(x => x.id === id) : null;
      if (g === 'odump') { if (!flushO(true)) { toast('Tulis dulu kewajibannya.'); return; } paintO(); }
      else if (g === 'ostar' && oi) { const on = !oi.lev; v.oItems.forEach(x => { x.lev = false; }); oi.lev = on; paintO(); }
      else if (g === 'odel' && oi) { v.oItems.splice(v.oItems.indexOf(oi), 1); paintO(); }
      else if (g === 'idump') { if (!flushI(true)) { toast('Tulis dulu idenya.'); return; } paintI(); }
      else if (g === 'irf' && ii) { ii.f = ii.f || []; const j = ii.f.indexOf(b.dataset.v); if (j >= 0) ii.f.splice(j, 1); else ii.f.push(b.dataset.v); paintI(); }
      else if (g === 'ipick' && ii) { v.iPick = v.iPick === ii.id ? '' : ii.id; paintI(); }
      else if (g === 'idel' && ii) { v.ideas.splice(v.ideas.indexOf(ii), 1); if (v.iPick === ii.id) v.iPick = ''; paintI(); }
      else if (g === 'isort') { v.ideas.sort((a, b2) => rfScore(b2) - rfScore(a)); paintI(); }
      else if (g === 'itimer') {
        if (vmTick) { stopTimer(); return; }
        const end = now() + 5 * 60000;
        const step = () => {
          const left = Math.max(0, end - now()), mm = Math.floor(left / 60000), ss = Math.floor(left % 60000 / 1000), bt = $('rfITm');
          if (bt) bt.textContent = '⏹️ ' + mm + ':' + pad(ss);
          if (!left) { stopTimer(); flushI(true); paintI(); soon(); toast('⏱️ 5 menit selesai · ' + v.ideas.length + ' ide. Saatnya Reality Filter.'); }
        };
        step(); vmTick = setInterval(step, 1000); const di = $('rfIDump'); if (di) di.focus(); return;
      }
      else if (g === 'o2bd') {
        const L = v.oItems.filter(x => !x.sent); if (!L.length) { toast(v.oItems.length ? 'Semua kewajiban sudah dikirim ke Braindump.' : 'Belum ada kewajiban.'); return; }
        const s = sdRec(today());
        L.forEach(x => { const t = (x.area ? '[' + x.area + '] ' : '') + x.text; if (s && !s.done) s.items.push(newItem(t)); else R().inbox.push(t); x.sent = true; });
        toast('📥 ' + L.length + ' kewajiban masuk Braindump' + (s && !s.done ? ' Starting Day hari ini.' : ' Starting Day berikutnya.')); paintO();
      }
      else if (g === 'o2todo') {
        const x = v.oItems.find(y => y.lev); if (!x) { toast('Tandai ⭐ satu pengungkit dulu.'); return; }
        upsertTodo(today(), 'vmo:' + x.id, '⭐ Pengungkit: ' + x.text, false); try { renderTodos(); } catch (er) { } toast('✅ Pengungkit masuk To-Do hari ini.');
      }
      else if (g === 'itest') {
        const x = v.ideas.find(y => y.id === v.iPick); if (!x) { toast('Pilih ⭐ satu ide dulu.'); return; }
        upsertTodo(today(), 'vmi:' + x.id, '🧪 Uji: ' + x.text, false); try { renderTodos(); } catch (er) { } toast('✅ Ide yang diuji masuk To-Do hari ini.');
      }
      else if (g === 'save') { flushO(true); flushI(true); v.draft = false; v.savedAt = now(); store(true); close('rfVm'); toast('📓 Jurnal tersimpan (privat).'); return; }
      else if (g === 'bd' || g === 'todo') {
        const f = lines($('rfFol').value);
        if (!f.length) { toast('Tulis tindak lanjutnya dulu.'); return; }
        if (g === 'bd') {
          const s = sdRec(today());
          if (s && !s.done) f.forEach(t => s.items.push(newItem(t))); else R().inbox.push(...f);
          toast('🧠 ' + f.length + ' item masuk Braindump' + (s && !s.done ? ' Starting Day hari ini.' : ' Starting Day berikutnya.'));
        } else {
          const td = today(); f.forEach((t, i) => upsertTodo(td, 'vm:' + td + ':' + now() + ':' + i, '🧭 ' + t)); try { renderTodos(); } catch (er) { } toast('✅ ' + f.length + ' tindak lanjut masuk To-Do.');
        }
        $('rfFol').value = ''; save(); return;
      }
      else return;
      nav(); soon();
    };
  }

  /* =============================================================== REKAP & ANALISIS */
  let rTab = 'sd', rCl = 'all', rFrom = '', rTo = '';
  const inRange = d => d >= rFrom && d <= rTo;
  const ans = (s, n) => String((s.q || {})[n] || '').trim();
  const sdTodos = d => (appState.todos || []).filter(t => t.date === d && t.src && t.src.indexOf('sd:') === 0);
  const tdMark = (d, src) => { const t = (appState.todos || []).find(x => x.src === src && x.date === d); return t ? (t.done ? '✅' : '⏳') : '·'; };
  const closeOf = d => ((appState.days || {})[d] || {}).close || null;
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
        (rCl === 'all' ? '<div class="rf-cl">Semua jawaban</div>' + kwHtml(keywords(ds.flatMap(d => Object.keys(r.sd[d].q || {}).map(n => ({ day: d, text: ans(r.sd[d], n) }))), 2, 12), 'Belum cukup data.') : '') +
        links(r, ds);
    }
    if (rCl === 'all') h += labelStats(r, ds);
    if (rCl === 'all' || rCl === '0') h += phases(r, ds);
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
    const ds = Object.keys(r.vm).filter(d => r.vm[d] && !r.vm[d].draft && inRange(d)).sort(), cnt = { dekat: 0, netral: 0, jauh: 0 };
    ds.forEach(d => { if (cnt[r.vm[d].dir] != null) cnt[r.vm[d].dir]++; });
    if (!ds.length) return '<p class="muted">Belum ada Jurnal VOMIT di rentang ini.</p>';
    const V = d => r.vm[d], tot = cnt.dekat + cnt.netral + cnt.jauh, pct = n => tot ? Math.round(n * 100 / tot) + '%' : '-';
    const e = (...ks) => ds.map(d => ({ day: d, text: ks.map(k => V(d)[k] || '').join('\n') })).filter(x => String(x.text || '').trim());
    const per = (title, fn) => { const rows = ds.slice().reverse().map(d => { const x = fn(V(d), d); return x ? '<li><small>' + esc(shortDate(d)) + '</small><br>' + x + '</li>' : ''; }).join(''); return rows ? '<div class="rf-cl">' + esc(title) + '</div><ul class="lok-ul">' + rows + '</ul>' : ''; };
    const learn = e('q3'), weeks = {};
    learn.forEach(x => { const w = weekStart(x.day); (weeks[w] = weeks[w] || []).push(x); });
    const areaCnt = {}; ds.forEach(d => (V(d).oItems || []).forEach(it => { const a = it.area || 'Belum dikelompokkan'; areaCnt[a] = (areaCnt[a] || 0) + 1; }));
    const areas = Object.keys(areaCnt).sort((a, b) => areaCnt[b] - areaCnt[a]);
    const nl = s => esc(s).replace(/\n/g, '<br>');
    let h = '<div class="rf-cnt"><div><b>' + ds.length + '</b><small>jurnal</small></div><div><b>' + ds.filter(d => V(d).mode === 'ps').length + '</b><small>Problem-Solving</small></div><div><b>' +
      ds.filter(d => (V(d).ideas || []).length).reduce((n, d) => n + V(d).ideas.length, 0) + '</b><small>ide dihasilkan</small></div></div>';
    h += '<div class="rf-sub">🧭 Direction</div><div class="rf-cnt">' + Object.keys(DIR).map(k => '<div><b>' + cnt[k] + '</b><small>' + DIR[k][0] + ' ' + esc(DIR[k][1]) + ' · ' + pct(cnt[k]) + '</small></div>').join('') + '</div>' +
      '<div class="rf-trend" aria-label="Tren arah">' + ds.slice(-20).map(d => '<span title="' + esc(longDate(d)) + '">' + (DIR[V(d).dir] ? DIR[V(d).dir][0] : '·') + '</span>').join('') + '</div>' +
      '<details class="rf-det"><summary class="lok-lbl">Mendekatkan & menjauhkan per jurnal</summary>' +
      per('', v => [v.tGoal ? '🎯 ' + nl(v.tGoal) : '', v.tNear ? '↗ ' + nl(v.tNear) : '', v.tFar ? '↘ ' + nl(v.tFar) : '', v.dirNote ? nl(v.dirNote) : ''].filter(Boolean).join('<br>')) + '</details>';
    h += '<div class="rf-sub">⚡ Pola energi</div>' +
      '<div class="rf-cl">Pemberi energi</div>' + kwHtml(keywords(e('q1'), 2, 10), 'Pola muncul setelah kata yang sama tertulis di 2 jurnal atau lebih.') +
      '<div class="rf-cl">Penguras energi</div>' + kwHtml(keywords(e('q2'), 2, 10), 'Pola muncul setelah kata yang sama tertulis di 2 jurnal atau lebih.') +
      VQ.slice(0, 2).map(q => '<details class="rf-det"><summary class="lok-lbl">Semua jawaban ' + esc(q[2].toLowerCase()) + '</summary><ul class="lok-ul">' + e(q[0]).reverse().map(x => li(shortDate(x.day), x.text)).join('') + '</ul></details>').join('');
    h += '<div class="rf-sub">📋 Obligations</div>' + (areas.length ? '<div class="lok-chips rf-areas">' + areas.map(a => '<span class="rf-pill">' + esc(a) + ' <b>' + areaCnt[a] + '</b></span>').join('') + '</div>' : '<p class="muted rf-empty">Belum ada kewajiban yang dicatat.</p>') +
      per('⭐ Pengungkit', v => { const x = (v.oItems || []).find(o => o.lev); return x ? (doneMark('vmo:' + x.id) + ' ' + esc(x.text)).trim() : ''; }) +
      per('🛟 Bare minimum / 🔥 Killing it', v => [v.bm ? '🛟 ' + nl(v.bm) : '', v.ki ? '🔥 ' + nl(v.ki) : ''].filter(Boolean).join('<br>'));
    h += '<div class="rf-sub">🧠 Mindset</div><div class="rf-cl">Asumsi & pikiran yang berulang</div>' + kwHtml(keywords(e('mThought', 'mAssume'), 2, 10), 'Muncul setelah kata yang sama tertulis di 2 jurnal atau lebih.') +
      per('💡 Keyakinan yang lebih realistis', v => v.mBelief ? nl(v.mBelief) : '') + per('🔧 Perilaku yang perlu diperbaiki', v => v.mFix ? nl(v.mFix) : '');
    h += '<div class="rf-sub">💭 Ideation</div>' + (per('Ide yang dipilih untuk diuji', v => { const x = (v.ideas || []).find(i => i.id === v.iPick); return x ? (doneMark('vmi:' + x.id) + ' ' + esc(x.text) + ' <small class="muted">· skor ' + rfScore(x) + '/4' + (v.iQ ? ' · ' + esc(v.iQ) : '') + '</small>').trim() : ''; }) || '<p class="muted rf-empty">Belum ada ide yang dipilih.</p>');
    h += '<div class="rf-sub">🛤️ Keputusan Trajectory</div>' + (per('', v => [v.tKeep ? '✅ ' + nl(v.tKeep) : '', v.tFix ? '🔧 ' + nl(v.tFix) : '', v.tStop ? '⛔ ' + nl(v.tStop) : ''].filter(Boolean).join('<br>')) || '<p class="muted rf-empty">Belum ada.</p>');
    h += '<div class="rf-sub">📚 Pembelajaran</div>' + (learn.length ? Object.keys(weeks).sort().reverse().map(w => '<div class="rf-cl">' + esc(shortDate(w)) + '–' + esc(shortDate(addDays(w, 6))) + '</div><ul class="lok-ul">' + weeks[w].slice().reverse().map(x => li(shortDate(x.day), x.text)).join('') + '</ul>').join('') : '<p class="muted">Belum ada.</p>');
    return h;
  }
  // Keterkaitan: kata yang berulang di Kondisi/Hambatan/Kebutuhan (Q5–Q7), dilacak ke Braindump, Tutup Hari, dan Jurnal VOMIT.
  function links(r, ds) {
    const ent = ds.map(d => ({ day: d, text: [5, 6, 7].map(n => ans(r.sd[d], n)).join('\n') })).filter(x => x.text.trim());
    const kw = keywords(ent, 2, 6); if (!kw.length) return '';
    const has = (text, w) => words(text).indexOf(w) >= 0;
    const vmDs = Object.keys(r.vm).filter(d => r.vm[d] && !r.vm[d].draft && inRange(d));
    const rows = kw.map(k => {
      const bd = ds.filter(d => (r.sd[d].items || []).some(it => has(it.text + ' ' + (it.note || ''), k.w))).length;
      const th = ds.filter(d => { const c = closeOf(d); return c && has([c.bug, c.next, c.did, c.note].join(' '), k.w); }).length;
      const vm = vmDs.filter(d => { const v = r.vm[d]; return has([v.dump, v.mThought, v.mAssume, v.q2, v.tFar, (v.oItems || []).map(o => o.text).join(' ')].join(' '), k.w); }).length;
      const hit = ds.filter(d => has(ans(r.sd[d], 6), k.w) && r.sd[d].done), ok = hit.filter(d => tdMark(d, 'sd:start') === '✅').length;
      return '<tr><td><b>' + esc(k.w) + '</b></td><td>' + k.days + '</td><td>' + bd + '</td><td>' + th + '</td><td>' + vm + '</td><td>' + (hit.length ? ok + '/' + hit.length : '–') + '</td></tr>';
    }).join('');
    return '<div class="rf-sub">🔗 Keterkaitan</div><p class="lok-note">Kata yang berulang di jawaban Q5–Q7, dan berapa hari kata itu juga muncul di tempat lain. Kolom terakhir: START HERE tuntas di hari kata itu muncul sebagai hambatan (Q6).</p>' +
      '<div class="rf-tbl"><table><thead><tr><th>Kata</th><th>Refleksi</th><th>Braindump</th><th>Tutup Hari</th><th>Jurnal</th><th>START ✅</th></tr></thead><tbody>' + rows + '</tbody></table></div>';
  }
  function phases(r, ds) {
    let la = '', lb = '';
    const rows = ds.slice().sort().map(d => {
      const a = ans(r.sd[d], 1), b = ans(r.sd[d], 2), ca = a && a !== la, cb = b && b !== lb;
      if (a) la = a; if (b) lb = b;
      if (!ca && !cb) return '';
      return '<li><small>' + esc(shortDate(d)) + '</small><br>' + (ca ? '<b>Fase:</b> ' + esc(a) : '') + (ca && cb ? '<br>' : '') + (cb ? '<b>Membangun:</b> ' + esc(b) : '') + '</li>';
    }).filter(Boolean);
    return rows.length ? '<div class="rf-sub">🧭 Perjalanan fase</div><p class="lok-note">Hanya ditampilkan saat jawaban Q1/Q2 berubah.</p><ul class="lok-ul">' + rows.reverse().join('') + '</ul>' : '';
  }
  function labelStats(r, ds) {
    const lab = {}, act = {}; let pr = 0, prOk = 0;
    ds.forEach(d => (r.sd[d].items || []).forEach(it => {
      if (it.arch) { act.arch = (act.arch || 0) + 1; return; }
      it.labels.forEach(l => { lab[l] = (lab[l] || 0) + 1; });
      if (it.act) act[it.act] = (act[it.act] || 0) + 1;
      if (it.act === 'prio') { pr++; const t = it.td ? (appState.todos || []).find(x => x.id === it.td) : anyTodo('sd:' + it.id); if (t && t.done) prOk++; }
    }));
    const L = Object.keys(lab).sort((a, b) => lab[b] - lab[a]), A = Object.keys(act).sort((a, b) => act[b] - act[a]);
    if (!L.length && !A.length) return '';
    return '<div class="rf-sub">🏷️ Label & tindak lanjut</div>' + (L.length ? '<div class="lok-chips rf-areas">' + L.map(l => '<span class="rf-pill">' + esc(l) + ' <b>' + lab[l] + '</b></span>').join('') + '</div>' : '') +
      (A.length ? '<div class="lok-chips rf-areas">' + A.map(a => '<span class="rf-pill">' + (a === 'arch' ? '🗄️ Dicoret' : ACT[a]) + ' <b>' + act[a] + '</b></span>').join('') + '</div>' : '') +
      (pr ? '<p class="lok-note">🎯 Prioritas yang tuntas: <b>' + prOk + '/' + pr + '</b></p>' : '');
  }
  // Teks rentang data untuk dianalisis lebih dalam di aplikasi AI (mis. Claude). Jurnal VOMIT hanya ikut kalau dicentang.
  function aiText(r, withVm) {
    const ds = Object.keys(r.sd).filter(inRange).sort(), out = [];
    out.push('Berikut data refleksi harian saya (Starting Day dan Tutup Hari) dari ' + longDate(rFrom) + ' sampai ' + longDate(rTo) + (withVm ? ', ditambah Jurnal VOMIT mingguan' : '') + '.',
      'Tolong: (1) kelompokkan tema yang berulang, (2) hubungkan hambatan (Q6) dan kebutuhan (Q7) dengan hasil hari itu (START HERE tuntas atau tidak, status Tutup Hari), (3) bandingkan Ideal vs Reality, (4) beri 3 penyesuaian konkret untuk pekan depan. Jawab dalam bahasa Indonesia, singkat dan jujur.', '');
    ds.forEach(d => {
      const s = r.sd[d], c = closeOf(d);
      out.push('## ' + longDate(d));
      Q.forEach((q, i) => { const a = ans(s, i + 1); if (a) out.push('Q' + (i + 1) + ' ' + q + ' ' + a.replace(/\n+/g, ' / ')); });
      const it = (s.items || []).map(x => '- ' + (x.arch ? '(dicoret) ' : '') + x.text + (x.labels.length ? ' [' + x.labels.join(', ') + ']' : '') + (x.act ? ' → ' + ACT[x.act].replace(/^\S+\s/, '') : '') + (x.note ? ' — ' + x.note : ''));
      if (it.length) out.push('Braindump:', ...it);
      (s.lev || []).forEach((l, i) => { if (l.name.trim()) out.push('Leverage ' + (i + 1) + ': ' + l.name.trim() + (l.move.trim() ? ' — ' + l.move.trim().replace(/\n+/g, ' ') : '') + ' (' + (tdMark(d, 'sd:lev' + i) === '✅' ? 'tuntas' : 'belum') + ')'); });
      if (s.start) out.push('START HERE: ' + s.start + ' (' + (tdMark(d, 'sd:start') === '✅' ? 'tuntas' : 'belum') + ')');
      if (c) out.push('Tutup Hari: ' + (STATUS[c.status] || c.status || '-').replace(/^\S+\s/, '') + (c.bug ? ' · Mengganggu: ' + c.bug : '') + (c.next ? ' · Selanjutnya: ' + c.next : ''));
      out.push('');
    });
    if (withVm) Object.keys(r.vm).filter(d => r.vm[d] && !r.vm[d].draft && inRange(d)).sort().forEach(d => {
      const v = r.vm[d], f = (k, lab) => { if (filled(v[k])) out.push(lab + ': ' + String(v[k]).replace(/\n+/g, ' / ')); };
      out.push('## Jurnal VOMIT · ' + longDate(d) + (v.mode === 'ps' ? ' (Problem-Solving)' : ''));
      f('prob', 'Masalah'); f('dump', 'Vent');
      if ((v.oItems || []).length) out.push('Kewajiban: ' + v.oItems.map(o => (o.lev ? '⭐' : '') + o.text + (o.area ? ' [' + o.area + ']' : '')).join('; '));
      f('bm', 'Bare minimum'); f('ki', 'Killing it'); f('mThought', 'Pikiran awal'); f('mFact', 'Fakta'); f('mAssume', 'Asumsi'); f('mOther', 'Perspektif lain'); f('mBelief', 'Keyakinan realistis'); f('mFix', 'Perilaku diperbaiki');
      f('iQ', 'Pertanyaan ide'); const pk = (v.ideas || []).find(i => i.id === v.iPick); if (pk) out.push('Ide diuji: ' + pk.text);
      f('tGoal', 'Tujuan'); if (DIR[v.dir]) out.push('Arah: ' + DIR[v.dir][1]); f('tNear', 'Mendekatkan'); f('tFar', 'Menjauhkan'); f('q1', 'Pemberi energi'); f('q2', 'Penguras energi'); f('q3', 'Pelajaran');
      f('tKeep', 'Dipertahankan'); f('tFix', 'Diperbaiki'); f('tStop', 'Dihentikan'); out.push('');
    });
    return out.join('\n');
  }
  function openRekap(tab) {
    if (tab) rTab = tab;
    const r = R(); rTo = rTo || today(); rFrom = rFrom || addDays(today(), -29);
    const m = modal('rfRek', head('🗂️ Rekap & Analisis Refleksi', 'rfRek') +
      '<div class="lok-tabs"><button type="button" class="lok-tab' + (rTab === 'sd' ? ' on' : '') + '" data-t="sd">🌅 Starting Day</button><button type="button" class="lok-tab' + (rTab === 'vm' ? ' on' : '') + '" data-t="vm">📓 Jurnal VOMIT</button></div>' +
      '<div class="lok-row2"><input class="lok-in" type="date" id="rfFrom" value="' + rFrom + '" aria-label="Dari tanggal"><input class="lok-in" type="date" id="rfTo" value="' + rTo + '" aria-label="Sampai tanggal"></div>' +
      '<div id="rfRekBody">' + (rTab === 'sd' ? rekapSD(r) : rekapVM(r)) + '</div>' +
      '<details class="rf-det rf-ai"><summary class="lok-h3">🤖 Analisis lebih dalam dengan AI</summary><p class="lok-note">Analisis di atas dihitung di HP tanpa internet. Untuk analisis yang lebih dalam, salin data rentang ini lalu tempel ke aplikasi AI pilihanmu (mis. Claude). Promptnya sudah disertakan.</p>' +
      '<label class="rf-chk"><input type="checkbox" id="rfAiVm"> Sertakan Jurnal VOMIT (privat)</label>' +
      '<div class="lok-row2"><button type="button" class="btn" data-ai="copy">📋 Salin</button><button type="button" class="btn btn-primary" data-ai="share">📤 Bagikan ke aplikasi…</button></div></details>');
    m.onclick = e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.t) openRekap(b.dataset.t);
      else if (b.dataset.cl) { rCl = b.dataset.cl; openRekap(); }
      else if (b.dataset.sd) openSD(b.dataset.sd);
      else if (b.dataset.ai) {
        const txt = aiText(r, !!($('rfAiVm') && $('rfAiVm').checked));
        if (b.dataset.ai === 'copy') { try { copyTextToClipboard(txt, '📋 Data refleksi disalin. Tempel ke aplikasi AI.'); } catch (er) { try { navigator.clipboard.writeText(txt); toast('📋 Disalin.'); } catch (x) { } } return; }
        const C = window.Capacitor, W = C && C.Plugins && C.Plugins.AhWidget;
        if (W && C.isNativePlatform && C.isNativePlatform()) { W.shareContent({ text: txt, pkg: null }).catch(() => { }); return; }
        if (navigator.share) { navigator.share({ text: txt }).catch(() => { }); return; }
        try { copyTextToClipboard(txt, '📋 Data refleksi disalin.'); } catch (er) { }
      }
    };
    m.onchange = e => { if (e.target.id === 'rfFrom') rFrom = e.target.value || addDays(today(), -29); else if (e.target.id === 'rfTo') rTo = e.target.value || today(); else return; openRekap(); };
  }

  /* =============================================================== beranda, Jejak, Tutup Hari */
  function bannerHtml() {
    const d = today(), r = R(), t = new Date(now()), s = r.sd[d], out = [];
    if (s && s.done) out.push('<div class="rf-row"><span>🌅 Starting Day ✓ · <b>' + esc(s.start) + '</b></span><button type="button" class="btn btn-xs" data-rf="sd">Lihat</button></div>');
    else if (t.getHours() < 8 && !r.skip.sd[d]) out.push('<div class="rf-row"><span>🌅 <b>Starting Day</b> · opsional sebelum 08.00' + (s ? ' (draf)' : '') + '</span><span class="rf-btns"><button type="button" class="btn btn-xs" data-rf="skip-sd">Lewati</button><button type="button" class="btn btn-xs btn-primary" data-rf="sd">' + (s ? 'Lanjutkan' : 'Mulai') + '</button></span></div>');
    const ws = weekStart(d), sv = vmSaved(ws), dr = vmDraft(ws);
    if (sv) { if (sv[0] === d) out.push('<div class="rf-row"><span>📓 Jurnal VOMIT pekan ini ✓ <small class="muted">privat</small></span><button type="button" class="btn btn-xs" data-rf="vm">Lihat</button></div>'); }
    else if (ordOf(d) >= (vmDay() + 6) % 7 && !vmSkipped(ws)) out.push('<div class="rf-row"><span>📓 <b>Jurnal VOMIT</b> · mingguan, opsional & privat' + (dr ? ' (draf)' : '') + '</span><span class="rf-btns"><button type="button" class="btn btn-xs" data-rf="skip-vm">Lewati</button><button type="button" class="btn btn-xs btn-primary" data-rf="vm">' + (dr ? 'Lanjutkan' : 'Mulai Jurnal') + '</button></span></div>');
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
      place('rfCard', 'card rf-card', 'jejak', '<div class="card-title">🪞 Refleksi & Jurnal</div><p class="lok-note">Opsional, tanpa penalti. Starting Day tiap pagi, Jurnal VOMIT sekali seminggu (privat, tidak ikut laporan).</p><div class="rf-btn3"><button type="button" class="btn btn-sm" data-rf="sd">🌅 Starting Day</button><button type="button" class="btn btn-sm" data-rf="vm">📓 Jurnal VOMIT</button><button type="button" class="btn btn-sm" data-rf="rekap">🗂️ Rekap</button></div>', () => $('auditLaporSection') || $('monthOverviewSection'));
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
    const r = R(), out = [], s = r.sd[day];
    if (s && s.done && s.doneAt) { out.push([Math.max(s.at || s.doneAt, s.doneAt - HOUR), s.doneAt]); if (s.updAt && s.updAt !== s.doneAt) out.push([s.updAt, s.updAt]); }
    // Jurnal dihitung di hari disimpannya (draf bisa dimulai di hari lain dalam pekan yang sama).
    Object.keys(r.vm).forEach(k => { const v = r.vm[k]; if (v && v.savedAt && ymd(new Date(v.savedAt)) === day) out.push([Math.max(v.at || v.savedAt, v.savedAt - HOUR), v.savedAt]); });
    return out;
  }
  function start() {
    R(); paint();
    const m = $('thModal'); if (m) new MutationObserver(thInfo).observe(m, { attributes: true, attributeFilter: ['class'] });
    setInterval(paint, 30000);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) paint(); });
  }
  window.LO_REFLEKSI = { openSD, openVM, openRekap, paint, sdText, R, activity, _t: { keywords, words, finishSD, flushDump, bannerHtml, rekapSD, rekapVM, aiText, leftovers, weekStart, Q, VQ, ACT } };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => setTimeout(start, 300)); else setTimeout(start, 300);
})();
