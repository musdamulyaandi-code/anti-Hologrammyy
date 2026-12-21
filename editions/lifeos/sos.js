/* LIFE OS — Tombol SOS: tiga kondisi yang berbeda, tiga jalan keluar yang berbeda.
   Buntu  = tahu apa yang perlu dikerjakan, tapi tidak tahu caranya / dari mana mulai / berat mulai → Pemecah Kebuntuan (bawaan).
   Macet  = bukan soal tugas: ada yang mengganggu (gap ideal–realita, keresahan, masalah) → jernihkan dulu, baru bergerak.
   Wasted = waktu, energi, kesempatan terbuang (scrolling, hiburan, beralasan, menunda, mager, goleran) → stop, akui, reset, rebut kembali.
   Data di appState.sos (ikut backup). Waktu mengisi Macet/Wasted dihitung aktivitas oleh kontrak.js.
   Disisipkan oleh prepare-web setelah refleksi.js. */
(function () {
  'use strict';
  const $ = id => document.getElementById(id);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const pad = n => String(n).padStart(2, '0');
  const now = () => (typeof window.__loNow === 'function' ? window.__loNow() : Date.now());
  const ymd = t => t.getFullYear() + '-' + pad(t.getMonth() + 1) + '-' + pad(t.getDate());
  const today = () => ymd(new Date(now()));
  const addDays = (d, n) => { const t = new Date(d + 'T12:00:00'); t.setDate(t.getDate() + n); return ymd(t); };
  const weekOf = d => addDays(d, -((new Date(d + 'T12:00:00').getDay() + 6) % 7));
  const fmt = ms => { const t = new Date(ms); return pad(t.getHours()) + '.' + pad(t.getMinutes()); };
  const hmMin = s => { const m = /^(\d{1,2})[:.](\d{2})/.exec(String(s || '')); return m ? (+m[1]) * 60 + (+m[2]) : null; };
  const minOfDay = ms => { const t = new Date(ms); return t.getHours() * 60 + t.getMinutes(); };
  const DAYN = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'], MON = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  const shortDT = ms => { const t = new Date(ms); return DAYN[t.getDay()] + ' ' + t.getDate() + ' ' + MON[t.getMonth()] + ' ' + fmt(ms); };
  const durTxt = m => { m = Math.max(0, Math.round(m)); return m < 60 ? m + ' menit' : Math.floor(m / 60) + ' jam' + (m % 60 ? ' ' + (m % 60) + ' menit' : ''); };
  const toast = m => { try { showToast(m); } catch (e) { } };
  const save = () => { try { saveState(); } catch (e) { } };
  let seq = 0;
  const uid = p => p + '_' + now().toString(36) + (seq++).toString(36);

  const TYPES = {
    buntu: { ic: '🧱', name: 'Buntu', def: 'Tahu apa yang perlu dikerjakan, tapi tidak tahu caranya, dari mana mulai, atau terasa berat untuk mulai.', go: 'Pecahkan kebuntuan' },
    macet: { ic: '🚦', name: 'Macet', def: 'Bukan soal tugas. Ada yang mengganggu: gap ideal dan realita, keresahan, atau masalah. Perlu jernih dulu sebelum bergerak.', go: 'Jernihkan dulu' },
    wasted: { ic: '🕳️', name: 'Wasted', def: 'Waktu, energi, atau kesempatan sedang terbuang: scrolling, larut hiburan, beralasan, menunda, mager, goleran.', go: 'Rebut kembali' }
  };
  // Macet
  const M_KIND = [['gap', 'Gap ideal–realita'], ['resah', 'Keresahan / cemas'], ['masalah', 'Masalah / konflik'], ['rasa', 'Perasaan berat'], ['ulang', 'Pikiran berulang'], ['lain', 'Lainnya']];
  const M_STANCE = {
    now: ['⚡', 'Tangani sekarang', 'Langsung mulai sesi fokus 15 menit.'],
    plan: ['📅', 'Jadwalkan', 'Masuk To-Do hari ini sebagai pengingat waktunya.'],
    accept: ['🤲', 'Terima & lepaskan dulu', 'Diakui, lalu kembali ke pekerjaan.'],
    talk: ['💬', 'Bicarakan dengan seseorang', 'Masuk To-Do untuk menghubungi orangnya.'],
    deep: ['📓', 'Bedah lebih dalam', 'Setelah disimpan, Jurnal VOMIT terbuka.']
  };
  // Wasted
  const W_WHAT = [['scroll', '📱 Scrolling'], ['hibur', '🎬 Larut hiburan'], ['alasan', '🗣️ Beralasan'], ['tunda', '⏳ Menunda'], ['mager', '🛋️ Mager'], ['goler', '🛏️ Goleran'], ['kosong', '🌀 Waktu jalan tanpa output'], ['lain', '➕ Lainnya']];
  const W_LOST = [['waktu', 'Waktu'], ['energi', 'Energi'], ['kesempatan', 'Kesempatan'], ['keadaan', 'Keadaan']];
  const W_TRIG = [['capek', 'Capek / ngantuk'], ['bosan', 'Bosan'], ['hindar', 'Menghindari tugas berat'], ['notif', 'Notifikasi / HP'], ['lapar', 'Lapar / haus'], ['bingung', 'Bingung mulai'], ['ganggu', 'Ada yang mengganggu pikiran']];
  const W_RESET = [['hp', 'Letakkan HP / tutup aplikasinya'], ['gerak', 'Berdiri & gerak'], ['minum', 'Minum air'], ['wudhu', 'Wudhu / cuci muka'], ['meja', 'Rapikan meja'], ['quran', "📖 Baca Al-Qur'an"], ['sunnah', '🕌 Shalat sunnah 2 rakaat']];
  const W_MIN = [10, 15, 30, 45, 60, 90, 120, 180];
  const SPRINT = [10, 15, 25];
  const lab = (list, k) => (list.find(x => x[0] === k) || [k, k])[1];

  /* ------------------------------------------------------------------ data */
  function S() {
    if (!appState.sos || typeof appState.sos !== 'object') appState.sos = { log: [] };
    if (!Array.isArray(appState.sos.log)) appState.sos.log = [];
    return appState.sos;
  }
  function addLog(e) {
    const s = S(), cut = now() - 180 * 864e5;
    s.log = s.log.filter(x => x.at >= cut); s.log.push(e); save();
    try { if (window.LO_KONTRAK) LO_KONTRAK.onHome(); } catch (x) { }
  }
  const K = () => { try { return window.LO_KONTRAK && LO_KONTRAK.state ? LO_KONTRAK.state() : null; } catch (e) { return null; } };
  const inWork = (ms, k) => { k = k || K(); if (!k) return false; const m = minOfDay(ms); return m >= hmMin(k.from) && m < hmMin(k.to); };
  function counts(list) {
    const c = { buntu: 0, macet: 0, wasted: 0, wastedMin: 0, wastedWork: 0, wastedWorkMin: 0, total: list.length }, k = K();
    list.forEach(e => {
      c[e.type] = (c[e.type] || 0) + 1;
      if (e.type === 'wasted') { c.wastedMin += +e.mins || 0; if (k && k.active && inWork(e.at, k)) { c.wastedWork++; c.wastedWorkMin += +e.mins || 0; } }
    });
    c.text = 'Buntu ' + c.buntu + '× · Macet ' + c.macet + '× · Wasted ' + c.wasted + '×' + (c.wastedMin ? ' (±' + durTxt(c.wastedMin) + ')' : '');
    c.short = '🧱' + c.buntu + ' · 🚦' + c.macet + ' · 🕳️' + c.wasted + (c.wastedMin ? ' (±' + durTxt(c.wastedMin) + ')' : '');
    return c;
  }
  const dayCounts = d => counts(S().log.filter(e => e.day === d));
  const weekList = d => { const w = weekOf(d || today()); return S().log.filter(e => weekOf(e.day) === w); };
  // Rentang waktu mengisi Macet/Wasted sampai disimpan: dihitung aktivitas oleh kontrak.
  const activity = day => S().log.filter(e => e.day === day && e.end && e.type !== 'buntu').map(e => [Math.max(e.at, e.end - 3600000), e.end]);
  const top = (arr, list) => { const n = {}; arr.forEach(k => { n[k] = (n[k] || 0) + 1; }); const best = Object.keys(n).sort((a, b) => n[b] - n[a])[0]; return best ? lab(list, best) + (n[best] > 1 ? ' (' + n[best] + '×)' : '') : ''; };

  /* ------------------------------------------------------------------ modal */
  const onClose = {};
  function modal(id, html) {
    let m = $(id);
    if (!m) { m = document.createElement('div'); m.id = id; m.addEventListener('click', e => { if (e.target === m || (e.target.closest && e.target.closest('[data-close]'))) close(id); }); }
    m.className = 'modal-backdrop lok-modal sos-modal';
    const box = m.querySelector('.modal-box'), keep = box ? box.scrollTop : 0;
    m.innerHTML = '<div class="modal-box">' + html + '</div>';
    document.body.appendChild(m); m.classList.add('open');
    if (box) m.querySelector('.modal-box').scrollTop = keep;
    return m;
  }
  function close(id) { const f = onClose[id]; if (f) { onClose[id] = null; try { f(); } catch (e) { } } const m = $(id); if (m) m.classList.remove('open'); }
  const head = (t, id) => '<div class="modal-sticky-top"><div class="card-title">' + t + '</div><button type="button" class="btn btn-xs" data-close="' + id + '" aria-label="Tutup">✕</button></div>';
  const ta = (k, val, ph, rows) => '<textarea class="lok-in ag" rows="' + (rows || 2) + '" data-k="' + k + '" placeholder="' + esc(ph || '') + '">' + esc(val || '') + '</textarea>';
  const inp = (k, val, ph) => '<input type="text" class="lok-in" data-k="' + k + '" value="' + esc(val || '') + '" placeholder="' + esc(ph || '') + '">';
  const chips = (k, list, sel, multi) => '<div class="lok-chips" data-chips="' + k + '"' + (multi ? ' data-multi="1"' : '') + '>' + list.map(x => {
    const on = multi ? sel.indexOf(String(x[0])) >= 0 : String(sel) === String(x[0]);
    return '<button type="button" class="lok-chip' + (on ? ' on' : '') + '" data-v="' + esc(x[0]) + '" aria-pressed="' + on + '">' + esc(x[1]) + '</button>';
  }).join('') + '</div>';
  // Tangkap ketikan & pilihan chip ke objek state; render ulang hanya bila perlu.
  function bind(m, st, rerender, onGo) {
    m.oninput = e => { const k = e.target.dataset && e.target.dataset.k; if (k) st[k] = e.target.value; };
    m.onclick = e => {
      const c = e.target.closest('[data-chips] [data-v]');
      if (c) {
        const box = c.closest('[data-chips]'), k = box.dataset.chips, v = c.dataset.v;
        if (box.dataset.multi) { const a = st[k] = st[k] || []; const i = a.indexOf(v); if (i >= 0) a.splice(i, 1); else a.push(v); }
        else st[k] = String(st[k]) === v ? '' : (/^\d+$/.test(v) ? +v : v);
        rerender(); return;
      }
      const b = e.target.closest('[data-go]'); if (b) onGo(b.dataset.go, b);
    };
  }

  /* ------------------------------------------------------------------ aksi lanjutan */
  function upsertTodo(text, src) {
    const T = appState.todos = appState.todos || [], d = today();
    let t = T.find(x => x.src === src && x.date === d);
    if (!t) { t = { id: 'td_' + now() + '_' + (seq++), date: d, text, estMin: 15, done: false, src }; T.unshift(t); } else if (!t.done) t.text = text;
    save(); try { renderTodos(); } catch (e) { }
  }
  // Mulai sesi fokus lewat Kokpit bawaan bila tidak ada sesi lain yang sedang berjalan/menunggu laporan.
  function startFocus(target, mins) {
    if (appState.activeTimer || appState.pendingReport || typeof window.startAbcSession !== 'function') return false;
    const t = $('abcTarget'); if (!t) return false;
    t.value = target; try { t.dispatchEvent(new Event('input', { bubbles: true })); } catch (e) { }
    // Jam mulai diambil dari kolom Opsi sesi: samakan dengan sekarang seperti alur bawaan aplikasi.
    try { $('abcDate').value = getTodayStr(); $('abcTime').value = getNowTimeStr(); } catch (e) { }
    const b = document.querySelector('#durationGrid .dur-btn[data-min="' + mins + '"]'); if (b) b.click();
    try { window.startAbcSession(); } catch (e) { return false; }
    try { const tab = document.querySelector('#mainTabs .tab[data-tab="fokus"]'); if (tab) tab.click(); } catch (e) { }
    return !!appState.activeTimer;
  }
  function go(type) {
    close('sosPick');
    if (type === 'buntu') {
      addLog({ id: uid('sos'), type: 'buntu', at: now(), day: today() });
      try { openStuckModal('quick'); } catch (e) { toast('Pemecah Kebuntuan tidak tersedia.'); }
    } else if (type === 'macet') openMacet();
    else if (type === 'wasted') openWasted();
  }

  /* ------------------------------------------------------------------ pilihan SOS */
  function openPick() {
    const w = counts(weekList());
    const m = modal('sosPick', head('🛟 SOS · Lagi kenapa?', 'sosPick') +
      '<p class="sheet-sub">Tiga kondisi ini berbeda, jalan keluarnya juga berbeda.</p>' +
      '<div class="sos-opts">' + Object.keys(TYPES).map(k => '<button type="button" class="sos-opt sos-' + k + '" data-sos="' + k + '"><span class="sos-ic">' + TYPES[k].ic + '</span><span class="sos-tx"><b>' + TYPES[k].name + '</b><small>' + esc(TYPES[k].def) + '</small><em>' + esc(TYPES[k].go) + ' →</em></span></button>').join('') + '</div>' +
      '<details class="sos-hint"><summary>Masih bingung yang mana?</summary><ul class="lok-ul"><li>Waktunya sedang terbuang → <b>Wasted</b></li><li>Pikiran terganggu sesuatu, bukan soal tugasnya → <b>Macet</b></li><li>Tugasnya jelas, caranya yang belum → <b>Buntu</b></li></ul></details>' +
      (w.total ? '<p class="sos-week">Pekan ini: ' + esc(w.short) + '</p>' : ''));
    m.onclick = e => { const b = e.target.closest('[data-sos]'); if (b) go(b.dataset.sos); };
  }

  /* ------------------------------------------------------------------ MACET */
  let mTick = 0;
  function openMacet() {
    const st = { at: now(), kinds: [], what: '', ideal: '', real: '', core: '', can: '', cant: '', stance: '', when: '', who: '', next: '' };
    const end = st.at + 10 * 60000;
    const tickClock = () => { const el = $('sosMTm'); if (!el) return; const l = Math.max(0, end - now()); el.textContent = l ? '⏳ Waktu jernih ' + Math.floor(l / 60000) + ':' + pad(Math.floor(l / 1000) % 60) : '⏰ 10 menit lewat: tentukan sikap dan satu langkah sekarang'; el.classList.toggle('over', !l); };
    const hist = () => { const L = S().log.filter(e => e.type === 'macet').slice(-8).reverse(); return L.length ? '<details class="more"><summary>Riwayat Macet</summary><ul class="lok-ul">' + L.map(e => '<li><small>' + esc(shortDT(e.at)) + '</small><br><b>' + esc(e.core || e.what) + '</b>' + (e.stance ? ' · ' + M_STANCE[e.stance][0] + ' ' + esc(M_STANCE[e.stance][1]) : '') + (e.next ? '<br>→ ' + esc(e.next) : '') + '</li>').join('') + '</ul></details>' : ''; };
    const render = () => {
      const S5 = st.stance ? M_STANCE[st.stance] : null;
      const m = modal('sosMacet', head('🚦 Macet · Jernihkan dulu', 'sosMacet') +
        '<p class="sheet-sub">Bukan soal tugas: ada yang mengganggu. Jernihkan dulu (±10 menit), lalu tentukan sikap dan satu langkah. Tidak cukup sekadar dicatat.</p>' +
        '<div class="sos-timer" id="sosMTm"></div>' +
        '<div class="sos-step"><b><i>1</i>Apa yang sedang mengganggu?</b>' + chips('kinds', M_KIND, st.kinds, true) + ta('what', st.what, 'Tulis apa adanya, tanpa disaring…', 3) + '</div>' +
        '<div class="sos-step"><b><i>2</i>Gap ideal dan realita</b><label class="lok-lbl">Idealnya…</label>' + ta('ideal', st.ideal, 'Bagaimana seharusnya / yang kuinginkan') + '<label class="lok-lbl">Realitanya…</label>' + ta('real', st.real, 'Yang benar-benar terjadi sekarang') + '</div>' +
        '<div class="sos-step"><b><i>3</i>Kalau dirangkum, intinya…</b>' + inp('core', st.core, 'Sebenarnya yang mengganggu adalah…') + '</div>' +
        '<div class="sos-step"><b><i>4</i>Kendali</b><label class="lok-lbl">Yang bisa kukendalikan</label>' + ta('can', st.can, 'Sikapku, langkahku, kata-kataku…') + '<label class="lok-lbl">Yang di luar kendaliku</label>' + ta('cant', st.cant, 'Keputusan orang lain, yang sudah terjadi…') + '</div>' +
        '<div class="sos-step"><b><i>5</i>Sikapku sekarang</b>' + chips('stance', Object.keys(M_STANCE).map(k => [k, M_STANCE[k][0] + ' ' + M_STANCE[k][1]]), st.stance) +
          (S5 ? '<p class="lok-note">' + esc(S5[2]) + '</p>' : '') +
          (st.stance === 'plan' ? inp('when', st.when, 'Kapan? mis. Sabtu 09.00') : '') + (st.stance === 'talk' ? inp('who', st.who, 'Dengan siapa?') : '') + '</div>' +
        '<div class="sos-step"><b><i>6</i>Satu langkah berikutnya</b>' + inp('next', st.next, st.stance === 'accept' ? 'Aksi untuk kembali ke pekerjaan' : 'Konkret, bisa dimulai dalam 5 menit') + '</div>' +
        '<button type="button" class="btn btn-primary btn-block" data-go="save">✅ Sudah jernih, lanjut aksi</button>' +
        '<div class="lok-row2 sos-alt"><button type="button" class="btn btn-sm" data-go="buntu">🧱 Ternyata Buntu</button><button type="button" class="btn btn-sm" data-go="wasted">🕳️ Ternyata Wasted</button></div>' + hist());
      bind(m, st, render, g => {
        if (g === 'buntu' || g === 'wasted') { close('sosMacet'); go(g); return; }
        if (g !== 'save') return;
        if (!String(st.what).trim() && !String(st.core).trim()) { toast('⚠️ Tulis dulu apa yang mengganggu.'); return; }
        if (!st.stance) { toast('⚠️ Pilih sikapmu sekarang.'); return; }
        if (!String(st.next).trim()) { toast('⚠️ Tulis satu langkah berikutnya.'); return; }
        const e = Object.assign({ id: uid('sos'), type: 'macet', day: today(), end: now() }, JSON.parse(JSON.stringify(st)));
        e.next = e.next.trim(); e.core = e.core.trim();
        addLog(e);
        const about = e.core || e.what.trim().split('\n')[0];
        if (e.stance === 'plan') upsertTodo('📅 ' + about + (e.when ? ' → ' + e.when : ''), 'sos:' + e.id + ':p');
        if (e.stance === 'talk') upsertTodo('💬 Bicarakan' + (e.who ? ' dengan ' + e.who : '') + ': ' + about, 'sos:' + e.id + ':t');
        let started = false;
        if (e.stance === 'now') started = startFocus(e.next, 15);
        if (!started) upsertTodo('🚦 ' + e.next, 'sos:' + e.id);
        close('sosMacet');
        toast(started ? '⚡ Sesi fokus 15 menit dimulai: ' + e.next : '🚦 Jernih. Langkah berikutnya ada di To-Do paling atas.');
        if (e.stance === 'deep' && window.LO_REFLEKSI && LO_REFLEKSI.openVM) setTimeout(() => { try { LO_REFLEKSI.openVM(); } catch (x) { } }, 350);
      });
      tickClock();
    };
    clearInterval(mTick); mTick = setInterval(tickClock, 1000);
    onClose.sosMacet = () => clearInterval(mTick);
    render();
  }

  /* ------------------------------------------------------------------ WASTED */
  // opts (opsional, mis. dari microsleep yang ternyata tidak tidur): { what: [...], mins, note }
  function openWasted(opts) {
    opts = opts && typeof opts === 'object' && !opts.target ? opts : {};
    const k = K(), t0 = now(), idle = k && k.last && t0 - k.last >= 10 * 60000 ? Math.round((t0 - k.last) / 60000) : 0;
    const st = { at: t0, what: (opts.what || []).slice(), other: '', mins: opts.mins || '', lost: ['waktu'], trig: [], avoid: opts.note || '', reset: [], next: '', sprint: 15 };
    const pattern = () => {
      const L = weekList().filter(e => e.type === 'wasted'); if (!L.length) return '';
      const mins = L.reduce((x, e) => x + (+e.mins || 0), 0);
      return '<div class="sos-pat"><b>Pekan ini: Wasted ' + L.length + '×' + (mins ? ' · ±' + durTxt(mins) : '') + '</b>' +
        (top([].concat(...L.map(e => e.what || [])), W_WHAT) ? '<span>Paling sering: ' + esc(top([].concat(...L.map(e => e.what || [])), W_WHAT)) + '</span>' : '') +
        (top([].concat(...L.map(e => e.trig || [])), W_TRIG) ? '<span>Pemicu: ' + esc(top([].concat(...L.map(e => e.trig || [])), W_TRIG)) + '</span>' : '') + '</div>';
    };
    const hist = () => { const L = S().log.filter(e => e.type === 'wasted').slice(-8).reverse(); return L.length ? '<details class="more"><summary>Riwayat Wasted</summary><ul class="lok-ul">' + L.map(e => '<li><small>' + esc(shortDT(e.at)) + (e.mins ? ' · ±' + esc(durTxt(e.mins)) : '') + '</small><br>' + esc((e.what || []).map(x => lab(W_WHAT, x)).join(', ') || e.other || '-') + (e.next ? '<br>→ ' + esc(e.next) : '') + '</li>').join('') + '</ul></details>' : ''; };
    const render = () => {
      const busy = !!(appState.activeTimer || appState.pendingReport);
      const m = modal('sosWaste', head('<span class="sos-qi" aria-hidden="true">🕳️</span> Wasted · Rebut kembali', 'sosWaste') +
        '<p class="sheet-sub"><b>Stop. Akui. Reset. Rebut kembali.</b> Tidak perlu menyalahkan diri panjang-panjang; yang penting waktu berikutnya tidak ikut terbuang.</p>' +
        (k && k.work ? '<div class="lok-warnbox">Sekarang jam wajib aksi (' + esc(k.from.replace(':', '.')) + '–' + esc(k.to.replace(':', '.')) + '). Waktu yang terbuang tetap ditanyakan jujur saat Tutup Hari.</div>' : '') +
        '<div class="sos-step"><b><i>1</i>Stop · apa yang terjadi?</b>' + chips('what', W_WHAT, st.what, true) + (st.what.indexOf('lain') >= 0 ? inp('other', st.other, 'Apa?') : '') +
          '<p class="lok-note">Taruh dulu yang menyita: tutup aplikasinya, letakkan HP, berdiri.</p></div>' +
        '<div class="sos-step"><b><i>2</i>Akui · kira-kira berapa lama?</b>' + (idle ? '<p class="lok-note">Terakhir ada aktivitas di LIFE OS ' + fmt(k.last) + ' (' + durTxt(idle) + ' lalu).</p>' : '') +
          chips('mins', W_MIN.map(x => [x, x < 60 ? x + 'm' : String(x / 60).replace('.', ',') + ' jam']), st.mins) +
          '<label class="lok-lbl">Yang terbuang</label>' + chips('lost', W_LOST, st.lost, true) + '</div>' +
        '<div class="sos-step"><b><i>3</i>Pemicu · apa yang terjadi sebelumnya?</b>' + chips('trig', W_TRIG, st.trig, true) +
          (st.trig.indexOf('bingung') >= 0 ? '<button type="button" class="sos-link" data-go="buntu">Ini Buntu → Pemecah Kebuntuan</button>' : '') +
          (st.trig.indexOf('ganggu') >= 0 ? '<button type="button" class="sos-link" data-go="macet">Ini Macet → Jernihkan dulu</button>' : '') +
          (st.trig.indexOf('capek') >= 0 && window.LO_REST ? '<button type="button" class="sos-link" data-go="rest">Capek beneran? → 😴 Microsleep pakai alarm</button>' : '') +
          ta('avoid', st.avoid, 'Sebenarnya aku sedang menghindari apa? (opsional)') + '</div>' +
        '<div class="sos-step"><b><i>4</i>Reset 2–15 menit <small>opsional</small></b>' + chips('reset', W_RESET, st.reset, true) + '</div>' +
        '<div class="sos-step"><b><i>5</i>Rebut kembali · aksi nyata berikutnya</b>' + inp('next', st.next, 'Satu aksi fisik konkret') +
          (busy ? '<p class="lok-note">Ada sesi fokus yang sedang berjalan atau menunggu laporan; langkah ini masuk To-Do paling atas.</p>' : '<label class="lok-lbl">Sprint</label>' + chips('sprint', SPRINT.map(x => [x, x + ' menit']), st.sprint)) + '</div>' +
        '<button type="button" class="btn btn-primary btn-block" data-go="save">🔥 Rebut kembali' + (busy ? '' : ': mulai sprint ' + (st.sprint || 15) + ' menit') + '</button>' +
        pattern() + hist());
      bind(m, st, render, g => {
        if (g === 'buntu' || g === 'macet') { close('sosWaste'); go(g); return; }
        if (g === 'rest') { close('sosWaste'); try { LO_REST.start('micro'); } catch (e) { } return; }
        if (g !== 'save') return;
        if (!st.what.length) { toast('⚠️ Pilih dulu apa yang terjadi.'); return; }
        if (!st.mins) { toast('⚠️ Akui dulu kira-kira berapa lama.'); return; }
        if (!String(st.next).trim()) { toast('⚠️ Tulis aksi nyata berikutnya.'); return; }
        const e = Object.assign({ id: uid('sos'), type: 'wasted', day: today(), end: now() }, JSON.parse(JSON.stringify(st)));
        e.next = e.next.trim();
        addLog(e);
        const started = startFocus(e.next, e.sprint || 15);
        if (!started) upsertTodo('🔥 ' + e.next, 'sos:' + e.id);
        close('sosWaste');
        toast(started ? '🔥 Sprint ' + (e.sprint || 15) + ' menit dimulai: ' + e.next : '🔥 Rebut kembali: ' + e.next + ' (To-Do paling atas).');
      });
    };
    render();
  }

  /* ------------------------------------------------------------------ pasang di aplikasi */
  // Tombol "Buntu" di header jadi "SOS" (pilihan tiga kondisi); tombol saat timer berjalan ikut.
  function patch() {
    const b = document.querySelector('.stuck-btn');
    if (b && !b.dataset.sos) {
      b.dataset.sos = '1'; b.removeAttribute('onclick');
      b.addEventListener('click', e => { e.preventDefault(); openPick(); });
      b.setAttribute('aria-label', 'SOS: Buntu, Macet, atau Wasted'); b.title = 'SOS: Buntu · Macet · Wasted';
      const sp = b.querySelector('span'); if (sp) sp.textContent = 'SOS';
    }
    document.querySelectorAll('.act2 button[onclick*="openStuckModal"]').forEach(x => {
      x.removeAttribute('onclick'); x.textContent = '🛟 SOS di Tengah Jalan'; x.addEventListener('click', () => openPick());
    });
    // Baris cepat di kartu sapaan (tab Fokus): satu ketukan untuk tiap kondisi.
    const tiles = $('heroTiles');
    if (tiles && !$('sosRow')) {
      tiles.insertAdjacentHTML('afterend', '<div class="sos-row" id="sosRow" role="group" aria-label="SOS">' +
        Object.keys(TYPES).map(k => '<button type="button" class="sos-q sos-' + k + '" data-sos="' + k + '"><span class="sos-qi" aria-hidden="true">' + TYPES[k].ic + '</span> ' + TYPES[k].name + '</button>').join('') + '</div>');
      $('sosRow').addEventListener('click', e => { const x = e.target.closest('[data-sos]'); if (x) go(x.dataset.sos); });
      try { if (window.LO_REST && LO_REST.patch) LO_REST.patch(); } catch (e) { }
    }
  }
  function boot() {
    try { S(); patch(); } catch (e) { console.error('[sos]', e); }
    setInterval(() => { try { patch(); } catch (e) { } }, 5000);
  }
  window.LO_SOS = { open: openPick, go, buntu: () => go('buntu'), macet: openMacet, wasted: openWasted, activity, dayCounts, weekCounts: d => counts(weekList(d)), _t: { S, counts, startFocus, TYPES, M_KIND, M_STANCE, W_WHAT, W_LOST, W_TRIG, W_RESET } };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
