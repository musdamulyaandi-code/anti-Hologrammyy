/* LIFE OS — 🛡️ Kunci komitmen: supaya tidak gampang kabur dari komitmen.
   1) Kalimat komitmen, ditulis sendiri saat semangat. Melonggarkan aturan (kontrak atau Rutin) harus mengetik
      ulang kalimat ini persis; tidak bisa ditempel.
   2) Jalan resmi berhenti: mematikan perlindungan hapus, mengakhiri kontrak, mematikan Rutin, atau mematikan
      pasal Hilang = Hangus harus lewat permintaan: ketik ulang kalimat → tunggu 24 jam → jalankan dalam
      24 jam berikutnya (lewat dari itu kedaluwarsa). Sengaja tidak ada pengingat saat waktunya tiba.
      Permintaan dan pelaksanaannya dikirim ke LF.
   3) Perlindungan hapus (APK, AhAdminReceiver): selama aktif, Android menolak penghapusan sampai perlindungan
      dimatikan di Pengaturan; peringatannya memuat kalimat komitmen. Dimatikan di luar jalan resmi
      = pelanggaran penuh 'kabur'.
   4) Pasal Hilang = Hangus: setelah dikirim ke saksi, laporan LIFE OS yang berhenti lebih dari 24 jam tanpa
      kabar = pelanggaran 'hilang' sebesar sisa deposit (bisa banding). Laporan ke LF mencantumkan batas
      laporan berikutnya; ada pengingat 2 jam dan 15 menit sebelum batas. Kabar/libur lapor bisa dikirim dulu.
   Data di appState.kunci (ikut backup). */
