/* LIFE OS : ANTI MACET — sambutan pertama, sapaan nama, Tentang & Privasi.
   Disisipkan otomatis oleh scripts/prepare-web.mjs --edition lifeos. */
(function () {
  'use strict';
  var VERSION = '__LO_VERSION__';
  var K_DONE = 'lo_onboarded_v1', K_NAME = 'lo_name_v1';
  var H = document.documentElement;
  var $ = function (id) { return document.getElementById(id); };
  var get = function (k, d) { try { var v = localStorage.getItem(k); return v === null ? d : v; } catch (e) { return d; } };
  var put = function (k, v) { try { localStorage.setItem(k, v); } catch (e) { } };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var toast = function (m) { try { window.showToast(m); } catch (e) { } };
  var native = function () { return !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform()); };
  var LN = function () { var C = window.Capacitor; return C && C.Plugins && C.Plugins.LocalNotifications || null; };

  var LOGO = '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<path d="M32 10.5A21.5 21.5 0 1 1 13.4 21.25" stroke-width="6.4"/><circle cx="13.4" cy="21.25" r="4.6" fill="currentColor" stroke="none"/><path d="M27.5 22.5l9.5 9.5-9.5 9.5" stroke-width="6.6"/></svg>';

  var STYLES = [
    ['lo-compact', 'Compact', 'Navy tenang, aksen lime · ringkas', 'compact'],
    ['lo-compact-malam', 'Compact Malam', 'Gelap, aksen lime · ringkas', 'compact'],
    ['lo-hangat', 'Hangat Elegan', 'Gading lembut, aksen terakota', 'modern'],
    ['lo-gelap', 'Gelap Mewah', 'Arang pekat, aksen emas', 'modern'],
    ['lo-minimal', 'Bersih Minimal', 'Putih bersih, hijau tua', 'bersih']
  ];

  /* ---------- Gaya (tema + huruf sekaligus) ---------- */
  function setStyle(id) {
    var st = STYLES.filter(function (s) { return s[0] === id; })[0]; if (!st) return;
    try { window.lookSet('theme', st[0]); window.lookSet('font', st[3]); } catch (e) {
      H.setAttribute('data-theme', st[0]); H.setAttribute('data-font', st[3]);
    }
  }
  function curTheme() { return H.getAttribute('data-theme') || 'lo-compact'; }

  /* ---------- Sapaan dengan nama ---------- */
  function greet() {
    var name = get(K_NAME, '').trim(); if (!name) return;
    var el = document.querySelector('.hero-hi'); if (!el) return;
    var t = el.textContent || '';
    if (/^Selamat\s/.test(t) && t.indexOf(name) < 0) el.textContent = t.replace(/[,.!\s]+$/, '') + ', ' + name;
  }
  function watchGreeting() {
    var el = document.querySelector('.hero-hi'); if (!el || el.__loWatch) return;
    el.__loWatch = true; greet();
    new MutationObserver(function () { greet(); }).observe(el, { childList: true, characterData: true, subtree: true });
  }

  /* ---------- Izin: kartu status & alarm tepat waktu ---------- */
  async function notifState() {
    var on = get('ah_notif', '0') === '1';
    var perm = 'default';
    try { perm = window.Notification ? Notification.permission : 'default'; } catch (e) { }
    return on && perm === 'granted';
  }
  async function enableNotif() {
    var perm = 'denied';
    try { perm = await Notification.requestPermission(); } catch (e) { }
    if (perm !== 'granted') { toast('⚠️ Izin notifikasi belum diberikan. Bisa diaktifkan nanti di 🎨 Tampilan.'); return false; }
    put('ah_notif', '1');
    try { window.AH20 && window.AH20.notifSync(true); } catch (e) { }
    return true;
  }
  async function exactState() {
    var L = LN(); if (!native() || !L || !L.checkExactNotificationSetting) return 'granted';
    try { var r = await L.checkExactNotificationSetting(); return (r && r.exact_alarm) || 'granted'; } catch (e) { return 'granted'; }
  }
  async function askExact() {
    var L = LN(); if (!L || !L.changeExactNotificationSetting) return 'granted';
    try { var r = await L.changeExactNotificationSetting(); return (r && r.exact_alarm) || 'granted'; } catch (e) { return 'denied'; }
  }

  /* ---------- Sambutan pertama ---------- */
  var PAGES = 4, page = 0, box = null;
  function onbHtml() {
    var cards = STYLES.map(function (s) {
      return '<button type="button" class="lo-style" data-theme="' + s[0] + '" data-pick="' + s[0] + '">' +
        '<span class="lo-mini"><i class="lo-mini-h"></i><span class="lo-mini-card"><b>24:59</b><em></em></span><span class="lo-mini-btn"></span></span>' +
        '<span class="lo-style-t"><b>' + s[1] + '</b><small>' + s[2] + '</small></span><span class="lo-check" aria-hidden="true">✓</span></button>';
    }).join('');
    return '<div class="lo-onb-in">' +
      '<div class="lo-dots" aria-hidden="true">' + Array.apply(null, Array(PAGES)).map(function (_, i) { return '<i data-i="' + i + '"></i>'; }).join('') + '</div>' +
      '<section class="lo-pg" data-pg="0">' +
        '<div class="lo-mark">' + LOGO + '</div>' +
        '<h1 class="lo-h1">LIFE OS</h1><div class="lo-kicker">ANTI MACET</div>' +
        '<p class="lo-lead">Ubah rencana jadi langkah nyata, satu sesi fokus kecil setiap kali.</p>' +
        '<ul class="lo-pills"><li>Tanpa akun</li><li>Tanpa iklan</li><li>Bisa offline</li></ul>' +
        '<p class="lo-note">Semua catatanmu tersimpan di HP ini saja.</p>' +
      '</section>' +
      '<section class="lo-pg" data-pg="1"><h2 class="lo-h2">Cara kerjanya</h2>' +
        '<div class="lo-row"><span class="lo-ic">🎯</span><div><b>Fokus singkat</b><p>Tulis satu aksi kecil, pilih durasi, mulai. Alarm tetap bunyi walau layar terkunci.</p></div></div>' +
        '<div class="lo-row"><span class="lo-ic">📝</span><div><b>Wajib lapor</b><p>Setiap sesi selesai, laporkan hasil nyatanya. Jujur pada progres, bukan sekadar sibuk.</p></div></div>' +
        '<div class="lo-row"><span class="lo-ic">🛟</span><div><b>Anti macet</b><p>Lagi tersendat? Tekan <b>SOS</b>. Buntu: tidak tahu caranya, pecah jadi checklist. Macet: ada yang mengganggu, jernihkan dulu. Wasted: waktu terbuang, rebut kembali.</p></div></div>' +
        '<div class="lo-row"><span class="lo-ic">🧭</span><div><b>Project & tangkapan</b><p>Rencana bertahap, ide, hambatan, foto, dan suara di satu tempat. Ada contoh project untuk referensi.</p></div></div>' +
      '</section>' +
      '<section class="lo-pg" data-pg="2"><h2 class="lo-h2">Pilih gayamu</h2><p class="lo-sub2">Bisa diganti kapan saja di 🎨 Tampilan.</p><div class="lo-styles">' + cards + '</div></section>' +
      '<section class="lo-pg" data-pg="3"><h2 class="lo-h2">Sentuhan terakhir</h2>' +
        '<label class="lo-lbl" for="loName">Mau dipanggil siapa? <small>(opsional)</small></label>' +
        '<input id="loName" class="lo-in" type="text" maxlength="24" autocomplete="given-name" placeholder="Nama panggilan" value="' + esc(get(K_NAME, '')) + '">' +
        '<div class="lo-perm" id="loPermNotif"><span class="lo-ic">🔔</span><div><b>Kartu status & pengingat</b><p>Tampil di panel notifikasi: fokus sampai jam berapa, laporan yang menunggu, tombol cepat.</p></div><button type="button" class="btn btn-sm" data-act="notif">Izinkan</button></div>' +
        '<div class="lo-perm" id="loPermExact" hidden><span class="lo-ic">⏰</span><div><b>Alarm tepat waktu</b><p>Supaya alarm fokus bunyi tepat di menitnya, izinkan “Alarm & pengingat”.</p></div><button type="button" class="btn btn-sm" data-act="exact">Izinkan</button></div>' +
      '</section>' +
      '<div class="lo-foot"><button type="button" class="lo-link" data-act="skip">Lewati</button>' +
        '<button type="button" class="lo-link" data-act="restore">Pulihkan backup</button>' +
        '<button type="button" class="btn btn-primary lo-next" data-act="next">Mulai</button></div>' +
    '</div>';
  }
  function paintStyles() {
    if (!box) return;
    var t = curTheme();
    box.querySelectorAll('.lo-style').forEach(function (b) { b.classList.toggle('sel', b.dataset.pick === t); });
  }
  async function paintPerms() {
    if (!box) return;
    var nb = box.querySelector('[data-act="notif"]');
    if (nb) { var on = await notifState(); nb.textContent = on ? 'Aktif ✓' : 'Izinkan'; nb.disabled = on; nb.classList.toggle('btn-primary', !on); }
    var ex = $('loPermExact');
    if (ex) {
      var st = await exactState();
      ex.hidden = !native();
      var eb = ex.querySelector('button');
      if (eb) { eb.textContent = st === 'granted' ? 'Aktif ✓' : 'Izinkan'; eb.disabled = st === 'granted'; eb.classList.toggle('btn-primary', st !== 'granted'); }
    }
  }
  function go(n) {
    page = Math.max(0, Math.min(PAGES - 1, n));
    box.querySelectorAll('.lo-pg').forEach(function (s) { s.classList.toggle('on', +s.dataset.pg === page); });
    box.querySelectorAll('.lo-dots i').forEach(function (d) { d.classList.toggle('on', +d.dataset.i <= page); });
    var nx = box.querySelector('.lo-next');
    nx.textContent = page === 0 ? 'Mulai' : page === PAGES - 1 ? 'Masuk ke LIFE OS' : 'Lanjut';
    box.querySelector('[data-act="restore"]').hidden = page !== 0;
    box.querySelector('[data-act="skip"]').hidden = page === PAGES - 1;
    if (page === 2) paintStyles();
    if (page === PAGES - 1) paintPerms();
    var cur = box.querySelector('.lo-pg.on'); if (cur) cur.scrollTop = 0;
  }
  function finish(msg) {
    var inp = $('loName');
    if (inp) put(K_NAME, inp.value.trim().slice(0, 24));
    put(K_DONE, '1');
    if (box) { box.classList.add('out'); var b = box; setTimeout(function () { b.remove(); }, 260); box = null; }
    H.classList.remove('lo-onb-open');
    watchGreeting(); greet();
    if (msg !== false) toast(msg || '✨ Selamat datang di LIFE OS');
  }
  function showOnboarding() {
    if (box) return;
    box = document.createElement('div');
    box.className = 'lo-onb'; box.id = 'loOnb';
    box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-label', 'Selamat datang di LIFE OS');
    box.innerHTML = onbHtml();
    document.body.appendChild(box);
    H.classList.add('lo-onb-open');
    box.addEventListener('click', async function (e) {
      var st = e.target.closest('.lo-style');
      if (st) { setStyle(st.dataset.pick); paintStyles(); return; }
      var b = e.target.closest('[data-act]'); if (!b) return;
      var a = b.dataset.act;
      if (a === 'next') { if (page < PAGES - 1) go(page + 1); else finish(); }
      else if (a === 'skip') finish();
      else if (a === 'restore') { finish(false); setTimeout(function () { try { window.openBackupPanel(); } catch (x) { } }, 300); }
      else if (a === 'notif') { await enableNotif(); paintPerms(); }
      else if (a === 'exact') { await askExact(); paintPerms(); }
    });
    document.addEventListener('visibilitychange', function () { if (!document.hidden && box && page === PAGES - 1) paintPerms(); });
    go(0);
  }

  /* ---------- Tentang & Privasi ---------- */
  var PRIVACY = [
    ['Ringkasnya', 'LIFE OS bekerja sepenuhnya di HP-mu. Tidak ada akun, iklan, pelacak, atau server milik pengembang. Pengembang tidak menerima data apa pun dari aplikasi ini.'],
    ['Data yang disimpan', 'Project, catatan, to-do, sesi fokus, laporan, dan pengaturan (termasuk pilihan tampilan, pilihan Sorotan dan beranda ringkas, pengaturan Pengingat, kartu yang dilipat, dan kapan kartu terakhir dibuka untuk lipat otomatis) disimpan di penyimpanan lokal aplikasi di HP. Foto dan rekaman suara yang kamu ambil di aplikasi juga disimpan di HP. Ringkasan untuk layar kunci (jeda, Rutin, to-do, dan deadline) dan catatan yang kamu buat dari layar kunci disimpan di HP sampai masuk ke aplikasi. Data ini tidak dikirim ke mana pun.'],
    ['Izin yang dipakai', 'Kamera: mengambil foto lampiran saat kamu menekan tombol kamera. Mikrofon: merekam suara atau membuat transkrip saat kamu menekan tombol rekam. Untuk Rest (bacaan Qur\'an atau yapping), rekaman bisa tetap berjalan di latar saat kamu membuka aplikasi lain atau layar mati; selama itu ada notifikasi “sedang merekam” yang tidak bisa disembunyikan, dan rekaman berhenti saat kamu menekan Selesai atau otomatis setelah batas waktu. Notifikasi: kartu layar kunci, pengingat, dan alarm fokus. Kartu layar kunci menampilkan ringkasan jeda, Rutin, to-do, dan deadline di layar kunci, jadi bisa dilihat siapa pun yang memegang HP; kartu ini bisa dimatikan di Semua fitur › Layar kunci. Layar Lite bisa dibuka di atas layar kunci tanpa membuka kunci HP, tapi aplikasi penuh tetap minta buka kunci. Alarm & pengingat: alarm bunyi tepat waktu. Pasang alarm: untuk Microsleep, LIFE OS memasang alarm bangun di aplikasi Jam HP-mu, hanya saat kamu menekan tombolnya. Daftar aplikasi: mode launcher menampilkan dan membuka aplikasi lain di HP (daftar ini tidak disimpan di luar HP dan tidak dikirim). Mulai saat HP menyala: menjadwalkan ulang alarm setelah HP dinyalakan ulang. Akses penggunaan (opsional, untuk Penjaga Komitmen): membaca kapan aplikasi yang kamu kunci dibuka, supaya pembukaan sebelum jam bebas ikut tercatat, dan saat Microsleep, apakah layar menyala atau aplikasi lain dibuka selama waktu tidur; dibaca dan disimpan di HP saja. Admin perangkat (opsional, untuk Perlindungan hapus): hanya supaya LIFE OS tidak bisa dihapus sebelum perlindungannya dimatikan; tanpa kebijakan lain, jadi LIFE OS tidak bisa mengunci, mengubah, atau menghapus isi HP.'],
    ['Penjaga Komitmen', 'Kontrak, catatan pelanggaran, bukti foto atau rekaman, serta nama dan nomor WhatsApp saksi atau partner disimpan di HP. Pesan dan gambar ringkasan hanya dikirim saat kamu menekan tombol kirim, lewat WhatsApp atau aplikasi yang kamu pilih, dan isi yang terkirim mengikuti kebijakan aplikasi tersebut. Kunci komitmen (kalimat komitmen, permintaan berhenti, dan jam laporan terakhir) juga disimpan di HP. Deposit dan denda hanya catatan; LIFE OS tidak memproses pembayaran.'],
    ['Refleksi & Jurnal', 'Starting Day, jawaban refleksi, Jurnal VOMIT, catatan tombol SOS (Buntu, Macet, Wasted), catatan Rest (microsleep, rekaman bacaan Qur\'an, yapping), dan rutinitas Bare Minimum (centang, foto grooming, izin Zona Rumah beserta fotonya, jawaban cek acak berupa posisi, foto, keterangan, atau rekaman suara, Matter Most besok) disimpan di HP dan ikut file backup. Analisisnya dihitung di HP tanpa internet. Ringkasan Starting Day, rekaman Rest, foto grooming, laporan izin Zona Rumah, dan jawaban cek acak hanya dikirim saat kamu menekan tombol kirim, setor, atau mulai izin. Cek acak tidak memakai GPS atau lokasi HP; posisinya kamu pilih sendiri. Jurnal VOMIT tidak pernah ikut laporan otomatis. Data refleksi hanya keluar dari HP kalau kamu sendiri menekan Salin atau Bagikan di Rekap, dan Jurnal VOMIT hanya ikut kalau kamu mencentangnya.'],
    ['Transkrip suara', 'Fitur ubah suara jadi teks memakai layanan pengenalan suara bawaan Android (biasanya dari Google). Suara diproses oleh layanan itu sesuai kebijakan privasi penyedianya. LIFE OS tidak menyimpan suara dari fitur transkrip, kecuali kamu sengaja merekamnya sebagai lampiran.'],
    ['Backup', 'File backup dibuat hanya saat kamu memintanya dan disimpan ke folder Download di HP. Kamu sendiri yang menentukan apakah file itu dibagikan.'],
    ['Bawa ke AI', 'Fitur Bawa ke AI menyusun catatan yang kamu pilih menjadi teks atau file (Markdown, teks, atau JSON) di HP. Tidak ada yang terkirim sebelum kamu meninjau pratinjau lengkapnya dan menekan Bagikan; kirimannya lewat menu Bagikan Android ke aplikasi yang kamu pilih, misalnya aplikasi AI. Catatan pribadi dan sensitif (emosi, kesehatan, ibadah, keluarga, keuangan) tidak pernah ikut kecuali kamu mencentangnya sendiri dan menyetujuinya. Nomor telepon, email, nomor identitas, alamat, dan nama yang kamu samarkan benar-benar dihapus dari isi kiriman. Setelah dibagikan, isinya bisa disimpan oleh aplikasi atau layanan penerima sesuai kebijakan mereka. Di HP hanya tersimpan pengaturan kecil fitur ini: format, cara kirim, rentang terakhir, kata yang ingin selalu disamarkan, dan tanggal terakhir kamu membagikan laporan.'],
    ['Terima dari AI', 'Terima dari AI hanya membaca file atau teks yang kamu pilih atau tempel sendiri. Tidak ada usulan yang masuk sebelum kamu meninjaunya dan menekan Masukkan, dan semuanya bisa diurungkan sebelum layar ditutup. LIFE OS menyimpan sidik singkat dari paket yang sudah dimasukkan (bukan isinya) supaya bisa memperingatkan kalau paket yang sama dimasukkan lagi.'],
    ['Pengingat', 'Pengingat jadwal, deadline, ringkasan pagi, kirim laporan, dan pengingat buatanmu dijadwalkan sebagai notifikasi di HP-mu sendiri, tanpa server. Isi notifikasi diambil dari data LIFE OS di HP dan bisa terlihat di layar kunci sesuai pengaturan notifikasi Android. Matikan kapan saja di Semua fitur › Sistem › Pengingat.'],
    ['Menghapus data', 'Hapus item langsung di aplikasi, pakai “Bersihkan Media Lama” untuk foto/suara, atau hapus semua data lewat Pengaturan HP → Aplikasi → LIFE OS → Penyimpanan → Hapus data. Uninstall juga menghapus semuanya. Kalau Perlindungan hapus aktif, matikan dulu lewat permintaan di LIFE OS atau di Pengaturan HP → Keamanan → Aplikasi admin perangkat.'],
    ['Anak-anak', 'LIFE OS tidak ditujukan untuk anak di bawah 13 tahun.'],
    ['Perubahan', 'Kebijakan ini bisa diperbarui bersama versi aplikasi. Berlaku sejak 3 Desember 2026, diperbarui 21 Desember 2026 (versi 1.6.0).'],
    ['Kontak', 'Hubungi pengembang lewat email yang tercantum di halaman Google Play aplikasi ini.']
  ];
  function aboutHtml() {
    return '<div class="modal-box"><div class="modal-sticky-top"><div class="card-title">ℹ️ Tentang LIFE OS</div>' +
      '<button type="button" class="btn btn-xs" data-close="1" aria-label="Tutup">✕</button></div>' +
      '<div class="lo-about-hd"><div class="lo-mark sm">' + LOGO + '</div><div><b>LIFE OS : ANTI MACET</b><small>Versi ' + esc(VERSION) + '</small></div></div>' +
      '<p class="sheet-sub">Sistem kerja pribadi: fokus singkat, wajib lapor, dan alat anti macet. Semua data tetap di HP-mu.</p>' +
      '<div class="lo-priv"><div class="lo-priv-t">Kebijakan Privasi</div>' +
      PRIVACY.map(function (p) { return '<div class="lo-priv-s"><b>' + p[0] + '</b><p>' + p[1] + '</p></div>'; }).join('') + '</div>' +
      '<button type="button" class="btn btn-block" data-act="tour">Lihat pengenalan lagi</button></div>';
  }
  function openAbout() {
    var m = $('loAboutModal');
    if (!m) {
      m = document.createElement('div'); m.className = 'modal-backdrop'; m.id = 'loAboutModal';
      m.addEventListener('click', function (e) {
        if (e.target === m || e.target.closest('[data-close]')) { m.classList.remove('open'); return; }
        if (e.target.closest('[data-act="tour"]')) { m.classList.remove('open'); try { window.closeModal && window.closeModal('lookModal'); } catch (x) { } put(K_DONE, '0'); showOnboarding(); }
      });
      document.body.appendChild(m);
    }
    m.innerHTML = aboutHtml(); m.classList.add('open');
  }

  /* ---------- Tambahan di 🎨 Tampilan ---------- */
  async function lookExtras() {
    var body = $('lookBody'); if (!body) return;
    body.querySelectorAll('.look-card[data-kind="theme"]').forEach(function (c) {
      if (/^lo-/.test(c.dataset.pick) && !c.querySelector('.lo-look-tag')) c.querySelector('b').insertAdjacentHTML('beforeend', '<span class="lo-look-tag">PREMIUM</span>');
    });
    var old = $('loLookAbout'); if (old) old.remove();
    zoomSection(body);
    var ex = await exactState();
    var h = '<div class="look-app" id="loLookAbout"><div class="app-k">✨ LIFE OS : ANTI MACET</div><div class="app-st">Versi ' + esc(VERSION) + ' · data tersimpan di HP-mu, tanpa akun & iklan.</div>';
    if (native() && ex !== 'granted') h += '<div class="app-st">⏰ Alarm bisa telat beberapa menit karena izin <b>Alarm & pengingat</b> belum aktif.</div><button type="button" class="btn btn-block btn-primary" data-lo="exact">Izinkan alarm tepat waktu</button>';
    h += '<button type="button" class="btn btn-block" data-lo="about">Tentang & Kebijakan Privasi</button></div>';
    body.insertAdjacentHTML('beforeend', h);
    var box2 = $('loLookAbout');
    box2.addEventListener('click', async function (e) {
      var b = e.target.closest('[data-lo]'); if (!b) return;
      if (b.dataset.lo === 'about') openAbout();
      if (b.dataset.lo === 'exact') { await askExact(); lookExtras(); }
    });
  }
  /* ---------- Ukuran tampilan (80–150%), diterapkan oleh zoom-early.js ---------- */
  var ZOOMS = [80, 90, 100, 110, 125, 150];
  function zoomSection(body) {
    var Z = window.LO_ZOOM; if (!Z) return;
    var o = $('loZoom'); if (o) o.remove();
    var cur = Math.round(Z.get() * 100);
    var h = '<div class="look-sec" id="loZoom">🔍 Ukuran tampilan <b class="lo-zoom-v" id="loZoomV">' + cur + '%</b></div>' +
      '<div class="lo-zoom" id="loZoomBox"><div class="lok-chips">' + ZOOMS.map(function (z) { return '<button type="button" class="lok-chip' + (z === cur ? ' on' : '') + '" data-z="' + z + '">' + z + '%</button>'; }).join('') + '</div>' +
      '<input type="range" id="loZoomR" min="80" max="150" step="5" value="' + cur + '" aria-label="Ukuran tampilan (persen)">' +
      '<p class="muted lo-zoom-n">Teks, tombol, dan ikon ikut membesar atau mengecil. Berlaku di HP ini.</p>' +
      '<p class="lo-zoom-f" id="loZoomF"' + (Z.failed && Z.failed() ? '' : ' hidden') + '>⚠️ Ukuran ' + (Z.failed ? Z.failed() : '') + '% tadi tidak bisa diterapkan di HP ini, jadi dikembalikan ke 100%. Alternatifnya: Pengaturan HP › Tampilan › Ukuran font / tampilan.</p></div>';
    var first = body.querySelector('.look-sec');
    if (first) first.insertAdjacentHTML('beforebegin', h); else body.insertAdjacentHTML('afterbegin', h);
    var box = $('loZoomBox');
    function setZ(v) {
      v = Math.max(80, Math.min(150, Math.round(+v / 5) * 5));
      var f = $('loZoomF'); if (f) f.hidden = true;
      Z.set(v / 100);
      $('loZoomV').textContent = v + '%'; $('loZoomR').value = v;
      box.querySelectorAll('[data-z]').forEach(function (b) { b.classList.toggle('on', +b.dataset.z === v); });
    }
    function onFail(e) {
      if (!document.body.contains(box)) { window.removeEventListener('lo-zoom-fail', onFail); return; }
      var f = $('loZoomF'); if (f) { f.hidden = false; f.textContent = '⚠️ Ukuran ' + Math.round(e.detail * 100) + '% tidak bisa diterapkan di HP ini, jadi dikembalikan ke 100%. Alternatifnya: Pengaturan HP › Tampilan › Ukuran font / tampilan.'; }
      $('loZoomV').textContent = '100%'; $('loZoomR').value = 100;
      box.querySelectorAll('[data-z]').forEach(function (b) { b.classList.toggle('on', +b.dataset.z === 100); });
    }
    window.addEventListener('lo-zoom-fail', onFail);
    box.addEventListener('click', function (e) { var b = e.target.closest('[data-z]'); if (b) setZ(b.dataset.z); });
    $('loZoomR').addEventListener('change', function (e) { setZ(e.target.value); });
    $('loZoomR').addEventListener('input', function (e) { $('loZoomV').textContent = e.target.value + '%'; });
  }
  function hookLook() {
    var o = window.openLook; if (typeof o !== 'function' || o.__lo) return;
    var w = function () { var r = o.apply(this, arguments); try { lookExtras(); } catch (e) { } return r; };
    w.__lo = true; window.openLook = w;
  }

  /* ---------- mulai ---------- */
  function boot() {
    hookLook();
    watchGreeting();
    if (get(K_DONE, '0') !== '1') showOnboarding();
  }
  window.LIFEOS = { version: VERSION, showOnboarding: showOnboarding, openAbout: openAbout, setStyle: setStyle, privacy: PRIVACY };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
