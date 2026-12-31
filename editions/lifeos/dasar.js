/* LIFE OS — 🌱 Mode Dasar (sejak 1.8.0): versi paling minimal untuk hari-hari berat, tanpa memutus progres.
   Satu layar: aksi kecil sekarang (bisa langsung fokus), empat dasar harian (shalat 5 waktu; makan, mandi, tidur cukup;
   1 aksi kecil untuk proyek; 1 baris catatan), tulis cepat (catatan, hal penting, pribadi, to-do), dan Buka/Tutup Hari.
   Menyala sampai dimatikan sendiri; tiap hari baru ditanya "masih butuh Mode Dasar hari ini?".
   Kontrak turun gigi (kontrak.js): selama menyala hanya Buka/Tutup Hari dan perlindungan hapus yang bisa jadi pelanggaran.
   Pelanggaran lain, audit Tutup Hari, pengingat jeda/Revival Log, cek acak, dan denda kebiasaan/Bare Minimum berhenti.
   Saksi dikabari saat Mode Dasar nyala dan saat dimatikan.
   Data: appState.dasar = { on, spans:[{a, b|null, why}], ask, days:{ 'YYYY-MM-DD': { pray:{}, care:{}, aksi:[], catat } } }.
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
  const hm = t => { const d = new Date(t); return pad(d.getHours()) + '.' + pad(d.getMinutes()); };
  const nowHM = () => { const d = new Date(now()); return pad(d.getHours()) + ':' + pad(d.getMinutes()); };
  const BULAN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  const HARI = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
  const dShort = d => { const t = new Date(d + 'T12:00:00'); return t.getDate() + ' ' + BULAN[t.getMonth()]; };
  const dLong = ms => { const t = new Date(ms); return HARI[t.getDay()] + ', ' + t.getDate() + ' ' + BULAN[t.getMonth()] + ' ' + t.getFullYear() + ' · ' + hm(ms); };
  const toast = m => { try { if (typeof window.showToast === 'function') window.showToast(m); } catch (e) { } };
  const ST = () => (typeof appState !== 'undefined' && appState) ? appState : null;
  const save = () => { try { if (typeof window.saveState === 'function') window.saveState(); } catch (e) { } };
  const uid = p => p + '_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  const fire = el => { try { el.dispatchEvent(new Event('input', { bubbles: true })); } catch (e) { } };
  const X = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg>';

  const PRAY = [['subuh', 'Subuh'], ['zuhur', 'Zuhur'], ['ashar', 'Asar'], ['maghrib', 'Magrib'], ['isya', 'Isya']];
  const CARE = [['makan', 'Makan'], ['mandi', 'Mandi'], ['tidur', 'Tidur cukup']];
  const WRITE = [['yapping', 'Catatan'], ['penting', 'Penting'], ['pribadi', 'Pribadi'], ['todo', 'To-do']];
  const DUR = [10, 20, 45];
  const BASIC = ['Shalat 5 waktu', 'Makan, mandi, tidur cukup', '1 aksi kecil untuk proyek', '1 baris catatan'];
  const PAUSED = 'jeda & lapor posisi, Revival Log, audit Tutup Hari (hectic, jam wajib aksi, Sesi Sistem), aplikasi terkunci, Zona Rumah & cek acak, pasal Hilang, serta denda kebiasaan & Bare Minimum';

  /* ------------------------------------------------------------------ data */
  const EMPTY = () => ({ on: false, spans: [], days: {} });
  function S(make) {
    const s = ST(); if (!s) return EMPTY();
    let x = s.dasar;
    if (!x || typeof x !== 'object') { if (!make) return EMPTY(); x = s.dasar = {}; }
    if (!Array.isArray(x.spans)) x.spans = [];
    if (!x.days || typeof x.days !== 'object') x.days = {};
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
  function dayNo(d) { const p = spanOf(d); if (!p) return 0; return Math.round((midnight(d) - midnight(ymd(new Date(p.a)))) / 86400000) + 1; }
  function dayRec(d, make) { const x = S(make); if (!x.days[d] && make) x.days[d] = {}; return x.days[d] || {}; }

  /* ------------------------------------------------------------------ empat dasar */
  function rutinRec(d, id) {
    try { const R = window.LO_RUTIN && LO_RUTIN.S ? LO_RUTIN.S() : null, r = R && R.days && R.days[d]; const x = r && r.it && r.it[id]; return x && x.at ? x : null; } catch (e) { return null; }
  }
  function rutinHas(d, id) { try { return !!(window.LO_RUTIN && LO_RUTIN.items && LO_RUTIN.items(d).some(it => it.id === id && it.type === 'pray')); } catch (e) { return false; } }
  function prayAt(d, id) { const r = dayRec(d).pray || {}; if (r[id]) return r[id]; const x = rutinRec(d, id); return x ? x.at : 0; }
  function logsOf(d) { const s = ST() || {}; return (s.logs || []).filter(l => l && l.date === d); }
  function capsOf(d) { const s = ST() || {}; return (s.quickCaptures || []).filter(q => q && q.date === d && q.cat !== 'cashflow' && q.via !== 'ai'); }
  function basics(d) {
    const r = dayRec(d);
    const pray = PRAY.map(([id, n]) => ({ id, n, at: prayAt(d, id) }));
    const care = CARE.map(([id, n]) => ({ id, n, at: (r.care || {})[id] || 0 }));
    const aksi = Array.isArray(r.aksi) ? r.aksi.filter(a => a && a.text) : [], logs = logsOf(d), caps = capsOf(d);
    const ok = [pray.every(p => p.at), care.every(c => c.at), !!(aksi.length || logs.length), !!(r.catat || caps.length)];
    return { pray, care, aksi, logs, caps, ok, n: ok.filter(Boolean).length };
  }
  // Satu baris untuk ringkasan Tutup Hari / laporan ke saksi.
  function dayText(d) {
    if (!dayActive(d)) return '';
    const b = basics(d), yn = v => v ? '✓' : '–';
    return 'hari ke-' + dayNo(d) + ' · dasar ' + b.n + '/4 (shalat ' + b.pray.filter(p => p.at).length + '/5; makan ' + yn(b.care[0].at) + ', mandi ' + yn(b.care[1].at) +
      ', tidur cukup ' + yn(b.care[2].at) + '; aksi kecil ' + yn(b.ok[2]) + '; catatan ' + yn(b.ok[3]) + ')';
  }
  // Rangkaian hari dalam masa nyala sekarang: berapa hari, berapa yang empat dasarnya penuh.
  function streak() {
    const p = cur(); if (!p) return { n: 0, full: 0, dots: [] };
    const t0 = today(), d0 = ymd(new Date(p.a)), n = Math.max(1, Math.round((midnight(t0) - midnight(d0)) / 86400000) + 1);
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
  let dur = 0;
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
    const d = today(), r = dayRec(d, true), src = s.abcSource;
    if (!Array.isArray(r.aksi)) r.aksi = [];
    r.aksi.push({ text: txt.slice(0, 300), at: now(), src: src && src.type ? src.type + ':' + src.id : null });
    if (src && src.type && window.IT && typeof IT.setStatus === 'function') { try { IT.setStatus(src.type, src.id, 'selesai', true); } catch (e) { } }
    s.abcSource = null;
    setAbc('');
    save(); render();
    toast('✅ Aksi kecil tercatat. Itu sudah progres.');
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
    save(); render();
  }
  let wcat = 'yapping';
  function tulis() {
    const s = ST(), ta = $('dsTulis'), txt = (ta && ta.value || '').trim();
    if (!s) return;
    if (!txt) { toast('Tulis dulu, satu baris cukup.'); if (ta) ta.focus(); return; }
    const d = today();
    if (wcat === 'todo') { if (!Array.isArray(s.todos)) s.todos = []; s.todos.unshift({ id: uid('td'), date: d, text: txt.slice(0, 500), estMin: 20, done: false, via: 'dasar' }); }
    else { if (!Array.isArray(s.quickCaptures)) s.quickCaptures = []; s.quickCaptures.unshift({ id: uid('qc'), cat: wcat, text: txt.slice(0, 4000), date: d, time: nowHM(), via: 'dasar' }); }
    dayRec(d, true).catat = now();
    ta.value = ''; draft = '';
    save();
    ['renderTodos', 'renderQuickCaptures', 'renderMonthCalendar'].forEach(n => { try { if (typeof window[n] === 'function') window[n](); } catch (e) { } });
    try { if (window.LO_INGAT) LO_INGAT.plan(true); } catch (e) { }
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
    else { t.done = !t.done; save(); try { if (typeof window.renderTodos === 'function') window.renderTodos(); } catch (e) { } }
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

  /* ------------------------------------------------------------------ layar */
  let shown = false, dismissed = false, hidAt = 0, draft = '', offArm = 0, sig = '', timer = null;
  function layer() {
    let m = $('dsLayer'); if (m) return m;
    m = document.createElement('div');
    m.id = 'dsLayer'; m.className = 'ds'; m.setAttribute('role', 'region'); m.setAttribute('aria-label', 'Mode Dasar');
    document.body.appendChild(m);
    m.addEventListener('click', onClick);
    m.addEventListener('input', e => {
      if (e.target.id === 'dsAksi') setAbc(e.target.value);
      else if (e.target.id === 'dsTulis') draft = e.target.value;
    });
    m.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.id === 'dsAksi') { e.preventDefault(); e.target.blur(); } });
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
  function show() {
    if (!on()) return;
    shown = true; dismissed = false;
    const m = layer(); m.classList.add('open'); document.documentElement.classList.add('ds-on');
    render(); paintPill();
    clearInterval(timer); timer = setInterval(tickUI, 1000);
  }
  function hide(off) {
    shown = false; dismissed = !off;
    const m = $('dsLayer'); if (m) m.classList.remove('open');
    document.documentElement.classList.remove('ds-on');
    clearInterval(timer); timer = null; offArm = 0;
    paintPill();
  }
  function stateSig() {
    const s = ST() || {}, d = today(), T = s.activeTimer;
    return [d, on(), T ? (T.endMs > Date.now() ? 'run' : 'end') : '', s.pendingReport ? 1 : 0, (s.logs || []).length, (s.quickCaptures || []).length,
      (s.todos || []).length, todosToday().filter(x => x.done).length, openedAt(d), closedAt(d), S().ask, JSON.stringify(dayRec(d)),
      (() => { try { const r = LO_RUTIN.S().days[d]; return r ? Object.keys(r.it || {}).join(',') : ''; } catch (e) { return ''; } })()].join('|');
  }
  function tickUI() {
    if (!shown) return;
    if (!on()) { hide(true); return; }
    if (stateSig() !== sig) { render(); return; }
    const s = ST() || {}, T = s.activeTimer, c = $('dsCount');
    if (c && T && T.endMs) { const left = Math.max(0, Math.round((T.endMs - Date.now()) / 1000)); c.textContent = pad(Math.floor(left / 60)) + '.' + pad(left % 60); }
    if (offArm && Date.now() > offArm) { offArm = 0; render(); }
  }
  const chip = (act, id, label, on_, extra) => '<button type="button" class="ds-c' + (on_ ? ' on' : '') + '" data-ds="' + act + '" data-id="' + esc(id) + '" aria-pressed="' + (on_ ? 'true' : 'false') + '"' + (extra || '') + '>' + (on_ ? '✓ ' : '') + esc(label) + '</button>';
  function nowCard(s, d, b) {
    const T = s.activeTimer, PR = s.pendingReport;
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
        '<input id="dsAksi" class="jb-in" maxlength="200" autocomplete="off" enterkeyhint="done" placeholder="Mis. buka file laporan, isi 3 baris" value="' + esc(abcVal()) + '">' +
        (ph ? '<small class="ds-hint">' + esc(ph) + '</small>' : '') +
        '<div class="ds-dur" role="group" aria-label="Lama fokus">' + DUR.map(m => '<button type="button" class="ds-c' + (curDur() === m ? ' on' : '') + '" data-ds="dur" data-m="' + m + '" aria-pressed="' + (curDur() === m) + '">' + m + ' mnt</button>').join('') + '</div>' +
        '<div class="ds-btns"><button type="button" class="jb-b jb-pri" data-ds="fokus"><span>▶ Fokus ' + curDur() + ' mnt</span></button>' +
        '<button type="button" class="jb-b jb-sec" data-ds="aksi"><span>✓ Sudah</span></button></div>';
    }
    if (b.aksi.length || b.logs.length) {
      h += '<ul class="ds-done">' + b.aksi.map(a => '<li>✓ <b>' + hm(a.at) + '</b> ' + esc(a.text) + '</li>').join('') +
        (b.logs.length ? '<li>⏱️ ' + b.logs.length + ' sesi fokus hari ini · ' + b.logs.reduce((x, l) => x + (+l.durationMin || 0), 0) + ' mnt</li>' : '') + '</ul>';
    }
    return h + '</section>';
  }
  function basicCard(d, b) {
    const row = (i, ic, body, meta) => '<div class="ds-row' + (b.ok[i] ? ' ok' : '') + '"><div class="ds-rt"><span class="ds-ic" aria-hidden="true">' + ic + '</span><b>' + BASIC[i] + '</b>' +
      '<em>' + (b.ok[i] ? '✓' : meta || '') + '</em></div>' + body + '</div>';
    const pn = b.pray.filter(p => p.at).length;
    let h = '<section class="ds-card"><div class="ds-h"><span>Dasar hari ini</span><span class="ds-n' + (b.n === 4 ? ' full' : '') + '">' + b.n + ' dari 4</span></div>';
    h += row(0, '🕌', '<div class="ds-chips">' + b.pray.map(p => chip('pray', p.id, p.n, !!p.at)).join('') + '</div>', pn + '/5');
    h += row(1, '🍽️', '<div class="ds-chips">' + b.care.map(c => chip('care', c.id, c.n, !!c.at)).join('') + '</div>', b.care.filter(c => c.at).length + '/3');
    const ak = b.aksi.length ? 'Tercatat: ' + b.aksi[b.aksi.length - 1].text : b.logs.length ? 'Sesi fokus ' + (b.logs[0].target ? '“' + b.logs[0].target + '”' : '') + ' sudah tercatat.' : 'Isi di kotak Sekarang, lalu fokus atau ketuk Sudah.';
    h += row(2, '🎯', '<div class="ds-sub">' + esc(ak) + '</div>');
    const ct = dayRec(d).catat || b.caps.length ? (b.caps.length ? b.caps.length + ' catatan hari ini.' : 'Sudah menulis hari ini.') : 'Tulis apa saja di bawah. Satu baris cukup.';
    h += row(3, '✍️', '<div class="ds-sub">' + esc(ct) + '</div>');
    return h + '</section>';
  }
  function writeCard() {
    const td = todosToday(), open_ = td.filter(x => !x.done), done = td.filter(x => x.done);
    let h = '<section class="ds-card"><div class="ds-h"><span>Tulis</span></div>' +
      '<textarea id="dsTulis" class="jb-ta ds-ta" rows="2" maxlength="4000" placeholder="Apa saja: pikiran, hal penting, to-do…">' + esc(draft) + '</textarea>' +
      '<div class="ds-chips ds-wc" role="group" aria-label="Simpan sebagai">' + WRITE.map(([id, n]) => '<button type="button" class="ds-c' + (wcat === id ? ' on' : '') + '" data-ds="wcat" data-id="' + id + '" aria-pressed="' + (wcat === id) + '">' + (id === 'pribadi' ? '🔒 ' : '') + n + '</button>').join('') + '</div>' +
      '<div class="ds-btns"><button type="button" class="jb-b jb-pri" data-ds="save"><span>Simpan</span></button></div>';
    if (td.length) {
      h += '<div class="ds-h ds-h2"><span>To-do hari ini</span><span class="ds-n">' + done.length + '/' + td.length + '</span></div><ul class="ds-td">' +
        open_.slice(0, 8).map(x => '<li><button type="button" class="ds-tk" data-ds="todo" data-id="' + esc(x.id) + '" aria-label="Tandai selesai: ' + esc(x.text) + '"></button><span>' + esc(x.text) + '</span>' +
          '<button type="button" class="ds-to" data-ds="toaksi" data-id="' + esc(x.id) + '" aria-label="Jadikan aksi sekarang">→</button></li>').join('') +
        done.slice(0, 4).map(x => '<li class="done"><button type="button" class="ds-tk on" data-ds="todo" data-id="' + esc(x.id) + '" aria-label="Batalkan selesai: ' + esc(x.text) + '">✓</button><span>' + esc(x.text) + '</span></li>').join('') +
        '</ul>' + (open_.length > 8 ? '<small class="ds-hint">+' + (open_.length - 8) + ' to-do lain di daftar lengkap.</small>' : '');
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
  function render() {
    const m = $('dsLayer'); if (!m || !shown) return;
    const s = ST(); if (!s) return;
    const d = today(), b = basics(d), st = streak(), ae = document.activeElement, fid = ae && m.contains(ae) ? ae.id : '';
    const sel = fid && ae.setSelectionRange ? [ae.selectionStart, ae.selectionEnd] : null;
    const dots = st.dots.map(x => '<i class="' + (x.n === 4 ? 'f' : x.n ? 'p' : '') + (x.t ? ' t' : '') + '" title="' + esc(dShort(x.d) + ': ' + x.n + '/4') + '"></i>').join('');
    const ask = S().ask !== d ? '<div class="ds-ask"><b>☀️ Hari baru. Masih butuh Mode Dasar hari ini?</b><small>Dua-duanya boleh. Progresmu tidak hilang.</small>' +
      '<div class="ds-btns"><button type="button" class="jb-b jb-pri" data-ds="stay"><span>Ya, tetap</span></button><button type="button" class="jb-b jb-sec" data-ds="off2"><span>Mode lengkap</span></button></div></div>' : '';
    const kn = kOn() ? '<div class="ds-k">🛡️ <span><b>Kontrak turun gigi.</b> Yang dihitung hanya Buka/Tutup Hari. Yang lain berhenti dulu tanpa denda.</span></div>' : '';
    m.innerHTML = '<div class="ds-top"><div class="ds-tt"><b>🌱 Mode Dasar</b><small>Hari ke-' + st.n + ' · dasar penuh ' + st.full + ' hari</small>' +
      (dots ? '<div class="ds-dots" aria-label="Tujuh hari terakhir">' + dots + '</div>' : '') + '</div>' +
      '<button type="button" class="ds-full" data-ds="full" aria-label="Lihat aplikasi lengkap">Lengkap ›</button></div>' +
      '<div class="ds-body" id="dsBody">' + ask + nowCard(s, d, b) + basicCard(d, b) + writeCard() + dayCard(d) + kn +
      '<button type="button" class="ds-off' + (offArm ? ' arm' : '') + '" data-ds="off">' + (offArm ? 'Yakin? Ketuk sekali lagi untuk kembali ke mode lengkap' : 'Kembali ke mode lengkap') + '</button>' +
      '<button type="button" class="ds-link" data-ds="full">Lihat aplikasi lengkap sebentar</button></div>';
    sig = stateSig();
    if (fid) { const el = $(fid); if (el) { try { el.focus({ preventScroll: true }); if (sel && el.setSelectionRange) el.setSelectionRange(sel[0], sel[1]); } catch (e) { } } }
  }
  function onClick(e) {
    const b = e.target.closest('[data-ds]'); if (!b) return;
    const a = b.dataset.ds, id = b.dataset.id;
    if (a === 'full') return hide();
    if (a === 'stay') { S(true).ask = today(); save(); return render(); }
    if (a === 'off2') { S(true).ask = today(); return disable(); }
    if (a === 'off') { if (offArm && Date.now() <= offArm) { offArm = 0; return disable(); } offArm = Date.now() + 5000; return render(); }
    if (a === 'pray') return togglePray(id);
    if (a === 'care') return toggleCare(id);
    if (a === 'dur') { dur = +b.dataset.m || 20; return render(); }
    if (a === 'fokus') return fokus();
    if (a === 'aksi') return aksiDone();
    if (a === 'kokpit') return openKokpit();
    if (a === 'wcat') { wcat = id; return render(); }
    if (a === 'save') return tulis();
    if (a === 'todo') return todoCheck(id);
    if (a === 'toaksi') return todoToAksi(id);
    if (a === 'buka' || a === 'tutup') return hari(a);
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
      '<li>1 baris catatan, plus simpan to-do dan capture</li><li>Buka dan Tutup Hari</li></ul>' +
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
  function open() { if (on()) show(); else openSheet(); }

  /* ------------------------------------------------------------------ Bawa ke AI */
  function records(inR, t0) {
    const x = S(), ds = {}, out = [];
    Object.keys(x.days || {}).forEach(d => { ds[d] = 1; });
    x.spans.forEach(p => { if (!p) return; let d = ymd(new Date(p.a)); const end = p.b ? ymd(new Date(p.b)) : t0; for (let i = 0; i < 400 && d <= end; i++) { ds[d] = 1; d = addDays(d, 1); } });
    Object.keys(ds).filter(d => /^\d{4}-\d{2}-\d{2}$/.test(d) && d <= t0 && inR(d) && dayActive(d)).sort().forEach(d => {
      const b = basics(d), p = spanOf(d), yn = v => v ? 'x' : ' ';
      const pr = b.pray.filter(q => q.at).map(q => q.n), ak = b.aksi.map(a => a.text);
      out.push({ ref: 'dasar:' + d, from: 'ops', type: 'dasar', title: 'Mode Dasar', date: d, scan: 'eh',
        fields: { date: d, day: dayNo(d), since: p ? ymd(new Date(p.a)) : null, met: b.n, of: 4,
          basics: { shalat: pr, makan: !!b.care[0].at, mandi: !!b.care[1].at, tidurCukup: !!b.care[2].at, aksiKecil: ak, sesiFokus: b.logs.length, catatan: b.ok[3] },
          reason: p && p.why ? p.why : null },
        text: ['Mode Dasar hari ke-' + dayNo(d) + (p ? ' (nyala sejak ' + dShort(ymd(new Date(p.a))) + ')' : '') + '. Dasar terpenuhi ' + b.n + ' dari 4.',
          '- [' + yn(b.ok[0]) + '] Shalat 5 waktu (' + pr.length + '/5' + (pr.length ? ': ' + pr.join(', ') : '') + ')',
          '- [' + yn(b.ok[1]) + '] Makan, mandi, tidur cukup (' + b.care.map(c => c.n.toLowerCase() + ' ' + (c.at ? '✓' : '–')).join(', ') + ')',
          '- [' + yn(b.ok[2]) + '] 1 aksi kecil untuk proyek' + (ak.length ? ': ' + ak.join('; ') : b.logs.length ? ' (' + b.logs.length + ' sesi fokus)' : ''),
          '- [' + yn(b.ok[3]) + '] 1 baris catatan',
          p && p.why ? 'Alasan turun gigi: ' + p.why : '',
          'Catatan untuk AI: pengguna sedang di Mode Dasar. Sarankan paling banyak 1 aksi kecil per hari dan jangan menambah beban.'].filter(Boolean).join('\n') });
    });
    return out;
  }

  /* ------------------------------------------------------------------ siklus aplikasi */
  const prevBack = window.AH_back;
  window.AH_back = function () {
    if (sheetOpen()) { closeSheet(); return true; }
    return typeof prevBack === 'function' ? !!prevBack() : false;
  };
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && sheetOpen()) { e.preventDefault(); closeSheet(); } });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { hidAt = Date.now(); return; }
    if (!on()) { if (shown) hide(true); paintPill(); return; }
    if (shown) render();
    else if (dismissed && hidAt && Date.now() - hidAt > 10 * 60000) show();
    else paintPill();
  });
  function boot() { try { if (on()) show(); else paintPill(); } catch (e) { } }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => setTimeout(boot, 450)); else setTimeout(boot, 450);

  window.LO_DASAR = { on, open, show, hide, enable, disable, activeAt, dayActive, dayText, records, isShown: () => shown,
    _t: { S, basics, streak, dayNo, cur, stateSig, PAUSED, BASIC } };
})();