(function () {
  'use strict';
  const $ = id => document.getElementById(id);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const now = () => (typeof window.__loNow === 'function' ? window.__loNow() : Date.now());
  const pad = n => String(n).padStart(2, '0');
  const DAYS = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'], MON = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  const fmt = ms => { const t = new Date(ms); return pad(t.getHours()) + '.' + pad(t.getMinutes()); };
  const when = ms => { const t = new Date(ms); return DAYS[t.getDay()] + ' ' + t.getDate() + ' ' + MON[t.getMonth()] + ' ' + fmt(ms); };
  const hms = ms => { const s = Math.max(0, Math.floor(ms / 1000)); return Math.floor(s / 3600) + ':' + pad(Math.floor(s % 3600 / 60)) + ':' + pad(s % 60); };
  const uid = p => p + '_' + now().toString(36) + Math.random().toString(36).slice(2, 6);
  const toast = m => { try { showToast(m); } catch (e) { } };
  const save = () => { try { saveState(); } catch (e) { } };
  const plug = n => (window.Capacitor && Capacitor.Plugins && Capacitor.Plugins[n]) || null;
  const native = () => !!(window.Capacitor && Capacitor.isNativePlatform && Capacitor.isNativePlatform());
  const KO = () => window.LO_KONTRAK || null;
  const api = () => (KO() && KO().api) || null;
  const kActive = () => { try { const a = api(); return !!(a && a.active && a.active()); } catch (e) { return false; } };
  const kState = () => { try { return KO()._t.K(); } catch (e) { return null; } };
  const wl = (k, v) => '*' + k + ' :* _' + String(v || '-') + '_';
  const H = 3600000, COOL = 24 * H, WINDOW = 24 * H, MIN_PLEDGE = 40;
  const NID = { h2: 2721, h0: 2722 };
  const WHAT = {
    guard: ['🛡️', 'Matikan perlindungan hapus'],
    kontrak: ['🚪', 'Akhiri kontrak'],
    rutin: ['🌱', 'Matikan Rutin'],
    hilang: ['📜', 'Matikan pasal Hilang = Hangus']
  };
  const EXPLAIN = 'Perlindungan hapus LIFE OS: selama aktif, LIFE OS tidak bisa dihapus sebelum perlindungan ini dimatikan di Pengaturan. Tidak ada izin lain: LIFE OS tidak bisa mengunci, mengubah, atau menghapus isi HP.';

  /* ------------------------------------------------------------------ data */
  function S() {
    const s = appState.kunci = (appState.kunci && typeof appState.kunci === 'object') ? appState.kunci : {};
    if (!s.v) s.v = 1;
    if (typeof s.pledge !== 'string') s.pledge = '';
    if (!s.guard || typeof s.guard !== 'object') s.guard = { want: false };
    if (!s.hilang || typeof s.hilang !== 'object') s.hilang = { on: true, hours: 24 };
    if (!s.sent || typeof s.sent !== 'object') s.sent = {};
    if (!Array.isArray(s.reqs)) s.reqs = [];
    if (!s.lastRep) s.lastRep = now(); // jam laporan mulai dihitung sejak fitur ini ada
    return s;
  }

  /* ------------------------------------------------------------------ kalimat komitmen */
  const norm = x => String(x || '').normalize('NFKC').replace(/[‘’‚′`]/g, "'").replace(/[“”„″]/g, '"')
    .replace(/\s+/g, ' ').trim().replace(/[.!\s]+$/, '').toLowerCase();
  const hasPledge = () => norm(S().pledge).length >= MIN_PLEDGE;
  const matches = x => hasPledge() && norm(x) === norm(S().pledge);
  const okChars = x => { const a = norm(x), b = norm(S().pledge); let i = 0; while (i < a.length && i < b.length && a[i] === b[i]) i++; return i; };

  /* ------------------------------------------------------------------ lembar */
  const onClose = {};
  function modal(id, html, closeCb) {
    let m = $(id);
    if (!m) { m = document.createElement('div'); m.id = id; m.addEventListener('click', e => { if (e.target === m || e.target.closest('[data-close]')) closeM(id); }); }
    const box = m.querySelector('.modal-box'), top = box ? box.scrollTop : 0, keep = m.classList.contains('open');
    m.className = 'modal-backdrop lok-modal kc-modal';
    m.innerHTML = '<div class="modal-box">' + html + '</div>';
    if (!keep || !m.parentNode) document.body.appendChild(m); // gambar ulang tidak memindahkan lembar ke atas lembar lain
    m.classList.add('open');
    if (keep && top) m.querySelector('.modal-box').scrollTop = top;
    if (closeCb) onClose[id] = closeCb;
    return m;
  }
  function closeM(id) { const f = onClose[id]; delete onClose[id]; const m = $(id); if (m) m.classList.remove('open'); if (f) { try { f(); } catch (e) { } } }
  const isOpen = id => { const m = $(id); return !!(m && m.classList.contains('open')); };
  const head = (t, id) => '<div class="modal-sticky-top"><div class="card-title">' + t + '</div><button type="button" class="btn btn-xs" data-close="' + id + '" aria-label="Tutup">✕</button></div>';

  // Ketik ulang kalimat komitmen persis. Hasil: true kalau cocok dan dilanjutkan.
  function typeSheet(title, sub, cta) {
    return new Promise(resolve => {
      let done = false, prev = '';
      const fin = ok => { if (done) return; done = true; if (isOpen('kcType')) closeM('kcType'); resolve(ok); };
      const L = norm(S().pledge).length;
      modal('kcType', head('✍️ ' + esc(title), 'kcType') +
        '<p class="sheet-sub">' + sub + '</p>' +
        '<div class="kc-pledge" aria-label="Kalimat komitmen">' + esc(S().pledge) + '</div>' +
        '<label class="lok-lbl" for="kcIn">Ketik ulang persis (tidak bisa ditempel)</label>' +
        '<textarea id="kcIn" class="lok-in" rows="4" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false"></textarea>' +
        '<div class="kc-meter" aria-hidden="true"><i id="kcBar"></i></div><p class="lok-note" id="kcMsg">0 dari ' + L + ' huruf cocok.</p>' +
        '<button type="button" class="btn btn-primary btn-block lok-gap-top" id="kcGo" disabled>' + esc(cta) + '</button>' +
        '<button type="button" class="btn btn-block" id="kcNo">Batal, aku tetap berkomitmen</button>', () => fin(false));
      const inp = $('kcIn'), go = $('kcGo');
      const upd = () => {
        // Teks yang masuk sekaligus (tempel lewat papan ketik) ditolak.
        if (inp.value.length - prev.length > 20) { inp.value = prev; toast('✍️ Harus diketik sendiri, tidak bisa ditempel.'); }
        prev = inp.value;
        const n = okChars(inp.value), ok = matches(inp.value);
        $('kcBar').style.width = Math.round(n / Math.max(1, L) * 100) + '%';
        $('kcMsg').textContent = ok ? '✓ Sama persis.' : n + ' dari ' + L + ' huruf cocok.';
        go.disabled = !ok;
      };
      ['paste', 'drop'].forEach(ev => inp.addEventListener(ev, e => { e.preventDefault(); toast('✍️ Harus diketik sendiri, tidak bisa ditempel.'); }));
      inp.addEventListener('input', upd);
      go.addEventListener('click', () => { if (matches(inp.value)) fin(true); });
      $('kcNo').addEventListener('click', () => fin(false));
      setTimeout(() => { try { inp.focus(); } catch (e) { } }, 60);
    });
  }
  function askYes(title, body, yes) {
    return new Promise(resolve => {
      let done = false;
      const fin = ok => { if (done) return; done = true; if (isOpen('kcAsk')) closeM('kcAsk'); resolve(ok); };
      modal('kcAsk', head(esc(title), 'kcAsk') + '<p class="sheet-sub">' + body + '</p>' +
        '<button type="button" class="btn btn-block" id="kcAskYes">' + esc(yes) + '</button>' +
        '<button type="button" class="btn btn-primary btn-block" id="kcAskNo">Batal</button>', () => fin(false));
      $('kcAskYes').addEventListener('click', () => fin(true));
      $('kcAskNo').addEventListener('click', () => fin(false));
    });
  }
  // Untuk modul lain: melonggarkan aturan butuh ketik ulang kalimat (kalau kalimatnya sudah ada).
  async function confirm(what, note) {
    if (!hasPledge()) return true;
    const ok = await typeSheet(what, 'Melonggarkan komitmen butuh kalimatmu sendiri. ' + esc(note || ''), 'Lanjutkan');
    if (!ok) toast('💪 Batal. Aturan tetap seperti semula.');
    return ok;
  }

  /* ------------------------------------------------------------------ kirim ke LF / saksi */
  async function shareTo(who, text) {
    try { if (KO() && KO().share) { await KO().share(text, who); return true; } } catch (e) { }
    try { const W = plug('AhWidget'); if (native() && W) { await W.shareContent({ text, pkg: null }); mark(); return true; } } catch (e) { }
    return false;
  }

  /* ------------------------------------------------------------------ permintaan berhenti (jeda 24 jam) */
  const reqState = (r, t) => r.done ? 'done' : r.cancel ? 'cancel' : t >= r.exp ? 'exp' : t >= r.due ? 'ready' : 'wait';
  const live = t => S().reqs.filter(r => { const s = reqState(r, t); return s === 'wait' || s === 'ready'; });
  const pending = what => live(now()).find(r => r.what === what) || null;
  const label = w => WHAT[w][0] + ' ' + WHAT[w][1];
  async function request(what, payload) {
    const s = S();
    if (!hasPledge()) { toast('✍️ Tulis kalimat komitmen dulu.'); open(); return null; }
    const ex = pending(what); if (ex) { toast('Permintaan ini sudah ada: ' + WHAT[what][1] + '.'); open(); return ex; }
    const ok = await typeSheet('Minta: ' + WHAT[what][1],
      'Jalan resmi untuk berhenti. Setelah kalimat ini diketik persis, permintaannya baru bisa dijalankan <b>24 jam lagi</b>, dan hanya dalam 24 jam sesudahnya. LF diberi tahu.',
      'Kirim permintaan (bisa dijalankan 24 jam lagi)');
    if (!ok) { toast('💪 Bagus. Komitmen tetap jalan.'); return null; }
    const t = now(), r = { id: uid('rq'), what, at: t, due: t + COOL, exp: t + COOL + WINDOW, payload: payload || null };
    s.reqs = s.reqs.filter(x => reqState(x, t) !== 'exp' || t - x.exp < 30 * 24 * H);
    s.reqs.push(r); save(); kick();
    toast('🚪 Permintaan dicatat. Bisa dijalankan ' + when(r.due) + '.');
    await shareTo('partner', '*🚪 PERMINTAAN BERHENTI · ' + when(t) + '*\n' + wl('Yang diminta', WHAT[what][1]) + '\n' + wl('Bisa dijalankan', 'paling cepat ' + when(r.due)) +
      '\n_Kalimat komitmen sudah kuketik ulang. Kalau ini cuma dorongan sesaat, tolong ingatkan aku sebelum waktunya._');
    return r;
  }
  const EXEC = {
    async guard() {
      const W = plug('AhWidget'); if (!native() || !W || !W.guardDisable) { toast('Perlindungan hapus hanya ada di aplikasi Android.'); return false; }
      try { await W.guardDisable(); } catch (e) { toast('⚠️ ' + ((e && e.message) || 'Perlindungan tidak bisa dimatikan.')); return false; }
      const g = S().guard; g.want = false; g.offOk = now(); save(); setTimeout(syncGuard, 800); return true;
    },
    async kontrak() { const a = api(); if (!a || !a.endKontrak) return false; a.endKontrak(); return true; },
    async rutin(r) { try { if (window.LO_RUTIN && LO_RUTIN._t && LO_RUTIN._t.applySet) { LO_RUTIN._t.applySet(r.payload); return true; } } catch (e) { } return false; },
    async hilang() { S().hilang.on = false; save(); return true; }
  };
  async function runReq(id) {
    const r = S().reqs.find(x => x.id === id); if (!r || reqState(r, now()) !== 'ready') return;
    if (!(await askYes('Jalankan sekarang?', esc(WHAT[r.what][1]) + '. Permintaan ini sudah menunggu 24 jam. LF akan diberi tahu.', 'Ya, jalankan'))) return;
    if (!(await EXEC[r.what](r))) return;
    r.done = now(); save(); kick();
    toast('🚪 Dijalankan: ' + WHAT[r.what][1] + '.');
    await shareTo('partner', '*🚪 BERHENTI DIJALANKAN · ' + when(r.done) + '*\n' + wl('Yang dijalankan', WHAT[r.what][1]) + '\n' + wl('Diminta', when(r.at)));
  }
  function cancelReq(id) {
    const r = S().reqs.find(x => x.id === id); if (!r || r.done || r.cancel) return;
    r.cancel = now(); save(); kick(); toast('💪 Permintaan dibatalkan. Komitmen tetap jalan.');
  }

  /* ------------------------------------------------------------------ perlindungan hapus */
  let gs = null; // status terakhir dari Android
  const warnText = () => 'Kalimat komitmenmu: "' + S().pledge.trim() + '"\n\nMematikan perlindungan di sini = kabur dari komitmen: tercatat sebagai pelanggaran penuh. Jalan resmi: minta berhenti di LIFE OS (jeda 24 jam).';
  async function guardStatus() {
    const W = plug('AhWidget'); if (!native() || !W || !W.guardStatus) return null;
    try { const r = await W.guardStatus(); return r && typeof r === 'object' ? r : null; } catch (e) { return null; }
  }
  async function syncGuard() {
    const st = await guardStatus(); gs = st;
    if (st) {
      const g = S().guard;
      if (st.active) { if (!g.want) { g.want = true; g.onAt = st.onAt || now(); g.tried = 0; save(); } }
      else if (g.want) {
        g.want = false;
        if (!st.offOk) { // dimatikan langsung di Pengaturan HP, bukan lewat permintaan resmi
          const at = st.offAt || now(); g.kabur = at;
          let v = null;
          try { const A = api(); if (A && A.active() && A.vio) v = A.vio('kabur|' + Math.round(at / 60000), 'kabur', at, 'Perlindungan hapus dimatikan lewat Pengaturan HP jam ' + fmt(at) + ', bukan lewat permintaan resmi di LIFE OS.'); } catch (e) { }
          toast('🛡️ Perlindungan hapus dimatikan di luar jalan resmi' + (v ? ': tercatat sebagai pelanggaran.' : '.'));
        }
        save();
      }
    }
    kick();
  }
  async function guardOn() {
    if (!hasPledge()) { toast('✍️ Tulis kalimat komitmen dulu.'); return; }
    const W = plug('AhWidget'); if (!native() || !W || !W.guardEnable) { toast('Perlindungan hapus hanya ada di aplikasi Android (APK).'); return; }
    S().guard.tried = now(); save(); paintSheet();
    try { await W.guardEnable({ explain: EXPLAIN, warn: warnText() }); } catch (e) { toast('⚠️ ' + ((e && e.message) || 'Pengaturan perlindungan tidak bisa dibuka.')); }
  }
  async function pushWarn() { const W = plug('AhWidget'); if (native() && W && W.guardWarn) { try { await W.guardWarn({ warn: warnText() }); } catch (e) { } } }

  /* ------------------------------------------------------------------ pasal Hilang = Hangus */
  const hours = () => Math.max(6, Math.min(72, Math.round(+S().hilang.hours || 24)));
  const clauseOn = () => { const s = S(); return !!(s.hilang.on && s.sent.witness); }; // berlaku setelah dikirim ke saksi
  function deadline() { const s = S(); return Math.max(s.lastRep + hours() * H, (s.pause && s.pause.until) || 0); }
  // Dipanggil setiap laporan LIFE OS dikirim (kontrak, Rutin, Rest).
  function mark() { const s = S(); s.lastRep = now(); if (s.pause && s.pause.until <= s.lastRep) s.pause = null; save(); planNotifs(); paintSheet(); }
  // Baris penutup laporan ke LF: batas laporan berikutnya (laporan ini sendiri mengulang hitungan).
  const nextLine = () => clauseOn() ? wl('Laporan berikutnya', 'paling lambat ' + when(now() + hours() * H)) : '';
  // Dipanggil kontrak.evaluate.
  function vios(t) {
    if (!clauseOn()) return [];
    const s = S(), dl = deadline();
    if (t <= dl + 60000) return [];
    return [{ key: 'hilang|' + Math.round(dl / 60000), rule: 'hilang', at: dl, text: 'Tidak ada laporan LIFE OS ke LF sejak ' + when(s.lastRep) + ' (batas ' + when(dl) + ', ' + hours() + ' jam tanpa kabar). Sesuai pasal Hilang = Hangus, sisa deposit hangus.' }];
  }
  function clauseText() {
    const k = kState(), title = (k && k.title) || 'Kontrak', wn = (k && k.people && k.people.witness && k.people.witness.name) || 'saksi';
    return '*📜 PASAL HILANG = HANGUS · ' + title + '*\n' +
      'Kalau laporan LIFE OS-ku (Revival Log, ringkasan Tutup Hari, atau cek acak) tidak masuk lebih dari *' + hours() + ' jam* tanpa kabar lebih dulu, *seluruh sisa deposit di ' + wn + ' hangus*.\n' +
      'Ini juga berlaku kalau aplikasinya kuhapus atau perlindungannya kumatikan.\n' + wl('Berlaku mulai', when(now())) + '\n_Tolong tagih aku kalau laporanku berhenti._';
  }
  async function sendClause(who) { const ok = await shareTo(who, clauseText()); if (ok) { S().sent[who] = now(); save(); kick(); } }
  function openKabar() {
    const st = { text: '', until: '' };
    const max = now() + 72 * H, dv = ms => { const t = new Date(ms); return t.getFullYear() + '-' + pad(t.getMonth() + 1) + '-' + pad(t.getDate()) + 'T' + pad(t.getHours()) + ':' + pad(t.getMinutes()); };
    const render = () => {
      const m = modal('kcKabar', head('📣 Kabari LF', 'kcKabar') +
        '<p class="sheet-sub">Kabar ini terhitung laporan. Kalau kamu memang tidak bisa lapor (sakit, perjalanan, HP rusak), isi juga sampai kapan, paling lama 72 jam.</p>' +
        '<label class="lok-lbl">Kabarnya</label><textarea class="lok-in" rows="3" data-k="text" placeholder="Misal: besok seharian di perjalanan, sinyal susah">' + esc(st.text) + '</textarea>' +
        '<label class="lok-lbl">Libur lapor sampai <small>opsional</small></label><input type="datetime-local" class="lok-in" data-k="until" min="' + dv(now()) + '" max="' + dv(max) + '" value="' + esc(st.until) + '">' +
        '<button type="button" class="btn btn-primary btn-block lok-gap-top" data-act="send"' + (st.text.trim() ? '' : ' disabled') + '>📣 Kirim ke LF</button>');
      m.oninput = e => { const k = e.target.dataset.k; if (k) st[k] = e.target.value; const b = m.querySelector('[data-act="send"]'); if (b) b.disabled = !st.text.trim(); };
      m.onclick = async e => {
        const b = e.target.closest('[data-act="send"]'); if (!b || !st.text.trim()) return;
        let until = st.until ? new Date(st.until).getTime() : 0;
        if (until && (isNaN(until) || until <= now())) until = 0;
        if (until > max) until = max;
        const s = S(); s.pause = until ? { until, note: st.text.trim(), at: now() } : null; save();
        closeM('kcKabar');
        await shareTo('partner', '*📣 KABAR · ' + when(now()) + '*\n' + st.text.trim() + (until ? '\n' + wl('Libur lapor sampai', when(until)) : ''));
        toast(until ? '📣 Terkirim. Libur lapor sampai ' + when(until) + '.' : '📣 Kabar terkirim.');
        kick();
      };
    };
    render();
  }

  /* ------------------------------------------------------------------ tulis / ganti kalimat */
  async function editPledge() {
    if (hasPledge() && !(await typeSheet('Ganti kalimat komitmen', 'Untuk mengganti, ketik dulu kalimat yang sekarang.', 'Lanjut ganti'))) return;
    let txt = '';
    const render = () => {
      const n = norm(txt).length;
      const m = modal('kcPledge', head('✍️ Kalimat komitmen', 'kcPledge') +
        '<p class="sheet-sub">Tulis dengan kata-katamu sendiri: kenapa kamu mulai, dan apa yang kamu pilih kalau kabur. Kalimat ini harus kamu ketik ulang setiap kali mau melonggarkan atau berhenti, dan tampil di HP saat perlindungan hapus mau dimatikan.</p>' +
        '<textarea class="lok-in" rows="5" data-k="p" placeholder="Contoh: Aku memilih hadir dan beraksi nyata setiap hari. Kalau aku kabur sekarang, aku kembali ignorant dan wasted, dan deposit di saksi hangus.">' + esc(txt) + '</textarea>' +
        '<p class="lok-note" id="kcPn">' + n + ' huruf · minimal ' + MIN_PLEDGE + '</p>' +
        '<button type="button" class="btn btn-primary btn-block lok-gap-top" data-act="save"' + (n >= MIN_PLEDGE ? '' : ' disabled') + '>Simpan kalimat</button>');
      m.oninput = e => { if (e.target.dataset.k !== 'p') return; txt = e.target.value; const k = norm(txt).length; $('kcPn').textContent = k + ' huruf · minimal ' + MIN_PLEDGE; m.querySelector('[data-act="save"]').disabled = k < MIN_PLEDGE; };
      m.onclick = e => {
        if (!e.target.closest('[data-act="save"]') || norm(txt).length < MIN_PLEDGE) return;
        const s = S(); s.pledge = txt.trim().replace(/\s+/g, ' '); s.pledgeAt = now(); save();
        closeM('kcPledge'); pushWarn(); kick(); open();
        toast('✍️ Kalimat komitmen disimpan.');
      };
    };
    render();
  }

  /* ------------------------------------------------------------------ tampilan */
  const btn = (act, w, txt, cls) => '<button type="button" class="btn btn-block ' + (cls || '') + '" data-kc="' + act + '"' + (w ? ' data-w="' + w + '"' : '') + '>' + txt + '</button>';
  function reqHtml(r, t) {
    const st = reqState(r, t);
    return '<div class="kc-req ' + st + '"><div class="kc-rt"><b>' + esc(label(r.what)) + '</b><span>' +
      (st === 'wait' ? 'bisa dijalankan ' + when(r.due) + ' · sisa <span class="kc-cd" data-cd="' + r.due + '">' + hms(r.due - t) + '</span>' : 'bisa dijalankan sampai ' + when(r.exp)) + '</span></div>' +
      '<div class="kc-ra">' + (st === 'ready' ? '<button type="button" class="btn btn-xs" data-kc="run" data-id="' + r.id + '">Jalankan</button>' : '') +
      '<button type="button" class="btn btn-xs btn-primary" data-kc="cancel" data-id="' + r.id + '">Batalkan</button></div></div>';
  }
  function guardHtml() {
    const g = S().guard, st = gs;
    let h = '<div class="kc-sec"><div class="kc-h">🛡️ Perlindungan hapus</div>';
    if (!native() || !st) return h + '<p class="lok-note">Hanya ada di aplikasi Android (APK).</p></div>';
    if (st.active) {
      h += '<div class="rt-ok">✓ Aktif' + (g.onAt ? ' sejak ' + when(g.onAt) : '') + '</div>' +
        '<p class="lok-note">LIFE OS tidak bisa dihapus sebelum perlindungan ini dimatikan. Kalau dimatikan lewat Pengaturan HP, Android menampilkan kalimat komitmenmu dan kejadiannya tercatat sebagai pelanggaran penuh.</p>' +
        (pending('guard') ? '' : btn('req', 'guard', 'Minta matikan (jeda 24 jam)'));
    } else {
      h += (g.kabur ? '<div class="lok-warnbox">Dimatikan di luar jalan resmi ' + when(g.kabur) + '. Aktifkan lagi.</div>' : '') +
        '<p class="lok-note">Kalau aktif, LIFE OS tidak bisa langsung dihapus dari layar utama: perlindungannya harus dimatikan dulu di Pengaturan HP, dan saat itu Android menampilkan kalimat komitmenmu. LIFE OS tidak mendapat izin lain: tidak bisa mengunci, mengubah, atau menghapus isi HP.</p>' +
        '<button type="button" class="btn btn-primary btn-block" data-kc="guard"' + (hasPledge() ? '' : ' disabled') + '>🛡️ Aktifkan perlindungan hapus</button>' +
        (hasPledge() ? '' : '<p class="lok-note">Tulis kalimat komitmen dulu.</p>') +
        (g.tried ? '<div class="kc-help"><b>Tidak bisa diaktifkan?</b> Kalau muncul tulisan "Setelan terbatas": buka Info aplikasi LIFE OS, ketuk ⋮ di kanan atas, pilih "Izinkan setelan terbatas", lalu ketuk Aktifkan lagi.' +
          '<button type="button" class="btn btn-sm" data-kc="appinfo">Buka Info aplikasi</button></div>' : '');
    }
    return h + '</div>';
  }
  function clauseHtml() {
    const s = S(), t = now();
    let h = '<div class="kc-sec"><div class="kc-h">📜 Pasal Hilang = Hangus</div>';
    if (!s.hilang.on) return h + '<p class="lok-note">Pasal dimatikan.</p><button type="button" class="btn btn-sm" data-kc="hon">Nyalakan lagi</button></div>';
    h += '<p class="lok-note">Kalau laporan LIFE OS tidak masuk ke LF lebih dari <b>' + hours() + ' jam</b> tanpa kabar, seluruh sisa deposit hangus, termasuk kalau aplikasinya dihapus. Saksi dan LF yang menagih, jadi menghapus aplikasi bukan jalan keluar.</p>' +
      '<div class="kc-row"><span>Saksi</span><b>' + (s.sent.witness ? '✓ terkirim ' + esc(when(s.sent.witness)) : 'belum dikirim') + '</b><button type="button" class="btn btn-xs" data-kc="cw">Kirim</button></div>' +
      '<div class="kc-row"><span>LF</span><b>' + (s.sent.partner ? '✓ terkirim ' + esc(when(s.sent.partner)) : 'belum dikirim') + '</b><button type="button" class="btn btn-xs" data-kc="cp">Kirim</button></div>';
    if (!s.sent.witness) h += '<p class="lok-note">Pasal mulai berlaku setelah dikirim ke saksi.</p>';
    else {
      const dl = deadline(), left = dl - t;
      h += '<div class="kc-dl' + (left < 3 * H ? ' warn' : '') + '">Laporan terakhir ' + esc(when(s.lastRep)) + '<br>Batas laporan berikutnya <b>' + esc(when(dl)) + '</b> · sisa <span class="kc-cd" data-cd="' + dl + '">' + hms(left) + '</span>' +
        (s.pause && s.pause.until > t ? '<br>📣 Libur lapor sampai ' + esc(when(s.pause.until)) : '') + '</div>';
    }
    return h + btn('kabar', '', '📣 Kabari LF / libur lapor') + (pending('hilang') ? '' : btn('req', 'hilang', 'Minta matikan pasal (jeda 24 jam)')) + '</div>';
  }
  function sheetHtml() {
    const s = S(), t = now(), R = live(t), rutinOn = !!(appState.rutin && appState.rutin.cfg && appState.rutin.cfg.on);
    return head('🛡️ Kunci komitmen', 'kcSheet') +
      '<p class="sheet-sub">Supaya tidak gampang kabur saat sedang lemah. Pasang semuanya sekarang, selagi semangat.</p>' +
      '<div class="kc-sec"><div class="kc-h">✍️ Kalimat komitmen</div>' +
      (hasPledge() ? '<div class="kc-pledge">' + esc(s.pledge) + '</div><p class="lok-note">Melonggarkan aturan harus mengetik ulang kalimat ini persis. Berhenti total lewat permintaan dengan jeda 24 jam.</p><button type="button" class="btn btn-sm" data-kc="pledge">Ganti kalimat</button>'
        : '<p class="lok-note">Tulis dengan kata-katamu sendiri: kenapa kamu mulai, dan apa yang kamu pilih kalau kabur.</p>' + btn('pledge', '', '✍️ Tulis kalimat komitmen', 'btn-primary')) + '</div>' +
      (R.length ? '<div class="kc-sec"><div class="kc-h">🚪 Permintaan berhenti</div>' + R.map(r => reqHtml(r, t)).join('') + '</div>' : '') +
      guardHtml() + clauseHtml() +
      '<div class="kc-sec"><div class="kc-h">🚪 Jalan resmi berhenti</div><p class="lok-note">Ketik ulang kalimat, tunggu 24 jam, lalu jalankan dalam 24 jam berikutnya. Sengaja tidak ada pengingat saat waktunya tiba: kalau dorongannya sudah lewat, biarkan kedaluwarsa.</p>' +
      (kActive() && !pending('kontrak') ? btn('req', 'kontrak', 'Minta akhiri kontrak') : '') + (rutinOn && !pending('rutin') ? btn('req', 'rutin', 'Minta matikan Rutin') : '') + '</div>';
  }
  function open() { modal('kcSheet', sheetHtml()); syncGuard(); }
  function paintSheet() { if (isOpen('kcSheet')) modal('kcSheet', sheetHtml()); }
  // Baris di kartu kontrak (Fokus).
  function cardLine() {
    const s = S(), t = now();
    if (!hasPledge()) return '<button type="button" class="lok-alert" data-kc="open">🛡️ Pasang kunci komitmen supaya tidak gampang kabur</button>';
    if (gs && !gs.active && s.guard.kabur) return '<button type="button" class="lok-alert bad" data-kc="open">🛡️ Perlindungan hapus mati: aktifkan lagi</button>';
    const R = live(t);
    if (R.length) return '<div class="lok-line kc-line">🚪 ' + R.length + ' permintaan berhenti menunggu <button type="button" class="btn btn-xs" data-kc="open">Lihat</button></div>';
    const parts = [];
    if (gs) parts.push(gs.active ? '🛡️ anti-hapus aktif' : '🛡️ anti-hapus mati');
    if (clauseOn()) { const dl = deadline(); parts.push((dl - t < 3 * H ? '⚠️ ' : '📜 ') + 'lapor s.d. ' + (dl - t < 20 * H ? fmt(dl) : when(dl))); }
    else if (s.hilang.on) parts.push('📜 pasal belum dikirim');
    return '<div class="lok-line kc-line">' + (parts.join(' · ') || '🛡️ Kunci komitmen') + ' <button type="button" class="btn btn-xs" data-kc="open">Kunci</button></div>';
  }

  /* ------------------------------------------------------------------ pengingat batas laporan */
  let sigN = '';
  async function planNotifs() {
    const L = plug('LocalNotifications'); if (!L || !native()) return;
    const out = [], t = now();
    const dasar = (() => { try { return !!(window.LO_DASAR && LO_DASAR.on()); } catch (e) { return false; } })(); // Mode Dasar: pasal Hilang berhenti
    if (clauseOn() && kActive() && !dasar) {
      const dl = deadline();
      if (dl - 2 * H > t + 5000) out.push({ id: NID.h2, at: dl - 2 * H, title: '⏳ 2 jam lagi batas laporan ke LF', body: 'Kirim Revival Log atau ringkasan sebelum ' + fmt(dl) + '.' });
      if (dl - 15 * 60000 > t + 5000) out.push({ id: NID.h0, at: dl - 15 * 60000, title: '🚨 15 menit lagi batas laporan ke LF', body: 'Lewat ' + fmt(dl) + ' tanpa laporan = sisa deposit hangus.', loud: true });
    }
    const sig = JSON.stringify(out.map(x => [x.id, Math.round(x.at / 60000)]));
    if (sig === sigN) return; sigN = sig;
    try { await L.cancel({ notifications: Object.values(NID).map(id => ({ id })) }); } catch (e) { }
    if (!out.length) return;
    try {
      await L.schedule({ notifications: out.map(x => ({ id: x.id, title: x.title, body: x.body, schedule: { at: new Date(x.at), allowWhileIdle: true }, channelId: x.loud ? 'ah-alarm' : 'lo-kontrak', smallIcon: 'ic_stat_ah', autoCancel: true, extra: { aksi: 'fokus' } })) });
    } catch (e) { sigN = ''; }
  }

  /* ------------------------------------------------------------------ pasang */
  function kick() { paintSheet(); planNotifs(); try { if (KO() && KO().onHome) KO().onHome(); } catch (e) { } }
  async function onClick(e) {
    const b = e.target.closest && e.target.closest('[data-kc]'); if (!b || b.disabled) return;
    const a = b.dataset.kc;
    if (a === 'open') return open();
    if (a === 'pledge') return editPledge();
    if (a === 'guard') return guardOn();
    if (a === 'appinfo') { const W = plug('AhWidget'); try { if (W) await W.openAppInfo({ pkg: (gs && gs.pkg) || 'id.lifeos.antimacet' }); } catch (x) { } return; }
    if (a === 'req') return request(b.dataset.w);
    if (a === 'run') return runReq(b.dataset.id);
    if (a === 'cancel') return cancelReq(b.dataset.id);
    if (a === 'cw') return sendClause('witness');
    if (a === 'cp') return sendClause('partner');
    if (a === 'kabar') return openKabar();
    if (a === 'hon') { S().hilang.on = true; save(); kick(); toast('📜 Pasal Hilang = Hangus menyala lagi.'); }
  }
  let sig = '';
  function every() {
    const t = now();
    document.querySelectorAll('#kcSheet .kc-cd').forEach(el => { el.textContent = hms(+el.dataset.cd - t); });
    const s2 = S().reqs.map(r => r.id + reqState(r, t)).join('|') + (clauseOn() ? Math.floor((deadline() - t) / (3 * H)) : '');
    if (s2 !== sig) { sig = s2; kick(); }
  }
  function boot() {
    try {
      S();
      document.addEventListener('click', onClick);
      document.addEventListener('visibilitychange', () => { if (!document.hidden) { syncGuard(); planNotifs(); } });
      setInterval(every, 1000);
      setInterval(() => { if (!document.hidden) syncGuard(); }, 60000);
      syncGuard(); planNotifs();
    } catch (e) { console.error('[kunci]', e); }
  }
  window.LO_KUNCI = {
    open, request, confirm, hasPledge, mark, nextLine, vios, cardLine, syncGuard, S,
    _t: { norm, matches, typeSheet, deadline, clauseOn, clauseText, reqState, pending, runReq, cancelReq, sendClause, guardOn, editPledge, openKabar, planNotifs, warnText, EXEC }
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
