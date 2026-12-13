/* LIFE OS — ukuran tampilan 80–150%. Berjalan di <head>, sebelum halaman tampil.
   Caranya seperti zoom browser: lebar tata letak (meta viewport) = lebar layar ÷ skala, lalu halaman
   diperbesar/diperkecil sebesar skala itu. Teks, tombol, dan ikon ikut berubah; tata letak menyesuaikan.
   Disimpan per HP (localStorage), tidak ikut backup. */
(function () {
  var KEY = 'lo_zoom', FAIL = 'lo_zoom_fail', BASE = 'width=device-width, initial-scale=1, viewport-fit=cover';
  function get() {
    try { var v = parseFloat(localStorage.getItem(KEY) || '1'); return v >= 0.5 && v <= 2 ? v : 1; } catch (e) { return 1; }
  }
  function screenW() {
    var s = window.screen || {}, w = s.width || 0, h = s.height || 0;
    if (!w) return document.documentElement.clientWidth || 360;
    var land = window.matchMedia ? window.matchMedia('(orientation: landscape)').matches : w > h;
    return land ? Math.max(w, h) : Math.min(w, h);
  }
  function apply(z) {
    z = Math.round((+z || 1) * 100) / 100;
    var m = document.querySelector('meta[name="viewport"]');
    if (!m) { m = document.createElement('meta'); m.setAttribute('name', 'viewport'); (document.head || document.documentElement).appendChild(m); }
    if (z === 1) m.setAttribute('content', BASE);
    else {
      var w = Math.max(200, Math.round(screenW() / z));
      m.setAttribute('content', 'width=' + w + ', initial-scale=' + z + ', minimum-scale=' + z + ', maximum-scale=' + z + ', user-scalable=no, viewport-fit=cover');
    }
    document.documentElement.setAttribute('data-lo-zoom', String(Math.round(z * 100)));
  }
  // Pengaman: ukuran dianggap berhasil kalau skala benar-benar berubah DAN tidak ada yang melebar ke samping.
  // Kalau HP tidak menerapkannya, kembali ke 100% supaya tombol tidak terdorong keluar layar.
  function check(z) {
    var vv = window.visualViewport, de = document.documentElement;
    if (z === 1 || !vv || !de) return true;
    return Math.abs(vv.scale - z) <= 0.06 && Math.abs(vv.width - de.clientWidth) <= 3;
  }
  var vT = 0;
  function verify(z) {
    clearTimeout(vT);
    vT = setTimeout(function () {
      if (Math.round(get() * 100) !== Math.round(z * 100)) return;
      if (check(z)) { try { localStorage.removeItem(FAIL); } catch (e) { } return; }
      try { localStorage.setItem(KEY, '1'); localStorage.setItem(FAIL, String(Math.round(z * 100))); } catch (e) { }
      apply(1);
      try { if (typeof window.showToast === 'function') window.showToast('⚠️ Ukuran ' + Math.round(z * 100) + '% tidak bisa diterapkan di HP ini. Kembali ke 100%.'); } catch (e) { }
      try { window.dispatchEvent(new CustomEvent('lo-zoom-fail', { detail: z })); } catch (e) { }
    }, 700);
  }
  window.LO_ZOOM = {
    get: get,
    apply: apply,
    ok: function () { return check(get()); },
    failed: function () { try { return +(localStorage.getItem(FAIL) || 0); } catch (e) { return 0; } },
    set: function (z) {
      z = Math.round((+z || 1) * 100) / 100;
      try { localStorage.setItem(KEY, String(z)); } catch (e) { }
      apply(z);
      if (z !== 1) verify(z);
    }
  };
  apply(get());
  window.addEventListener('load', function () { var z = get(); if (z !== 1) verify(z); });
  window.addEventListener('orientationchange', function () { setTimeout(function () { var z = get(); apply(z); if (z !== 1) verify(z); }, 300); });
})();
