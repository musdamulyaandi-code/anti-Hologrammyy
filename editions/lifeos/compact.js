/* LIFE OS 1.2 — tampilan Compact.
   - Kelas <html class="lc"> mengikuti tema lo-compact* (dipasang awal oleh compact-early.js).
   - Emoji di tombol & judul diganti ikon garis (teks aslinya tetap ada, hanya disembunyikan).
   - Tombol "Semua fitur": cari & buka fitur apa pun, lipat/buka kartu, lipat otomatis yang jarang dipakai.
   - Ringkasan singkat di kartu yang terlipat. */
(function () {
  'use strict';
  var H = document.documentElement;
  var $ = function (id) { return document.getElementById(id); };
  var get = function (k, d) { try { var v = localStorage.getItem(k); return v === null ? d : v; } catch (e) { return d; } };
  var put = function (k, v) { try { localStorage.setItem(k, v); } catch (e) { } };
  var del = function (k) { try { localStorage.removeItem(k); } catch (e) { } };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var toast = function (m) { try { window.showToast(m); } catch (e) { } };
  var isC = function () { return /^lo-compact/.test(H.getAttribute('data-theme') || ''); };

  /* ------------------------------------------------------------------ ikon garis 24x24 */
  var P = {};
  function p(d) { return '<path d="' + d + '"/>'; }
  function c(x, y, r, f) { return '<circle cx="' + x + '" cy="' + y + '" r="' + r + '"' + (f ? ' fill="currentColor"' : '') + '/>'; }
  function r(x, y, w, h, rx) { return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="' + (rx || 0) + '"/>'; }
  P.grid = r(3, 3, 7, 7, 1) + r(14, 3, 7, 7, 1) + r(14, 14, 7, 7, 1) + r(3, 14, 7, 7, 1);
  P.shapes = p('M8.3 10a.7.7 0 0 1-.626-1.079L11.4 3a.7.7 0 0 1 1.198-.043L16.3 8.9a.7.7 0 0 1-.572 1.1Z') + r(3, 14, 7, 7, 1) + c(17.5, 17.5, 3.5);
  P.buoy = c(12, 12, 10) + p('m4.93 4.93 4.24 4.24m5.66 0 4.24-4.24m-4.24 9.9 4.24 4.24m-9.9 0-4.24 4.24') + c(12, 12, 4);
  P.target = c(12, 12, 10) + c(12, 12, 6) + c(12, 12, 2);
  P.compass = p('m16.24 7.76-1.804 5.411a2 2 0 0 1-1.265 1.265L7.76 16.24l1.804-5.411a2 2 0 0 1 1.265-1.265z') + c(12, 12, 10);
  P.inbox = p('M22 12h-6l-2 3h-4l-2-3H2') + p('M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z');
  P.clock = c(12, 12, 10) + p('M12 6v6l4 2');
  P.sprout = p('M7 20h10') + p('M10 20c5.5-2.5.8-6.4 3-10') + p('M9.5 9.4c1.1.8 1.8 2.2 2.3 3.7-2 .4-3.5.4-4.8-.3-1.2-.6-2.3-1.9-3-4.2 2.8-.5 4.4 0 5.5.8z') + p('M14.1 6a7 7 0 0 0-1.1 4c1.9-.1 3.3-.6 4.3-1.4 1-1 1.6-2.3 1.7-4.6-2.7.1-4 1-4.9 2z');
  P.brick = r(3, 3, 18, 18, 2) + p('M12 9v6M16 15v6M16 3v6M3 15h18M3 9h18M8 15v6M8 3v6');
  P.cone = p('M9.3 6.2a4.55 4.55 0 0 0 5.4 0') + p('M7.9 10.7c.9.8 2.4 1.3 4.1 1.3s3.2-.5 4.1-1.3') + p('M13.9 3.5a1.93 1.93 0 0 0-3.8-.1l-3 10c-.1.2-.1.4-.1.6 0 1.7 2.2 3 5 3s5-1.3 5-3c0-.2 0-.4-.1-.5Z') + p('m7.5 12.2-4.7 2.7c-.5.3-.8.7-.8 1.1s.3.8.8 1.1l7.6 4.5c.9.5 2.1.5 3 0l7.6-4.5c.7-.3 1-.7 1-1.1s-.3-.8-.8-1.1l-4.7-2.8');
  P.hourglass = p('M5 22h14M5 2h14') + p('M17 22v-4.172a2 2 0 0 0-.586-1.414L12 12l-4.414 4.414A2 2 0 0 0 7 17.828V22') + p('M7 2v4.172a2 2 0 0 0 .586 1.414L12 12l4.414-4.414A2 2 0 0 0 17 6.172V2');
  P.bed = p('M2 4v16M2 8h18a2 2 0 0 1 2 2v10M2 17h20M6 8v9');
  P.play = '<path d="M7 4.5v15l12-7.5z" fill="currentColor" stroke-linejoin="round"/>';
  P.more = c(12, 12, 1.3, 1) + c(19, 12, 1.3, 1) + c(5, 12, 1.3, 1);
  P.shield = p('M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z') + p('m9 12 2 2 4-4');
  P.wallet = p('M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1') + p('M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4');
  P.lock = r(3, 11, 18, 11, 2) + p('M7 11V7a5 5 0 0 1 10 0v4');
  P.pin = p('M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0') + c(12, 10, 3);
  P.coffee = p('M10 2v2M14 2v2M6 2v2') + p('M16 8a1 1 0 0 1 1 1v8a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V9a1 1 0 0 1 1-1h14a4 4 0 1 1 0 8h-1');
  P.nophone = r(6, 2, 12, 20, 2) + p('M11 18h2m-10-15 18 18');
  P.activity = p('M22 12h-2.48a2 2 0 0 0-1.93 1.46l-2.35 8.36a.25.25 0 0 1-.48 0L9.24 2.18a.25.25 0 0 0-.48 0l-2.35 8.36A2 2 0 0 1 4.49 12H2');
  P.wrench = p('M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z');
  P.file = p('M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z') + p('M14 2v4a2 2 0 0 0 2 2h4M10 9H8M16 13H8M16 17H8');
  P.note = p('M13.4 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-7.4') + p('M2 6h4M2 10h4M2 14h4M2 18h4') + p('M21.378 5.626a1 1 0 1 0-3.004-3.004l-5.01 5.012a2 2 0 0 0-.506.854l-.837 2.87a.5.5 0 0 0 .62.62l2.87-.837a2 2 0 0 0 .854-.506z');
  P.link = p('M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71') + p('M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71');
  P.zap = p('M4 14a1 1 0 0 1-.78-1.63l9.9-10.2a.5.5 0 0 1 .86.46l-1.92 6.02A1 1 0 0 0 13 10h7a1 1 0 0 1 .78 1.63l-9.9 10.2a.5.5 0 0 1-.86-.46l1.92-6.02A1 1 0 0 0 11 14z');
  P.checks = p('m3 17 2 2 4-4m-6-8 2 2 4-4M13 6h8M13 12h8M13 18h8');
  P.bell = p('M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9') + p('M10.3 21a1.94 1.94 0 0 0 3.4 0');
  P.belloff = p('M8.7 3A6 6 0 0 1 18 8a21.3 21.3 0 0 0 .6 5') + p('M17 17H3s3-2 3-9a4.67 4.67 0 0 1 .3-1.7') + p('M10.3 21a1.94 1.94 0 0 0 3.4 0m-11.7-19 20 20');
  P.siren = p('M7 18v-6a5 5 0 1 1 10 0v6M5 21a1 1 0 0 1-1-1v-1a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v1a1 1 0 0 1-1 1zM21 12h1M18.5 4.5 18 5M2 12h1M12 2v1M4.93 4.93l.71.71M12 12v6');
  P.sliders = p('M21 4h-7M10 4H3M21 12h-9M8 12H3M21 20h-5M12 20H3M14 2v4M8 10v4M16 18v4');
  P.gear = p('M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z') + c(12, 12, 3);
  P.timer = p('M10 2h4M12 14l3-3') + c(12, 14, 8);
  P.alarm = c(12, 13, 8) + p('M12 9v4l2 2M5 3 2 6m20 0-3-3M6.38 18.7 4 21m13.64-2.33L20 21');
  P.ccheck = c(12, 12, 10) + p('m9 12 2 2 4-4');
  P.xcircle = c(12, 12, 10) + p('m15 9-6 6m0-6 6 6');
  P.repeat = p('m17 2 4 4-4 4M3 11v-1a4 4 0 0 1 4-4h14m-14 16-4-4 4-4m14-1v1a4 4 0 0 1-4 4H3');
  P.star = p('M11.525 2.295a.53.53 0 0 1 .95 0l2.31 4.679a2.123 2.123 0 0 0 1.595 1.16l5.166.756a.53.53 0 0 1 .294.904l-3.736 3.638a2.123 2.123 0 0 0-.611 1.878l.882 5.14a.53.53 0 0 1-.771.56l-4.618-2.428a2.122 2.122 0 0 0-1.973 0L6.396 21.01a.53.53 0 0 1-.77-.56l.881-5.139a2.122 2.122 0 0 0-.611-1.879L2.16 9.795a.53.53 0 0 1 .294-.906l5.165-.755a2.122 2.122 0 0 0 1.597-1.16z');
  P.down = p('m6 9 6 6 6-6');
  P.up = p('m18 15-6-6-6 6');
  P.plus = p('M5 12h14M12 5v14');
  P.x = p('M18 6 6 18M6 6l12 12');
  P.check = p('M20 6 9 17l-5-5');
  P.pencil = p('M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z') + p('m15 5 4 4');
  P.trash = p('M3 6h18M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2');
  P.copy = r(8, 8, 14, 14, 2) + p('M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2');
  P.search = c(11, 11, 8) + p('m21 21-4.3-4.3');
  P.audit = p('m8 11 2 2 4-4') + c(11, 11, 8) + p('m21 21-4.3-4.3');
  P.volume = p('M11 4.702a.705.705 0 0 0-1.203-.498L6.413 7.587A1.4 1.4 0 0 1 5.416 8H3a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2.416a1.4 1.4 0 0 1 .997.413l3.383 3.384A.705.705 0 0 0 11 19.298z') + p('M16 9a5 5 0 0 1 0 6M19.364 18.364a9 9 0 0 0 0-12.728');
  P.palette = p('M12 22a1 1 0 0 1 0-20 10 9 0 0 1 10 9 5 5 0 0 1-5 5h-2.25a1.75 1.75 0 0 0-1.4 2.8l.3.4a1.75 1.75 0 0 1-1.4 2.8z') + c(13.5, 6.5, 0.8, 1) + c(17.5, 10.5, 0.8, 1) + c(6.5, 12.5, 0.8, 1) + c(8.5, 7.5, 0.8, 1);
  P.sunrise = p('M12 2v8M4.93 10.93l1.41 1.41M2 18h2M20 18h2M19.07 10.93l-1.41 1.41M22 22H2M8 6l4-4 4 4M16 18a4 4 0 0 0-8 0');
  P.sun = c(12, 12, 4) + p('M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41');
  P.moon = p('M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z');
  P.house = p('M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8') + p('M3 10a2 2 0 0 1 .709-1.528l7-5.999a2 2 0 0 1 2.582 0l7 5.999A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z');
  P.building = r(4, 2, 16, 20, 2) + p('M9 22v-4h6v4M8 6h.01M16 6h.01M12 6h.01M12 10h.01M12 14h.01M16 10h.01M16 14h.01M8 10h.01M8 14h.01');
  P.upstairs = p('m18 9-6-6-6 6M12 3v14M5 21h14');
  P.up2 = p('m5 12 7-7 7 7M12 19V5');
  P.down2 = p('M12 5v14m7-7-7 7-7-7');
  P.flag = p('M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1zM4 22v-7');
  P.radar = p('M19.07 4.93A10 10 0 0 0 6.99 3.34M4 6h.01M2.29 9.62A10 10 0 1 0 21.31 8.35M16.24 7.76A6 6 0 1 0 8.23 16.67M12 18h.01M17.99 11.66A6 6 0 0 1 15.77 16.67') + c(12, 12, 2) + p('m13.41 10.59 5.66-5.66');
  P.camera = p('M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z') + c(12, 13, 3);
  P.mic = p('M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z') + p('M19 10v2a7 7 0 0 1-14 0v-2M12 19v3');
  P.cash = r(2, 6, 20, 12, 2) + c(12, 12, 2) + p('M6 12h.01M18 12h.01');
  P.coins = c(8, 8, 6) + p('M18.09 10.37A6 6 0 1 1 10.34 18M7 6h1v4m8.71 3.88.7.71-2.82 2.82');
  P.bookmark = p('m19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16z');
  P.alert = p('m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3M12 9v4M12 17h.01');
  P.bulb = p('M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5M9 18h6M10 22h4');
  P.calclock = p('M21 7.5V6a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h3.5M16 2v4M8 2v4M3 10h5M17.5 17.5 16 16.3V14') + c(16, 16, 6);
  P.cal = p('M8 2v4M16 2v4') + r(3, 4, 18, 18, 2) + p('M3 10h18');
  P.chat = p('M7.9 20A9 9 0 1 0 4 16.1L2 22Z');
  P.megaphone = p('m3 11 18-5v12L3 14v-3zM11.6 16.8a3 3 0 1 1-5.8-1.6');
  P.info = c(12, 12, 10) + p('M12 16v-4M12 8h.01');
  P.chart = p('M3 3v16a2 2 0 0 0 2 2h16M18 17V9M13 17V5M8 17v-3');
  P.trend = p('M22 7 13.5 15.5 8.5 10.5 2 17M16 7h6v6');
  P.save = p('M15.2 3a2 2 0 0 1 1.4.6l3.8 3.8a2 2 0 0 1 .6 1.4V19a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z') + p('M17 21v-7a1 1 0 0 0-1-1H8a1 1 0 0 0-1 1v7M7 3v4a1 1 0 0 0 1 1h7');
  P.upload = p('M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12');
  P.download = p('M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3');
  P.share = p('M12 2v13M16 6l-4-4-4 4M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8');
  P.book = p('M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H19a1 1 0 0 1 1 1v18a1 1 0 0 1-1 1H6.5a1 1 0 0 1 0-5H20');
  P.bookopen = p('M12 7v14M3 18a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h5a4 4 0 0 1 4 4 4 4 0 0 1 4-4h5a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1h-6a3 3 0 0 0-3 3 3 3 0 0 0-3-3z');
  P.archive = r(2, 3, 20, 5, 1) + p('M4 8v11a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8M10 12h4');
  P.layers = p('m12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83ZM22 17.65l-9.17 4.16a2 2 0 0 1-1.66 0L2 17.65M22 12.65l-9.17 4.16a2 2 0 0 1-1.66 0L2 12.65');
  P.map = p('M14.106 5.553a2 2 0 0 0 1.788 0l3.659-1.83A1 1 0 0 1 21 4.619v12.764a1 1 0 0 1-.553.894l-4.553 2.277a2 2 0 0 1-1.788 0l-4.212-2.106a2 2 0 0 0-1.788 0l-3.659 1.83A1 1 0 0 1 3 19.381V6.618a1 1 0 0 1 .553-.894l4.553-2.277a2 2 0 0 1 1.788 0zM15 5.764v15M9 3.236v15');
  P.puzzle = p('M19.439 7.85c-.049.322.059.648.289.878l1.568 1.568c.47.47.706 1.087.706 1.704s-.235 1.233-.706 1.704l-1.611 1.611a.98.98 0 0 1-.837.276c-.47-.07-.802-.48-.968-.925a2.501 2.501 0 1 0-3.214 3.214c.446.166.855.497.925.968a.979.979 0 0 1-.276.837l-1.61 1.61a2.404 2.404 0 0 1-1.705.707 2.402 2.402 0 0 1-1.704-.706l-1.568-1.568a1.026 1.026 0 0 0-.877-.29c-.493.074-.84.504-1.02.968a2.5 2.5 0 1 1-3.237-3.237c.464-.18.894-.527.967-1.02a1.026 1.026 0 0 0-.289-.877l-1.568-1.568A2.402 2.402 0 0 1 1.998 12c0-.617.236-1.234.706-1.704L4.23 8.77c.24-.24.581-.353.917-.303.515.077.877.528 1.073 1.01a2.5 2.5 0 1 0 3.259-3.259c-.482-.196-.933-.558-1.01-1.073-.05-.336.062-.676.303-.917l1.525-1.525A2.402 2.402 0 0 1 12 1.998c.617 0 1.234.236 1.704.706l1.568 1.568c.23.23.556.338.877.29.493-.074.84-.504 1.02-.968a2.5 2.5 0 1 1 3.237 3.237c-.464.18-.894.527-.967 1.02Z');
  P.clip = p('m21.44 11.05-9.19 9.19a6 6 0 0 1-8.49-8.49l8.57-8.57A4 4 0 1 1 18 8.84l-8.59 8.57a2 2 0 0 1-2.83-2.83l8.49-8.48');
  P.folder = p('M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z');
  P.send = p('M14.536 21.686a.5.5 0 0 0 .937-.024l6.5-19a.496.496 0 0 0-.635-.635l-19 6.5a.5.5 0 0 0-.024.937l7.93 3.18a2 2 0 0 1 1.112 1.11zM21.854 2.147l-10.94 10.939');
  P.wind = p('M12.8 19.6A2 2 0 1 0 14 16H2M17.5 8a2.5 2.5 0 1 1 2 4H2M9.8 4.4A2 2 0 1 1 11 8H2');
  P.pinned = p('M12 17v5M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4H8a2 2 0 0 0 0 4 1 1 0 0 1 1 1z');
  P.rotate = p('M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8M3 3v5h5');
  P.undo = p('M9 14 4 9l5-5M4 9h10.5a5.5 5.5 0 0 1 0 11H11');
  P.scissors = c(6, 6, 3) + p('M8.12 8.12 12 12M20 4 8.12 15.88M14.8 14.8 20 20') + c(6, 18, 3);
  P.flame = p('M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z');
  P.flask = p('M14 2v6a2 2 0 0 0 .245.96l5.51 10.08A2 2 0 0 1 18 22H6a2 2 0 0 1-1.755-2.96l5.51-10.08A2 2 0 0 0 10 8V2M6.453 15h11.094M8.5 2h7');
  P.brush = p('m9.06 11.9 8.07-8.06a2.85 2.85 0 1 1 4.03 4.03l-8.06 8.08') + p('M7.07 14.94c-1.66 0-3 1.35-3 3.02 0 1.33-2.5 1.52-2 2.02 1.08 1.1 2.49 2.02 4 2.02 2.2 0 4-1.8 4-4.04a3.01 3.01 0 0 0-3-3.02z');
  P.stop = r(5, 5, 14, 14, 2);
  P.pause = r(14, 4, 4, 16, 1) + r(6, 4, 4, 16, 1);
  P.rec = c(12, 12, 10) + c(12, 12, 3, 1);
  P.door = p('M13 4h3a2 2 0 0 1 2 2v14M2 20h3M13 20h9M10 12v.01M13 4.562v16.157a1 1 0 0 1-1.242.97L5 20V5.562a2 2 0 0 1 1.515-1.94l4-1A2 2 0 0 1 13 4.561Z');
  P.rocket = p('M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2c.71-.84.7-2.13-.09-2.91a2.18 2.18 0 0 0-2.91-.09zM12 15l-3-3a22 22 0 0 1 2-3.95A12.88 12.88 0 0 1 22 2c0 2.72-.78 7.5-6 11a22.35 22.35 0 0 1-4 2zM9 12H4s.55-3.03 2-4c1.62-1.08 5 0 5 0M12 15v5s3.03-.55 4-2c1.08-1.62 0-5 0-5');
  P.car = p('M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1.1.4-1.4.9l-1.4 2.9A3.7 3.7 0 0 0 2 12v4c0 .6.4 1 1 1h2M9 17h6') + c(7, 17, 2) + c(17, 17, 2);
  P.phone = r(5, 2, 14, 20, 2) + p('M12 18h.01');
  P.maxi = p('M15 3h6v6') + p('M9 21H3v-6') + p('M21 3l-7 7') + p('M3 21l7-7');
  P.send = p('M14.54 21.69a.5.5 0 0 0 .94-.03l6.5-19a.5.5 0 0 0-.64-.63l-19 6.5a.5.5 0 0 0-.02.93l7.93 3.18a2 2 0 0 1 1.11 1.11z') + p('m21.85 2.15-10.94 10.94');
  P.utensils = p('M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2M7 2v20M21 15V2a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7');
  P.droplet = p('M12 22a7 7 0 0 0 7-7c0-2-1-3.9-3-5.5s-3.5-4-4-6.5c-.5 2.5-2 4.9-4 6.5C6 11.1 5 13 5 15a7 7 0 0 0 7 7z');
  P.globe = c(12, 12, 10) + p('M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20M2 12h20');
  P.walk = p('M4 16v-2.38C4 11.5 2.97 10.5 3 8c.03-2.72 1.49-6 4.5-6C9.37 2 10 3.8 10 5.5c0 3.11-2 5.66-2 8.68V16a2 2 0 1 1-4 0ZM20 20v-2.38c0-2.12 1.03-3.12 1-5.62-.03-2.72-1.49-6-4.5-6C14.63 6 14 7.8 14 9.5c0 3.11 2 5.66 2 8.68V20a2 2 0 1 0 4 0ZM16 17h4M4 13h4');
  P.tag = p('M12.586 2.586A2 2 0 0 0 11.172 2H4a2 2 0 0 0-2 2v7.172a2 2 0 0 0 .586 1.414l8.704 8.704a2.426 2.426 0 0 0 3.42 0l6.58-6.58a2.426 2.426 0 0 0 0-3.42z') + c(7.5, 7.5, 0.8, 1);
  P.headphones = p('M3 14h3a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-7a9 9 0 0 1 18 0v7a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3');
  P.briefcase = p('M16 20V4a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16') + r(2, 6, 20, 14, 2);
  P.ban = c(12, 12, 10) + p('m4.9 4.9 14.2 14.2');
  P.image = r(3, 3, 18, 18, 2) + c(9, 9, 2) + p('m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21');
  P.minus = p('M5 12h14');
  P.arrowr = p('M5 12h14m-7-7 7 7-7 7');
  P.circle = c(12, 12, 9);
  P.skip = p('M5 4l10 8-10 8zM19 5v14');

  var EMO = {
    '⚠': 'alert', '✅': 'ccheck', '✕': 'x', '✖': 'x', '✓': 'check', '✔': 'check', '⭐': 'star', '🎯': 'target', '⏰': 'alarm', '📍': 'pin',
    '📝': 'note', '🌪': 'wind', '🛡': 'shield', '🗑': 'trash', '⏳': 'hourglass', '🔧': 'wrench', '📋': 'copy', '🎙': 'mic', '🧭': 'compass',
    '📅': 'cal', '📷': 'camera', '💡': 'bulb', '🌙': 'moon', '⏱': 'timer', '⚡': 'zap', '🔗': 'link', '📁': 'folder', '💾': 'save',
    '😴': 'moon', '❌': 'xcircle', '➕': 'plus', '⬇': 'down2', '🔒': 'lock', '🏠': 'house', '✂': 'scissors', '🔥': 'flame', '📌': 'pinned',
    '🗂': 'archive', '✎': 'pencil', '🚨': 'siren', '🧪': 'flask', '🗣': 'chat', '🧹': 'brush', '🌅': 'sunrise', '✍': 'pencil', '⏹': 'stop',
    '🎨': 'palette', '💥': 'zap', '🗺': 'map', '🔄': 'rotate', '💰': 'wallet', '🧩': 'puzzle', '📤': 'share', '🚪': 'door', '✏': 'pencil',
    '🔁': 'repeat', '🔔': 'bell', '📥': 'download', '📓': 'book', '📖': 'bookopen', '📣': 'megaphone', '🕳': 'hourglass', '🚦': 'cone',
    '📎': 'clip', '⬆': 'up2', '🚀': 'rocket', '☀': 'sun', '☕': 'coffee', '🛟': 'buoy', '💤': 'moon', '🚗': 'car', '🪙': 'coins',
    '💪': 'zap', '↩': 'undo', '⏺': 'rec', '📜': 'file', '⚙': 'gear', '🔕': 'belloff', '🔎': 'audit', '🔍': 'search', '📱': 'phone',
    '🍽': 'utensils', '🌱': 'sprout', '🚿': 'droplet', '🏢': 'building', '🔆': 'sun', '🏁': 'flag', '🌐': 'globe', '👻': 'chat',
    '📊': 'chart', '⏸': 'pause', '💬': 'chat', '📲': 'phone', '📈': 'trend', '📚': 'book', '🗓': 'cal', '📄': 'file', '🌤': 'sun',
    '🚶': 'walk', '📵': 'nophone', '🗄': 'archive', '🧱': 'brick', '🙋': 'flag', '🛌': 'bed', '📸': 'camera', '🛎': 'bell', '💓': 'activity',
    '🗒': 'note', '🏷': 'tag', '🪞': 'book', '🏃': 'walk', '🛏': 'bed', '🏡': 'house', '🕘': 'clock', '🕒': 'clock', '🎧': 'headphones',
    '🧰': 'wrench', '💼': 'briefcase', '💸': 'cash', '📨': 'send', '⛔': 'ban', '🛑': 'stop', '🚧': 'cone', '🖼': 'image', '🔊': 'volume',
    '🎛': 'sliders', '⋯': 'more', '▶': 'play', '🌿': 'sprout', '🎉': 'star', '🤒': 'activity', '🧠': 'bulb', 'ℹ': 'info', '➖': 'minus', '➡': 'arrowr', '🔘': 'circle', '↺': 'rotate', '🆘': 'buoy', '⏭': 'skip'
  };
  var KEYS = Object.keys(EMO).sort(function (a, b) { return b.length - a.length; })
    .map(function (k) { return k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); });
  var RE = new RegExp('^(\\s*)(' + KEYS.join('|') + ')\\uFE0F?(\\s?)', 'u');

  function svg(name, cls) {
    return '<svg class="' + (cls || 'ico') + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (P[name] || '') + '</svg>';
  }
  function maskUrl(name) {
    var s = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#000" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + P[name].replace(/currentColor/g, '#000') + '</svg>';
    return 'url("data:image/svg+xml,' + encodeURIComponent(s) + '")';
  }
  (function css() {
    var n = Object.keys(P), out = ':root{' + n.map(function (k) { return '--lci-' + k + ':' + maskUrl(k); }).join(';') + '}';
    out += 'html.lc lc-i{position:relative;display:inline-block;width:1.12em;height:1.12em;margin-right:.14em;vertical-align:-.19em;overflow:hidden;white-space:nowrap;text-indent:3em;line-height:1;flex:none;font-style:normal}' +
      'html.lc lc-i::before{content:"";position:absolute;inset:0;background:currentColor;-webkit-mask:var(--lci) center/contain no-repeat;mask:var(--lci) center/contain no-repeat}' +
      'html.lc lc-i.solo{margin-right:0}';
    out += n.map(function (k) { return 'lc-i[data-i="' + k + '"]{--lci:var(--lci-' + k + ')}'; }).join('');
    out += '#heroTiles .tile[data-k="fokus"]{--lci:var(--lci-timer)}#heroTiles .tile[data-k="todo"]{--lci:var(--lci-ccheck)}#heroTiles .tile[data-k="habit"]{--lci:var(--lci-repeat)}#heroTiles .tile[data-k="star"]{--lci:var(--lci-star)}';
    var st = document.createElement('style'); st.id = 'lcIcons'; st.textContent = out; document.head.appendChild(st);
  })();

  /* ------------------------------------------------------------------ emoji -> ikon */
  var SKIP = /^(SCRIPT|STYLE|TEXTAREA|INPUT|SELECT|OPTION|NOSCRIPT|TITLE|LC-I|svg|SVG|CANVAS|IFRAME)$/;
  function wrapText(tn) {
    var el = tn.parentNode;
    if (!el || el.nodeType !== 1 || SKIP.test(el.nodeName) || !tn.nodeValue) return;
    if (el.closest && el.closest('lc-i,svg,[contenteditable="true"],#ahlDrawer,[data-noicon]')) return;
    var m = RE.exec(tn.nodeValue); if (!m) return;
    var name = EMO[m[2]]; if (!name) return;
    // hanya emoji yang dibungkus; spasi sesudahnya tetap di luar supaya teks (innerText, pembaca layar) tetap utuh
    var lead = m[1], len = m[0].length - lead.length - m[3].length;
    if (lead) tn = tn.splitText(lead.length);
    var rest = len < tn.nodeValue.length ? tn.splitText(len) : null;
    var w = document.createElement('lc-i'); w.setAttribute('data-i', name);
    if (!rest || !rest.nodeValue.trim()) { var only = true; var sib = el.childNodes; for (var i = 0; i < sib.length; i++) { var s = sib[i]; if (s !== tn && s !== rest && !(s.nodeType === 3 && !s.nodeValue.trim())) { only = false; break; } } if (only) w.className = 'solo'; }
    el.insertBefore(w, tn); w.appendChild(tn);
  }
  function walk(root) {
    if (!root) return;
    if (root.nodeType === 3) { wrapText(root); return; }
    if (root.nodeType !== 1 || SKIP.test(root.nodeName)) return;
    var tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null), list = [], n;
    while ((n = tw.nextNode())) { if (n.nodeValue && /\S/.test(n.nodeValue)) list.push(n); }
    for (var i = 0; i < list.length; i++) wrapText(list[i]);
  }
  var queue = [];
  function flush() { var q = queue; queue = []; if (!isC()) return; for (var i = 0; i < q.length; i++) if (q[i].isConnected) walk(q[i]); }
  var mo = new MutationObserver(function (list) {
    if (!isC()) return;
    for (var i = 0; i < list.length; i++) {
      var m = list[i];
      if (m.type === 'characterData') queue.push(m.target);
      else for (var j = 0; j < m.addedNodes.length; j++) { var a = m.addedNodes[j]; if (a.nodeName !== 'LC-I') queue.push(a); }
    }
    if (queue.length) flush();
  });

  /* ------------------------------------------------------------------ header: tombol Semua fitur */
  function header() {
    var acts = document.querySelector('#appHead .hd-acts'); if (!acts || $('lcAllBtn')) return;
    var b = document.createElement('button'); b.type = 'button'; b.className = 'ib'; b.id = 'lcAllBtn';
    b.setAttribute('aria-label', 'Semua fitur'); b.title = 'Semua fitur'; b.innerHTML = svg('shapes');
    b.addEventListener('click', openAll);
    acts.insertBefore(b, acts.querySelector('.stuck-btn'));
  }

  /* ------------------------------------------------------------------ kartu lipat: ringkasan */
  function today() { try { return getTodayStr(); } catch (e) { var d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); } }
  var MONL = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
  var SUM = {
    todoSection: function (S, t) {
      var w = (S.todos || []).filter(function (x) { return x.date === t && !x.done && x.st !== 'batal'; }).length;
      var m = (S.mightDos || []).length;
      var j = (S.scheduled || []).filter(function (x) { return x.date >= t && !x.done && x.st !== 'batal'; }).length;
      return w + ' wajib · ' + m + ' might-do · ' + j + ' terjadwal';
    },
    quickCaptureSection: function (S, t) {
      var n = (S.quickCaptures || []).filter(function (q) { return String(q.date || '').slice(0, 7) === t.slice(0, 7); }).length;
      return n ? n + ' catatan bulan ini' : 'Belum ada catatan bulan ini';
    },
    areaSection: function (S) {
      var a = S.areas || [], h = 0, it = 0; a.forEach(function (x) { h += (x.habits || []).length; it += (x.items || []).length; });
      return a.length + ' area · ' + (S.projectsList || []).length + ' project · ' + it + ' item · ' + h + ' habit';
    },
    projectWorkspaceSection: function (S) {
      try { var pj = getActiveProject(); if (pj) return pj.name + ' · ' + calcProjectProgress(pj).pct + '%'; } catch (e) { }
      return (S.projectsList || []).length + ' project';
    },
    timeLogSection: function (S, t) {
      var L = (S.logs || []).filter(function (l) { return l.date === t && (typeof isFocusLog !== 'function' || isFocusLog(l)); });
      var m = L.reduce(function (s, l) { return s + (+l.durationMin || 0); }, 0);
      return L.length ? L.length + ' sesi · ' + m + ' menit fokus hari ini' : 'Belum ada sesi hari ini';
    },
    auditLaporSection: function () { return '7 hari terakhir'; },
    monthOverviewSection: function (S, t) { return MONL[+t.slice(5, 7) - 1] + ' ' + t.slice(0, 4) + ' · fokus, deadline, catatan'; }
  };
  function sums() {
    if (!isC() || typeof appState === 'undefined') return;
    var t = today();
    Object.keys(SUM).forEach(function (id) {
      var card = $(id); if (!card) return;
      var tt = card.querySelector(':scope > .card-header .card-title'); if (!tt) return;
      var s = tt.querySelector('.lc-sum');
      if (!s) { s = document.createElement('span'); s.className = 'lc-sum'; tt.appendChild(s); }
      var v = ''; try { v = SUM[id](appState, t); } catch (e) { }
      if (s.textContent !== v) s.textContent = v;
    });
  }
  var sumT = 0;
  function sumSoon() { clearTimeout(sumT); sumT = setTimeout(sums, 250); }

  /* ------------------------------------------------------------------ lipat otomatis yang jarang dipakai */
  var DAY = 864e5, SEEN = 'lc_seen_v1', AUTO = 'lc_auto_v1';
  var seen = {}; try { seen = JSON.parse(get(SEEN, '{}')) || {}; } catch (e) { }
  function mark(id) { if (!id) return; var n = Date.now(); if (!seen[id] || n - seen[id] > 36e5) { seen[id] = n; put(SEEN, JSON.stringify(seen)); } }
  function autoOn() { return get(AUTO, '1') === '1'; }
  function foldables() { return Array.prototype.slice.call(document.querySelectorAll('main .card.has-cc[id]')); }
  function autoFold() {
    if (!autoOn() || !window.AH18 || !AH18.toggleCard) return;
    var n = Date.now(), changed = false;
    foldables().forEach(function (card) {
      if (card.classList.contains('is-collapsed')) return;
      if (!seen[card.id]) { seen[card.id] = n; changed = true; return; }
      if (n - seen[card.id] > 7 * DAY) { AH18.toggleCard(card, false); }
    });
    if (changed) put(SEEN, JSON.stringify(seen));
  }
  document.addEventListener('click', function (e) {
    var card = e.target.closest && e.target.closest('main .card[id]'); if (card) mark(card.id);
  }, true);

  /* ------------------------------------------------------------------ Semua fitur */
  // [id, label, ikon, grup, aksi]; aksi: {tab}, {card}, {click, card}, {fn}
  var G = { fokus: ['Fokus', 'vio', 'target'], komit: ['Komitmen', 'sky', 'shield'], pulih: ['Pulih', 'red', 'buoy'], rutin: ['Rutin', 'grn', 'sprout'],
    project: ['Project', 'amb', 'compass'], capture: ['Capture', 'pnk', 'inbox'], jejak: ['Jejak', 'neu', 'clock'], sistem: ['Sistem', 'neu', 'sliders'] };
  function fn(name, arg) { return function () { var f = window[name]; if (typeof f === 'function') f(arg); else toast('Fitur ini belum tersedia di perangkat ini.'); }; }
  function lo(obj, m, arg) { return function () { var o = window[obj]; if (o && typeof o[m] === 'function') o[m](arg); else toast('Fitur ini belum tersedia.'); }; }
  var F = [
    ['kokpit', 'Kokpit fokus', 'target', 'fokus', { card: 'cockpitSection' }],
    ['crush', 'Crush tugas', 'zap', 'fokus', { fn: fn('openGrind') }],
    ['pecah', 'Pecah checklist', 'checks', 'fokus', { click: '#cockpitSection .tools-row .btn-sky', card: 'cockpitSection' }],
    ['hubung', 'Hubungkan', 'link', 'fokus', { click: '#loLink [data-link="open"]', card: 'cockpitSection' }],
    ['sirine', 'Sirine anti-lalai', 'bell', 'fokus', { click: '#cockpitSection .alarm-row .btn-sky', card: 'cockpitSection' }],
    ['opsi', 'Opsi sesi', 'sliders', 'fokus', { fn: function () { go('cockpitSection'); var d = $('sesiMore'); if (d) { d.open = true; d.scrollIntoView({ behavior: 'smooth', block: 'center' }); } } }],
    ['todo', 'To-Do & Might-Do', 'ccheck', 'fokus', { card: 'todoSection' }],
    ['jadwal', 'Jadwal mendatang', 'calclock', 'fokus', { fn: function () { go('todoSection'); var e = $('schedTitle') || $('scheduledListContainer'); if (e) e.scrollIntoView({ behavior: 'smooth', block: 'center' }); } }],
    ['hectic', 'Hectic', 'wind', 'fokus', { click: '#hxPill', card: 'heroSection' }],
    ['kontrak', 'Kontrak', 'file', 'komit', { click: '#lokCard [data-k="more"], #lokCard [data-k="setup"], #lokCard [data-k="hide"] ~ .btn', card: 'lokCard' }],
    ['kunci', 'Kunci komitmen', 'lock', 'komit', { fn: lo('LO_KUNCI', 'open') }],
    ['revival', 'Revival', 'activity', 'komit', { click: '#lokCard [data-k="rev"]', card: 'lokCard' }],
    ['sistem', 'Sesi Sistem', 'wrench', 'komit', { click: '#lokCard [data-k="sys"]', card: 'lokCard' }],
    ['posisi', 'Lapor posisi', 'pin', 'komit', { fn: function () { try { if (window.AH19 && AH19.posisi) return AH19.posisi(); } catch (e) { } clickIn('#lokCard [data-k="pos"]', 'lokCard'); } }],
    ['ringan', 'Sesi ringan', 'coffee', 'komit', { click: '#lokCard [data-k="ringan"]', card: 'lokCard' }],
    ['tanpahp', 'Tanpa HP', 'nophone', 'komit', { click: '#lokCard [data-k="np"]', card: 'lokCard' }],
    ['buntu', 'Buntu', 'brick', 'pulih', { click: '#sosRow [data-sos="buntu"]', card: 'heroSection' }],
    ['macet', 'Macet', 'cone', 'pulih', { click: '#sosRow [data-sos="macet"]', card: 'heroSection' }],
    ['wasted', 'Wasted', 'hourglass', 'pulih', { click: '#sosRow [data-sos="wasted"]', card: 'heroSection' }],
    ['dasar', 'Mode Dasar', 'buoy', 'pulih', { fn: lo('LO_DASAR', 'open') }],
    ['rest', 'Rest', 'bed', 'pulih', { click: '#sosRow [data-rest-open]', card: 'heroSection' }],
    ['bm', 'Bare Minimum', 'sprout', 'rutin', { tab: 'rutin' }],
    ['zona', 'Zona Rumah', 'house', 'rutin', { fn: function () { rutinBlk('siang', '.rt-zone'); } }],
    ['cek', 'Cek acak', 'radar', 'rutin', { fn: function () { rutinBlk('siang', '.rt-cekz, .rt-zone'); } }],
    ['izin', 'Izin naik', 'upstairs', 'rutin', { fn: function () { rutinBlk('siang', null); setTimeout(function () { var b = document.querySelector('#rutinSection .rt-zbtn, #rutinSection [data-act="permit"]'); if (b) b.click(); else toast('Izin naik tersedia saat Zona Rumah aktif.'); }, 120); } }],
    ['tutup', 'Tutup hari', 'moon', 'rutin', { fn: function () { try { if (window.AH19 && AH19.tutupHari) return AH19.tutupHari(); } catch (e) { } fn('openModal', 'thModal')(); } }],
    ['aturrutin', 'Atur rutinitas', 'gear', 'rutin', { fn: function () { tab('rutin'); setTimeout(function () { var b = document.querySelector('#rutinSection [data-act="set"]'); if (b) b.click(); }, 80); } }],
    ['area', 'Area & Journey', 'folder', 'project', { card: 'areaSection' }],
    ['fokusmg', 'Fokus minggu ini', 'star', 'project', { fn: function () { go('areaSection'); var e = $('areaFocus'); if (e) e.scrollIntoView({ behavior: 'smooth', block: 'start' }); } }],
    ['habit', 'Habit', 'repeat', 'project', { card: 'areaSection' }],
    ['workspace', 'Workspace project', 'compass', 'project', { card: 'projectWorkspaceSection' }],
    ['rekapmg', 'Rekap mingguan', 'chart', 'project', { fn: lo('AR', 'copy') }],
    ['statusp', 'Copy status project', 'copy', 'project', { fn: fn('copyProjectReport') }],
    ['cash', 'Cashflow', 'cash', 'capture', { fn: function () { qc('cashflow'); } }],
    ['penting', 'Hal penting', 'bookmark', 'capture', { fn: function () { qc('penting'); } }],
    ['issue', 'Issue', 'alert', 'capture', { fn: function () { qc('issue'); } }],
    ['idea', 'Idea', 'bulb', 'capture', { fn: function () { qc('idea'); } }],
    ['deadline', 'Deadline', 'calclock', 'capture', { fn: function () { qc('deadline'); } }],
    ['yapping', 'Yapping', 'chat', 'capture', { fn: function () { qc('yapping'); } }],
    ['rekapumum', 'Copy rekap umum', 'copy', 'capture', { fn: fn('copyGeneralRecap') }],
    ['timelog', 'Time log', 'chart', 'jejak', { card: 'timeLogSection' }],
    ['timeline', 'Timeline 24 jam', 'clock', 'jejak', { fn: function () { go('timeLogSection'); var e = $('hourlyCalendarWrapper'); if (e) e.scrollIntoView({ behavior: 'smooth', block: 'center' }); } }],
    ['auditl', 'Audit lapor', 'audit', 'jejak', { card: 'auditLaporSection' }],
    ['kalender', 'Kalender bulan', 'cal', 'jejak', { card: 'monthOverviewSection' }],
    ['sd', 'Starting Day', 'sunrise', 'jejak', { fn: lo('LO_REFLEKSI', 'openSD') }],
    ['vomit', 'Jurnal VOMIT', 'bookopen', 'jejak', { fn: lo('LO_REFLEKSI', 'openVM') }],
    ['rekapref', 'Rekap refleksi', 'archive', 'jejak', { fn: lo('LO_REFLEKSI', 'openRekap') }],
    ['bawaai', 'Bawa ke AI', 'send', 'jejak', { fn: lo('LO_JEMBATAN', 'open') }],
    ['terimaai', 'Terima dari AI', 'download', 'jejak', { fn: lo('LO_TERIMA', 'open') }],
    ['jurnalai', 'Jurnal dari AI', 'book', 'jejak', { fn: lo('LO_TERIMA', 'openJurnal') }],
    ['laporan', 'Copy laporan hari ini', 'copy', 'sistem', { fn: fn('copyDailyReport') }],
    ['backup', 'Backup', 'save', 'sistem', { fn: function () { if (typeof window.openBackupPanel === 'function') openBackupPanel(); else fn('exportJsonBackup')(); } }],
    ['import', 'Import JSON', 'upload', 'sistem', { fn: function () { var i = $('heroRestore'); if (i) i.click(); } }],
    ['ingat', 'Pengingat', 'bell', 'sistem', { fn: lo('LO_INGAT', 'open') }],
    ['sorotan', 'Sorotan & beranda', 'maxi', 'sistem', { fn: lo('LO_SOROT', 'pick') }],
    ['layarkunci', 'Layar kunci', 'phone', 'sistem', { fn: lo('LO_LITE', 'open') }],
    ['apps', 'Aplikasi HP', 'grid', 'sistem', { fn: function () { var b = document.querySelector('#appHead .hd-acts [aria-label="Aplikasi lain"]'); if (b) b.click(); else toast('Laci aplikasi hanya ada di versi APK.'); } }],
    ['auditnp', 'Audit nyata / palsu', 'audit', 'sistem', { fn: fn('openAuditModal') }],
    ['tesbunyi', 'Tes bunyi alarm', 'volume', 'sistem', { fn: fn('cycleOrTestAlarm') }],
    ['tampilan', 'Tampilan & tema', 'palette', 'sistem', { fn: fn('openLook') }],
    ['lama', 'Tampilan lama', 'rotate', 'sistem', { fn: function () { restoreOld(); } }],
    ['tentang', 'Privasi & versi', 'info', 'sistem', { fn: lo('LIFEOS', 'openAbout') }]
  ];
  var CARD_OF = { kokpit: 'cockpitSection', todo: 'todoSection', area: 'areaSection', habit: 'areaSection', workspace: 'projectWorkspaceSection', timelog: 'timeLogSection', auditl: 'auditLaporSection', kalender: 'monthOverviewSection', cash: 'quickCaptureSection' };

  function tab(t) { try { AH18.setTab(t, { force: true, restore: false, quiet: true }); window.scrollTo({ top: 0, behavior: 'instant' }); } catch (e) { } }
  function go(id) {
    var el = $(id); if (!el) return null;
    var tg = el.closest('[data-tg]'); if (tg) tab(tg.dataset.tg);
    if (window.LO_SOROT && LO_SOROT.reveal) LO_SOROT.reveal(id);
    if (el.classList.contains('is-collapsed') && window.AH18) AH18.toggleCard(el, true);
    mark(id);
    setTimeout(function () { try { el.scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (e) { } }, 60);
    return el;
  }
  function clickIn(sel, card) {
    var b = document.querySelector(sel);
    if (b) { var tg = b.closest('[data-tg]'); if (tg) tab(tg.dataset.tg); var oc = b.closest('.card'); if (oc && oc.id && window.LO_SOROT && LO_SOROT.reveal) LO_SOROT.reveal(oc.id); var cd = b.closest('.card.is-collapsed'); if (cd && window.AH18) AH18.toggleCard(cd, true); b.click(); return true; }
    if (card && $(card)) { go(card); toast('Buka dari kartu ini.'); return false; }
    toast('Fitur ini belum aktif. Atur dulu lewat kartunya.');
    return false;
  }
  function qc(cat) {
    go('quickCaptureSection');
    setTimeout(function () { var b = document.querySelector('#qcTabs [data-cat="' + cat + '"]'); if (b) b.click(); }, 80);
  }
  function rutinBlk(b, sel) {
    tab('rutin');
    try { if (window.LO_RUTIN && LO_RUTIN.pickBlk) LO_RUTIN.pickBlk(b); } catch (e) { }
    if (sel) setTimeout(function () { var e = document.querySelector('#rutinSection ' + sel.split(', ').join(', #rutinSection ')); if (e) e.scrollIntoView({ behavior: 'smooth', block: 'center' }); }, 90);
  }
  function restoreOld() {
    // Ganti tampilan = ngoprek sistem: ikut aturan Sesi Sistem kontrak (lembar kuncinya yang muncul).
    try { if (window.LO_KONTRAK && LO_KONTRAK.sysLocked && LO_KONTRAK.sysLocked()) { fn('openLook')(); return; } } catch (e) { }
    var prev = null; try { prev = JSON.parse(get('lo_compact_prev', 'null')); } catch (e) { }
    if (!prev || !prev.theme) { fn('openLook')(); toast('Pilih tema lama di Tampilan.'); return; }
    try { window.lookSet('theme', prev.theme); if (prev.font) window.lookSet('font', prev.font); } catch (e) { }
    toast('Tampilan lama dipakai lagi. Compact bisa dipilih lagi di Tampilan.');
  }
  function run(f) {
    var a = f[4];
    try { window.closeModal('lcAll'); } catch (e) { }
    setTimeout(function () {
      if (a.tab) tab(a.tab);
      else if (a.click) clickIn(a.click, a.card);
      else if (a.card) { if (!go(a.card)) toast('Kartu ini belum tampil.'); }
      else if (a.fn) a.fn();
    }, 30);
  }
  function tileHtml(f) {
    var g = G[f[3]], cid = CARD_OF[f[0]] || (f[4].card && !f[4].click ? f[4].card : ''), card = cid ? $(cid) : null;
    var folded = card && card.classList.contains('is-collapsed');
    return '<button type="button" class="lc-t lc-g-' + g[1] + '" data-f="' + f[0] + '"' + (cid ? ' data-card="' + cid + '"' : '') + '>' +
      '<span>' + svg(f[2], '') + (folded ? '<i class="lc-fold-b" title="terlipat">' + svg('down', '') + '</i>' : '') + '</span><em>' + esc(f[1]) + '</em></button>';
  }
  function allHtml() {
    var groups = Object.keys(G).map(function (k) {
      var g = G[k], list = F.filter(function (f) { return f[3] === k; });
      return '<div class="lc-grp" data-g="' + k + '">' + svg(g[2], '') + g[0] + '</div><div class="lc-grid" data-g="' + k + '">' + list.map(tileHtml).join('') + '</div>';
    }).join('');
    return '<div class="modal-box">' +
      '<div class="modal-sticky-top lc-all-top"><div style="flex:1;min-width:0"><h3>Semua fitur</h3><small>' + F.length + ' fitur · semuanya tetap ada</small></div>' +
      '<button type="button" class="btn btn-xs" data-x="1" aria-label="Tutup">✕</button></div>' +
      '<div class="lc-all-search">' + svg('search', '') + '<input type="search" id="lcAllQ" placeholder="Cari fitur, mis. revival, cashflow…" aria-label="Cari fitur" autocomplete="off"></div>' +
      '<div class="lc-all-row"><div style="flex:1;min-width:0"><b>Lipat otomatis yang jarang dipakai</b><span>Kartu yang 7 hari tidak dibuka jadi satu baris ringkas. Ringkasannya tetap kelihatan.</span></div>' +
      '<button type="button" class="lc-sw" role="switch" id="lcAuto" aria-checked="' + autoOn() + '" aria-label="Lipat otomatis"><i></i></button></div>' +
      '<div class="lc-all-tip">Ketuk ikon untuk membuka fiturnya. Tekan lama ikon kartu untuk melipat atau membukanya di tab. Ikon panah kecil = kartu sedang terlipat.</div>' +
      '<div id="lcAllList">' + groups + '</div><p class="lc-empty" id="lcAllNone" hidden>Tidak ada fitur yang cocok.</p></div>';
  }
  function norm(s) { try { return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); } catch (e) { return String(s || '').toLowerCase(); } }
  function filter(q) {
    q = norm(q).trim(); var any = false;
    document.querySelectorAll('#lcAll .lc-t').forEach(function (b) {
      var f = F.filter(function (x) { return x[0] === b.dataset.f; })[0];
      var ok = !q || norm(f[1] + ' ' + G[f[3]][0]).indexOf(q) >= 0; b.hidden = !ok; if (ok) any = true;
    });
    document.querySelectorAll('#lcAll .lc-grid').forEach(function (g) {
      var vis = g.querySelector('.lc-t:not([hidden])'); g.hidden = !vis;
      var h = g.previousElementSibling; if (h) h.hidden = !vis;
    });
    var none = $('lcAllNone'); if (none) none.hidden = any;
  }
  function openAll() {
    var m = $('lcAll');
    if (!m) {
      m = document.createElement('div'); m.className = 'modal-backdrop'; m.id = 'lcAll';
      m.setAttribute('role', 'dialog'); m.setAttribute('aria-label', 'Semua fitur');
      document.body.appendChild(m);
      m.addEventListener('click', onAll);
      m.addEventListener('input', function (e) { if (e.target.id === 'lcAllQ') filter(e.target.value); });
      bindLong(m);
    }
    m.innerHTML = allHtml();
    m.classList.add('open');
  }
  var longFired = false;
  function onAll(e) {
    var m = $('lcAll');
    if (e.target === m || e.target.closest('[data-x]')) { m.classList.remove('open'); return; }
    if (e.target.closest('#lcAuto')) {
      var on = !autoOn(); put(AUTO, on ? '1' : '0'); e.target.closest('#lcAuto').setAttribute('aria-checked', String(on));
      if (on) { var n = Date.now(); foldables().forEach(function (c) { seen[c.id] = seen[c.id] || n; }); put(SEEN, JSON.stringify(seen)); }
      toast(on ? 'Kartu yang 7 hari tidak dibuka akan dilipat otomatis.' : 'Lipat otomatis mati.');
      return;
    }
    var t = e.target.closest('.lc-t'); if (!t) return;
    if (longFired) { longFired = false; return; }
    var f = F.filter(function (x) { return x[0] === t.dataset.f; })[0]; if (f) run(f);
  }
  function bindLong(m) {
    var timer = 0, startX = 0, startY = 0;
    m.addEventListener('pointerdown', function (e) {
      var t = e.target.closest('.lc-t[data-card]'); if (!t) return;
      startX = e.clientX; startY = e.clientY; longFired = false;
      timer = setTimeout(function () {
        var card = $(t.dataset.card); if (!card || !window.AH18) return;
        longFired = true;
        var willFold = !card.classList.contains('is-collapsed');
        AH18.toggleCard(card, !willFold); mark(card.id);
        try { if (navigator.vibrate) navigator.vibrate(12); } catch (x) { }
        var sp = t.querySelector('span'), bd = sp && sp.querySelector('.lc-fold-b');
        if (willFold && sp && !bd) sp.insertAdjacentHTML('beforeend', '<i class="lc-fold-b" title="terlipat">' + svg('down', '') + '</i>');
        if (!willFold && bd) bd.remove();
        sumSoon();
        toast(willFold ? 'Kartu dilipat di tab-nya.' : 'Kartu dibuka di tab-nya.');
      }, 520);
    });
    var cancel = function (e) {
      if (e && e.type === 'pointermove' && Math.abs(e.clientX - startX) + Math.abs(e.clientY - startY) < 10) return;
      clearTimeout(timer);
      if (e && e.type === 'pointerup' && longFired) setTimeout(function () { longFired = false; }, 450);
    };
    m.addEventListener('pointerup', cancel); m.addEventListener('pointercancel', cancel); m.addEventListener('pointermove', cancel);
    m.addEventListener('contextmenu', function (e) { if (e.target.closest('.lc-t')) e.preventDefault(); });
  }

  /* ------------------------------------------------------------------ sinkron tema */
  var wasC = null;
  function sync() {
    var on = isC();
    H.classList.toggle('lc', on);
    if (on === wasC) return;
    wasC = on;
    if (on) { walk(document.body); sums(); }
    try { if (window.LO_RUTIN && LO_RUTIN.render) LO_RUTIN.render(); } catch (e) { }
    try { if (window.LO_KONTRAK && LO_KONTRAK.paint) LO_KONTRAK.paint(); } catch (e) { }
  }

  function wrapSave() {
    var o = window.saveState; if (typeof o !== 'function' || o.__lc) return;
    var w = function () { var r = o.apply(this, arguments); sumSoon(); return r; };
    w.__lc = true; window.saveState = w;
  }

  function boot() {
    header();
    wrapSave();
    new MutationObserver(sync).observe(H, { attributes: true, attributeFilter: ['data-theme'] });
    mo.observe(document.body, { childList: true, subtree: true, characterData: true });
    sync();
    setTimeout(function () { autoFold(); sums(); }, 600);
    setInterval(sums, 30000);
    if (get('lo_compact_toast', '') === '1') {
      del('lo_compact_toast');
      setTimeout(function () { toast('Tampilan baru: Compact. Tema lama tetap ada di Semua fitur › Tampilan lama.'); }, 1400);
    }
  }
  window.LO_COMPACT = { open: openAll, icon: svg, sums: sums, go: go, _t: { F: F, EMO: EMO, walk: walk, autoFold: autoFold, seen: function () { return seen; } } };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
