/* =====================================================================
   LIFE OS · Beranda minimal + Sorotan (v1.4.0)
   - Tab Fokus tinggal: tanggal, satu Sorotan besar pilihan pengguna, lalu baris ringkas
     (Kontrak, Kokpit, To-do, Rutin, Hari ini). Sekali ketuk, baris terbuka jadi kartu lengkap.
   - Sorotan: Otomatis, Jam & tugas berjalan, Aksi berikutnya, Jeda kontrak, Rutin berikutnya,
     Jam & tanggal; ukuran Besar / Sangat besar; bisa layar penuh (layar tetap menyala).
   - Tidak ada fitur yang dihapus: kartu aslinya tetap ada dan bekerja seperti biasa.
   Aktif hanya di tema Compact (html.lc). Pilihan disimpan di lo_sorot_v1, beranda ringkas di lo_min_v1.
   ===================================================================== */
(function () {
  'use strict';
  if (window.LO_SOROT) return;
  const KEY = 'lo_sorot_v1';
  const MIN = 'lo_min_v1';
  const OPEN = 'lo_min_open';
  const $ = id => document.getElementById(id);
  const H = document.documentElement;
  const pad = n => String(n).padStart(2, '0');
  const hm = ms => { const t = new Date(ms); return pad(t.getHours()) + '.' + pad(t.getMinutes()); };
  const clock = ms => { const t = new Date(ms); return pad(t.getHours()) + ':' + pad(t.getMinutes()); };
  const mmss = ms => { const s = Math.max(0, Math.ceil(ms / 1000)); return pad(Math.floor(s / 60)) + ':' + pad(s % 60); };
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  const S = () => (typeof appState !== 'undefined' && appState ? appState : null);
  const today = () => { try { return getTodayStr(); } catch (e) { const d = new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); } };
  const toast = m => { try { showToast(m); } catch (e) { } };
  const DAYL = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
  const MONL = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];

  const TYPES = [
    ['auto', 'Otomatis', 'Saat sesi berjalan: jam & tugas. Selain itu: aksi berikutnya.'],
    ['sesi', 'Jam & tugas berjalan', 'Hitung mundur besar dan tugas yang sedang dikerjakan.'],
    ['aksi', 'Aksi berikutnya', 'Langkah selanjutnya, tulisan besar, langsung bisa dimulai.'],
    ['jeda', 'Jeda kontrak', 'Menit sejak update terakhir dan tombol Update posisi.'],
    ['rutin', 'Rutin berikutnya', 'Item Rutin yang sedang berjalan, bisa langsung dicentang.'],
    ['jam', 'Jam & tanggal', 'Jam besar seperti jam meja, aksi berikutnya di bawahnya.']
  ];
  const NAME = {}; TYPES.forEach(t => { NAME[t[0]] = t[1]; });

  /* ------------------------------------------------------------------ pengaturan */
  function conf() {
    let c = {};
    try { c = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { c = {}; }
    return { t: NAME[c.t] ? c.t : 'auto', size: c.size === 'xb' ? 'xb' : 'b', lite: c.lite !== false, lay: c.lay === 'satu' ? 'satu' : 'dua' };
  }
  function saveConf(c) { try { localStorage.setItem(KEY, JSON.stringify(c)); } catch (e) { } }
  const minOn = () => { try { return localStorage.getItem(MIN) !== '0'; } catch (e) { return true; } };
  const isLC = () => H.classList.contains('lc');
  const active = () => isLC() && minOn();

  /* ------------------------------------------------------------------ data */
  // Aksi berikutnya: target yang sudah ditulis di Kokpit, lalu to-do, jadwal hari ini, langkah roadmap.
  function nextAction() {
    const s = S(); if (!s) return null;
    const tg = (($('abcTarget') || {}).value || '').trim();
    const cur = curTask(s);
    // Saat laporan menunggu, kolom target = aksi yang akan dimulai sesudah lapor (bisa masih tugas tadi).
    if (tg && !s.activeTimer) {
      const same = !!s.pendingReport && tg.toLowerCase() === cur;
      return { kind: 'target', text: tg, same, k: s.pendingReport ? (same ? 'Masih tugas tadi · ganti di laporan kalau mau yang lain' : 'Ditulis di laporan') : 'Target di Kokpit' };
    }
    return suggest(s, [cur]);
  }
  const curTask = s => String((s.activeTimer && s.activeTimer.target) || (s.pendingReport && s.pendingReport.target) || '').trim().toLowerCase();
  // Saran dari to-do, jadwal hari ini, lalu langkah roadmap (selain teks di ex).
  function suggest(s, ex) {
    const same = x => { const v = String(x || '').trim().toLowerCase(); return !!v && ex.indexOf(v) >= 0; };
    const t = today();
    const td = (s.todos || []).find(x => x && x.date === t && !x.done && x.st !== 'batal' && !same(x.text));
    if (td) return { kind: 'todo', id: td.id, text: td.text, k: 'To-do hari ini' };
    const sc = (s.scheduled || []).filter(x => x && x.date === t && !x.done && x.st !== 'batal' && !same(x.title)).sort((a, b) => String(a.time).localeCompare(String(b.time)))[0];
    if (sc) return { kind: 'sched', id: sc.id, val: sc.title, text: sc.title + (sc.time ? ' (' + String(sc.time).replace(':', '.') + ')' : ''), k: 'Jadwal hari ini' };
    try {
      const p = typeof getActiveProject === 'function' ? getActiveProject() : null;
      if (p) { const pr = calcProjectProgress(p); if (pr.nextStep && !same(pr.nextStep.step.text)) return { kind: 'step', id: pr.nextStep.step.id, text: pr.nextStep.step.text, k: 'Langkah roadmap · ' + p.name }; }
    } catch (e) { }
    return null;
  }
  function mode(c) {
    const s = S();
    if (c.t === 'auto') return s && (s.activeTimer || s.pendingReport) ? 'sesi' : 'aksi';
    return c.t;
  }
  const kState = () => { try { return window.LO_KONTRAK && LO_KONTRAK.state ? LO_KONTRAK.state() : null; } catch (e) { return null; } };
  const rData = () => { try { return window.LO_RUTIN && LO_RUTIN.liteData ? LO_RUTIN.liteData() : null; } catch (e) { return null; } };
  const durMin = () => { const s = S(); return (s && +s.selectedDurationMin) || 20; };
  function pendSince(pr) { return pr.pendingSince || (pr.endMs && pr.endMs <= Date.now() ? pr.endMs : Date.now()); }
  function gapInfo() {
    const k = kState();
    if (!k || !k.active) return { st: 'off' };
    if (!k.opened) return { st: 'buka' };
    if (k.closed) return { st: 'tutup' };
    if (k.dasar) return { st: 'dasar' };
    if (!k.last) return { st: 'off' };
    const lim = k.lim || 30, m = Math.max(0, Math.floor((Date.now() - k.last) / 60000));
    return { st: 'on', last: k.last, lim, m, lvl: m > lim ? 'lewat' : (m >= lim - 10 ? 'waspada' : 'aman') };
  }

  /* ------------------------------------------------------------------ ikon */
  const IC = {
    down: '<path d="m6 9 6 6 6-6"/>',
    right: '<path d="m9 18 6-6-6-6"/>',
    maxi: '<polyline points="15 3 21 3 21 9"/><polyline points="9 21 3 21 3 15"/><line x1="21" y1="3" x2="14" y2="10"/><line x1="3" y1="21" x2="10" y2="14"/>',
    mini: '<polyline points="4 14 10 14 10 20"/><polyline points="20 10 14 10 14 4"/><line x1="14" y1="10" x2="21" y2="3"/><line x1="3" y1="21" x2="10" y2="14"/>',
    play: '<polygon points="7 4 19 12 7 20 7 4" fill="currentColor"/>',
    skip: '<polygon points="5 4 15 12 5 20 5 4"/><line x1="19" y1="5" x2="19" y2="19"/>',
    ccheck: '<circle cx="12" cy="12" r="10"/><path d="m9 12 2 2 4-4"/>',
    check: '<path d="M20 6 9 17l-5-5"/>',
    zap: '<path d="M4 14a1 1 0 0 1-.78-1.63l9.9-10.2a.5.5 0 0 1 .86.46l-1.92 6.02A1 1 0 0 0 13 10h7a1 1 0 0 1 .78 1.63l-9.9 10.2a.5.5 0 0 1-.86-.46l1.92-6.02A1 1 0 0 0 11 14z"/>',
    pin: '<path d="M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0"/><circle cx="12" cy="10" r="3"/>',
    pencil: '<path d="M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z"/>',
    shield: '<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/>',
    timer: '<line x1="10" x2="14" y1="2" y2="2"/><line x1="12" x2="15" y1="14" y2="11"/><circle cx="12" cy="14" r="8"/>',
    checks: '<path d="m3 17 2 2 4-4"/><path d="m3 7 2 2 4-4"/><path d="M13 6h8"/><path d="M13 12h8"/><path d="M13 18h8"/>',
    sprout: '<path d="M7 20h10"/><path d="M10 20c5.5-2.5.8-6.4 3-10"/><path d="M9.5 9.4c1.1.8 1.8 2.2 2.3 3.7-2 .4-3.5.4-4.8-.3-1.2-.6-2.3-1.9-3-4.2 2.8-.5 4.4 0 5.5.8z"/><path d="M14.1 6a7 7 0 0 0-1.1 4c1.9-.1 3.3-.6 4.3-1.4 1-1 1.6-2.3 1.7-4.6-2.7.1-4 1-4.9 2z"/>',
    chart: '<path d="M3 3v16a2 2 0 0 0 2 2h16"/><path d="M18 17V9"/><path d="M13 17V5"/><path d="M8 17v-3"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/>',
    x: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
    flame: '<path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.07-2.14-.22-4.05 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.15.43-2.29 1-3a2.5 2.5 0 0 0 2.5 2.5z"/>',
    gear: '<path d="M20 7h-9"/><path d="M14 17H5"/><circle cx="17" cy="17" r="3"/><circle cx="7" cy="7" r="3"/>',
    arrow: '<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>',
    puzzle: '<path d="M15.39 4.39a1 1 0 0 0 1.68-.47 2.5 2.5 0 1 1 3.01 3.01 1 1 0 0 0-.47 1.68l1.68 1.68a2.4 2.4 0 0 1 0 3.42l-1.61 1.61a.98.98 0 0 1-.84.28c-.47-.07-.8-.48-.97-.92a2.5 2.5 0 1 0-3.21 3.21c.44.17.85.5.92.97a.98.98 0 0 1-.28.84l-1.61 1.61a2.4 2.4 0 0 1-3.42 0l-1.68-1.68a1 1 0 0 0-1.68.47 2.5 2.5 0 1 1-3.01-3.01 1 1 0 0 0 .47-1.68l-1.68-1.68a2.4 2.4 0 0 1 0-3.42l1.61-1.61a.98.98 0 0 1 .84-.28c.47.07.8.48.97.92a2.5 2.5 0 1 0 3.21-3.21c-.44-.17-.85-.5-.92-.97a.98.98 0 0 1 .28-.84l1.61-1.61a2.4 2.4 0 0 1 3.42 0z"/>'
  };
  const ic = (n, s, sw) => '<svg width="' + (s || 20) + '" height="' + (s || 20) + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="' + (sw || 2) + '" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + IC[n] + '</svg>';

  /* ------------------------------------------------------------------ aksi */
  function openRow(id, focus) {
    const r = ROWS.find(x => x.id === id); if (!r) return;
    if (r.tab) { try { AH18.setTab(r.tab, { restore: false }); } catch (e) { } return; }
    setOpen(id);
    paintRows();
    const card = $(r.card);
    if (card && card.classList.contains('is-collapsed')) { try { AH18.toggleCard(card, true); } catch (e) { card.classList.remove('is-collapsed'); } }
    const row = document.querySelector('.lm-row[data-lm="' + id + '"]');
    setTimeout(() => { try { (row || card).scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (e) { } if (focus) { const f = $(focus); if (f) f.focus(); } }, 60);
  }
  function startAction(na) {
    const s = S(); if (!s || s.activeTimer || s.pendingReport) return;
    try {
      if (na && na.kind === 'todo' && typeof sendTodoToAbcById === 'function') sendTodoToAbcById(na.id);
      else if (na && na.kind === 'sched' && typeof sendSchedToAbcById === 'function') sendSchedToAbcById(na.id);
      else if (na && na.kind === 'step' && typeof launchNextSpotlightStep === 'function') launchNextSpotlightStep();
    } catch (e) { }
    const tg = $('abcTarget');
    if (!tg || !tg.value.trim()) { openRow('kokpit', 'abcTarget'); return; }
    const b = $('startBtn');
    if (b) b.click();
    setTimeout(() => { render(); if (!S().activeTimer) openRow('kokpit'); }, 200);
  }
  let finishArm = 0;
  function finish(btn) {
    const s = S(); if (!s || !s.activeTimer) return;
    if (Date.now() - finishArm > 3000) {
      finishArm = Date.now();
      if (btn) { const l = btn.querySelector('.lm-lbl'); if (l) l.textContent = 'Ketuk lagi untuk selesai'; }
      setTimeout(() => { if (Date.now() - finishArm >= 3000) render(); }, 3100);
      return;
    }
    finishArm = 0;
    try { finishTimerEarly(); } catch (e) { }
    setTimeout(() => { render(); openRow('kokpit'); }, 150);
  }
  // GRIND: form bawaan; nama tugas diisi dari sesi berjalan / aksi selanjutnya kalau kolomnya kosong.
  function grind() {
    closeFull();
    try { window.openGrind(); } catch (e) { toast('GRIND belum siap'); return; }
    const s = S(), T = s && (s.activeTimer || s.pendingReport), gt = $('gr_task');
    if (gt && !gt.value.trim()) { const v = (T && T.target) || ((nextAction() || {}).text) || ''; if (v) gt.value = v; }
  }
  function useSug(el) {
    const v = (el.getAttribute('data-t') || '').trim(), tg = $('abcTarget'); if (!tg || !v) return;
    tg.value = v;
    try { tg.dispatchEvent(new Event('input', { bubbles: true })); } catch (e) { }
    toast('Aksi selanjutnya: ' + v);
    render(true);
    openRow('kokpit');
  }
  function capture() {
    try { AH18.setTab('capture', { restore: false }); } catch (e) { }
    try { if (!appState.activeQcTab || appState.activeQcTab === 'cashflow') selectQcTab('penting'); } catch (e) { }
    setTimeout(() => { const el = $('qcMainText'); if (el) el.focus(); }, 300);
  }
  function act(a, el) {
    const s = S();
    switch (a) {
      case 'pick': openPick(); break;
      case 'grind': grind(); break;
      case 'cltick': { try { window.clTick(+el.getAttribute('data-i')); } catch (e) { } setTimeout(() => render(true), 40); break; }
      case 'clnew': openRow('kokpit'); setTimeout(() => { try { window.clToggle(); } catch (e) { } }, 160); break;
      case 'clmore': openRow('kokpit'); break;
      case 'todo': openRow('todo'); break;
      case 'usesug': useSug(el); break;
      case 'full': openFull(); break;
      case 'exit': closeFull(); break;
      case 'start': startAction(nextAction()); break;
      case 'manage': { const m = $('heroNextMore'); if (m) m.click(); else openRow('todo'); break; }
      case 'write': openRow('kokpit', 'abcTarget'); break;
      case 'finish': finish(el); break;
      case 'report': closeFull(); openRow('kokpit'); break;
      case 'capture': closeFull(); capture(); break;
      case 'pos': try { AH19.posisi(); } catch (e) { } break;
      case 'buka': try { AH19.bukaHari(); } catch (e) { } break;
      case 'kontrak': openRow('kontrak'); break;
      case 'dasar': closeFull(); try { LO_DASAR.open(); } catch (e) { } break;
      case 'rtick': {
        const id = el && el.getAttribute('data-id');
        if (id && window.LO_RUTIN && LO_RUTIN.liteTick && LO_RUTIN.liteTick(id, true, Date.now())) { toast('✅ Rutin dicentang'); render(); }
        break;
      }
      case 'ropen': closeFull(); try { LO_RUTIN.open(); } catch (e) { } break;
    }
    if (s) setTimeout(render, 60);
  }

  /* ------------------------------------------------------------------ isi Sorotan */
  function head(c, m, dark, full) {
    const label = c.t === 'auto' ? 'Otomatis · ' + NAME[m] : NAME[m];
    const shown = (c.t === 'auto' ? '<span class="lm-auto">Otomatis · </span>' : '') + esc(NAME[m]);
    return '<div class="lm-head">' +
      (full ? '<span class="lm-awake">' + ic('sun', 15) + 'Layar tetap menyala</span>'
        : '<button type="button" class="lm-chip" data-ls="pick" aria-label="Ganti yang diperbesar, sekarang: ' + esc(label) + '">' + shown + ic('down', 16, 2.3) + '</button>') +
      '<button type="button" class="lm-ib" data-ls="' + (full ? 'exit' : 'full') + '" aria-label="' + (full ? 'Keluar dari layar penuh' : 'Layar penuh') + '">' + ic(full ? 'mini' : 'maxi', 19) + '</button></div>';
  }
  const btn = (a, label, icon, cls, extra) => '<button type="button" class="lm-btn ' + (cls || '') + '" data-ls="' + a + '"' + (extra || '') + '>' + (icon ? ic(icon, 18, 2.2) : '') + '<span class="lm-lbl">' + esc(label) + '</span></button>';
  // Tombol mulai: di layar sempit (zoom besar) cukup "Mulai".
  const startBtn = () => '<button type="button" class="lm-btn lm-go" data-ls="start" aria-label="Mulai fokus ' + durMin() + ' menit">' + ic('play', 18, 2.2) + '<span class="lm-lbl">Mulai<span class="lm-dur"> ' + durMin() + ' menit</span></span></button>';
  const sq = (a, label, icon, extra) => '<button type="button" class="lm-sq" data-ls="' + a + '" aria-label="' + esc(label) + '"' + (extra || '') + '>' + ic(icon, 20) + '</button>';

  // Mengembalikan { dark, html } untuk jenis m.
  function body(c, m, full) {
    const s = S(), t = Date.now();
    if (m === 'sesi') {
      const T = s.activeTimer, pr = s.pendingReport;
      if (T && T.endMs) {
        const dur = (+T.durationSec || 0) * 1000 || Math.max(T.endMs - t, 1), left = Math.max(0, T.endMs - t), pct = Math.max(0, Math.min(100, (1 - left / dur) * 100));
        return {
          dark: true, html: '<div class="lm-k">Sedang dikerjakan</div>' +
            (full ? '<h1 class="lm-task">' + esc(T.target || 'Sesi fokus') + '</h1>' : '') +
            '<div class="lm-num lm-timer" data-lv="cd" data-end="' + T.endMs + '" data-dur="' + dur + '">' + mmss(left) + '</div>' +
            '<div class="lm-bar" role="progressbar" aria-label="Sesi berjalan" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + Math.round(pct) + '"><i data-lv="bar" style="width:' + pct.toFixed(1) + '%"></i></div>' +
            (full ? '<div class="lm-ends"><span>Mulai ' + hm(T.endMs - dur) + '</span><span>Selesai ' + hm(T.endMs) + '</span></div>'
              : '<h1 class="lm-task">' + esc(T.target || 'Sesi fokus') + '</h1><div class="lm-sub">Selesai ' + hm(T.endMs) + ' · alarm tetap bunyi</div>') +
            '<div class="lm-acts">' + btn('finish', 'Selesai & lapor', 'ccheck', 'lm-lime') + sq('capture', 'Tangkap pikiran yang lewat', 'zap') + '</div>'
        };
      }
      if (pr) {
        const since = pendSince(pr);
        return {
          dark: true, html: '<div class="lm-k">Waktunya lapor</div><h1 class="lm-big">Sesi selesai</h1>' +
            '<div class="lm-sub">' + esc(pr.target || 'Sesi fokus') + ' · sejak ' + hm(since) + '</div>' +
            '<div class="lm-acts">' + btn('report', 'Isi laporan', 'pencil', 'lm-lime') + '</div>'
        };
      }
      const na = nextAction();
      return {
        dark: false, html: '<div class="lm-k">Belum ada sesi berjalan</div><div class="lm-num lm-clock" data-lv="clock">' + clock(t) + '</div>' +
          (na ? '<div class="lm-sub">Berikutnya: ' + esc(na.text) + '</div>' : '<div class="lm-sub">Tulis satu aksi kecil, lalu mulai.</div>') +
          '<div class="lm-acts">' + (na ? startBtn() : btn('write', 'Tulis aksi', 'pencil', 'lm-go')) + '</div>'
      };
    }
    if (m === 'aksi') {
      const T = s.activeTimer, na = nextAction();
      const run = T && T.endMs ? '<div class="lm-note">Sesi berjalan · sisa <b data-lv="cd" data-end="' + T.endMs + '">' + mmss(T.endMs - t) + '</b></div>' : '';
      if (na) {
        return {
          dark: false, html: '<div class="lm-k">' + esc(na.k) + '</div><h1 class="lm-big">' + esc(na.text) + '</h1>' + run +
            '<div class="lm-acts">' + (T || s.pendingReport ? '' : startBtn()) +
            (na.id ? sq('manage', 'Kelola atau lewati item ini', 'skip') : sq('write', 'Ubah target di Kokpit', 'pencil')) + '</div>'
        };
      }
      return {
        dark: false, html: '<div class="lm-k">Aksi berikutnya</div><h1 class="lm-big">Belum ada aksi berikutnya</h1>' + run +
          '<div class="lm-sub">Tulis satu aksi kecil di Kokpit, atau tambah to-do hari ini.</div>' +
          '<div class="lm-acts">' + (T ? '' : btn('write', 'Tulis aksi', 'pencil', 'lm-go')) + '</div>'
      };
    }
    if (m === 'jeda') {
      const g = gapInfo();
      if (g.st === 'on') {
        const pct = Math.min(100, g.m / g.lim * 100);
        return {
          dark: false, html: '<div class="lm-k">Jeda tanpa laporan</div>' +
            '<div class="lm-jeda"><span class="lm-num" data-lv="jm" data-last="' + g.last + '">' + g.m + '</span><span class="lm-of">/' + g.lim + ' m</span>' +
            '<span class="lm-lvl lm-' + g.lvl + '" data-lv="lvl" data-lim="' + g.lim + '">' + (g.lvl === 'lewat' ? 'lewat batas' : g.lvl) + '</span></div>' +
            '<div class="lm-bar lm-bar-l" role="progressbar" aria-label="Jeda terpakai" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + Math.round(pct) + '"><i data-lv="jbar" style="width:' + pct.toFixed(1) + '%"></i></div>' +
            '<div class="lm-sub">Update terakhir ' + hm(g.last) + '</div>' +
            '<div class="lm-acts">' + btn('pos', 'Update posisi', 'pin', 'lm-go') + (s.activeTimer ? '' : sq('start', 'Mulai fokus', 'play')) + '</div>'
        };
      }
      const msg = g.st === 'buka' ? ['Hari belum dibuka', 'Buka hari dulu supaya jeda mulai dihitung.', btn('buka', 'Buka hari', 'sun', 'lm-go')]
        : g.st === 'tutup' ? ['Hari sudah ditutup', 'Jeda tidak dihitung lagi sampai besok.', '']
          : g.st === 'dasar' ? ['Mode Dasar', 'Jeda tidak dihitung. Cukup satu aksi kecil hari ini.', btn('dasar', 'Buka Mode Dasar', 'sprout', 'lm-go')]
          : ['Kontrak belum aktif', 'Jeda dihitung setelah kontrak aktif dan hari dibuka.', btn('kontrak', 'Lihat Kontrak', 'shield', 'lm-go')];
      return { dark: false, html: '<div class="lm-k">Jeda kontrak</div><h1 class="lm-big">' + msg[0] + '</h1><div class="lm-sub">' + msg[1] + '</div><div class="lm-acts">' + msg[2] + '</div>' };
    }
    if (m === 'rutin') {
      const R = rData();
      if (!R || !R.rows || !R.rows.length) return { dark: false, html: '<div class="lm-k">Rutin</div><h1 class="lm-big">Belum ada Rutin hari ini</h1><div class="lm-acts">' + btn('ropen', 'Buka Rutin', 'sprout', 'lm-go') + '</div>' };
      const r = R.rows.find(x => !x.done);
      const k = 'Rutin · ' + R.label + (R.W ? ' ' + R.w + '/' + R.W : '');
      if (!r) return { dark: false, html: '<div class="lm-k">' + esc(k) + '</div><h1 class="lm-big">Rutin ' + esc(R.label.toLowerCase()) + ' beres</h1><div class="lm-acts">' + btn('ropen', 'Buka Rutin', 'sprout', 'lm-go') + '</div>' };
      return {
        dark: false, html: '<div class="lm-k">' + esc(k) + '</div><h1 class="lm-big">' + esc(r.n) + '</h1>' + (r.s ? '<div class="lm-sub">' + esc(r.s) + '</div>' : '') +
          '<div class="lm-acts">' + (r.can ? btn('rtick', 'Centang', 'check', 'lm-go', ' data-id="' + esc(r.id) + '"') + sq('ropen', 'Buka Rutin', 'right') : btn('ropen', 'Buka di Rutin', 'right', 'lm-go')) + '</div>'
      };
    }
    // jam
    const d = new Date(t), na = nextAction(), T = s.activeTimer;
    return {
      dark: false, html: '<div class="lm-k">' + DAYL[d.getDay()] + ', ' + d.getDate() + ' ' + MONL[d.getMonth()] + '</div>' +
        '<div class="lm-num lm-clock" data-lv="clock">' + clock(t) + '</div>' +
        (T && T.endMs ? '<div class="lm-sub">Sesi: ' + esc(T.target || 'fokus') + ' · sisa <b data-lv="cd" data-end="' + T.endMs + '">' + mmss(T.endMs - t) + '</b></div>'
          : (na ? '<div class="lm-sub">Berikutnya: ' + esc(na.text) + '</div>' : '')) +
        (!T && !s.pendingReport && na ? '<div class="lm-acts">' + startBtn() + '</div>' : '')
    };
  }
  function sorotHtml(full) {
    const c = conf(), m = mode(c), b = body(c, m, full);
    return { m, dark: b.dark, html: head(c, m, b.dark, full) + b.html };
  }

  /* ------------------------------------------------------------------ beranda 2 bagian (1.4.1)
     Atas: tugas yang sedang berjalan + timer + pecahan checklist + GRIND.
     Bawah: AKSI SELANJUTNYA, besar, kapital, kartu terang menyala supaya tidak terlewat. */
  const hb = () => '<span class="lm-hb"><button type="button" class="lm-ib" data-ls="pick" aria-label="Atur beranda dan sorotan">' + ic('gear', 18) + '</button>' +
    '<button type="button" class="lm-ib" data-ls="full" aria-label="Layar penuh">' + ic('maxi', 19) + '</button></span>';
  const head2 = k => '<div class="lm-head lm-head2"><span class="lm-k">' + esc(k) + '</span>' + hb() + '</div>';
  const pill = (a, label, icon, cls, extra) => '<button type="button" class="lm-pill ' + (cls || '') + '" data-ls="' + a + '"' + (extra || '') + '>' + ic(icon, 16, 2.3) + '<span>' + esc(label) + '</span></button>';
  // Pecahan checklist tugas berjalan: yang belum selesai, paling banyak 3, bisa langsung dicentang.
  function clHtml(T) {
    const L = (T && T.checklist) || [];
    const grindB = pill('grind', 'Macet? GRIND', 'flame', 'lm-grind', ' aria-label="Macet? GRIND tugas ini"');
    if (!L.length) return '<div class="lm-tools">' + pill('clnew', 'Pecah jadi checklist', 'puzzle', 'lm-pl') + grindB + '</div>';
    const leaf = i => !L[i + 1] || L[i + 1].lvl <= L[i].lvl;
    const desc = i => { const o = []; for (let j = i + 1; j < L.length && L[j].lvl > L[i].lvl; j++) if (leaf(j)) o.push(j); return o; };
    let leaves = 0, done = 0; const open = [];
    L.forEach((it, i) => {
      const d = leaf(i) ? !!it.done : desc(i).every(j => L[j].done);
      if (leaf(i)) { leaves++; if (it.done) done++; }
      if (!d) open.push(i);
    });
    const show = open.slice(0, 3), more = open.length - show.length;
    return '<div class="lm-cl"><div class="lm-cl-h"><button type="button" class="lm-cl-hl" data-ls="clmore" aria-label="Lihat semua langkah checklist">Checklist · ' + done + '/' + leaves + (more > 0 ? ' · +' + more + ' lagi' : '') + '</button>' + grindB + '</div>' +
      (show.length ? show.map(i => '<button type="button" class="lm-cl-i lv' + (L[i].lvl || 0) + '" data-ls="cltick" data-i="' + i + '" aria-label="Centang: ' + esc(L[i].text) + '"><span class="lm-cb" aria-hidden="true"></span><span class="lm-ct">' + esc(L[i].text) + '</span></button>').join('')
        : '<div class="lm-cl-done">' + ic('check', 16, 2.6) + ' Semua langkah selesai</div>') + '</div>';
  }
  function nowHtml() {
    const s = S(), t = Date.now(), T = s.activeTimer, pr = s.pendingReport;
    if (T && T.endMs) {
      const dur = (+T.durationSec || 0) * 1000 || Math.max(T.endMs - t, 1), left = Math.max(0, T.endMs - t), pct = Math.max(0, Math.min(100, (1 - left / dur) * 100));
      return {
        dark: true, html: '<div class="lm-head lm-head2 lm-head-t"><div class="lm-num lm-timer" data-lv="cd" data-end="' + T.endMs + '" data-dur="' + dur + '">' + mmss(left) + '</div>' + hb() + '</div>' +
          '<div class="lm-bar" role="progressbar" aria-label="Sesi berjalan" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + Math.round(pct) + '"><i data-lv="bar" style="width:' + pct.toFixed(1) + '%"></i></div>' +
          '<div class="lm-k lm-k-run">Sedang dikerjakan · selesai ' + hm(T.endMs) + '</div>' +
          '<h1 class="lm-task">' + esc(T.target || 'Sesi fokus') + '</h1>' +
          clHtml(T) +
          '<div class="lm-acts">' + btn('finish', 'Selesai & lapor', 'ccheck', 'lm-lime') + sq('capture', 'Tangkap pikiran yang lewat', 'zap') + '</div>'
      };
    }
    if (pr) {
      return {
        dark: true, html: head2('Waktunya lapor') + '<h1 class="lm-big">Sesi selesai</h1>' +
          '<div class="lm-sub">' + esc(pr.target || 'Sesi fokus') + ' · sejak ' + hm(pendSince(pr)) + '</div>' +
          '<div class="lm-acts">' + btn('report', 'Isi laporan', 'pencil', 'lm-lime') + '</div>'
      };
    }
    return {
      dark: false, html: head2('Belum ada sesi berjalan') + '<div class="lm-num lm-clock" data-lv="clock">' + clock(t) + '</div>' +
        '<div class="lm-sub">Mulai dari aksi selanjutnya di bawah.</div>' +
        '<div class="lm-tools">' + pill('grind', 'Macet? GRIND', 'flame', 'lm-grind', ' aria-label="Macet? GRIND aksi selanjutnya"') + '</div>'
    };
  }
  function nextHtml() {
    const s = S(), na = nextAction(), run = !!s.activeTimer, pr = !!s.pendingReport;
    const k = '<div class="lm-nx-k">' + ic('arrow', 18, 2.6) + 'Aksi selanjutnya</div>';
    if (!na) {
      return {
        empty: true, html: k + '<h1 class="lm-nx-t">Belum ada aksi selanjutnya</h1>' +
          '<div class="lm-nx-s">' + (pr ? 'Tulis di laporan supaya langsung jalan setelah lapor.' : 'Tulis satu aksi fisik kecil, atau tambah to-do hari ini.') + '</div>' +
          '<div class="lm-acts">' + (run ? btn('todo', 'Tambah to-do', 'checks', 'lm-go') : btn('write', pr ? 'Tulis di laporan' : 'Tulis aksi selanjutnya', 'pencil', 'lm-go')) + '</div>'
      };
    }
    let acts, sug = '';
    const use = x => ' data-t="' + esc(x.val || x.text) + '"';
    if (pr && na.kind === 'target') {
      acts = btn('write', 'Ubah di laporan', 'pencil', 'lm-go');
      const sg = suggest(s, [curTask(s), na.text.toLowerCase()]);
      if (sg) sug = '<div class="lm-nx-sug"><span><b>Saran:</b> ' + esc(sg.text) + '</span><button type="button" class="lm-pill lm-pl" data-ls="usesug"' + use(sg) + '>Pakai</button></div>';
    } else if (pr) acts = btn('usesug', 'Pakai sebagai aksi selanjutnya', 'check', 'lm-go', use(na)) + sq('write', 'Tulis sendiri di laporan', 'pencil');
    else if (run) acts = na.id ? sq('manage', 'Kelola atau lewati item ini', 'skip') : '';
    else acts = startBtn() + (na.id ? sq('manage', 'Kelola atau lewati item ini', 'skip') : sq('write', 'Ubah aksi selanjutnya', 'pencil'));
    return {
      empty: false, html: k + '<h1 class="lm-nx-t">' + esc(na.text) + '</h1>' +
        '<div class="lm-nx-s">' + esc(run ? 'Setelah sesi ini · ' + na.k : pr && na.kind !== 'target' ? 'Saran: ' + na.k + ' · belum diisi di laporan' : na.k) + '</div>' +
        sug + '<div class="lm-acts">' + acts + '</div>'
    };
  }

  /* ------------------------------------------------------------------ baris ringkas */
  const ROWS = [
    { id: 'kontrak', card: 'lokCard', icon: 'shield', title: 'Kontrak', ord: 10, pick: 'jeda' },
    { id: 'kokpit', card: 'cockpitSection', icon: 'timer', title: 'Kokpit', ord: 20, pick: 'sesi' },
    { id: 'todo', card: 'todoSection', icon: 'checks', title: 'To-do', ord: 30, pick: 'aksi' },
    { id: 'rutin', card: null, tab: 'rutin', icon: 'sprout', title: 'Rutin', ord: 40, pick: 'rutin' },
    { id: 'hari', card: 'heroSection', icon: 'chart', title: 'Hari ini', ord: 50, pick: 'jam' }
  ];
  const getOpen = () => { try { return sessionStorage.getItem(OPEN) || ''; } catch (e) { return ''; } };
  const setOpen = id => { try { sessionStorage.setItem(OPEN, id || ''); } catch (e) { } };
  function rowStatus(r) {
    const s = S(), t = Date.now(), d = today();
    if (r.id === 'kontrak') {
      const g = gapInfo();
      if (g.st === 'on') return [g.m + '/' + g.lim + ' m jeda · ' + (g.lvl === 'lewat' ? 'lewat batas' : g.lvl), g.lvl === 'aman' ? 'ok' : (g.lvl === 'waspada' ? 'warn' : 'bad')];
      return [g.st === 'buka' ? 'Hari belum dibuka' : g.st === 'tutup' ? 'Hari sudah ditutup' : 'Belum aktif', g.st === 'buka' ? 'warn' : ''];
    }
    if (r.id === 'kokpit') {
      if (s.activeTimer && s.activeTimer.endMs) return ['Berjalan · sisa ' + mmss(s.activeTimer.endMs - t), 'ok'];
      if (s.pendingReport) return ['Menunggu laporan', 'warn'];
      const tg = (($('abcTarget') || {}).value || '').trim();
      return ['Siap · ' + durMin() + ' menit' + (tg ? ' · ' + tg : ''), ''];
    }
    if (r.id === 'todo') {
      const L = (s.todos || []).filter(x => x && x.date === d && x.st !== 'batal'), done = L.filter(x => x.done).length, nx = L.find(x => !x.done);
      return [L.length ? done + ' dari ' + L.length + ' hari ini' + (nx ? ' · ' + nx.text : '') : 'Belum ada to-do hari ini', ''];
    }
    if (r.id === 'rutin') {
      const R = rData(); if (!R || !R.rows || !R.rows.length) return ['Buka tab Rutin', ''];
      const nx = R.rows.find(x => !x.done);
      return [R.label + (R.W ? ' ' + R.w + '/' + R.W : '') + (nx ? ' · ' + nx.n : ' · beres'), ''];
    }
    // hari ini
    const logs = (s.logs || []).filter(l => l && l.date === d && (typeof isFocusLog !== 'function' || isFocusLog(l)));
    const min = logs.reduce((a, l) => a + (+l.durationMin || 0), 0);
    const L = (s.todos || []).filter(x => x && x.date === d && x.st !== 'batal');
    const note = $('heroNote'), nt = note && !note.hidden ? (($('heroNoteT') || {}).textContent || '') : '';
    return [nt || (min + 'm fokus · ' + logs.length + ' sesi · to-do ' + L.filter(x => x.done).length + '/' + L.length), nt ? 'warn' : ''];
  }
  function ensureRows() {
    const main = document.querySelector('main.container') || document.querySelector('main');
    if (!main) return false;
    if (!$('lmTop')) {
      const top = document.createElement('section');
      top.id = 'lmTop'; top.setAttribute('data-tg', 'fokus'); top.setAttribute('aria-label', 'Sorotan');
      main.insertBefore(top, main.firstChild);
    }
    if (!document.querySelector('.lm-row')) {
      const anchor = $('lmTop').nextSibling;
      ROWS.forEach(r => {
        const b = document.createElement('button');
        b.type = 'button'; b.className = 'lm-row'; b.setAttribute('data-tg', 'fokus'); b.setAttribute('data-lm', r.id);
        b.style.order = String(r.ord);
        b.innerHTML = '<span class="lm-ri">' + ic(r.icon, 20) + '</span><span class="lm-rt"><b>' + esc(r.title) + '</b><span class="lm-rs"></span></span><span class="lm-dot" aria-hidden="true"></span><span class="lm-rc">' + ic(r.tab ? 'right' : 'down', 18) + '</span>';
        main.insertBefore(b, anchor);
      });
    }
    return true;
  }
  function paintRows() {
    if (!ensureRows()) return;
    const open = active() ? getOpen() : '';
    ROWS.forEach(r => {
      const c = r.card && $(r.card);
      if (c) c.classList.toggle('lm-open', open === r.id);
      const b = document.querySelector('.lm-row[data-lm="' + r.id + '"]'); if (!b) return;
      const st = rowStatus(r);
      const rs = b.querySelector('.lm-rs'); if (rs && rs.textContent !== st[0]) rs.textContent = st[0];
      b.querySelector('.lm-dot').className = 'lm-dot' + (st[1] ? ' lm-' + st[1] : '');
      if (!r.tab) b.setAttribute('aria-expanded', open === r.id ? 'true' : 'false');
      b.setAttribute('aria-label', r.title + ': ' + st[0] + (r.tab ? '. Buka tab ' + r.title : (open === r.id ? '. Tutup kartu' : '. Buka kartu lengkap')));
    });
    // baris yang berurutan tampak satu kelompok; kartu yang terbuka memisahkan kelompok
    let prevRow = null;
    ROWS.forEach((r, i) => {
      const b = document.querySelector('.lm-row[data-lm="' + r.id + '"]'); if (!b) return;
      const joined = !!prevRow;
      b.classList.toggle('lm-join', joined);
      b.classList.toggle('lm-first', !joined);
      if (prevRow) prevRow.classList.remove('lm-last');
      b.classList.add('lm-last');
      prevRow = open === r.id && !r.tab ? null : b;
      if (open === r.id && !r.tab) b.classList.add('lm-last');
    });
  }

  /* ------------------------------------------------------------------ gambar */
  let lastSig = '';
  function render(force) {
    H.classList.toggle('lm', active());
    if (!active()) { paintRows(); return; }
    if (!ensureRows()) return;
    const c = conf(), two = c.lay === 'dua', top = $('lmTop');
    const o = two ? null : sorotHtml(false), nw = two ? nowHtml() : null, nx = two ? nextHtml() : null;
    const d = new Date(), hx = (() => { try { return window.AH19 && AH19.hectic && AH19.hectic(); } catch (e) { return false; } })();
    const sig = (two ? nw.html + '|' + nw.dark + '|' + nx.html : o.html + '|' + o.dark) + '|' + c.size + '|' + hx + '|' + d.getDate();
    if (force || sig !== lastSig) {
      lastSig = sig;
      top.className = 'lm-top lm-' + c.size + (two ? ' lm-two' : '');
      top.innerHTML = '<div class="lm-date"><span data-lv="date">' + DAYL[d.getDay()] + ', ' + d.getDate() + ' ' + MONL[d.getMonth()] + ' · <span data-lv="clk">' + hm(d.getTime()) + '</span></span>' +
        (hx ? '<button type="button" class="lm-hx" data-ls="pos">Hectic · lapor posisi</button>' : '') + '</div>' +
        (two ? '<div class="lm-card lm-now' + (nw.dark ? ' lm-dark' : '') + '" data-m="now">' + nw.html + '</div>' +
          '<div class="lm-card lm-nx' + (nx.empty ? ' lm-empty' : '') + '" data-m="next">' + nx.html + '</div>'
          : '<div class="lm-card' + (o.dark ? ' lm-dark' : '') + '" data-m="' + o.m + '">' + o.html + '</div>');
    }
    if (Date.now() - finishArm < 3000) document.querySelectorAll('[data-ls="finish"] .lm-lbl').forEach(l => { l.textContent = 'Ketuk lagi untuk selesai'; });
    paintRows();
    if ($('lmFull') && $('lmFull').classList.contains('open')) paintFull();
    tick();
  }
  function tick() {
    const t = Date.now();
    document.querySelectorAll('[data-lv]').forEach(el => {
      const k = el.getAttribute('data-lv');
      if (k === 'cd') { const v = mmss(+el.getAttribute('data-end') - t); if (el.textContent !== v) el.textContent = v; }
      else if (k === 'bar') {
        const tm = el.closest('.lm-card,.lm-full-in') && el.closest('.lm-card,.lm-full-in').querySelector('[data-lv="cd"][data-dur]');
        if (tm) { const end = +tm.getAttribute('data-end'), dur = +tm.getAttribute('data-dur'); el.style.width = Math.max(0, Math.min(100, (1 - Math.max(0, end - t) / dur) * 100)).toFixed(1) + '%'; }
      } else if (k === 'clock') { const v = clock(t); if (el.textContent !== v) el.textContent = v; }
      else if (k === 'clk') { const v = hm(t); if (el.textContent !== v) el.textContent = v; }
      else if (k === 'jm') { const v = String(Math.max(0, Math.floor((t - +el.getAttribute('data-last')) / 60000))); if (el.textContent !== v) { el.textContent = v; render(true); } }
    });
    const s = S();
    if (s && s.activeTimer && s.activeTimer.endMs) {
      // status baris Kokpit ikut berdetak, supaya sama dengan timer besar
      const rs = document.querySelector('.lm-row[data-lm="kokpit"] .lm-rs');
      if (rs) { const v = 'Berjalan · sisa ' + mmss(s.activeTimer.endMs - t); if (rs.textContent !== v) rs.textContent = v; }
      if (t >= s.activeTimer.endMs + 1500) render();
    }
  }

  /* ------------------------------------------------------------------ layar penuh */
  let wake = null;
  async function awake(on) {
    const c = window.Capacitor, p = c && c.Plugins && c.Plugins.AhLite;
    if (p && p.keepAwake && c.isNativePlatform && c.isNativePlatform()) { try { await p.keepAwake({ on: !!on }); return; } catch (e) { } }
    try {
      if (on && 'wakeLock' in navigator) wake = await navigator.wakeLock.request('screen');
      else if (!on && wake) { await wake.release(); wake = null; }
    } catch (e) { }
  }
  function paintFull() {
    const f = $('lmFull'); if (!f) return;
    const c = conf(), o = sorotHtml(true);
    f.querySelector('.lm-full-in').className = 'lm-full-in lm-' + c.size + (o.dark ? ' lm-dark' : '');
    f.querySelector('.lm-full-in').innerHTML = o.html;
  }
  function openFull() {
    let f = $('lmFull');
    if (!f) {
      f = document.createElement('div');
      f.id = 'lmFull'; f.className = 'lm-full'; f.setAttribute('role', 'dialog'); f.setAttribute('aria-modal', 'true'); f.setAttribute('aria-label', 'Sorotan layar penuh');
      f.innerHTML = '<div class="lm-full-in"></div>';
      document.body.appendChild(f);
    }
    paintFull();
    f.classList.add('open');
    H.classList.add('lm-fs');
    awake(true);
    tick();
  }
  function closeFull() {
    const f = $('lmFull'); if (!f || !f.classList.contains('open')) return false;
    f.classList.remove('open'); H.classList.remove('lm-fs');
    awake(false);
    return true;
  }

  /* ------------------------------------------------------------------ pilih yang diperbesar */
  let draft = null;
  function paintPick() {
    const b = $('lmPickBody'); if (!b || !draft) return;
    b.innerHTML = '<div class="lm-prow"><span>Beranda</span><div class="lm-seg" role="group" aria-label="Tata letak beranda">' +
      [['dua', '2 bagian'], ['satu', '1 sorotan']].map(x => '<button type="button" aria-pressed="' + (draft.lay === x[0]) + '" data-pk="lay" data-v="' + x[0] + '">' + x[1] + '</button>').join('') + '</div></div>' +
      '<div class="lm-pnote">' + (draft.lay === 'dua' ? '2 bagian: atas = tugas berjalan, timer, checklist, GRIND; bawah = AKSI SELANJUTNYA. Pilihan di bawah ini untuk layar penuh dan Layar Lite.' : '1 sorotan: satu kartu besar sesuai pilihan di bawah.') + '</div>' +
      '<div class="lm-opts" role="radiogroup" aria-label="Yang diperbesar">' + TYPES.map(t =>
      '<button type="button" class="lm-opt" role="radio" aria-checked="' + (draft.t === t[0]) + '" data-pk="t" data-v="' + t[0] + '">' +
      '<span class="lm-radio" aria-hidden="true"></span><span class="lm-ot"><b>' + esc(t[1]) + (t[0] === 'auto' ? ' <em>disarankan</em>' : '') + '</b><span>' + esc(t[2]) + '</span></span></button>').join('') + '</div>' +
      '<div class="lm-prow"><span>Ukuran</span><div class="lm-seg" role="group" aria-label="Ukuran">' +
      [['b', 'Besar'], ['xb', 'Sangat besar']].map(x => '<button type="button" aria-pressed="' + (draft.size === x[0]) + '" data-pk="size" data-v="' + x[0] + '">' + x[1] + '</button>').join('') + '</div></div>' +
      '<button type="button" class="lm-sw" role="switch" aria-checked="' + draft.lite + '" data-pk="lite"><span>Pakai juga di Layar Lite (layar kunci)</span><i aria-hidden="true"></i></button>' +
      '<button type="button" class="lm-sw" role="switch" aria-checked="' + draft.min + '" data-pk="min"><span>Beranda ringkas (fitur lain jadi baris)</span><i aria-hidden="true"></i></button>' +
      '<button type="button" class="btn btn-primary btn-block lm-save" data-pk="save">Simpan</button>';
  }
  function closePick() { const m = $('lmPick'); if (!m || !m.classList.contains('open')) return false; m.classList.remove('open'); return true; }
  function openPick(pre) {
    const c = conf();
    draft = { t: pre && NAME[pre] ? pre : c.t, size: c.size, lite: c.lite, min: minOn(), lay: c.lay };
    let m = $('lmPick');
    if (!m) {
      m = document.createElement('div');
      m.id = 'lmPick'; m.className = 'modal-backdrop lo-lite-modal lm-pick';
      m.setAttribute('role', 'dialog'); m.setAttribute('aria-modal', 'true'); m.setAttribute('aria-label', 'Pilih yang diperbesar');
      m.innerHTML = '<div class="modal-box"><div class="modal-sticky-top"><div class="card-title">Pilih yang diperbesar</div>' +
        '<button type="button" class="btn btn-xs" data-pk="close" aria-label="Tutup">✕</button></div><div id="lmPickBody"></div></div>';
      m.addEventListener('click', e => {
        if (e.target === m) { closePick(); return; }
        const b = e.target.closest && e.target.closest('[data-pk]'); if (!b) return;
        const k = b.getAttribute('data-pk'), v = b.getAttribute('data-v');
        if (k === 'close') { closePick(); return; }
        if (k === 't' || k === 'size' || k === 'lay') draft[k] = v;
        else if (k === 'lite' || k === 'min') draft[k] = !draft[k];
        else if (k === 'save') {
          saveConf({ t: draft.t, size: draft.size, lite: draft.lite, lay: draft.lay });
          try { localStorage.setItem(MIN, draft.min ? '1' : '0'); } catch (x) { }
          closePick(); render(true);
          try { if (window.LO_LITE) LO_LITE.push(true); } catch (x) { }
          toast(!draft.min ? 'Beranda lengkap dipakai lagi' : draft.lay === 'dua' ? 'Beranda 2 bagian' : 'Sorotan: ' + NAME[draft.t]);
          return;
        }
        paintPick();
      });
    }
    document.body.appendChild(m);
    paintPick();
    m.classList.add('open');
  }

  /* ------------------------------------------------------------------ ketukan */
  let lp = 0, lpFired = false;
  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('[data-ls]');
    if (b && (b.closest('#lmTop') || b.closest('#lmFull'))) { e.preventDefault(); act(b.getAttribute('data-ls'), b); return; }
    const r = e.target.closest && e.target.closest('.lm-row');
    if (r) {
      if (lpFired) { lpFired = false; return; }
      const id = r.getAttribute('data-lm'), row = ROWS.find(x => x.id === id);
      if (row.tab) { openRow(id); return; }
      if (getOpen() === id) { setOpen(''); paintRows(); }
      else openRow(id);
    }
  });
  // tekan lama baris = pilih baris itu untuk diperbesar
  document.addEventListener('pointerdown', e => {
    const r = e.target.closest && e.target.closest('.lm-row'); if (!r) return;
    lpFired = false; clearTimeout(lp);
    lp = setTimeout(() => { lpFired = true; const row = ROWS.find(x => x.id === r.getAttribute('data-lm')); openPick(row && row.pick); }, 520);
  });
  ['pointerup', 'pointercancel', 'pointerleave'].forEach(ev => document.addEventListener(ev, () => { clearTimeout(lp); setTimeout(() => { lpFired = false; }, 450); }, true));

  /* ------------------------------------------------------------------ sambungan ke aplikasi */
  (function hookBack() {
    const prev = window.AH_back;
    window.AH_back = function () { if (closePick()) return true; if (closeFull()) return true; return typeof prev === 'function' ? !!prev() : false; };
  })();
  (function hookToggle() {
    // Semua fitur / tautan lain yang membuka kartu di tab Fokus: baris ringkasnya ikut terbuka.
    const A = window.AH18; if (!A || typeof A.toggleCard !== 'function') return;
    const o = A.toggleCard;
    A.toggleCard = function (card, expand) {
      const r = o.apply(this, arguments);
      try {
        const row = card && ROWS.find(x => x.card === card.id);
        if (row && active() && expand !== false && getOpen() !== row.id) { setOpen(row.id); paintRows(); }
      } catch (e) { }
      return r;
    };
  })();
  (function hookSave() {
    const o = window.saveState; if (typeof o !== 'function') return;
    let t = 0;
    window.saveState = function () { const r = o.apply(this, arguments); clearTimeout(t); t = setTimeout(() => render(), 250); return r; };
  })();
  try {
    if (navigator.serviceWorker && navigator.serviceWorker.addEventListener) {
      navigator.serviceWorker.addEventListener('message', e => {
        const d = (e && e.data) || {};
        if (d.type === 'aksi' && d.aksi === 'fokus' && active()) setTimeout(() => { const s = S(); if (s && !s.activeTimer && !s.pendingReport) openRow('kokpit', 'abcTarget'); }, 400);
      });
    }
  } catch (e) { }
  let inT = 0, moT = 0;
  document.addEventListener('input', e => { if (e.target && e.target.id === 'abcTarget') { clearTimeout(inT); inT = setTimeout(() => render(), 400); } });
  // Tema berubah (Compact <-> lama): beranda ringkas ikut menyala/mati.
  new MutationObserver(() => { clearTimeout(moT); moT = setTimeout(() => render(true), 60); }).observe(H, { attributes: true, attributeFilter: ['class', 'data-theme'] });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) render(true); });

  function boot() {
    ensureRows();
    render(true);
    setInterval(tick, 1000);
    setInterval(() => render(), 15000);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => setTimeout(boot, 300));
  else setTimeout(boot, 300);

  // Kartu tab Fokus diminta tampil dari tempat lain (Semua fitur, tautan): baris ringkasnya dibuka.
  function reveal(cardId) {
    const r = ROWS.find(x => x.card === cardId);
    if (!r || !active() || getOpen() === r.id) return;
    setOpen(r.id); paintRows();
  }

  window.LO_SOROT = {
    conf, nextAction, mode: () => mode(conf()), pick: openPick, full: openFull, render, openRow, reveal,
    _t: { body, rowStatus, ROWS, TYPES, gapInfo, nowHtml, nextHtml }
  };
})();
