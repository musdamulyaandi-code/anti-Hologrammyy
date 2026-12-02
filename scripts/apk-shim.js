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

  // 2) Service worker tidak dibutuhkan: semua file sudah ada di dalam APK.
  try {
    if (navigator.serviceWorker) {
      Object.defineProperty(navigator.serviceWorker, 'register', {
        configurable: true,
        value: function () { return Promise.reject(new Error('Service worker tidak dipakai di APK')); }
      });
    }
  } catch (e) { }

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
