/* LIFE OS — Hubungkan aksi ke project, tugas, deadline, area, atau catatan.
   Tampil di bawah kolom aksi, baik di Komitmen maupun di "Aksi selanjutnya" laporan.
   Memakai tautan bawaan aplikasi, jadi pelacakannya ikut fitur yang sudah ada:
   - appState.linkedProjectId: sesi tercatat di project (Time Log berisi project, update progres di Roadmap).
   - appState.abcSource {type, id, text}: item jadi "sedang proses" saat sesi mulai; di laporan ada pilihan
     "Tandai … selesai juga". Tipe: step, todo, might, sched, qc, pcap, area. */
(function () {
  'use strict';
  const $ = id => document.getElementById(id);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const toast = m => { try { showToast(m); } catch (e) { } };
  const save = () => { try { saveState(); } catch (e) { } };
  const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  const todayStr = () => { try { return getTodayStr(); } catch (e) { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); } };
  const closed = (it, t) => { try { return itClosed(it, t); } catch (e) { return !!(it && it.done); } };
  const IC = { proj: '📁', step: '🗺️', todo: '📝', might: '💡', sched: '⏰', area: '🗂️', qc: '📥', pcap: '🧪' };
  const NM = { step: 'langkah roadmap', todo: 'to-do', might: 'might-do', sched: 'jadwal/deadline', area: 'item area', qc: 'catatan', pcap: 'catatan project' };
  const QC = { penting: '⭐', issue: '⚠️', idea: '💡' };
  const GROUPS = [['all', 'Semua'], ['proj', '📁 Project'], ['task', '📝 Tugas'], ['sched', '⏰ Deadline'], ['area', '🗂️ Area'], ['note', '📥 Catatan']];
  const SHEET = 'loLinkSheet', PEEK = 5;
  const wrap = (name, fn) => { const o = window[name]; if (typeof o !== 'function' || o.__lol) return; const w = function () { return fn.call(this, o, arguments); }; w.__lol = true; window[name] = w; };
  let st = { q: '', g: 'all', open: null };

  /* ---------------------------------------------------------------- data */
  const P = () => appState.projectsList || [];
  const projById = id => (id && P().find(p => p.id === id)) || null;
  function stepRef(id) { for (const p of P()) for (const ph of (p.phases || [])) { const s = (ph.steps || []).find(x => x.id === id); if (s) return { p, ph, s }; } return null; }
  function pcapRef(id) { for (const p of P()) { const c = (p.captures || []).find(x => x.id === id); if (c) return { p, c }; } return null; }
  function areaRef(id) { for (const a of (appState.areas || [])) { const i = (a.items || []).find(x => x.id === id); if (i) return { a, i }; } return null; }
  function getItem(type, id) { try { return window.IT ? IT.get(type, id) : null; } catch (e) { return null; } }
  const textOf = (type, it) => !it ? '' : (type === 'sched' || type === 'area') ? (it.title || '') : (it.text || '');
  function projOf(type, id, it, depth) {
    if (type === 'step') { const r = stepRef(id); return r && r.p; }
    if (type === 'pcap') { const r = pcapRef(id); return r && r.p; }
    if (type === 'area') return it && it.projectId ? projById(it.projectId) : null;
    const src = it && it.src ? String(it.src).split(':') : null;
    if (src && (depth || 0) < 2 && (src[0] === 'step' || src[0] === 'pcap')) return projOf(src[0], src[1], getItem(src[0], src[1]), (depth || 0) + 1);
    return null;
  }
  function pctOf(p) { try { return calcProjectProgress(p).pct; } catch (e) { return 0; } }
  function nextOf(p) { try { const n = calcProjectProgress(p).nextStep; return n && n.step; } catch (e) { return null; } }

  const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  function dayDiff(ds) { const a = new Date(todayStr() + 'T00:00:00'), b = new Date(ds + 'T00:00:00'); return Math.round((b - a) / 86400000); }
  function when(ds, tm) {
    if (!ds || !/^\d{4}-\d\d-\d\d$/.test(ds)) return null;
    const d = dayDiff(ds), p = ds.split('-').map(Number);
    const rel = d === 0 ? 'hari ini' : d === 1 ? 'besok' : d < 0 ? 'lewat ' + (-d) + ' hari' : d + ' hari lagi';
    return { txt: p[2] + ' ' + MON[p[1] - 1] + (tm ? ' ' + String(tm).replace(':', '.') : '') + ' · ' + rel, cls: d < 0 ? 'late' : (d <= 1 ? 'soon' : '') };
  }

  // Daftar item terbuka per kelompok. Tiap baris: {type, id, text, sub, meta}
  function rowsTask() {
    const out = [];
    (appState.todos || []).filter(x => !closed(x, 'todo')).sort((a, b) => String(a.date || '').localeCompare(String(b.date || '')))
      .forEach(x => out.push({ type: 'todo', id: x.id, text: x.text, sub: 'To-Do', meta: when(x.date) }));
    (appState.mightDos || []).filter(x => !closed(x, 'might')).forEach(x => out.push({ type: 'might', id: x.id, text: x.text, sub: 'Might-Do' }));
    return out;
  }
  function rowsSched() {
    return (appState.scheduled || []).filter(x => !closed(x, 'sched'))
      .sort((a, b) => (String(a.date || '') + (a.time || '')).localeCompare(String(b.date || '') + (b.time || '')))
      .map(x => ({ type: 'sched', id: x.id, text: x.title, sub: 'Jadwal/deadline', meta: when(x.date, x.time) }));
  }
  function rowsArea() {
    const out = [];
    (appState.areas || []).forEach(a => (a.items || []).forEach(i => { if (!closed(i, 'area')) out.push({ type: 'area', id: i.id, text: i.title, sub: (a.icon ? a.icon + ' ' : '') + (a.name || 'Area'), meta: when(i.due) }); }));
    return out;
  }
  function rowsNote() {
    const out = [];
    (appState.quickCaptures || []).filter(x => QC[x.cat] && !closed(x, 'qc')).forEach(x => out.push({ type: 'qc', id: x.id, text: x.text, sub: QC[x.cat] + ' Catatan' }));
    P().forEach(p => (p.captures || []).forEach(c => { if (!closed(c, 'pcap') && c.text) out.push({ type: 'pcap', id: c.id, text: c.text, sub: '📁 ' + p.name }); }));
    return out;
  }
  function rowsFocus() {
    const out = [];
    (appState.areas || []).forEach(a => (a.items || []).forEach(i => { if (i.focus && !closed(i, 'area')) out.push({ type: 'area', id: i.id, text: i.title, sub: '⭐ Fokus minggu ini', meta: when(i.due) }); }));
    return out;
  }

  /* ---------------------------------------------------------------- tautan */
  function fillTarget(text) {
    const tg = $('abcTarget'), pr = appState.pendingReport, cur = tg ? tg.value.trim() : '';
    if (tg && text && (!cur || (pr && cur === String(pr.target || '').trim()))) { tg.value = text; try { tg.dispatchEvent(new Event('input', { bubbles: true })); } catch (e) { } }
  }
  function loadSteps(it) {
    if (appState.activeTimer || !it || !Array.isArray(it.steps) || !it.steps.length || (appState.draftChecklist || []).length) return;
    appState.draftChecklist = it.steps.map(s => ({ id: s.id, text: s.text, lvl: s.lvl || 0, done: !!s.done }));
    try { clRender(); } catch (e) { }
  }
  function after(msg) {
    save();
    try { syncCockpitProjectDropdowns(); } catch (e) { }
    try { renderCockpitPhase(); } catch (e) { }
    paint(); closeSheet();
    if (msg) toast(msg);
  }
  function apply(type, id, quiet) {
    const it = getItem(type, id); if (!it) { toast('⚠️ Item tidak ditemukan'); return false; }
    const text = textOf(type, it), p = projOf(type, id, it);
    appState.abcSource = { type, id, text };
    if (p) appState.linkedProjectId = p.id;
    appState.linkedStepId = null;
    const keep = !p && projById(appState.linkedProjectId);
    fillTarget(text); loadSteps(it);
    after(quiet ? '' : '🔗 Terhubung ke ' + NM[type] + (p ? ' · ' + p.name : keep ? ' · tetap tercatat di ' + keep.name : ''));
    return true;
  }
  function applyProject(pid) {
    const p = projById(pid); if (!p) return;
    const s = appState.abcSource;
    if (s) { const sp = projOf(s.type, s.id, getItem(s.type, s.id)); if (sp && sp.id !== pid) appState.abcSource = null; }
    appState.linkedProjectId = pid; appState.linkedStepId = null;
    after('📁 Tercatat di project ' + p.name);
  }
  function addStep(pid, phid) {
    const p = projById(pid), ph = p && (p.phases || []).find(x => x.id === phid), tg = $('abcTarget'), text = tg ? tg.value.trim() : '';
    if (!ph) return;
    if (!text) { toast('⚠️ Tulis aksinya dulu, baru jadikan langkah roadmap.'); return; }
    const s = { id: 'st_' + Date.now(), text, done: false };
    ph.steps.push(s);
    save();
    try { renderProjectWorkspace(); } catch (e) { }
    if (apply('step', s.id, true)) toast('🗺️ Jadi langkah baru di ' + ph.name + ' · ' + p.name);
  }
  function clear() { appState.abcSource = null; appState.linkedProjectId = null; appState.linkedStepId = null; after('Tautan dilepas'); }
  function unProject() {
    const s = appState.abcSource, sp = s && projOf(s.type, s.id, getItem(s.type, s.id));
    if (sp && sp.id === appState.linkedProjectId) appState.abcSource = null;
    appState.linkedProjectId = null; appState.linkedStepId = null;
    after('📁 Project dilepas');
  }
  function unItem() { appState.abcSource = null; after('Tautan item dilepas'); }

  /* ---------------------------------------------------------------- tampilan di kokpit */
  function linkLine(pid, src, cls, id) {
    const p = projById(pid), it = src && getItem(src.type, src.id);
    const parts = [];
    if (p) parts.push('📁 ' + esc(p.name));
    if (src && (it || src.text)) parts.push((IC[src.type] || '🔗') + ' ' + esc(it ? textOf(src.type, it) : src.text));
    return parts.length ? '<div class="' + cls + '" id="' + id + '"><span class="lo-lk-k">🔗 Tercatat di</span> ' + parts.join(' <span aria-hidden="true">›</span> ') + '</div>' : '';
  }
  function paintLines() {
    const pr = appState.pendingReport, t = appState.activeTimer;
    const meta = $('reportExecutedMeta'), old = $('loExecLink');
    if (old) old.remove();
    if (pr && meta) meta.insertAdjacentHTML('afterend', linkLine(pr.linkedProjectId, pr.src, 'lo-exec-link', 'loExecLink'));
    const em = $('activeEndMeta'), o2 = $('loRunLink');
    if (o2) o2.remove();
    if (t && em) em.insertAdjacentHTML('afterend', linkLine(t.linkedProjectId, t.src, 'lo-run-link', 'loRunLink'));
  }
  function ensureBox() {
    let box = $('loLink'); const tg = $('abcTarget');
    if (!box && tg) {
      box = document.createElement('div'); box.id = 'loLink'; box.className = 'lo-link';
      tg.insertAdjacentElement('afterend', box);
      box.addEventListener('click', e => {
        const b = e.target.closest('[data-link]'); if (!b) return;
        const k = b.dataset.link;
        if (k === 'unproj') unProject(); else if (k === 'unitem') unItem(); else if (k === 'clear') clear(); else openSheet();
      });
      let t0 = 0;
      tg.addEventListener('input', () => { clearTimeout(t0); t0 = setTimeout(paint, 120); });
    }
    return box;
  }
  function paint() {
    const box = ensureBox(); if (!box) return;
    let s = appState.abcSource, it = s && getItem(s.type, s.id);
    if (s && !it) { appState.abcSource = null; s = null; save(); }
    const p = projById(appState.linkedProjectId);
    if (!p && !s) {
      box.innerHTML = '<button type="button" class="lo-link-add" data-link="open"><span class="lo-link-a1">🔗 Hubungkan ke project / tugas / deadline</span><small>opsional · supaya progresnya tercatat</small></button>';
      return;
    }
    const sp = s && projOf(s.type, s.id, it);
    const m = s && (s.type === 'sched' ? when(it.date, it.time) : s.type === 'todo' ? when(it.date) : s.type === 'area' ? when(it.due) : null);
    box.innerHTML = '<div class="lo-link-on"><div class="lo-link-hd"><span class="lo-link-k">🔗 Terhubung ke</span><button type="button" class="btn btn-xs" data-link="open">Ganti</button></div>' +
      (p ? '<div class="lo-link-ln"><span class="lo-link-tx">📁 <b>' + esc(p.name) + '</b> <span class="lo-link-pct">' + pctOf(p) + '%</span></span><button type="button" class="lo-link-x" data-link="unproj" aria-label="Lepas project">✕</button></div>' : '') +
      (s ? '<div class="lo-link-ln"><span class="lo-link-tx">' + (IC[s.type] || '🔗') + ' ' + esc(textOf(s.type, it)) + (m ? ' <small class="' + m.cls + '">' + esc(m.txt) + '</small>' : '') + (sp && p && sp.id !== p.id ? ' <small>(' + esc(sp.name) + ')</small>' : '') + '</span><button type="button" class="lo-link-x" data-link="unitem" aria-label="Lepas ' + esc(NM[s.type] || 'item') + '">✕</button></div>' : '') +
      '</div>';
  }

  /* ---------------------------------------------------------------- lembar pilih */
  function closeSheet() { const m = $(SHEET); if (m) m.classList.remove('open'); }
  function curHtml() {
    const p = projById(appState.linkedProjectId), s = appState.abcSource, it = s && getItem(s.type, s.id);
    if (!p && !it) return '';
    return '<div class="lo-lk-cur"><span>Sekarang: ' + (p ? '📁 <b>' + esc(p.name) + '</b>' : '') + (p && it ? ' › ' : '') + (it ? (IC[s.type] || '') + ' ' + esc(textOf(s.type, it)) : '') + '</span>' +
      '<button type="button" class="btn btn-xs" data-clear="1">Lepas semua</button></div>';
  }
  function openSheet() {
    st = { q: '', g: 'all', open: st.open || appState.linkedProjectId || null };
    let m = $(SHEET);
    if (!m) {
      m = document.createElement('div'); m.id = SHEET;
      m.addEventListener('click', onClick);
      m.addEventListener('input', e => { if (e.target.id === 'loLkQ') { st.q = e.target.value; list(); } });
      document.body.appendChild(m);
    }
    m.className = 'modal-backdrop lok-modal lo-link-modal';
    const tg = $('abcTarget'), act = tg ? tg.value.trim() : '';
    m.innerHTML = '<div class="modal-box"><div class="modal-sticky-top"><div class="card-title">🔗 Hubungkan aksi ini</div><button type="button" class="btn btn-xs" data-close="1" aria-label="Tutup">✕</button></div>' +
      '<p class="sheet-sub">' + (act ? 'Aksi: <b>' + esc(act) + '</b>' : 'Aksi belum diisi. Pilih item di bawah, teksnya jadi aksi.') + '</p>' + curHtml() +
      '<input type="search" class="lok-in lo-lk-q" id="loLkQ" placeholder="Cari project, tugas, deadline…" autocomplete="off" enterkeyhint="search" aria-label="Cari project, tugas, atau deadline">' +
      '<div class="lok-chips lo-lk-g" id="loLkG" role="tablist">' + GROUPS.map(g => '<button type="button" class="lok-chip" data-g="' + g[0] + '" role="tab">' + g[1] + '</button>').join('') + '</div>' +
      '<div id="loLkList" class="lo-lk-list"></div>' +
      '<p class="muted lo-lk-foot">Sesi yang terhubung ke project tercatat di Time Log dan progres project. Item yang terhubung jadi "sedang proses" saat sesi mulai, lalu di laporan bisa ditandai selesai.</p></div>';
    m.classList.add('open');
    list();
  }
  const rowHtml = (r, cur) => {
    const on = cur && cur.type === r.type && cur.id === r.id;
    return '<button type="button" class="lo-lk-row' + (on ? ' on' : '') + '" data-pick="' + r.type + ':' + esc(r.id) + '">' +
      '<span class="lo-lk-ic" aria-hidden="true">' + (IC[r.type] || '🔗') + '</span><span class="lo-lk-tx"><span class="lo-lk-t">' + esc(r.text) + '</span>' +
      ((r.sub || r.meta) ? '<small>' + esc(r.sub || '') + (r.sub && r.meta ? ' · ' : '') + (r.meta ? '<span class="' + r.meta.cls + '">' + esc(r.meta.txt) + '</span>' : '') + '</small>' : '') +
      '</span>' + (on ? '<span class="lo-lk-ok" aria-label="Terpilih">✓</span>' : '') + '</button>';
  };
  function projHtml(p, q, cur) {
    const steps = [];
    (p.phases || []).forEach(ph => (ph.steps || []).forEach(s => { if (!closed(s, 'step')) steps.push({ ph, s }); }));
    const nameHit = !q || norm(p.name).includes(q);
    const hits = q ? steps.filter(x => norm(x.s.text).includes(q)) : steps;
    if (q && !nameHit && !hits.length) return '';
    const open = st.open === p.id || (!!q && hits.length > 0);
    const linked = appState.linkedProjectId === p.id, nx = nextOf(p), act = ($('abcTarget') || {}).value || '';
    let h = '<div class="lo-lk-proj' + (open ? ' open' : '') + (linked ? ' linked' : '') + '"><button type="button" class="lo-lk-ph" data-proj="' + esc(p.id) + '" aria-expanded="' + open + '">' +
      '<span class="lo-lk-ic" aria-hidden="true">📁</span><span class="lo-lk-tx"><span class="lo-lk-t">' + esc(p.name) + (linked ? ' <span class="lo-lk-tag">terhubung</span>' : '') + '</span>' +
      '<small>' + pctOf(p) + '% · ' + steps.length + ' langkah terbuka' + (nx ? ' · NEXT: ' + esc(nx.text) : '') + '</small></span><span class="lo-lk-car" aria-hidden="true">' + (open ? '▴' : '▾') + '</span></button>';
    if (open) {
      h += '<div class="lo-lk-steps"><button type="button" class="lo-lk-row lo-lk-only' + (linked && !(cur && cur.type === 'step') ? ' on' : '') + '" data-only="' + esc(p.id) + '"><span class="lo-lk-ic" aria-hidden="true">📁</span><span class="lo-lk-tx"><span class="lo-lk-t">Project ini saja</span><small>tanpa langkah · sesi tetap tercatat di project</small></span></button>';
      (p.phases || []).forEach(ph => {
        const list = hits.filter(x => x.ph === ph);
        if (q && !list.length && !nameHit) return;
        h += '<div class="lo-lk-phn">' + esc(ph.name) + '</div>' + list.map(x => rowHtml({ type: 'step', id: x.s.id, text: x.s.text, sub: nx && nx.id === x.s.id ? 'NEXT' : '' }, cur)).join('');
        if (act.trim() && !(ph.steps || []).some(s => norm(s.text) === norm(act))) h += '<button type="button" class="lo-lk-new" data-new="' + esc(p.id) + ':' + esc(ph.id) + '">➕ Jadikan aksi ini langkah baru di fase ini</button>';
      });
      h += '</div>';
    }
    return h + '</div>';
  }
  function section(key, title, rows, cur, emptyTxt) {
    const q = norm(st.q), all = st.g === 'all';
    const list = q ? rows.filter(r => norm(r.text).includes(q) || norm(r.sub).includes(q)) : rows;
    if (!list.length) return (all || q) ? '' : '<div class="lo-lk-sec"><div class="lo-lk-h">' + title + '</div><p class="muted lo-lk-empty">' + emptyTxt + '</p></div>';
    const show = all && !q ? list.slice(0, PEEK) : list.slice(0, 100);
    return '<div class="lo-lk-sec"><div class="lo-lk-h">' + title + ' <small>' + list.length + '</small></div>' + show.map(r => rowHtml(r, cur)).join('') +
      (list.length > show.length ? '<button type="button" class="lo-lk-more" data-g="' + key + '">Lihat semua ' + list.length + ' →</button>' : '') + '</div>';
  }
  function list() {
    const box = $('loLkList'); if (!box) return;
    const g = st.g, q = norm(st.q), cur = appState.abcSource, all = g === 'all';
    document.querySelectorAll('#loLkG [data-g]').forEach(b => { const on = b.dataset.g === g; b.classList.toggle('on', on); b.setAttribute('aria-selected', String(on)); });
    let h = '';
    // Lanjutkan tautan sesi yang baru dilaporkan
    const pr = appState.pendingReport, ps = pr && pr.src, pit = ps && getItem(ps.type, ps.id);
    if (all && !q && pit && !closed(pit, ps.type) && !(cur && cur.type === ps.type && cur.id === ps.id)) {
      h += '<div class="lo-lk-sec"><div class="lo-lk-h">↩️ Sama seperti sesi tadi</div>' + rowHtml({ type: ps.type, id: ps.id, text: textOf(ps.type, pit), sub: NM[ps.type] }, cur) + '</div>';
    }
    if (all && !q) { const f = rowsFocus(); if (f.length) h += section('area', '⭐ Fokus minggu ini', f, cur, ''); }
    if (all || g === 'proj') {
      const ps2 = P().map(p => projHtml(p, q, cur)).filter(Boolean);
      if (ps2.length) h += '<div class="lo-lk-sec"><div class="lo-lk-h">📁 Project & langkah roadmap <small>' + ps2.length + '</small></div>' + ps2.join('') + '</div>';
      else if (!all) h += '<div class="lo-lk-sec"><p class="muted lo-lk-empty">' + (q ? 'Tidak ada project yang cocok.' : 'Belum ada project. Buat di tab Project.') + '</p></div>';
    }
    if (all || g === 'sched') h += section('sched', '⏰ Jadwal & deadline', rowsSched(), cur, 'Belum ada jadwal atau deadline terbuka. Tambah lewat Capture › Deadline.');
    if (all || g === 'task') h += section('task', '📝 Tugas', rowsTask(), cur, 'Belum ada to-do atau might-do terbuka.');
    if (all || g === 'area') h += section('area', '🗂️ Item area', rowsArea(), cur, 'Belum ada item area terbuka.');
    if (all || g === 'note') h += section('note', '📥 Catatan', rowsNote(), cur, 'Belum ada catatan penting, issue, atau ide yang terbuka.');
    if (!h) h = '<p class="muted lo-lk-empty">' + (q ? 'Tidak ada yang cocok dengan "' + esc(st.q) + '".' : 'Belum ada yang bisa dihubungkan.') + '</p>';
    box.innerHTML = h;
  }
  function onClick(e) {
    const m = $(SHEET);
    if (e.target === m || e.target.closest('[data-close]')) { closeSheet(); return; }
    const t = e.target.closest('[data-pick],[data-proj],[data-only],[data-new],[data-g],[data-clear]'); if (!t) return;
    const d = t.dataset;
    if (d.clear) { clear(); return; }
    if (d.g) { st.g = d.g; list(); const b = $('loLkList'); if (b && t.classList.contains('lo-lk-more')) b.scrollIntoView({ block: 'start', behavior: 'smooth' }); return; }
    if (d.proj) { st.open = st.open === d.proj ? null : d.proj; list(); return; }
    if (d.only) { applyProject(d.only); return; }
    if (d.new) { const [pid, phid] = d.new.split(':'); addStep(pid, phid); return; }
    if (d.pick) { const i = d.pick.indexOf(':'); apply(d.pick.slice(0, i), d.pick.slice(i + 1)); }
  }

  /* ---------------------------------------------------------------- pasang */
  function hook() {
    wrap('renderCockpitPhase', (o, a) => { const r = o.apply(this, a); try { paint(); paintLines(); } catch (e) { console.error('[link]', e); } return r; });
    // Selesai hari: aksi berikutnya dikosongkan, jadi tautan item ikut dilepas.
    wrap('saveReportAndFinishDay', (o, a) => { const r = o.apply(this, a); try { appState.abcSource = null; save(); paint(); } catch (e) { } return r; });
  }
  function boot() {
    try { hook(); paint(); paintLines(); } catch (e) { console.error('[link]', e); }
  }
  window.LO_LINK = { open: openSheet, close: closeSheet, apply, project: applyProject, addStep, clear, unProject, unItem, paint, _t: { rowsTask, rowsSched, rowsArea, rowsNote, projOf, when } };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
