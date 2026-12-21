/* LIFE OS — 📥 Terima dari AI (sejak 1.6.0): memasukkan "paket update" dari AI (skema lifeos.update/1, lihat
   PROTOKOL-AI.md) ke LIFE OS. Sumbernya file .json (pemilih file Android, termasuk Google Drive) atau teks yang
   ditempel. Alurnya: Masukkan → Tinjau (centang tiap usulan, ubah teks, jawab pertanyaan keputusan) → Masukkan.
   Tidak ada yang berubah sebelum kamu menekan Masukkan, dan semuanya bisa diurungkan sesudahnya.
   Jenis usulan: aksi, todo, jadwal, deadline, proyek, masalah, grind, bedah, capture, might, rutin, jurnal, selesai, pengingat.
   Sejak 1.7.0:
   - rutin  : mencentang item Rutin & Zona Rumah hari ini (nama dicocokkan tanpa beda huruf besar/kecil dan tanpa emoji).
              Nama yang tidak ada jadi usulan "tambah rutin baru?" yang tidak dicentang otomatis. Centang yang sudah ada tidak
              pernah dilepas, dan hari yang sudah lewat tidak bisa dicentang (sama seperti layar kunci).
   - jurnal : entri jurnal dari AI (vomit, refleksi, revlog) disimpan terpisah di appState.jurnalAi dan ditandai "dari AI",
              jadi tidak menimpa Jurnal VOMIT/Revival Log dan tidak terhitung sebagai isian kontrak. Dibaca di menu Jurnal dari AI.
   - capture: kategori yapping dan pribadi.
   - jenis yang tidak dikenal (atau usulan yang rusak) dilewati satu per satu: "jenis tidak dikenal: …". */
