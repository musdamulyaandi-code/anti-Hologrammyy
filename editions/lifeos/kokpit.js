/* LIFE OS — Laporan Kokpit yang lebih sederhana.
   - Nama target yang dieksekusi tampil besar (tanpa label "Target ABC yang dieksekusi"), jamnya tetap ada.
   - Tombol status mewarnai kartu: merah = tidak dikerjakan, kuning = sebagian, hijau = dikerjakan,
     ungu = berhasil dikerjakan + mengerjakan hal lain juga. Catatan (opsional) di sampingnya.
   - "Buru-buru? Lapor cepat" jadi tombol; alasan, rapid review, dan lampiran di tombol "Alasan & lampiran".
   - Di bawahnya langsung Aksi selanjutnya: kolom target, tautan project/tugas/deadline, GRIND, Checklist,
     durasi (pilihan + ketik sendiri).
   - "Simpan ke Time Log & mulai fokus" menyimpan laporan lalu timer langsung jalan.
   Elemen dan fungsi bawaan dipakai ulang (dipindah, bukan ditulis ulang): Time Log, project, checklist tetap sama. */
(function () {
  'use strict';
  const $ = id => document.getElementById(id);
  const qs = (s, r) => (r || document).querySelector(s);
  const toast = m => { try { showToast(m); } catch (e) { } };
  const save = () => { try { saveState(); } catch (e) { } };
  // [kunci, ikon, label, status Time Log]
  const ST = [['tidak', '🔴', 'Tidak', 'Tidak'], ['sebagian', '🟡', 'Sebagian', 'Sebagian'], ['ya', '🟢', 'Dikerjakan', 'Ya'], ['lebih', '🟣', 'Berhasil + lebih', 'Ya']];
  const wrap = (name, fn) => { const o = window[name]; if (typeof o !== 'function' || o.__lok) return; const w = function () { return fn.call(this, o, arguments); }; w.__lok = true; window[name] = w; };
  let built = false, autoStart = false, p1Nodes = [];

  function build() {
    if (built) return true;
    const p3 = $('phase3View'), p1 = $('phase1View'), card = p3 && qs('.exec-card', p3), res = $('repResult'), rn = $('repNext'), rr = $('repReason');
    if (!p3 || !p1 || !card || !res || !rn || !rr || !$('abcTarget') || !$('durationGrid') || !$('qrBox')) return false;
    built = true;
    p3.classList.add('lo-rep');
    // 1) Kartu target: tombol status + catatan di sampingnya
    card.classList.add('lo-exec');
    card.insertAdjacentHTML('beforeend', '<div class="lo-rep-grid"><div class="lo-st" role="radiogroup" aria-label="Status pengerjaan">' +
      ST.map(s => '<button type="button" class="lo-stb lo-st-' + s[0] + '" data-st="' + s[0] + '" role="radio" aria-checked="false"><span aria-hidden="true">' + s[1] + '</span> ' + s[2] + '</button>').join('') +
      '</div><div class="lo-note" id="loNoteSlot"></div></div>');
    const resRow = res.closest('.q-row');
    $('loNoteSlot').appendChild(res);
    res.placeholder = 'Catatan (opsional): hasil, kendala, apa saja';
    res.setAttribute('rows', '5'); res.setAttribute('aria-label', 'Catatan laporan (opsional)');
    if (resRow) resRow.classList.add('lo-hide');
    const pills = qs('.status-pills', p3); if (pills && pills.closest('.q-row')) pills.closest('.q-row').classList.add('lo-hide');
    if (rn.closest('.q-row')) rn.closest('.q-row').classList.add('lo-hide');
    card.addEventListener('click', e => { const b = e.target.closest('[data-st]'); if (b) pick(b.dataset.st); });
    // 2) Tombol lapor cepat + detail
    const qr = $('qrBox');
    qr.insertAdjacentHTML('beforebegin', '<div class="lo-rep-tools"><button type="button" class="btn btn-sm lo-qr-btn" id="loQrBtn" aria-expanded="false">⚡ Buru-buru? Lapor cepat</button><button type="button" class="btn btn-sm" id="loMoreBtn" aria-expanded="false">📎 Alasan & lampiran</button></div>');
    const more = document.createElement('div'); more.className = 'lo-more'; more.id = 'loMore'; more.hidden = true;
    qr.insertAdjacentElement('afterend', more);
    const rows = [rr.closest('.q-row'), $('rapidReviewAcc') && $('rapidReviewAcc').closest('.q-row'), Array.from(p3.querySelectorAll(':scope > .q-row')).find(r => r.querySelector('[data-ahm-bar]'))].filter(Boolean);
    rows.forEach(r => { more.appendChild(r); const l = r.querySelector('label'); if (l) l.textContent = l.textContent.replace(/^\s*\d+\.\s*/, ''); });
    $('loQrBtn').addEventListener('click', () => { const on = p3.classList.toggle('lo-qr-open'); $('loQrBtn').setAttribute('aria-expanded', String(on)); if (on) qr.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); });
    $('loMoreBtn').addEventListener('click', () => { more.hidden = !more.hidden; $('loMoreBtn').setAttribute('aria-expanded', String(!more.hidden)); });
    // 3) Aksi selanjutnya: tempat elemen Komitmen (target, GRIND, Checklist, durasi) saat laporan
    const acts = qs('.rep-actions', p3);
    acts.insertAdjacentHTML('beforebegin', '<div class="lo-next" id="loNext"><div class="lo-next-h">➡️ Aksi selanjutnya <small>1 aksi fisik konkret</small></div><div id="loNextSlot"></div></div>');
    // 4) Tombol simpan: simpan lalu timer langsung jalan
    const go = acts.querySelector('button[onclick*="saveReportAndContinue"]');
    if (go) { go.removeAttribute('onclick'); go.id = 'loSaveGo'; go.addEventListener('click', () => saveGo(true)); }
    acts.insertAdjacentHTML('beforeend', '<button type="button" class="lo-save-only" id="loSaveOnly">Simpan saja, timer belum mulai</button>');
    $('loSaveOnly').addEventListener('click', () => saveGo(false));
    // 5) Durasi: bisa diketik sendiri (berlaku juga di tahap Komitmen)
    $('durationGrid').insertAdjacentHTML('afterend', '<div class="lo-dur" id="loDur"><span>atau ketik</span><input type="number" id="loDurIn" class="lok-in" inputmode="numeric" min="1" max="240" placeholder="menit" aria-label="Durasi fokus dalam menit"><span>menit</span></div>');
    $('loDurIn').addEventListener('input', e => {
      const v = Math.round(+e.target.value);
      if (!(v >= 1 && v <= 240)) return;
      appState.selectedDurationMin = v; appState.selectedDemoSec = null;
      syncDur(true); clearTimeout(syncDur.t); syncDur.t = setTimeout(save, 400);
    });
    $('loDurIn').addEventListener('blur', () => syncDur());
    $('durationGrid').addEventListener('click', e => { if (e.target.closest('.dur-btn')) setTimeout(() => syncDur(), 0); });
    // Elemen Komitmen yang ikut pindah ke laporan, urut seperti aslinya.
    p1Nodes = [qs('label[for="abcTarget"]', p1), $('abcTarget'), $('loLink'), $('srcChip'), $('quickActionChips'), qs('.tools-row', p1), $('clSlot1'), $('durLbl') && $('durLbl').closest('.fl-row'), $('durationGrid'), $('loDur')].filter(Boolean);
    return true;
  }

  // Pindahkan elemen Komitmen ke laporan selama ada laporan menunggu, dan kembalikan sesudahnya.
  function relocate() {
    if (!built) return;
    const slot = $('loNextSlot'), start = $('startBtn'), inRep = !!appState.pendingReport;
    if (!slot || !start) return;
    // Kotak "Hubungkan" (link.js) selalu menempel di bawah kolom aksi.
    const lk = $('loLink'), at = p1Nodes.indexOf($('abcTarget'));
    if (lk && at >= 0 && p1Nodes.indexOf(lk) < 0) p1Nodes.splice(at + 1, 0, lk);
    const want = inRep ? slot : start.parentNode;
    if (p1Nodes.length && p1Nodes[0].parentNode === want) return;
    p1Nodes.forEach(n => { if (inRep) slot.appendChild(n); else start.parentNode.insertBefore(n, start); });
    if (inRep) {
      // Checklist untuk aksi berikutnya ikut tampil di laporan.
      try { if (typeof window.clRender === 'function') window.clRender(); } catch (e) { }
    }
  }

  function keyNow() {
    const s = appState.execStatus, pr = appState.pendingReport;
    return s === 'Tidak' ? 'tidak' : s === 'Sebagian' ? 'sebagian' : (pr && pr.loExtra ? 'lebih' : 'ya');
  }
  function paint() {
    if (!built) return;
    const card = qs('#phase3View .exec-card'), k = keyNow();
    if (card) { ST.forEach(s => card.classList.toggle('lo-st-' + s[0], s[0] === k)); }
    document.querySelectorAll('#phase3View .lo-stb').forEach(b => { const on = b.dataset.st === k; b.classList.toggle('on', on); b.setAttribute('aria-checked', String(on)); });
    const qk = $('qrK'), qb = $('loQrBtn'); if (qk && qb) qb.textContent = '⚡ ' + (qk.textContent || 'Lapor cepat');
    syncDur();
  }
  function pick(k) {
    const s = ST.find(x => x[0] === k); if (!s) return;
    const pr = appState.pendingReport;
    if (pr) pr.loExtra = k === 'lebih';
    try { selectExecStatus(s[3]); } catch (e) { appState.execStatus = s[3]; }
    save(); paint();
  }
  function durMin() { return appState.selectedDemoSec ? 0 : (appState.selectedDurationMin || 20); }
  function syncDur(typing) {
    const demo = appState.selectedDemoSec, m = durMin(), lbl = demo ? demo + ' detik (demo)' : m + ' menit';
    if ($('durLbl')) $('durLbl').textContent = lbl;
    if ($('startLbl')) $('startLbl').textContent = 'Mulai fokus ' + lbl;
    document.querySelectorAll('#durationGrid .dur-btn').forEach(b => b.classList.toggle('active', demo ? String(b.dataset.sec) === String(demo) : String(b.dataset.min) === String(m)));
    const inp = $('loDurIn'); if (inp && !typing && document.activeElement !== inp) inp.value = demo ? '' : m;
    const go = $('loSaveGo'); if (go) go.textContent = '💾 Simpan ke Time Log & mulai fokus ' + lbl;
  }
  function saveGo(start) {
    const t = $('abcTarget'), next = ((t && t.value) || '').trim();
    if (start && !next) { toast('⚠️ Tulis aksi selanjutnya dulu, atau pakai 🏁 Simpan & Selesai.'); if (t) t.focus(); return; }
    if ($('repNext')) $('repNext').value = next;
    autoStart = !!start;
    try { saveReportAndContinue(); } finally { autoStart = false; }
  }

  function hook() {
    wrap('renderCockpitPhase', (o, a) => { const r = o.apply(this, a); try { if (build()) { relocate(); paint(); } } catch (e) { console.error('[kokpit]', e); } return r; });
    wrap('selectExecStatus', (o, a) => {
      // Dari tombol lama / lapor cepat: status "lebih" (ungu) hanya lewat tombol ungu.
      const pr = appState.pendingReport; if (pr && a[0] !== 'Ya') pr.loExtra = false;
      const r = o.apply(this, a); try { paint(); } catch (e) { } return r;
    });
    wrap('persistPendingReportToLogs', (o, a) => {
      const pr = appState.pendingReport, extra = !!(pr && pr.loExtra && appState.execStatus === 'Ya');
      const e = o.apply(this, a);
      if (e && extra) e.extra = true;
      return e;
    });
    wrap('saveReportAndContinue', (o, a) => {
      const go = autoStart; autoStart = false;
      const r = o.apply(this, a);
      if (go) {
        try {
          const t = $('abcTarget');
          if (!appState.activeTimer && !appState.pendingReport && t && t.value.trim()) startAbcSession();
        } catch (e) { console.error('[kokpit]', e); }
      }
      return r;
    });
    // Checklist untuk aksi berikutnya bisa dipakai di laporan (aslinya dikosongkan selama laporan menunggu).
    const cr = window.clRender;
    if (typeof cr === 'function' && !cr.__lok) {
      const w = function () {
        const pr = appState.pendingReport, slot = $('loNextSlot'), s1 = $('clSlot1');
        if (pr && slot && s1 && slot.contains(s1)) {
          appState.pendingReport = null;
          try { return cr.apply(this, arguments); } finally { appState.pendingReport = pr; const s2 = $('clSlot2'); if (s2) s2.innerHTML = ''; }
        }
        return cr.apply(this, arguments);
      };
      w.__lok = true; window.clRender = w;
    }
    // Jam mulai mengikuti saat tombol mulai ditekan (kecuali diubah sendiri), supaya info waktu di laporan benar
    // walau aplikasi lama terbuka di latar.
    const tIn = $('abcTime');
    if (tIn && !tIn.__lok) { tIn.__lok = true; tIn.addEventListener('input', () => { tIn.dataset.loTouched = '1'; }); }
    wrap('startAbcSession', (o, a) => {
      const t = $('abcTime');
      if (t && !t.dataset.loTouched && typeof getNowTimeStr === 'function') t.value = getNowTimeStr();
      const r = o.apply(this, a);
      if (t && appState.activeTimer) delete t.dataset.loTouched;
      return r;
    });
    // Time Log: status ungu ("Ya+") untuk yang berhasil + mengerjakan hal lain juga.
    wrap('logBadge', (o, a) => { const r = o.apply(this, a), l = a[0]; return l && l.extra && /badge-emerald/.test(r) ? '<span class="badge badge-violet">🟣 Ya+</span>' : r; });
  }
  function boot() {
    try { hook(); if (build()) { relocate(); paint(); } } catch (e) { console.error('[kokpit]', e); }
  }
  window.LO_KOKPIT = { pick, saveGo, relocate, _t: { keyNow } };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
