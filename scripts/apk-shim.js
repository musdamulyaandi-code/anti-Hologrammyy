/* ANTI-HOLOGRAM — penyesuaian khusus APK.
   Disisipkan otomatis di awal <head> oleh scripts/prepare-web.mjs (tidak dipakai di versi Chrome). */
(function () {
  'use strict';
  var FONT_MAP = __FONT_MAP__;
  window.AH_NATIVE = true;

  function cap() { return window.Capacitor || null; }
  function isNative() {
    var C = cap();
    return !!(C && typeof C.isNativePlatform === 'function' && C.isNativePlatform());
  }
  function plugin(name) {
    var C = cap();
    if (!C) return null;
    if (typeof C.isPluginAvailable === 'function' && !C.isPluginAvailable(name)) return null;
    if (C.Plugins && C.Plugins[name]) return C.Plugins[name];
    if (typeof C.registerPlugin === 'function') {
      try { return C.registerPlugin(name); } catch (e) { }
    }
    return null;
  }
  function toast(msg) {
    try { if (typeof window.showToast === 'function') { window.showToast(msg); return; } } catch (e) { }
    try { console.log(msg); } catch (e) { }
  }

  // 1) Berjalan sebagai aplikasi terpasang: sembunyikan ajakan "Instal aplikasi" milik Chrome.
  try {
    var nativeMatchMedia = window.matchMedia && window.matchMedia.bind(window);
    if (nativeMatchMedia) {
      window.matchMedia = function (query) {
        if (/display-mode\s*:\s*(standalone|fullscreen)/i.test(String(query))) {
          return {
            matches: true, media: String(query), onchange: null,
            addListener: function () { }, removeListener: function () { },
            addEventListener: function () { }, removeEventListener: function () { },
            dispatchEvent: function () { return false; }
          };
        }
        return nativeMatchMedia(query);
      };
    }
  } catch (e) { }

  // 2) Notifikasi native. Service worker tidak dipakai (semua file ada di dalam APK);
  //    penggantinya meneruskan "kartu status" milik aplikasi ke notifikasi Android,
  //    dan menjadwalkan alarm yang tetap bunyi walau aplikasi ditutup.
  var STATUS_ID = 1;
  var ALARM_IDS = [1001, 1002, 1003];
  var SMALL_ICON = 'ic_stat_ah', ICON_COLOR = '#8A5A44';
  var permState = 'default';
  var LN = null;
  function ln() { if (!LN && isNative()) LN = plugin('LocalNotifications'); return LN; }

  async function refreshPerm() {
    var L = ln(); if (!L) { permState = 'denied'; return permState; }
    try {
      var r = await L.checkPermissions();
      permState = r.display === 'granted' ? 'granted' : (r.display === 'denied' ? 'denied' : 'default');
    } catch (e) { }
    return permState;
  }
  async function askPerm() {
    var L = ln(); if (!L) return 'denied';
    try {
      var r = await L.requestPermissions();
      permState = r.display === 'granted' ? 'granted' : (r.display === 'denied' ? 'denied' : 'default');
    } catch (e) { }
    return permState;
  }

  // Pengganti Notification API (WebView tidak punya).
  function FakeNotification() { throw new TypeError('Notifikasi lewat kartu status'); }
  Object.defineProperty(FakeNotification, 'permission', { get: function () { return permState; } });
  FakeNotification.maxActions = 2;
  FakeNotification.requestPermission = askPerm;
  try { window.Notification = FakeNotification; } catch (e) { }

  var chReady = null;
  function channels() {
    var L = ln(); if (!L) return Promise.reject(new Error('notifikasi tidak tersedia'));
    if (!chReady) {
      chReady = Promise.all([
        L.createChannel({ id: 'ah-status', name: 'Kartu status', description: 'Status ANTI-HOLOGRAM di panel notifikasi', importance: 2, visibility: 1, vibration: false }),
        L.createChannel({ id: 'ah-alarm', name: 'Alarm fokus & laporan', description: 'Bunyi saat sesi fokus selesai dan pengingat laporan', importance: 5, visibility: 1, sound: 'ah_alarm.wav', vibration: true, lights: true, lightColor: '#E8875F' })
      ]).catch(function (e) { chReady = null; throw e; });
    }
    return chReady;
  }

  // Tombol pada notifikasi -> diteruskan ke aplikasi seperti pesan service worker.
  var swc = new EventTarget();
  var appReady = false, queued = [];
  function send(aksi) {
    try { swc.dispatchEvent(new MessageEvent('message', { data: { type: 'aksi', aksi: aksi } })); } catch (e) { }
  }
  function deliver(aksi) {
    // Tombol widget yang tidak ada di menu aksi aplikasi: jalankan tombol aslinya di Kokpit.
    if (aksi === 'macet' || aksi === 'selesai') {
      send('fokus');
      setTimeout(function () {
        try {
          var s = state();
          if (!s || !s.activeTimer) return;
          if (aksi === 'selesai' && typeof window.finishTimerEarly === 'function') window.finishTimerEarly();
          if (aksi === 'macet' && typeof window.openStuckModal === 'function') window.openStuckModal('quick');
        } catch (e) { }
      }, 400);
      return;
    }
    // Lapor cepat dari widget setelah waktu habis: tunggu aplikasi menutup sesi dulu.
    if (/^q-/.test(aksi)) {
      var tries = 0;
      (function attempt() {
        var s = state();
        if (s && !s.pendingReport && s.activeTimer && tries++ < 12) { setTimeout(attempt, 300); return; }
        send(aksi);
      })();
      return;
    }
    send(aksi);
  }
  function runAksi(aksi) { if (!aksi) return; if (appReady) deliver(aksi); else queued.push(aksi); }
  window.addEventListener('load', function () {
    setTimeout(function () { appReady = true; queued.splice(0).forEach(deliver); }, 800);
  });

  var actionTypes = {};
  async function actionTypeFor(actions) {
    if (!actions || !actions.length) return undefined;
    var id = 'ah-' + actions.map(function (a) { return a.action; }).join('-');
    if (!actionTypes[id]) {
      actionTypes[id] = actions.map(function (a) { return { id: a.action, title: a.title, foreground: true }; });
      await ln().registerActionTypes({
        types: Object.keys(actionTypes).map(function (k) { return { id: k, actions: actionTypes[k] }; })
      });
    }
    return id;
  }

  var fakeRegistration = {
    scope: location.origin + '/',
    showNotification: async function (title, o) {
      o = o || {};
      var L = ln(); if (!L) throw new Error('notifikasi tidak tersedia');
      await channels();
      var n = {
        id: STATUS_ID, title: String(title || ''), body: String(o.body || ''), channelId: 'ah-status',
        ongoing: true, autoCancel: false, smallIcon: SMALL_ICON, iconColor: ICON_COLOR,
        extra: { aksi: (o.data && o.data.aksi) || 'fokus' }
      };
      var type = await actionTypeFor(o.actions);
      if (type) n.actionTypeId = type;
      await L.schedule({ notifications: [n] });
    },
    getNotifications: async function () {
      return [{
        close: function () {
          var L = ln(); if (!L) return;
          L.cancel({ notifications: [{ id: STATUS_ID }] }).catch(function () { });
          try { L.removeDeliveredNotifications({ notifications: [{ id: STATUS_ID, title: '', body: '' }] }).catch(function () { }); } catch (e) { }
        }
      }];
    }
  };
  swc.register = function () {
    if (!isNative() || !ln()) return Promise.reject(new Error('notifikasi tidak tersedia'));
    return refreshPerm().then(function () { return fakeRegistration; });
  };
  try { Object.defineProperty(navigator, 'serviceWorker', { configurable: true, get: function () { return swc; } }); } catch (e) { }

  // Alarm: bunyi saat sesi fokus habis + 2 pengingat kalau laporan belum diisi (10 & 30 menit).
  function state() { try { return typeof appState !== 'undefined' ? appState : null; } catch (e) { return null; } }
  function alarmPlan() {
    var s = state(); if (!s) return [];
    var src = s.activeTimer || s.pendingReport;
    if (!src || !src.endMs) return [];
    var target = String(src.target || 'Sesi fokus').slice(0, 120);
    return [
      { id: 1001, at: src.endMs, title: '⏰ Waktu fokus habis', body: target + ' — saatnya lapor.' },
      { id: 1002, at: src.endMs + 10 * 60000, title: '📝 Laporan masih menunggu', body: target + ' — cukup satu ketukan.' },
      { id: 1003, at: src.endMs + 30 * 60000, title: '📝 Laporan masih menunggu (30 menit)', body: target + ' — ketuk untuk lapor sekarang.' }
    ];
  }
  var alarmSig = null, alarmBusy = false, permAsked = false;
  async function syncAlarms() {
    var L = ln(); if (!L || alarmBusy) return;
    var plan = alarmPlan();
    var sig = JSON.stringify(plan.map(function (x) { return [x.id, x.at, x.body]; }));
    if (sig === alarmSig) return;
    alarmBusy = true;
    try {
      await L.cancel({ notifications: ALARM_IDS.map(function (id) { return { id: id }; }) }).catch(function () { });
      var due = plan.filter(function (x) { return x.at > Date.now() + 1000; });
      if (due.length) {
        if (permState !== 'granted') await refreshPerm();
        if (permState !== 'granted' && !permAsked) { permAsked = true; await askPerm(); }
        if (permState !== 'granted') {
          toast('⚠️ Izinkan notifikasi supaya alarm tetap bunyi walau aplikasi ditutup.');
          alarmSig = sig; return;
        }
        await channels();
        await L.schedule({
          notifications: due.map(function (x) {
            return {
              id: x.id, title: x.title, body: x.body, channelId: 'ah-alarm', autoCancel: true,
              smallIcon: SMALL_ICON, iconColor: ICON_COLOR, extra: { aksi: 'lapor' },
              schedule: { at: new Date(x.at), allowWhileIdle: true }
            };
          })
        });
      }
      alarmSig = sig;
    } catch (e) {
      alarmSig = null;
    } finally {
      alarmBusy = false;
    }
  }

  // Widget layar utama: kirim status terbaru, terima aksi dari tombolnya.
  var AW = null;
  function aw() { if (!AW && isNative()) AW = plugin('AhWidget'); return AW; }
  function hm(ms) { var d = new Date(ms); return String(d.getHours()).padStart(2, '0') + '.' + String(d.getMinutes()).padStart(2, '0'); }
  function hhmm(ms) { var d = new Date(ms); return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); }
  // Progres checklist dihitung dari langkah paling bawah (daun), sama seperti di aplikasi.
  function ckStats(L) {
    L = Array.isArray(L) ? L : [];
    var done = 0, total = 0;
    for (var i = 0; i < L.length; i++) {
      var leaf = !L[i + 1] || (L[i + 1].lvl || 0) <= (L[i].lvl || 0);
      if (!leaf) continue;
      total++;
      if (L[i].done) done++;
    }
    return { done: done, total: total };
  }
  function btns(w, list) {
    for (var i = 0; i < 3; i++) {
      var b = list[i] || ['', '', ''];
      w['b' + (i + 1) + 't'] = b[0]; w['b' + (i + 1) + 'a'] = b[1]; w['b' + (i + 1) + 'c'] = b[2];
    }
    return w;
  }
  function widgetState() {
    var s = state(); if (!s) return null;
    var t = s.activeTimer, p = s.pendingReport, hx = false, band = '';
    try {
      hx = !!(window.AH19 && typeof AH19.hectic === 'function' && AH19.hectic());
      if (hx && typeof AH19.hxBandText === 'function') band = String(AH19.hxBandText() || '');
    } catch (e) { }
    var c;
    if (p) {
      c = ckStats(p.checklist);
      var tg = String(p.target || 'Sesi fokus');
      return btns({
        phase: 'lapor', title: '⏰ Laporan menunggu', body: tg, aksi: 'lapor',
        chip: '● Laporan', label: 'laporan menunggu', big: 'LAPOR', target: tg,
        time: 'Selesai ' + (p.endTimeStr || '') + (p.actualDurationMin ? ' • ' + p.actualDurationMin + ' menit' : ''),
        done: c.done, total: c.total
      }, [['✅ Jalan', 'q-jalan', 'green'], ['◐ Sebagian', 'q-sebagian', 'amber'], ['✂️ Kepotong', 'q-kepotong', 'rose']]);
    }
    if (t && t.endMs) {
      c = ckStats(t.checklist);
      var start = t.endMs - (t.durationSec || 0) * 1000;
      return btns({
        phase: 'fokus', title: '⏱️ Fokus sampai ' + hm(t.endMs), body: String(t.target || ''), aksi: 'fokus',
        chip: '● Eksekusi', label: 'sisa waktu fokus', big: 's/d ' + hhmm(t.endMs), target: String(t.target || 'Sesi fokus'),
        time: 'Mulai ' + (t.startTimeStr || hhmm(start)) + ' • Selesai ' + hhmm(t.endMs),
        startMs: Math.round(start), endMs: Math.round(t.endMs), done: c.done, total: c.total
      }, [['🆘 Macet', 'macet', 'rose'], ['⏹️ Selesai / Lapor', 'selesai', 'amber']]);
    }
    if (hx) {
      return btns({
        phase: 'hectic', title: '🌪️ Mode hectic', body: 'Pegang HP? Lapor posisi, satu ketukan.', aksi: 'posisi',
        chip: '🌪️ Hectic', label: 'mode hectic', big: '🌪️', target: 'Pegang HP? Lapor posisi, satu ketukan.',
        time: band, done: 0, total: 0
      }, [['📍 Lapor posisi', 'posisi', 'green'], ['✅ Selesai hectic', 'hectic-selesai', 'amber']]);
    }
    var el = document.getElementById('abcTarget');
    var next = el && el.value ? String(el.value).trim() : '';
    var sec = s.selectedDemoSec || (s.selectedDurationMin || 20) * 60;
    c = ckStats(s.draftChecklist);
    return btns({
      phase: 'idle', title: next ? '🎯 Berikutnya: ' + next.slice(0, 80) : '🎯 ANTI-HOLOGRAM siap',
      body: next ? 'Ketuk ⏱️ Fokus untuk mulai.' : 'Tulis satu aksi kecil, lalu mulai.', aksi: 'fokus',
      chip: '● Komitmen', label: 'siap mulai',
      big: String(Math.floor(sec / 60)).padStart(2, '0') + ':' + String(sec % 60).padStart(2, '0'),
      target: next || 'Tulis satu aksi kecil, lalu mulai.',
      time: s.selectedDemoSec ? 'Tes ' + sec + ' detik' : 'Durasi ' + Math.round(sec / 60) + ' menit',
      done: c.done, total: c.total
    }, [['📍 Posisi', 'posisi', 'plain'], ['⏱️ Mulai', 'fokus', 'green'], ['⚡ Tangkap', 'tangkap', 'plain']]);
  }
  var widgetSig = null;
  function syncWidget() {
    var W = aw(); if (!W) return;
    var w = widgetState(); if (!w) return;
    var sig = JSON.stringify(w);
    if (sig === widgetSig) return;
    widgetSig = sig;
    W.update(w).catch(function () { widgetSig = null; });
  }

  function startNative() {
    var L = ln(); if (!L) return;
    refreshPerm();
    var W = aw();
    if (W) {
      try { W.addListener('aksi', function (ev) { if (ev && ev.aksi) runAksi(ev.aksi); }); } catch (e) { }
      W.takeLaunchAksi().then(function (r) { if (r && r.aksi) runAksi(r.aksi); }).catch(function () { });
      setInterval(syncWidget, 2000);
      document.addEventListener('visibilitychange', function () { if (document.hidden) syncWidget(); });
    }
    try {
      L.addListener('localNotificationActionPerformed', function (ev) {
        var a = ev && ev.actionId;
        if (!a || a === 'tap') a = (ev && ev.notification && ev.notification.extra && ev.notification.extra.aksi) || 'fokus';
        runAksi(a);
      });
    } catch (e) { }
    setInterval(syncAlarms, 2000);
    document.addEventListener('visibilitychange', function () { if (document.hidden) syncAlarms(); });
  }
  if (isNative()) startNative();
  else window.addEventListener('load', function () { if (isNative()) startNative(); });

  // Dipakai scripts/apk-launcher.js (mode launcher).
  window.AH_APK = { isNative: isNative, plugin: plugin, state: state, toast: toast };

  // 3) Font Google -> salinan lokal di dalam APK (tetap tampil saat offline).
  try {
    var hrefDesc = Object.getOwnPropertyDescriptor(HTMLLinkElement.prototype, 'href');
    if (hrefDesc && hrefDesc.set && Object.keys(FONT_MAP).length) {
      Object.defineProperty(HTMLLinkElement.prototype, 'href', {
        configurable: true,
        enumerable: hrefDesc.enumerable,
        get: hrefDesc.get,
        set: function (value) {
          var s = String(value);
          hrefDesc.set.call(this, Object.prototype.hasOwnProperty.call(FONT_MAP, s) ? FONT_MAP[s] : s);
        }
      });
    }
  } catch (e) { }

  // 4) Unduhan (Export JSON, audio yapping, dll.): simpan ke Documents/ANTI-HOLOGRAM lalu buka menu bagikan.
  function androidVersion() {
    var m = /Android\s+(\d+)/.exec(navigator.userAgent || '');
    return m ? parseInt(m[1], 10) : 0;
  }
  function blobToBase64(blob) {
    return new Promise(function (resolve, reject) {
      var r = new FileReader();
      r.onload = function () { var s = String(r.result || ''); resolve(s.slice(s.indexOf(',') + 1)); };
      r.onerror = function () { reject(r.error || new Error('file tidak bisa dibaca')); };
      r.readAsDataURL(blob);
    });
  }
  function isCancel(err) { return /cancel/i.test(String((err && err.message) || err)); }

  async function saveFile(href, filename) {
    var fsys = plugin('Filesystem');
    var share = plugin('Share');
    if (!fsys) throw new Error('penyimpanan belum tersedia');
    var blob = await (await fetch(href)).blob();
    var data = await blobToBase64(blob);
    var name = String(filename || 'unduhan').replace(/[\\/:*?"<>|]+/g, '-');
    var savedTo = '';
    if (androidVersion() >= 11) {
      try {
        await fsys.writeFile({ path: 'ANTI-HOLOGRAM/' + name, data: data, directory: 'DOCUMENTS', recursive: true });
        savedTo = 'Documents/ANTI-HOLOGRAM/' + name;
      } catch (e) { }
    }
    if (savedTo) toast('📁 Tersimpan di ' + savedTo);
    if (!share) {
      if (!savedTo) throw new Error('penyimpanan belum tersedia');
      return;
    }
    try {
      var tmp = await fsys.writeFile({ path: 'bagikan/' + name, data: data, directory: 'CACHE', recursive: true });
      await share.share({ title: name, files: [tmp.uri], dialogTitle: 'Simpan atau kirim ' + name });
    } catch (e) {
      if (isCancel(e) || savedTo) return;
      throw e;
    }
  }

  try {
    var nativeClick = HTMLAnchorElement.prototype.click;
    HTMLAnchorElement.prototype.click = function () {
      var name = this.getAttribute('download');
      var href = String(this.href || '');
      if (name !== null && /^(blob|data):/i.test(href) && isNative()) {
        saveFile(href, name).catch(function (e) {
          if (!isCancel(e)) toast('⚠️ Gagal menyimpan file: ' + ((e && e.message) || e));
        });
        return;
      }
      return nativeClick.apply(this, arguments);
    };
  } catch (e) { }
})();