(function () {
  'use strict';
  const $ = id => document.getElementById(id);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const pad = n => String(n).padStart(2, '0');
  const now = () => (typeof window.__loNow === 'function' ? window.__loNow() : Date.now());
  const ymd = t => t.getFullYear() + '-' + pad(t.getMonth() + 1) + '-' + pad(t.getDate());
  const today = () => ymd(new Date(now()));
  const addDays = (d, n) => { const t = new Date(d + 'T12:00:00'); t.setDate(t.getDate() + n); return ymd(t); };
  const nowHM = () => { const d = new Date(now()); return pad(d.getHours()) + ':' + pad(d.getMinutes()); };
  const str = v => (v == null ? '' : String(v)).trim();
  const low = v => str(v).toLowerCase();
  const toast = m => { try { if (typeof window.showToast === 'function') window.showToast(m); } catch (e) { } };
  const ST = () => (typeof appState !== 'undefined' && appState) ? appState : {};
  let seq = 0;
  const uid = p => p + '_' + Date.now() + '_' + (seq++);
  const DAYS = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'], MONS = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  const dShort = d => { const t = new Date(d + 'T12:00:00'); return DAYS[t.getDay()] + ' ' + t.getDate() + ' ' + MONS[t.getMonth()]; };
  const KEY = 'lo_terima_v1';

  const TL = { aksi: 'Aksi selanjutnya', todo: 'To-do', jadwal: 'Jadwal', deadline: 'Deadline', proyek: 'Proyek', masalah: 'Masalah', grind: 'GRIND', bedah: 'Sesi Bedah', capture: 'Capture', might: 'Might-do', rutin: 'Rutin', jurnal: 'Jurnal', selesai: 'Tertangani', pengingat: 'Pengingat' };
  const ORDER = Object.keys(TL);
  // Kategori capture: label untuk kategori resmi, dan nama lain yang mungkin dipakai AI.
  const CAPC = { idea: 'Ide', issue: 'Issue', penting: 'Hal penting', yapping: 'Yapping', pribadi: 'Pribadi' };
  const CAPA = { idea: 'idea', ide: 'idea', issue: 'issue', masalah: 'issue', penting: 'penting', 'hal penting': 'penting', yapping: 'yapping', yap: 'yapping', curhat: 'yapping', pribadi: 'pribadi', personal: 'pribadi' };
  // Jurnal dari AI: tiga jenis, dan nama lain yang mungkin dipakai AI.
  const JK = { vomit: 'Jurnal VOMIT', refleksi: 'Refleksi', revlog: 'Revival Log' };
  const JKA = { vomit: 'vomit', 'jurnal vomit': 'vomit', refleksi: 'refleksi', reflection: 'refleksi', revlog: 'revlog', 'revival log': 'revlog', revival: 'revlog' };
  // Jenis item Rutin yang boleh dicentang dari luar tab Rutin (sama dengan layar kunci).
  const RTICK = ['tick', 'pray', 'timer', 'sd', 'rest', 'grind', 'permit'];
  const RWHY = { photo: 'butuh foto bukti', leave: 'pakai tombol Berangkat', close: 'lewat Tutup Hari', sleep: 'pakai tombol Tidur sekarang' };
  const BLK = { pagi: 'Pagi', siang: 'Siang', malam: 'Malam' };
  // Nama rutin dicocokkan tanpa beda huruf besar/kecil dan tanpa emoji.
  let EMO; try { EMO = new RegExp('[\\p{Extended_Pictographic}\\u{1F1E6}-\\u{1F1FF}\\u{1F3FB}-\\u{1F3FF}\\u200D\\uFE0E\\uFE0F\\u20E3]', 'gu'); } catch (e) { EMO = /[\u2190-\u2BFF\u2600-\u27BF\u200D\uFE0E\uFE0F\u20E3]|[\uD83C-\uD83E][\uDC00-\uDFFF]/g; }
  const nm = v => str(v).replace(EMO, ' ').toLowerCase().replace(/\s+/g, ' ').trim();

  /* ------------------------------------------------------------------ membaca isi */
  function normDate(v) {
    const s = low(v); if (!s) return '';
    if (s === 'hari ini' || s === 'today') return today();
    if (s === 'besok' || s === 'tomorrow') return addDays(today(), 1);
    if (s === 'lusa') return addDays(today(), 2);
    let m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/); if (m) return m[1] + '-' + pad(+m[2]) + '-' + pad(+m[3]);
    m = s.match(/^(\d{1,2})[/.-](\d{1,2})(?:[/.-](\d{2,4}))?$/); if (m) { const y = m[3] ? (m[3].length === 2 ? '20' + m[3] : m[3]) : today().slice(0, 4); return y + '-' + pad(+m[2]) + '-' + pad(+m[1]); }
    return '';
  }
  const normTime = v => { const m = str(v).match(/^(\d{1,2})[:.](\d{2})/); return m && +m[1] < 24 && +m[2] < 60 ? pad(+m[1]) + ':' + m[2] : ''; };
  function balanced(t, i) { // objek JSON dari posisi '{' sampai kurung tutupnya
    let d = 0, inS = false, e = false;
    for (let j = i; j < t.length; j++) {
      const c = t[j];
      if (inS) { if (e) e = false; else if (c === '\\') e = true; else if (c === '"') inS = false; continue; }
      if (c === '"') inS = true; else if (c === '{') d++; else if (c === '}') { d--; if (!d) return t.slice(i, j + 1); }
    }
    return '';
  }
  function extract(text) {
    const t = String(text || '').replace(/^\uFEFF/, '').trim(), P = s => { try { return JSON.parse(s); } catch (e) { return null; } };
    const good = o => o && typeof o === 'object' && !Array.isArray(o) && (o.schema || Array.isArray(o.actions) || Array.isArray(o.questions));
    let o = P(t); if (good(o)) return o;
    const re = /```(?:json)?\s*([\s\S]*?)```/gi; let m;
    while ((m = re.exec(t))) { o = P(m[1].trim()); if (good(o)) return o; }
    for (let i = t.indexOf('{'), n = 0; i >= 0 && n < 80; i = t.indexOf('{', i + 1), n++) { const b = balanced(t, i); if (b) { o = P(b); if (good(o)) return o; } }
    return null;
  }
  const hash = s => { let h = 5381; for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return (h >>> 0).toString(36) + '_' + s.length; };
  function seen() { try { return JSON.parse(localStorage.getItem(KEY) || '{}').files || {}; } catch (e) { return {}; } }
  function markSeen(h) { try { const f = seen(); f[h] = now(); const ks = Object.keys(f).sort((a, b) => f[b] - f[a]).slice(0, 60), o = {}; ks.forEach(k => { o[k] = f[k]; }); localStorage.setItem(KEY, JSON.stringify({ files: o })); } catch (e) { } }

  const projects = () => ST().projectsList || [];
  function findProject(name) {
    const n = low(name).replace(/^proyek:\s*/, ''); if (!n) return null;
    const L = projects();
    return L.find(p => low(p.name) === n) || L.find(p => low(p.name).replace(/^[a-z0-9]{1,3}:\s*/, '') === n) || (L.filter(p => low(p.name).indexOf(n) >= 0 || n.indexOf(low(p.name)) >= 0).length === 1 ? L.find(p => low(p.name).indexOf(n) >= 0 || n.indexOf(low(p.name)) >= 0) : null);
  }
  const allSteps = p => (p.phases || []).reduce((a, ph) => a.concat((ph.steps || []).map(s => ({ s, ph }))), []);
  const findStep = (p, text) => { const n = low(text); const L = allSteps(p); return L.find(x => low(x.s.text) === n) || (L.filter(x => low(x.s.text).indexOf(n) >= 0).length === 1 ? L.find(x => low(x.s.text).indexOf(n) >= 0) : null); };

  /* ------------------------------------------------------------------ rutin (Rutin & Zona Rumah) */
  const RU = () => window.LO_RUTIN || null;
  function rutinList(d) { try { const R = RU(); return R && typeof R.items === 'function' && ST().rutin ? R.items(d) : []; } catch (e) { return []; } }
  // {it, here}: here = rutin itu berlaku pada tanggal d (item hari kerja tidak muncul di hari libur).
  function findRutin(name, d) {
    const n = nm(name); if (!n) return null;
    const eq = it => nm(it.name) === n || nm(it.base) === n, L = rutinList(d), hit = L.find(it => nm(it.name) === n) || L.find(eq);
    if (hit) return { it: hit, here: true };
    for (let k = 1; k <= 7; k++) { const o = rutinList(addDays(d, k)).find(eq) || rutinList(addDays(d, -k)).find(eq); if (o) return { it: o, here: false }; }
    return null;
  }
  const rutinTicked = (d, id) => { const r = ST().rutin; return !!(r && r.days && r.days[d] && r.days[d].it && r.days[d].it[id]); };
  // Status satu usulan rutin. user = pilihan dibuat sendiri lewat daftar, jadi boleh langsung dicentang.
  function rutinCheck(it, user) {
    const a = it.a, d = a.date, t = today(), R = RU();
    it.ro = false; it.warn = '';
    if (!R || !ST().rutin) { it.on = false; it.ro = true; it.warn = 'Fitur Rutin belum dipakai di HP ini.'; return; }
    if (it.rid === '__new') {
      if (!user) it.on = false;
      it.warn = 'Belum ada rutin bernama "' + a.name + '". Tambah sebagai rutin baru? Centang kalau setuju, atau pilih rutin yang cocok di daftar.';
      return;
    }
    const x = rutinList(d).find(r => r.id === it.rid);
    if (!x) { it.on = false; it.ro = true; it.warn = 'Rutin ini tidak dijadwalkan pada ' + dShort(d) + '.'; return; }
    let st = {}; try { st = R.status(d, x) || {}; } catch (e) { }
    if (!a.done) { it.on = false; it.ro = true; it.warn = st.done ? 'Sudah tercentang di LIFE OS; tidak diubah.' : 'Belum dilakukan menurut AI; tidak ada yang diubah.'; return; }
    if (st.done || rutinTicked(d, x.id)) { it.on = false; it.ro = true; it.warn = 'Sudah tercentang.'; return; }
    if (d > t) { it.on = false; it.ro = true; it.warn = 'Tanggalnya belum tiba.'; return; }
    if (d < t) { it.on = false; it.ro = true; it.warn = 'Hari sudah lewat: rutin hanya bisa dicentang di hari yang sama.'; return; }
    if (RTICK.indexOf(x.type) < 0 && !x.custom) { it.on = false; it.ro = true; it.warn = 'Yang ini dicentang langsung di tab Rutin (' + (RWHY[x.type] || 'perlu langkah khusus') + ').'; return; }
    it.on = true;
  }
  const rutinName = it => { if (it.rid === '__new') return it.a.name; const x = rutinList(it.a.date).find(r => r.id === it.rid); return x ? x.name : it.a.name; };

  // Usulan → item tinjauan: {type, a (aksi asli, bisa diubah), on, warn, label, sub}
  function review(U) {
    const items = [];
    (Array.isArray(U.actions) ? U.actions : []).forEach((raw, i) => {
      // Satu usulan yang rusak atau jenisnya tidak dikenal tidak boleh menggagalkan seluruh paket.
      try { review1(raw, i, items); } catch (e) { items.push({ i, type: 'x', a: raw && typeof raw === 'object' ? Object.assign({}, raw) : { text: str(raw) }, on: false, warn: 'Usulan tidak bisa dibaca, dilewati: ' + str(raw && raw.type) }); }
    });
    return items;
  }
  function review1(raw, i, items) {
    const s = ST();
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) { items.push({ i, type: 'x', a: { text: str(raw) }, on: false, warn: 'jenis tidak dikenal: ' + (str(raw) || '(kosong)') }); return; }
    {
      const type = low(raw.type).replace('to-do', 'todo'), a = Object.assign({}, raw);
      if (!TL[type]) { items.push({ i, type: 'x', a, on: false, warn: 'jenis tidak dikenal: ' + (str(raw.type) || '(tanpa type)') }); return; }
      if (type === 'rutin') { reviewRutin(raw, i, items); return; }
      const it = { i, type, a, on: true, warn: '' };
      if (type === 'todo' || type === 'jadwal' || type === 'deadline') a.date = normDate(a.date) || today();
      if (type === 'jadwal' || type === 'deadline') a.time = normTime(a.time);
      if (type === 'todo') { a.text = str(a.text); if ((s.todos || []).some(x => x && low(x.text) === low(a.text) && x.date === a.date)) { it.on = false; it.warn = 'Sudah ada di to-do ' + dShort(a.date) + '.'; } }
      if (type === 'jadwal') { a.title = str(a.title || a.text); if (!a.time) it.warn = 'Jamnya kosong; tetap masuk tanpa jam.'; if ((s.scheduled || []).some(x => x && x.date === a.date && low(x.title) === low(a.title))) { it.on = false; it.warn = 'Sudah ada di jadwal.'; } }
      if (type === 'deadline') { a.text = str(a.text || a.title); if ((s.quickCaptures || []).some(x => x && x.cat === 'deadline' && low(x.text) === low(a.text) && (x.deadlineDate || x.date) === a.date)) { it.on = false; it.warn = 'Deadline ini sudah ada.'; } }
      if (type === 'capture') {
        const c0 = low(a.cat); a.cat = CAPA[c0] || 'idea'; a.text = str(a.text);
        if (c0 && !CAPA[c0]) it.warn = 'Kategori "' + str(raw.cat) + '" tidak dikenal, jadi Ide.';
        if ((s.quickCaptures || []).some(x => x && low(x.text) === low(a.text))) { it.on = false; it.warn = 'Catatan yang sama sudah ada.'; }
      }
      if (type === 'jurnal') {
        const k0 = low(a.kind); a.kind = JKA[k0] || 'refleksi'; a.date = normDate(a.date) || today(); a.title = str(a.title); a.text = str(a.text || a.body); a.source = str(a.source);
        if (!JKA[k0]) it.warn = (k0 ? 'Jenis jurnal "' + str(raw.kind) + '" tidak dikenal' : 'Jenis jurnal kosong') + ', jadi Refleksi.';
        if ((s.jurnalAi || []).some(x => x && x.kind === a.kind && x.date === a.date && low(x.text) === low(a.text))) { it.on = false; it.warn = 'Entri jurnal yang sama sudah ada.'; }
      }
      if (type === 'might') { a.text = str(a.text); if ((s.mightDos || []).some(x => x && low(x.text) === low(a.text))) { it.on = false; it.warn = 'Sudah ada di Might-do.'; } }
      if (type === 'aksi') {
        a.text = str(a.text);
        const el = $('abcTarget'), cur = el ? str(el.value) : str(s.abcDraft);
        if (s.activeTimer || s.pendingReport) it.warn = 'Sesi sedang berjalan/menunggu laporan, jadi masuk sebagai to-do hari ini.';
        // Tidak menimpa diam-diam: kalau kolom aksi sudah berisi hal lain, baru diganti kalau kamu centang sendiri.
        else if (cur && low(cur) !== low(a.text)) { it.on = false; it.warn = 'Kolom aksi sudah berisi "' + cur + '". Centang kalau mau menggantinya.'; }
      }
      if (type === 'grind') {
        const g = s.grindDraft, cur = g && typeof g === 'object' ? str(g.task || g.win || g.e1) : '';
        if (cur && low(str(g.task)) !== low(str(a.task || a.text))) { it.on = false; it.warn = 'Menggantikan rencana GRIND yang sekarang ("' + cur + '"). Centang kalau mau menggantinya.'; }
      }
      if (type === 'proyek' || type === 'masalah' || type === 'grind' || type === 'bedah') {
        if (type !== 'grind' && type !== 'bedah') { const p = findProject(a.project); it.pid = p ? p.id : (a.new ? '__new' : ''); if (!p && !it.pid) { it.on = false; it.warn = 'Proyek "' + str(a.project) + '" tidak ditemukan. Pilih proyeknya.'; } }
      }
      if (type === 'pengingat') { a.time = normTime(a.time) || '09:00'; a.text = str(a.text || a.title); a.rep = { sekali: 'sekali', harian: 'harian', 'hari-kerja': 'kerja', kerja: 'kerja' }[low(a.repeat || a.rep)] || (a.date ? 'sekali' : 'harian'); if (a.rep === 'sekali') a.date = normDate(a.date) || today(); }
      if ((type === 'todo' || type === 'aksi' || type === 'capture' || type === 'might' || type === 'jurnal') && !a.text) { it.on = false; it.warn = 'Teksnya kosong.'; }
      items.push(it);
    }
  }
  // Satu usulan rutin bisa berisi beberapa item: setiap item jadi satu baris tinjauan sendiri.
  function reviewRutin(raw, i, items) {
    const d = normDate(raw.date) || today(), src = str(raw.source);
    let L = Array.isArray(raw.items) ? raw.items : (raw.name != null || raw.text != null ? [{ name: raw.name != null ? raw.name : raw.text, done: raw.done }] : []);
    if (!L.length) { items.push({ i, type: 'x', a: Object.assign({}, raw), on: false, warn: 'Usulan rutin tanpa daftar item, dilewati.' }); return; }
    L.forEach(x => {
      const o = x && typeof x === 'object' ? x : { name: x, done: true };
      const a = { name: str(o.name != null ? o.name : o.text), done: o.done == null ? true : !!o.done && low(o.done) !== 'false', date: d, source: src, blok: BLK[low(o.blok || o.block)] ? low(o.blok || o.block) : (BLK[low(raw.blok || raw.block)] ? low(raw.blok || raw.block) : 'siang'), note: str(o.note) };
      const it = { i, type: 'rutin', a, on: false, warn: '', rid: '' };
      if (!a.name) { it.ro = true; it.warn = 'Nama rutinnya kosong.'; items.push(it); return; }
      const f = findRutin(a.name, d);
      if (f && f.here) it.rid = f.it.id;
      else if (f) { it.rid = f.it.id; it.pick = true; }
      else { it.rid = '__new'; it.pick = true; }
      rutinCheck(it, false);
      items.push(it);
    });
  }
  function mainText(it) {
    const a = it.a;
    switch (it.type) {
      case 'jadwal': return a.title;
      case 'proyek': return str(a.project) + (a.nextStep ? ' → ' + str(a.nextStep) : '');
      case 'masalah': return str(a.problem || a.text);
      case 'grind': return str(a.task || a.text) || 'Rencana GRIND';
      case 'bedah': return str(a.title) || 'Sesi Bedah dari AI';
      case 'selesai': return str(a.note || a.text || a.ref);
      case 'rutin': return it.rid === '__new' ? a.name : rutinName(it);
      default: return str(a.text);
    }
  }
  function subText(it) {
    const a = it.a, P = it.pid && it.pid !== '__new' ? (projects().find(p => p.id === it.pid) || {}).name : '';
    switch (it.type) {
      case 'todo': return dShort(a.date) + (a.estMin ? ' · ' + a.estMin + ' menit' : '') + (Array.isArray(a.steps) && a.steps.length ? ' · ' + a.steps.length + ' langkah' : '');
      case 'jadwal': case 'deadline': return dShort(a.date) + (a.time ? ' · ' + a.time.replace(':', '.') : '');
      case 'proyek': return (it.pid === '__new' ? 'Proyek baru' : 'Proyek: ' + P) + (a.progress != null ? ' · progres menurut AI ' + a.progress + '%' : '') + ((a.addSteps || []).length ? ' · +' + a.addSteps.length + ' langkah' : '') + ((a.doneSteps || []).length ? ' · ' + a.doneSteps.length + ' ditandai selesai' : '');
      case 'masalah': return (P ? 'Proyek: ' + P + ' · ' : '') + (a.solved ? 'Tertangani' : 'Masih terbuka') + (a.solution ? ' · ' + str(a.solution) : '');
      case 'grind': return ['win', 'pareto', 'route', 'friction'].filter(k => str(a[k])).map(k => k.toUpperCase()).join(' · ');
      case 'bedah': return Object.keys(a.answers || {}).length + ' jawaban';
      case 'capture': return CAPC[a.cat] || 'Ide';
      case 'rutin': return dShort(a.date) + ' · ' + (a.done ? 'sudah dilakukan' : 'belum dilakukan') + (a.source ? ' · dari ' + a.source : '') +
        (it.rid === '__new' ? ' · rutin baru, blok ' + BLK[a.blok] + (a.done && a.date === today() ? ', langsung dicentang' : '') : (nm(a.name) !== nm(rutinName(it)) ? ' · AI menulis "' + a.name + '"' : ''));
      case 'jurnal': return JK[a.kind] + ' · ' + dShort(a.date) + (a.title ? ' · ' + a.title : '') + ' · dari AI' + (a.source ? ' (' + a.source + ')' : '');
      case 'selesai': return 'ref ' + str(a.ref);
      case 'pengingat': return a.time.replace(':', '.') + ' · ' + ({ sekali: 'sekali ' + (a.date ? dShort(a.date) : ''), harian: 'setiap hari', kerja: 'hari kerja' }[a.rep] || a.rep);
      case 'aksi': return 'Jadi aksi selanjutnya di Kokpit';
      default: return '';
    }
  }

  /* ------------------------------------------------------------------ menerapkan (dengan urung) */
  const rm = (arr, id) => { const i = (arr || []).findIndex(x => x && x.id === id); if (i >= 0) arr.splice(i, 1); };
  const fire = el => { try { el.dispatchEvent(new Event('input', { bubbles: true })); } catch (e) { } };
  function activePhase(p) {
    p.phases = Array.isArray(p.phases) ? p.phases : [];
    let ph = p.phases.find(x => (x.steps || []).some(s => !s.done && s.st !== 'batal')) || p.phases[p.phases.length - 1];
    if (!ph) { ph = { id: uid('ph'), name: 'Fase 1', steps: [] }; p.phases.push(ph); }
    ph.steps = Array.isArray(ph.steps) ? ph.steps : [];
    return ph;
  }
  function newProject(name) {
    const p = { id: uid('proj'), name: str(name) || 'Proyek baru', description: '', endGoal: '', doneCriteria: '', phases: [{ id: uid('ph'), name: 'Fase 1', steps: [] }], captures: [], problems: [], updates: [] };
    ST().projectsList.push(p); return p;
  }
  function pct(p) { try { return calcProjectProgress(p).pct; } catch (e) { const L = allSteps(p).filter(x => x.s.st !== 'batal'); return L.length ? Math.round(L.filter(x => x.s.done).length * 100 / L.length) : 0; } }
  function apply1(it) {
    const s = ST(), a = it.a, U = [];
    const t = it.type === 'aksi' && (s.activeTimer || s.pendingReport) ? 'todo' : it.type;
    if (t === 'aksi') {
      const el = $('abcTarget'); if (!el) return { u: () => { }, d: 'Kolom aksi tidak ditemukan' };
      const prev = el.value, prevD = s.abcDraft; el.value = a.text; fire(el); if (!s.activeTimer) s.abcDraft = a.text;
      return { u: () => { el.value = prev; fire(el); if (!s.activeTimer) { if (prevD === undefined) delete s.abcDraft; else s.abcDraft = prevD; } }, d: 'Aksi selanjutnya: ' + a.text };
    }
    if (t === 'todo') {
      s.todos = s.todos || [];
      const x = { id: uid('td'), date: a.date || today(), text: a.text, estMin: Math.max(5, Math.min(240, +a.estMin || 20)), done: false, via: 'ai' };
      if (Array.isArray(a.steps) && a.steps.length) x.steps = a.steps.map(v => ({ id: uid('c'), text: str(v && v.text || v), lvl: 0, done: false })).filter(v => v.text);
      s.todos.unshift(x); return { u: () => rm(s.todos, x.id), d: 'To-do ' + dShort(x.date) + ': ' + x.text };
    }
    if (t === 'jadwal') {
      s.scheduled = s.scheduled || [];
      const x = { id: uid('sc'), date: a.date, time: a.time || '', title: a.title, via: 'ai' }; s.scheduled.push(x);
      return { u: () => rm(s.scheduled, x.id), d: 'Jadwal ' + dShort(x.date) + (x.time ? ' ' + x.time.replace(':', '.') : '') + ': ' + x.title };
    }
    if (t === 'deadline') {
      s.quickCaptures = s.quickCaptures || []; s.scheduled = s.scheduled || [];
      const tm = a.time || '15:00', q = { id: uid('qc'), cat: 'deadline', text: a.text, date: a.date, time: tm, deadlineDate: a.date, deadlineTime: tm, via: 'ai' }, sc = { id: uid('sc'), date: a.date, time: tm, title: a.text, via: 'ai' };
      s.quickCaptures.unshift(q); s.scheduled.push(sc);
      return { u: () => { rm(s.quickCaptures, q.id); rm(s.scheduled, sc.id); }, d: 'Deadline ' + dShort(a.date) + ' ' + tm.replace(':', '.') + ': ' + a.text };
    }
    if (t === 'capture') {
      s.quickCaptures = s.quickCaptures || [];
      const q = { id: uid('qc'), cat: a.cat || 'idea', text: a.text, date: today(), time: nowHM(), via: 'ai' }; s.quickCaptures.unshift(q);
      return { u: () => rm(s.quickCaptures, q.id), d: (CAPC[q.cat] || 'Capture') + ': ' + q.text };
    }
    if (t === 'might') {
      s.mightDos = s.mightDos || [];
      const m = { id: uid('md'), text: a.text, via: 'ai' }; s.mightDos.unshift(m);
      return { u: () => rm(s.mightDos, m.id), d: 'Might-do: ' + m.text };
    }
    if (t === 'proyek') {
      let p = it.pid && it.pid !== '__new' ? projects().find(x => x.id === it.pid) : null, made = false;
      if (!p) { p = newProject(a.project); made = true; U.push(() => rm(s.projectsList, p.id)); }
      (Array.isArray(a.doneSteps) ? a.doneSteps : []).forEach(v => { const f = findStep(p, str(v && v.text || v)); if (f && !f.s.done) { f.s.done = true; U.push(() => { f.s.done = false; }); } });
      const ph = activePhase(p), add = [];
      (Array.isArray(a.addSteps) ? a.addSteps : []).concat(a.nextStep && !findStep(p, a.nextStep) ? [a.nextStep] : []).forEach(v => {
        const txt = str(v && v.text || v); if (!txt || findStep(p, txt) || add.some(x => low(x.text) === low(txt))) return;
        const st = { id: uid('st'), text: txt, done: false }; add.push(st);
      });
      if (add.length) {
        const first = ph.steps.findIndex(x => !x.done && x.st !== 'batal'), isNext = a.nextStep && low(add[add.length - 1].text) === low(a.nextStep);
        if (isNext) { const nx = add.pop(); ph.steps.splice(first >= 0 ? first : ph.steps.length, 0, nx); U.push(() => rm(ph.steps, nx.id)); }
        add.forEach(st => { ph.steps.push(st); U.push(() => rm(ph.steps, st.id)); });
      }
      p.updates = Array.isArray(p.updates) ? p.updates : [];
      const up = { id: uid('u'), timestamp: today() + ' ' + nowHM(), pct: pct(p), text: '[AI] ' + (a.progress != null ? 'Progres menurut AI ' + a.progress + '%. ' : '') + (a.nextStep ? 'Langkah berikutnya: ' + str(a.nextStep) + '. ' : '') + str(a.note || '') };
      p.updates.unshift(up); U.push(() => rm(p.updates, up.id));
      return { u: () => U.reverse().forEach(f => f()), d: (made ? 'Proyek baru: ' : 'Proyek ') + p.name + ' · progres ' + up.pct + '%' };
    }
    if (t === 'masalah') {
      let p = it.pid && it.pid !== '__new' ? projects().find(x => x.id === it.pid) : null;
      if (!p) { p = newProject(a.project); U.push(() => rm(s.projectsList, p.id)); }
      p.problems = Array.isArray(p.problems) ? p.problems : [];
      const txt = str(a.problem || a.text), f = p.problems.find(x => low(x.problem).indexOf(low(txt)) >= 0 || low(txt).indexOf(low(x.problem)) >= 0);
      if (f) { const prev = { solution: f.solution, solved: f.solved }; if (a.solution) { const o = str(f.solution), n = str(a.solution); f.solution = o && low(o).indexOf(low(n)) < 0 ? o + ' · ' + n : (o || n); } if (a.solved != null) f.solved = !!a.solved; U.push(() => { f.solution = prev.solution; f.solved = prev.solved; }); }
      else { const pr = { id: uid('pr'), problem: txt, solution: str(a.solution), solved: !!a.solved }; p.problems.unshift(pr); U.push(() => rm(p.problems, pr.id)); }
      return { u: () => U.reverse().forEach(f => f()), d: 'Masalah ' + (a.solved ? 'tertangani' : 'dicatat') + ' di ' + p.name + ': ' + txt };
    }
    if (t === 'grind') {
      const prev = s.grindDraft ? JSON.parse(JSON.stringify(s.grindDraft)) : null, e = Array.isArray(a.easy) ? a.easy : [a.easy, a.e2, a.e3];
      s.grindDraft = { task: str(a.task || a.text), win: str(a.win), pareto: str(a.pareto), route: str(a.route), friction: str(a.friction), e1: str(e[0] || a.e1), e2: str(e[1] || a.e2), e3: str(e[2] || a.e3), baby: Array.isArray(a.baby) ? a.baby.map(str).filter(Boolean).join('\n') : str(a.baby) };
      return { u: () => { s.grindDraft = prev; }, d: 'GRIND disiapkan: ' + (s.grindDraft.task || '-') };
    }
    if (t === 'bedah') {
      s.dbSessions = s.dbSessions || [];
      const ans = {}; Object.keys(a.answers || {}).forEach(k => { if (str(a.answers[k])) ans[k] = String(a.answers[k]); });
      const b = { id: uid('db'), title: str(a.title) || 'Sesi Bedah dari AI', answers: ans, via: 'ai' }, prevA = s.activeDbSessionId;
      s.dbSessions.push(b); s.activeDbSessionId = b.id;
      return { u: () => { rm(s.dbSessions, b.id); s.activeDbSessionId = prevA; }, d: 'Sesi Bedah: ' + b.title + ' (' + Object.keys(ans).length + ' jawaban)' };
    }
    if (t === 'selesai') {
      const ref = str(a.ref), m = ref.match(/^(todo|jadwal|might|cap):(.+)$/), note = str(a.note || a.text);
      const arr = m && { todo: s.todos, jadwal: s.scheduled, cap: s.quickCaptures }[m[1]], x = arr && arr.find(y => y && y.id === m[2]);
      if (x && (m[1] === 'todo' || m[1] === 'jadwal')) { const prev = x.done; x.done = true; return { u: () => { x.done = prev; }, d: 'Ditandai selesai: ' + (x.text || x.title) }; }
      s.quickCaptures = s.quickCaptures || [];
      const q = { id: uid('qc'), cat: 'penting', text: '✅ Tertangani' + (x ? ' (' + (x.text || x.title || ref) + ')' : ref ? ' (' + ref + ')' : '') + ': ' + note, date: today(), time: nowHM(), via: 'ai' };
      s.quickCaptures.unshift(q); return { u: () => rm(s.quickCaptures, q.id), d: 'Dicatat tertangani: ' + note };
    }
    if (t === 'rutin') {
      const R = RU(); if (!R || !s.rutin) return { u: () => { }, d: '' };
      const r = R.S(), d = a.date; let rid = it.rid, made = null, x = null;
      if (rid === '__new') {
        // Rutin opsional baru (tidak wajib, tanpa denda), berlaku setiap hari. Ikut juga ke pengaturan yang dijadwalkan untuk besok.
        made = { id: uid('rc'), name: a.name, blok: BLK[a.blok] ? a.blok : 'siang', ic: '⭐', wajib: false, fine: 0, work: false, via: 'ai' };
        r.custom.push(made); if (r.next && Array.isArray(r.next.custom)) r.next.custom.push(JSON.parse(JSON.stringify(made)));
        rid = made.id;
        U.push(() => { rm(r.custom, made.id); if (r.next && Array.isArray(r.next.custom)) rm(r.next.custom, made.id); });
      }
      if (a.done && d === today() && !rutinTicked(d, rid)) {
        const had = !!r.days[d];
        try { R.tick(rid, { via: 'ai', src: a.source || 'AI' }); } catch (e) { r.days[d] = r.days[d] || { it: {} }; r.days[d].it[rid] = { at: now(), via: 'ai', src: a.source || 'AI' }; }
        x = r.days[d] && r.days[d].it ? r.days[d].it[rid] : null;
        U.push(() => {
          const q = r.days[d]; if (!q || !q.it || q.it[rid] !== x) return; // sudah diubah sendiri sesudahnya: biarkan
          if (d === today()) { try { R.untick(rid); } catch (e) { delete q.it[rid]; } } else delete q.it[rid];
          const q2 = r.days[d]; if (!had && q2 && q2.it && !Object.keys(q2.it).length && Object.keys(q2).length === 1) delete r.days[d];
        });
      }
      try { R.render(); } catch (e) { }
      return { u: () => { U.reverse().forEach(f => f()); try { R.render(); } catch (e) { } }, d: made ? 'Rutin baru: ' + a.name + (x ? ' (dicentang hari ini)' : '') : 'Rutin dicentang: ' + rutinName(it) };
    }
    if (t === 'jurnal') {
      const fresh = !Array.isArray(s.jurnalAi); if (fresh) s.jurnalAi = [];
      const j = { id: uid('jr'), kind: JK[a.kind] ? a.kind : 'refleksi', date: a.date || today(), title: str(a.title), text: str(a.text), source: str(a.source), at: now(), via: 'ai' };
      s.jurnalAi.push(j);
      return { u: () => { rm(s.jurnalAi, j.id); if (fresh && !s.jurnalAi.length) delete s.jurnalAi; }, d: JK[j.kind] + ' (dari AI) ' + dShort(j.date) + ': ' + (j.title || j.text.slice(0, 60)), j: 1 };
    }
    if (t === 'pengingat') {
      if (!window.LO_INGAT) return { u: () => { }, d: 'Pengingat tidak tersedia' };
      const id = LO_INGAT.add({ text: a.text, time: a.time, rep: a.rep, date: a.date, note: a.note });
      return { u: () => LO_INGAT.remove(id), d: 'Pengingat ' + a.time.replace(':', '.') + ': ' + a.text };
    }
    return { u: () => { }, d: '' };
  }
  function refresh() {
    ['renderTodos', 'renderQuickCaptures', 'renderMonthCalendar', 'renderProjectWorkspace', 'renderDbQuestions', 'renderDbSummary', 'renderSelectedDaySummary', 'renderLogsAndCalendar', 'renderWoopBanner']
      .forEach(n => { try { if (typeof window[n] === 'function') window[n](); } catch (e) { } });
    try { if (window.LO_SOROT) LO_SOROT.render(true); } catch (e) { }
    try { if (window.LO_INGAT) LO_INGAT.plan(true); } catch (e) { }
  }
  function applyAll() {
    const s = ST(), done = [], undo = []; let jn = 0;
    ORDER.forEach(type => V.items.filter(it => it.on && it.type === type).forEach(it => { try { const r = apply1(it); if (r) { undo.push(r.u); if (r.d) done.push(r.d); if (r.j) jn++; } } catch (e) { } }));
    V.jn = jn;
    const ans = V.U && Array.isArray(V.U.questions) ? V.U.questions : [];
    ans.forEach((q, i) => {
      const v = str(V.answers[i]); if (!v) return;
      s.quickCaptures = s.quickCaptures || [];
      const qc = { id: uid('qc'), cat: 'penting', text: 'JAWABAN ' + str(q.id || 'k' + (i + 1)) + ': ' + v + (q.text ? ' — (' + str(q.text) + ')' : ''), date: today(), time: nowHM(), via: 'ai' };
      s.quickCaptures.unshift(qc); undo.push(() => rm(s.quickCaptures, qc.id)); done.push('Jawaban ' + str(q.id || 'k' + (i + 1)) + ': ' + v);
    });
    try { saveState(); } catch (e) { }
    refresh();
    if (V.h) markSeen(V.h);
    V.undo = undo; V.done = done; V.step = 2; paint();
    toast(done.length ? done.length + ' perubahan masuk ke LIFE OS.' : 'Tidak ada yang dimasukkan.');
  }
  function undoAll() {
    (V.undo || []).slice().reverse().forEach(f => { try { f(); } catch (e) { } });
    try { saveState(); } catch (e) { }
    refresh(); V.undo = []; toast('Semua perubahan dari paket ini diurungkan.'); close();
  }

  /* ------------------------------------------------------------------ tampilan */
  let V = null;
  const IC = { x: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>', check: '<path d="M20 6 9 17l-5-5"/>', back: '<path d="m15 18-6-6 6-6"/>', file: '<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/>', pen: '<path d="M12 20h9"/><path d="M16.38 3.62a1 1 0 0 1 3 3L7.37 18.64a2 2 0 0 1-.85.5l-2.87.84a.5.5 0 0 1-.62-.62l.84-2.87a2 2 0 0 1 .5-.85z"/>' };
  const ic = (n, s) => '<svg width="' + (s || 18) + '" height="' + (s || 18) + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + IC[n] + '</svg>';
  const cb = (on, attrs, label) => '<button type="button" class="jb-cb' + (on ? ' on' : '') + '" role="checkbox" aria-checked="' + !!on + '" aria-label="' + esc(label) + '" ' + attrs + '>' + (on ? ic('check', 15) : '') + '</button>';
  function sheet() {
    let m = $('trSheet'); if (m) return m;
    m = document.createElement('div');
    m.id = 'trSheet'; m.className = 'jb'; m.setAttribute('role', 'dialog'); m.setAttribute('aria-modal', 'true'); m.setAttribute('aria-labelledby', 'trTitle');
    m.innerHTML = '<div class="jb-top"><button type="button" class="jb-x" data-tr="close" aria-label="Batal dan tutup">' + ic('x', 22) + '</button><div class="jb-tt"><b id="trTitle">Terima dari AI</b><small id="trSub"></small></div></div>' +
      '<div class="jb-body" id="trBody"></div><div class="jb-foot" id="trFoot"></div><input type="file" id="trFile" accept=".json,application/json,text/plain,.txt,.md" hidden>';
    document.body.appendChild(m);
    m.addEventListener('click', onClick);
    m.addEventListener('input', onInput);
    m.querySelector('#trFile').addEventListener('change', onFile);
    return m;
  }
  function paint() {
    sheet();
    $('trSub').textContent = ['Masukkan paket update dari AI', 'Tinjau usulan · centang yang setuju', 'Selesai'][V.step];
    $('trBody').innerHTML = [pIn, pReview, pDone][V.step]();
    $('trFoot').innerHTML = V.step === 0 ? '<button type="button" class="jb-b jb-sec" data-tr="close"><span>Batal</span></button><button type="button" class="jb-b jb-pri" data-tr="read"><span>Baca usulan</span></button>'
      : V.step === 1 ? '<button type="button" class="jb-b jb-sec" data-tr="back">' + ic('back') + '<span>Kembali</span></button><button type="button" class="jb-b jb-pri" data-tr="apply"' + (count() ? '' : ' disabled') + '><span>' + (count() ? 'Masukkan (' + count() + ')' : 'Belum ada yang dicentang') + '</span></button>'
        : '<button type="button" class="jb-b jb-sec" data-tr="undo"><span>Urungkan semua</span></button><button type="button" class="jb-b jb-pri" data-tr="close"><span>Selesai</span></button>';
  }
  const count = () => V.items.filter(it => it.on).length + V.answers.filter(v => str(v)).length;
  function pIn() {
    return '<p class="jb-lead">Masukkan hasil dari Claude Duet atau Gemini: file <b>lifeos-update-….json</b> dari folder Drive <b>LIFE OS › 2 · Untuk LIFE OS</b>, atau tempel jawabannya di bawah. Tidak ada yang berubah sebelum kamu menyetujuinya.</p>' +
      '<button type="button" class="jb-b jb-sec tr-pick" data-tr="pick">' + ic('file') + '<span>Pilih file dari HP atau Drive</span></button>' +
      (V.fileName ? '<div class="jb-note">File: <b>' + esc(V.fileName) + '</b></div>' : '') +
      '<label class="jb-h" for="trText">Atau tempel di sini</label><textarea class="jb-ta" id="trText" rows="8" placeholder="Tempel seluruh jawaban AI; LIFE OS mencari bagian JSON-nya sendiri.">' + esc(V.text) + '</textarea>' +
      (V.err ? '<div class="jb-warn"><span>' + V.err + '</span></div>' : '');
  }
  function pReview() {
    const U = V.U, groups = ORDER.concat(['x']).map(t => [t, V.items.filter(it => it.type === t)]).filter(g => g[1].length);
    let h = (V.again ? '<div class="jb-warn"><span>File ini sudah pernah dimasukkan. Yang sudah ada otomatis tidak dicentang.</span></div>' : '') +
      (str(U.summary) || str(U.notes) ? '<div class="jb-q"><small>Dari AI' + (U.createdAt ? ' · ' + esc(str(U.createdAt).slice(0, 16).replace('T', ' ')) : '') + '</small>' + esc(str(U.summary)) + (str(U.notes) ? '<br><br>' + esc(str(U.notes)) : '') + '</div>' : '');
    if (!groups.length && !(U.questions || []).length) h += '<div class="jb-empty">Paket ini tidak berisi usulan.</div>';
    groups.forEach(([t, L]) => {
      h += '<div class="jb-g"><div class="jb-gh"><b>' + (TL[t] || 'Dilewati') + '</b><small>' + L.filter(it => it.on).length + '/' + L.length + '</small></div>';
      L.forEach(it => {
        const k = V.items.indexOf(it), ed = V.edit === k;
        const canEd = ['todo', 'jadwal', 'deadline', 'capture', 'might', 'aksi', 'pengingat', 'jurnal'].indexOf(t) >= 0 || (t === 'rutin' && it.rid === '__new');
        h += '<div class="jb-it' + (it.on ? ' on' : '') + '">' + (t === 'x' || it.ro ? '<span class="jb-cb jb-cb-ro" aria-hidden="true"></span>' : cb(it.on, 'data-tr="tog" data-k="' + k + '"', (it.on ? 'Lepas: ' : 'Pilih: ') + mainText(it))) +
          '<div class="jb-itb"><div class="jb-itt"><span>' + esc(subText(it)) + '</span></div>' +
          (ed ? '<textarea class="jb-ta" id="trEd" rows="' + (t === 'jurnal' ? 8 : 3) + '" aria-label="Ubah usulan">' + esc(mainText(it)) + '</textarea><div class="jb-eda"><button type="button" class="jb-lk" data-tr="edok">Simpan</button><button type="button" class="jb-lk" data-tr="edno">Batal</button></div>'
            : '<div class="jb-itx">' + esc(mainText(it)) + '</div>' + (canEd ? '<button type="button" class="jb-lk jb-edb" data-tr="edit" data-k="' + k + '">' + ic('pen', 14) + ' Ubah</button>' : '')) +
          ((t === 'proyek' || t === 'masalah') ? '<label class="tr-sel">Masuk ke proyek <select class="jb-in" data-tr="proj" data-k="' + k + '">' + projects().map(p => '<option value="' + esc(p.id) + '"' + (it.pid === p.id ? ' selected' : '') + '>' + esc(p.name) + '</option>').join('') + '<option value="__new"' + (it.pid === '__new' ? ' selected' : '') + '>Buat proyek baru: ' + esc(str(it.a.project) || 'Proyek baru') + '</option>' + (it.pid ? '' : '<option value="" selected>Pilih…</option>') + '</select></label>' : '') +
          (t === 'rutin' && it.pick ? rutinSel(it, k) : '') +
          (it.warn ? '<em class="jb-bd">' + esc(it.warn) + '</em>' : '') + '</div></div>';
      });
      h += '</div>';
    });
    const Q = Array.isArray(U.questions) ? U.questions : [];
    if (Q.length) {
      h += '<div class="jb-h">Pertanyaan keputusan</div><p class="jb-lead">Jawaban yang diisi disimpan sebagai catatan <b>JAWABAN</b> dan ikut terkirim di laporan berikutnya.</p>';
      Q.forEach((q, i) => {
        h += '<div class="jb-g tr-q"><b>' + esc(str(q.id || 'k' + (i + 1))) + ' · ' + esc(str(q.text)) + '</b>' + (q.why ? '<small>' + esc(str(q.why)) + '</small>' : '') +
          (Array.isArray(q.options) && q.options.length ? '<div class="jb-chips">' + q.options.map(o => '<button type="button" class="jb-chip' + (str(V.answers[i]) === str(o) ? ' on' : '') + '" data-tr="opt" data-k="' + i + '" data-v="' + esc(str(o)) + '">' + esc(str(o)) + '</button>').join('') + '</div>' : '') +
          '<input class="jb-in" type="text" id="trA' + i + '" data-tr="ans" data-k="' + i + '" placeholder="Jawabanmu (boleh kosong)" value="' + esc(V.answers[i] || '') + '"></div>';
      });
    }
    return h;
  }
  // Daftar untuk mencocokkan nama rutin dari AI secara manual, atau menambahkannya sebagai rutin baru di blok pilihan.
  function rutinSel(it, k) {
    const L = rutinList(it.a.date), v = it.rid === '__new' ? '__new:' + it.a.blok : it.rid;
    return '<label class="tr-sel">Cocokkan dengan <select class="jb-in" data-tr="rmatch" data-k="' + k + '">' +
      ['pagi', 'siang', 'malam'].map(b => '<option value="__new:' + b + '"' + (v === '__new:' + b ? ' selected' : '') + '>➕ Rutin baru · ' + BLK[b] + '</option>').join('') +
      L.map(r => '<option value="' + esc(r.id) + '"' + (v === r.id ? ' selected' : '') + '>' + esc(r.name) + ' (' + esc(BLK[r.blok] || r.blok) + ')</option>').join('') +
      (it.rid !== '__new' && !L.some(r => r.id === it.rid) ? '<option value="' + esc(it.rid) + '" selected>' + esc(it.a.name) + ' (tidak dijadwalkan)</option>' : '') +
      '</select></label>';
  }
  function pDone() {
    const skip = V.items.filter(it => it.type === 'x');
    return '<p class="jb-lead">Sudah masuk ke LIFE OS:</p>' + (V.done.length ? '<div class="jb-g">' + V.done.map(d => '<div class="jb-rd"><span class="jb-rv">' + esc(d) + '</span></div>').join('') + '</div>' : '<div class="jb-empty">Tidak ada perubahan.</div>') +
      (V.jn ? '<button type="button" class="jb-b jb-sec tr-pick" data-tr="jurnal"><span>Buka Jurnal dari AI</span></button>' : '') +
      (skip.length ? '<div class="jb-h">Dilewati</div><div class="jb-g">' + skip.map(it => '<div class="jb-rd"><span class="jb-rv">' + esc(it.warn) + '</span></div>').join('') + '</div>' : '') +
      '<div class="jb-note">Salah masuk? Tekan <b>Urungkan semua</b> sebelum menutup layar ini.</div>';
  }
  function read() {
    const t = $('trText'); if (t) V.text = t.value;
    if (!str(V.text)) { V.err = 'Pilih file atau tempel jawaban AI dulu.'; return paint(); }
    const o = extract(V.text);
    if (!o) { V.err = 'Bagian JSON paket update tidak ditemukan. Minta AI: "Tuliskan Paket update lifeos.update/1 dalam satu blok JSON."'; return paint(); }
    if (o.schema === 'lifeos.context-bridge/1') { V.err = 'Ini file kiriman LIFE OS sendiri (lifeos-konteks), bukan hasil AI. Pilih file <b>lifeos-update-….json</b>.'; return paint(); }
    if (o.schema && o.schema !== 'lifeos.update/1') { V.err = 'Skema "' + esc(o.schema) + '" belum dikenal. Yang didukung: lifeos.update/1.'; return paint(); }
    V.U = o; V.items = review(o); V.answers = (o.questions || []).map(() => ''); V.h = hash(JSON.stringify(o)); V.again = !!seen()[V.h]; V.err = ''; V.step = 1; V.edit = null;
    paint(); const b = $('trBody'); if (b) b.scrollTop = 0;
  }
  function onInput(e) {
    const t = e.target;
    if (t.id === 'trText') V.text = t.value;
    if (t.getAttribute && t.getAttribute('data-tr') === 'ans') { V.answers[+t.getAttribute('data-k')] = t.value; const btn = document.querySelector('#trFoot [data-tr="apply"]'); if (btn) { btn.disabled = !count(); btn.querySelector('span').textContent = count() ? 'Masukkan (' + count() + ')' : 'Belum ada yang dicentang'; } }
  }
  function onFile(e) {
    const f = e.target.files && e.target.files[0]; if (!f) return;
    const r = new FileReader();
    r.onload = () => { V.text = String(r.result || ''); V.fileName = f.name; e.target.value = ''; const ta = $('trText'); if (ta) ta.value = V.text; read(); };
    r.onerror = () => { V.err = 'File tidak bisa dibaca.'; paint(); };
    r.readAsText(f);
  }
  function onClick(e) {
    const b = e.target.closest('[data-tr]'); if (!b) return;
    const a = b.getAttribute('data-tr'), k = +b.getAttribute('data-k');
    if (a === 'close') return close();
    if (a === 'pick') return $('trFile').click();
    if (a === 'read') return read();
    if (a === 'back') { V.step = 0; return paint(); }
    if (a === 'tog') { const it = V.items[k]; if (it && it.ro) { toast(it.warn); return; } if (it && (it.pid !== '' || (it.type !== 'proyek' && it.type !== 'masalah'))) { it.on = !it.on; } else if (it) toast('Pilih proyeknya dulu.'); return paint(); }
    if (a === 'edit') { V.edit = k; paint(); const t = $('trEd'); if (t) t.focus(); return; }
    if (a === 'edno') { V.edit = null; return paint(); }
    if (a === 'edok') {
      const it = V.items[V.edit], t = $('trEd');
      if (it && t) {
        const v = t.value.trim();
        if (it.type === 'rutin') { it.a.name = v; const f = v ? findRutin(v, it.a.date) : null; it.rid = f && f.here ? f.it.id : '__new'; rutinCheck(it, true); if (it.rid === '__new') it.on = !!v; }
        else { if (it.type === 'jadwal') it.a.title = v; else it.a.text = v; it.on = !!v; }
      }
      V.edit = null; return paint();
    }
    if (a === 'jurnal') return openJurnal();
    if (a === 'opt') { V.answers[k] = b.getAttribute('data-v'); return paint(); }
    if (a === 'apply') { if (!count()) return; return applyAll(); }
    if (a === 'undo') return undoAll();
  }
  document.addEventListener('change', e => {
    const t = e.target, w = t.getAttribute ? t.getAttribute('data-tr') : ''; if (!V || (w !== 'proj' && w !== 'rmatch')) return;
    const it = V.items[+t.getAttribute('data-k')]; if (!it) return;
    if (w === 'rmatch') {
      if (t.value.indexOf('__new:') === 0) { it.rid = '__new'; it.a.blok = t.value.slice(6); } else it.rid = t.value;
      rutinCheck(it, true); return paint();
    }
    it.pid = t.value; if (it.pid) { it.on = true; it.warn = ''; } paint();
  });
  function open(text) { closeJurnal(); V = { step: 0, text: typeof text === 'string' ? text : '', err: '', items: [], answers: [], U: null, fileName: '', edit: null, undo: [], done: [], jn: 0 }; sheet().classList.add('open'); document.documentElement.classList.add('jb-on'); paint(); if (V.text) read(); }
  function isOpen() { const m = $('trSheet'); return !!(m && m.classList.contains('open')); }
  function close() { const m = $('trSheet'); if (m) { m.classList.remove('open'); $('trBody').innerHTML = ''; } if (!document.querySelector('.jb.open')) document.documentElement.classList.remove('jb-on'); V = null; }

  /* ------------------------------------------------------------------ 📓 Jurnal dari AI (baca & hapus entri) */
  let J = null;
  const jList = () => (Array.isArray(ST().jurnalAi) ? ST().jurnalAi : []).filter(x => x && typeof x === 'object');
  function jSheet() {
    let m = $('jaSheet'); if (m) return m;
    m = document.createElement('div');
    m.id = 'jaSheet'; m.className = 'jb'; m.setAttribute('role', 'dialog'); m.setAttribute('aria-modal', 'true'); m.setAttribute('aria-labelledby', 'jaTitle');
    m.innerHTML = '<div class="jb-top"><button type="button" class="jb-x" data-ja="close" aria-label="Tutup">' + ic('x', 22) + '</button><div class="jb-tt"><b id="jaTitle">Jurnal dari AI</b><small>Entri dari Claude Duet atau Gemini, tersimpan terpisah</small></div></div>' +
      '<div class="jb-body" id="jaBody"></div><div class="jb-foot"><button type="button" class="jb-b jb-pri" data-ja="close"><span>Tutup</span></button></div>';
    document.body.appendChild(m);
    m.addEventListener('click', e => {
      const b = e.target.closest('[data-ja]'); if (!b) return;
      const a = b.getAttribute('data-ja');
      if (a === 'close') return closeJurnal();
      if (a === 'f') { J.f = b.getAttribute('data-v'); J.del = null; return jPaint(); }
      if (a === 'del') {
        const id = b.getAttribute('data-id');
        if (J.del !== id) { J.del = id; return jPaint(); }
        const L = ST().jurnalAi; rm(L, id); J.del = null;
        try { saveState(); } catch (x) { }
        toast('Entri jurnal dari AI dihapus.'); return jPaint();
      }
    });
    return m;
  }
  function jPaint() {
    const L = jList().slice().sort((x, y) => (y.date || '').localeCompare(x.date || '') || (+y.at || 0) - (+x.at || 0));
    const F = L.filter(x => J.f === 'all' || x.kind === J.f);
    let h = '<p class="jb-lead">Entri jurnal yang masuk lewat <b>Terima dari AI</b>. Disimpan terpisah, jadi tidak menimpa Jurnal VOMIT atau Revival Log-mu dan tidak dihitung sebagai isian kontrak. Ikut terkirim lagi di Bawa ke AI.</p>' +
      '<div class="jb-chips">' + [['all', 'Semua']].concat(Object.keys(JK).map(k => [k, JK[k]])).map(([k, l]) => '<button type="button" class="jb-chip' + (J.f === k ? ' on' : '') + '" data-ja="f" data-v="' + k + '">' + esc(l) + ' (' + (k === 'all' ? L.length : L.filter(x => x.kind === k).length) + ')</button>').join('') + '</div>';
    if (!F.length) h += '<div class="jb-empty">' + (L.length ? 'Tidak ada entri di jenis ini.' : 'Belum ada entri jurnal dari AI. Entri masuk lewat Terima dari AI (jenis jurnal).') + '</div>';
    F.forEach(x => {
      h += '<div class="jb-g ja-e"><div class="jb-gh"><b>' + esc(JK[x.kind] || 'Refleksi') + '</b><small>' + esc((x.date ? dShort(x.date) : '') + ' · dari AI' + (x.source ? ' · ' + x.source : '')) + '</small></div>' +
        (x.title ? '<div class="ja-t">' + esc(x.title) + '</div>' : '') + '<div class="jb-itx">' + esc(x.text) + '</div>' +
        '<button type="button" class="jb-lk ja-del' + (J.del === x.id ? ' on' : '') + '" data-ja="del" data-id="' + esc(x.id) + '">' + (J.del === x.id ? 'Ketuk lagi untuk menghapus' : 'Hapus') + '</button></div>';
    });
    $('jaBody').innerHTML = h;
  }
  // Dibuka di atas layar lain (mis. layar selesai Terima dari AI, supaya Urungkan semua tetap ada sesudah kembali).
  function openJurnal() { J = { f: 'all', del: null }; const m = jSheet(); document.body.appendChild(m); m.classList.add('open'); document.documentElement.classList.add('jb-on'); jPaint(); const b = $('jaBody'); if (b) b.scrollTop = 0; }
  function jOpen() { const m = $('jaSheet'); return !!(m && m.classList.contains('open')); }
  function closeJurnal() { const m = $('jaSheet'); if (m) { m.classList.remove('open'); $('jaBody').innerHTML = ''; } if (!document.querySelector('.jb.open')) document.documentElement.classList.remove('jb-on'); J = null; }

  const prevBack = window.AH_back;
  window.AH_back = function () {
    if (jOpen()) { closeJurnal(); return true; }
    if (isOpen()) { if (V && V.edit != null) { V.edit = null; paint(); } else if (V && V.step === 1) { V.step = 0; paint(); } else close(); return true; }
    return typeof prevBack === 'function' ? !!prevBack() : false;
  };
  window.LO_TERIMA = { open, close, isOpen, openJurnal, closeJurnal, _t: { extract, review, normDate, normTime, findProject, findRutin, nm, state: () => V, jstate: () => J } };
})();
