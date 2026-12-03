/* ANTI-HOLOGRAM — mode launcher (hanya di APK).
   Disisipkan otomatis di akhir <body> oleh scripts/prepare-web.mjs.
   - Tombol ▦ di header membuka laci aplikasi: cari, favorit, terakhir dibuka, info aplikasi.
   - Ada laporan menunggu: aplikasi dari laci terkunci sampai lapor (satu ketukan),
     kecuali aplikasi penting 🛡️ (Telepon, Pesan, WhatsApp, Kamera, Maps, Jam, Pengaturan).
   - Tombol Home: menutup laci; ditekan saat aplikasi tampil -> kembali ke Fokus paling atas.
   - Tombol Back: menutup kartu, laci, atau jendela aplikasi lebih dulu. */
(function () {
  'use strict';
  var A = window.AH_APK;
  if (!A || !A.isNative()) return;
  var W = A.plugin('AhWidget');
  if (!W) return;

  var FAV_KEY = 'ah_launcher_fav_v1', FREE_KEY = 'ah_launcher_free_v1', RECENT_KEY = 'ah_launcher_recent_v1';
  var QB = [['jalan', '✅', 'Jalan'], ['sebagian', '🟡', 'Sebagian'], ['kepotong', '✂️', 'Kepotong']];
  var ESSENTIAL_PKG = /dialer|incallui|contacts|\.mms\b|messaging|^com\.whatsapp|camera|apps\.maps|^com\.android\.settings$|deskclock|emergency/i;
  var ESSENTIAL_LABEL = /^(telepon|phone|kontak|contacts|pesan|messages|sms|whatsapp|kamera|camera|maps|setelan|pengaturan|settings|jam|clock)\b/i;

  function readJson(k, d) { try { var v = JSON.parse(localStorage.getItem(k) || 'null'); return v == null ? d : v; } catch (e) { return d; } }
  function writeJson(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function norm(s) { try { return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); } catch (e) { return String(s || '').toLowerCase(); } }
  function keyOf(a) { return a.pkg + '/' + a.cls; }
  function sel(k) { return '[data-key="' + String(k).replace(/["\\]/g, '\\$&') + '"]'; }

  var apps = [], byKey = {}, icons = {}, listedAt = 0, isDefault = true, loading = null;
  var favs = readJson(FAV_KEY, []); if (!Array.isArray(favs)) favs = [];
  var recent = readJson(RECENT_KEY, []); if (!Array.isArray(recent)) recent = [];
  var free = readJson(FREE_KEY, { add: [], del: [] });
  if (!free || !Array.isArray(free.add) || !Array.isArray(free.del)) free = { add: [], del: [] };

  function pending() { var s = A.state(); return s && s.pendingReport ? s.pendingReport : null; }
  function since() { try { return window.AH19 && typeof AH19.pendHM === 'function' ? String(AH19.pendHM() || '') : ''; } catch (e) { return ''; } }
  function isFree(a) {
    if (free.add.indexOf(a.pkg) >= 0) return true;
    if (free.del.indexOf(a.pkg) >= 0) return false;
    return ESSENTIAL_PKG.test(a.pkg) || ESSENTIAL_LABEL.test(String(a.label || '').trim());
  }
  function reportLocked(a) { return !!pending() && !isFree(a); }
  // Kunci tambahan dari edisi (mis. Kontrak Komitmen LIFE OS: medsos & game sampai jam tertentu).
  function klock(a) { try { return window.LO_KONTRAK && typeof LO_KONTRAK.appLock === 'function' ? LO_KONTRAK.appLock(a) : null; } catch (e) { return null; } }
  function locked(a) { return reportLocked(a) || !!klock(a); }
  function lockSig() { var k = ''; try { k = window.LO_KONTRAK && LO_KONTRAK.lockOn ? String(!!LO_KONTRAK.lockOn()) : ''; } catch (e) { } return !!pending() + '|' + k; }
  function goTab(t) { try { if (window.AH18 && typeof AH18.setTab === 'function') AH18.setTab(t, { force: true, restore: false, quiet: true }); } catch (e) { } }
  function closeAppModal() {
    var m = document.querySelector('.modal-backdrop.open');
    if (m && m.id && typeof window.closeModal === 'function') { try { window.closeModal(m.id); return true; } catch (e) { } }
    return false;
  }

  /* ------------------------------------------------------------------ tampilan */
  var css = [
    'html.ahl-noscroll,html.ahl-noscroll body{overflow:hidden!important}',
    '.ahl-drawer{position:fixed;inset:0;z-index:2000;display:none;flex-direction:column;background:var(--bg-base,#F6E8DB);color:var(--text-main,#3A2C27);font:inherit}',
    '.ahl-drawer.ahl-open{display:flex;animation:ahlIn .16s ease-out}',
    '@keyframes ahlIn{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:none}}',
    '.ahl-top{display:flex;gap:8px;align-items:center;padding:calc(10px + env(safe-area-inset-top,0px)) 12px 10px;background:var(--bg-card,#FFFAF3);border-bottom:1px solid var(--border,#E8D5C4)}',
    '.ahl-btn{flex:none;width:42px;height:42px;border-radius:12px;border:1px solid var(--border,#E8D5C4);background:var(--bg-input,#FDF5EA);color:inherit;font:inherit;font-size:18px;line-height:1}',
    '.ahl-search{flex:1;min-width:0;height:42px;padding:0 12px;border-radius:12px;border:1px solid var(--border,#E8D5C4);background:var(--bg-input,#FDF5EA);color:inherit;font:inherit;font-size:15px;outline:none}',
    '.ahl-search:focus{border-color:rgba(var(--rgb-green,79,138,98),.6)}',
    '.ahl-banner{display:none;align-items:center;gap:10px;margin:10px 12px 0;padding:10px 12px;border-radius:14px;font-size:13px;line-height:1.35}',
    '.ahl-banner.ahl-show{display:flex}',
    '.ahl-banner span{flex:1}',
    '.ahl-banner button{flex:none;padding:8px 12px;border-radius:10px;border:0;font:inherit;font-weight:700;font-size:13px}',
    '.ahl-setup{background:#E3EFE0;border:1px solid #BFD8BC;color:#2F6B45}',
    '.ahl-setup button{background:#4F8A62;color:#fff}',
    '.ahl-lockbar{background:#FAEBCA;border:1px solid #EFD08F;color:#7E540F}',
    '.ahl-lockbar button{background:#7E540F;color:#fff}',
    '.ahl-scroll{flex:1;overflow-y:auto;-webkit-overflow-scrolling:touch;padding:2px 8px calc(20px + env(safe-area-inset-bottom,0px))}',
    '.ahl-h{font-size:12px;font-weight:700;color:var(--text-muted,#7A6558);margin:14px 6px 4px;letter-spacing:.02em}',
    '.ahl-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:2px}',
    '@media (min-width:480px){.ahl-grid{grid-template-columns:repeat(5,minmax(0,1fr))}}',
    '.ahl-app{position:relative;display:flex;flex-direction:column;align-items:center;gap:6px;padding:10px 2px 8px;border:0;background:none;color:inherit;font:inherit;border-radius:14px;-webkit-touch-callout:none;-webkit-user-select:none;user-select:none;-webkit-tap-highlight-color:transparent}',
    '.ahl-app:active{background:rgba(0,0,0,.05)}',
    '.ahl-ic{position:relative;width:50px;height:50px;display:flex;align-items:center;justify-content:center}',
    '.ahl-ic img{width:50px;height:50px;pointer-events:none}',
    '.ahl-ph{width:46px;height:46px;border-radius:14px;display:flex;align-items:center;justify-content:center;background:var(--bg-card,#FFFAF3);border:1px solid var(--border,#E8D5C4);font-weight:700;font-size:18px}',
    '.ahl-badge{position:absolute;right:-4px;bottom:-3px;font-style:normal;font-size:13px;line-height:1;background:var(--bg-card,#FFFAF3);border-radius:8px;padding:2px}',
    '.ahl-locked .ahl-ic img,.ahl-locked .ahl-ph{filter:grayscale(.85);opacity:.5}',
    '.ahl-locked .ahl-lb{opacity:.6}',
    '.ahl-lb{font-size:11.5px;line-height:1.25;max-width:100%;text-align:center;overflow:hidden;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;word-break:break-word}',
    '.ahl-empty{grid-column:1/-1;padding:28px 10px;text-align:center;color:var(--text-muted,#7A6558);font-size:13px}',
    '.ahl-foot{display:flex;flex-wrap:wrap;gap:8px;justify-content:center;margin:22px 6px 6px}',
    '.ahl-foot button{padding:10px 12px;border-radius:12px;border:1px solid var(--border,#E8D5C4);background:var(--bg-card,#FFFAF3);color:inherit;font:inherit;font-size:12.5px}',
    '.ahl-tip{text-align:center;font-size:11.5px;color:var(--text-muted,#7A6558);margin:8px 10px 0}',
    '.ahl-sheet{position:fixed;inset:0;z-index:2100;display:none;align-items:flex-end;background:rgba(40,28,20,.4)}',
    '.ahl-sheet.ahl-open{display:flex}',
    '.ahl-panel{width:100%;max-height:85vh;overflow-y:auto;background:var(--bg-card,#FFFAF3);color:var(--text-main,#3A2C27);border-radius:22px 22px 0 0;padding:18px 16px calc(16px + env(safe-area-inset-bottom,0px));box-shadow:0 -8px 30px rgba(0,0,0,.14);animation:ahlUp .18s ease-out;font:inherit}',
    '@keyframes ahlUp{from{transform:translateY(30px);opacity:.4}to{transform:none;opacity:1}}',
    '.ahl-sh-t{font-weight:700;font-size:16px;margin-bottom:4px}',
    '.ahl-sh-s{color:var(--text-muted,#7A6558);font-size:13px;margin-bottom:12px;word-break:break-word}',
    '.ahl-sh-q{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}',
    '.ahl-q{display:flex;flex-direction:column;align-items:center;gap:4px;padding:14px 4px;border-radius:14px;border:1px solid;font:inherit;font-weight:700;font-size:13px}',
    '.ahl-q span{font-size:22px;line-height:1}',
    '.ahl-q-jalan{background:#E3EFE0;border-color:#BFD8BC;color:#2F6B45}',
    '.ahl-q-sebagian{background:#FAEBCA;border-color:#EFD08F;color:#7E540F}',
    '.ahl-q-kepotong{background:#FBDFDD;border-color:#F2B8B5;color:#9C3A4A}',
    '.ahl-sh-n{text-align:center;font-size:12px;color:var(--text-muted,#7A6558);margin:10px 0 2px}',
    '.ahl-row{display:block;width:100%;text-align:left;padding:13px 12px;border-radius:12px;border:1px solid var(--border,#E8D5C4);background:transparent;color:inherit;font:inherit;font-size:14px;margin-top:8px}',
    '.ahl-center{text-align:center}',
    '.ahl-muted{color:var(--text-muted,#7A6558)}',
    '#ahlAppsFab{position:fixed;right:14px;bottom:calc(16px + env(safe-area-inset-bottom,0px));z-index:900;width:52px;height:52px;border-radius:16px;border:1px solid var(--border,#E8D5C4);background:var(--bg-card,#FFFAF3);box-shadow:0 6px 18px rgba(0,0,0,.12);font-size:22px}'
  ].join('\n');
  var styleEl = document.createElement('style');
  styleEl.id = 'ahlCss';
  styleEl.textContent = css;
  document.head.appendChild(styleEl);

  var holder = document.createElement('div');
  holder.innerHTML =
    '<div class="ahl-drawer" id="ahlDrawer" role="dialog" aria-label="Aplikasi">' +
      '<div class="ahl-top">' +
        '<button type="button" class="ahl-btn" data-act="close" aria-label="Tutup">✕</button>' +
        '<input type="search" class="ahl-search" id="ahlSearch" placeholder="Cari aplikasi…" autocomplete="off" enterkeyhint="go">' +
        '<button type="button" class="ahl-btn" data-act="settings" aria-label="Atur layar utama">⚙︎</button>' +
      '</div>' +
      '<div class="ahl-banner ahl-setup" id="ahlSetup"><span>🏠 Jadikan ANTI-HOLOGRAM layar utama HP</span><button type="button" data-act="settings">Atur</button></div>' +
      '<div class="ahl-banner ahl-lockbar" id="ahlLockBar"><span id="ahlLockTxt"></span><button type="button" data-act="report">Lapor</button></div>' +
      '<div class="ahl-scroll" id="ahlScroll">' +
        '<div id="ahlFavSec"><div class="ahl-h">⭐ Favorit</div><div class="ahl-grid" id="ahlFav"></div></div>' +
        '<div id="ahlRecSec"><div class="ahl-h">🕘 Terakhir dibuka</div><div class="ahl-grid" id="ahlRec"></div></div>' +
        '<div class="ahl-h">Semua aplikasi <span id="ahlCount"></span></div>' +
        '<div class="ahl-grid" id="ahlAll"><div class="ahl-empty">Memuat daftar aplikasi…</div></div>' +
        '<div class="ahl-foot">' +
          '<button type="button" data-act="other">🏠 Buka launcher bawaan</button>' +
          '<button type="button" data-act="settings">⚙︎ Atur layar utama</button>' +
        '</div>' +
        '<div class="ahl-tip">Tekan lama ikon untuk favorit ⭐, aplikasi penting 🛡️, atau info aplikasi.</div>' +
      '</div>' +
    '</div>' +
    '<div class="ahl-sheet" id="ahlSheet"><div class="ahl-panel" id="ahlPanel"></div></div>';
  document.body.appendChild(holder);

  var $ = function (id) { return document.getElementById(id); };
  var drawer = $('ahlDrawer'), sheet = $('ahlSheet'), panel = $('ahlPanel'), search = $('ahlSearch');
  var favSec = $('ahlFavSec'), favGrid = $('ahlFav'), recSec = $('ahlRecSec'), recGrid = $('ahlRec');
  var allGrid = $('ahlAll'), countEl = $('ahlCount'), setupBar = $('ahlSetup'), lockBar = $('ahlLockBar'), lockTxt = $('ahlLockTxt');

  function tile(a) {
    var k = keyOf(a), ic = icons[k], lock = locked(a);
    var face = ic ? '<img src="' + ic + '" alt="">'
      : '<span class="ahl-ph">' + esc((String(a.label || '?').trim().charAt(0) || '?').toUpperCase()) + '</span>';
    var badge = lock ? '<i class="ahl-badge">' + (reportLocked(a) ? '🔒' : '⏳') + '</i>' : (pending() && isFree(a) ? '<i class="ahl-badge">🛡️</i>' : '');
    return '<button type="button" class="ahl-app' + (lock ? ' ahl-locked' : '') + '" data-key="' + esc(k) + '">' +
      '<span class="ahl-ic">' + face + badge + '</span><span class="ahl-lb">' + esc(a.label) + '</span></button>';
  }

  var lastLock = null;
  function render() {
    var pr = pending();
    lastLock = lockSig();
    setupBar.classList.toggle('ahl-show', !isDefault);
    lockBar.classList.toggle('ahl-show', !!pr);
    if (pr) {
      var s = since();
      lockTxt.textContent = '⏰ Laporan menunggu' + (s ? ' sejak ' + s : '') + '. Lapor dulu untuk membuka aplikasi 🔒.';
    }
    if (!apps.length) {
      favSec.style.display = 'none';
      recSec.style.display = 'none';
      countEl.textContent = '';
      allGrid.innerHTML = '<div class="ahl-empty">' + (listedAt ? 'Daftar aplikasi belum bisa dimuat.' : 'Memuat daftar aplikasi…') + '</div>';
      return;
    }
    var q = norm(search.value.trim());
    var list = q ? apps.filter(function (a) { return norm(a.label).indexOf(q) >= 0 || a.pkg.toLowerCase().indexOf(q) >= 0; }) : apps;
    var favList = q ? [] : favs.map(function (k) { return byKey[k]; }).filter(Boolean);
    var recList = q ? [] : recent.map(function (k) { return byKey[k]; })
      .filter(function (a) { return a && favs.indexOf(keyOf(a)) < 0; }).slice(0, 8);
    favSec.style.display = favList.length ? '' : 'none';
    favGrid.innerHTML = favList.map(tile).join('');
    recSec.style.display = recList.length ? '' : 'none';
    recGrid.innerHTML = recList.map(tile).join('');
    countEl.textContent = '(' + list.length + ')';
    allGrid.innerHTML = list.length ? list.map(tile).join('')
      : '<div class="ahl-empty">Tidak ada aplikasi bernama “' + esc(search.value.trim()) + '”.</div>';
  }

  function paintIcon(k) {
    var nodes = drawer.querySelectorAll(sel(k) + ' .ahl-ic');
    for (var i = 0; i < nodes.length; i++) {
      var first = nodes[i].firstElementChild;
      if (first && first.tagName === 'IMG') continue;
      var img = document.createElement('img');
      img.alt = '';
      img.src = icons[k];
      if (first) nodes[i].replaceChild(img, first); else nodes[i].appendChild(img);
    }
  }

  function loadIcons() {
    var need = apps.map(keyOf).filter(function (k) { return !icons[k]; });
    var first = favs.concat(recent);
    need.sort(function (a, b) { return (first.indexOf(b) >= 0) - (first.indexOf(a) >= 0); });
    var i = 0;
    function next() {
      if (i >= need.length) return Promise.resolve();
      var batch = need.slice(i, i + 24);
      i += 24;
      return W.getIcons({ keys: batch, size: 96 }).then(function (r) {
        r = r || {};
        batch.forEach(function (k) { if (r[k]) { icons[k] = r[k]; paintIcon(k); } });
      }).catch(function () { }).then(next);
    }
    return next();
  }

  function refresh(force) {
    W.launcherInfo().then(function (r) {
      var d = !!(r && r.isDefault);
      if (d !== isDefault) { isDefault = d; render(); }
    }).catch(function () { });
    if (loading || (!force && apps.length && Date.now() - listedAt < 60000)) return;
    loading = W.listApps().then(function (r) {
      var seen = {};
      apps = ((r && r.apps) || []).filter(function (a) {
        if (!a || a.self || !a.pkg) return false;
        var k = keyOf(a);
        if (seen[k]) return false;
        seen[k] = 1;
        return true;
      }).sort(function (x, y) { return String(x.label).localeCompare(String(y.label), 'id', { sensitivity: 'base' }); });
      byKey = {};
      apps.forEach(function (a) { byKey[keyOf(a)] = a; });
      listedAt = Date.now();
      render();
      return loadIcons();
    }).catch(function () { listedAt = Date.now(); render(); }).then(function () { loading = null; });
  }

  /* ------------------------------------------------------------------ buka / tutup */
  function drawerOpen() { return drawer.classList.contains('ahl-open'); }
  function sheetOpen() { return sheet.classList.contains('ahl-open'); }
  function openDrawer() {
    search.value = '';
    drawer.classList.add('ahl-open');
    document.documentElement.classList.add('ahl-noscroll');
    $('ahlScroll').scrollTop = 0;
    render();
    refresh(false);
  }
  function closeDrawer() {
    closeSheet();
    drawer.classList.remove('ahl-open');
    document.documentElement.classList.remove('ahl-noscroll');
    try { search.blur(); } catch (e) { }
  }
  function openSheet() { sheet.classList.add('ahl-open'); }
  function closeSheet() { sheet.classList.remove('ahl-open'); panel.innerHTML = ''; gateApp = null; }

  function remember(a) {
    var k = keyOf(a);
    recent = [k].concat(recent.filter(function (x) { return x !== k; })).slice(0, 12);
    writeJson(RECENT_KEY, recent);
  }
  function go(a) {
    W.openApp({ pkg: a.pkg, cls: a.cls }).then(function () {
      remember(a);
      setTimeout(closeDrawer, 450);
    }).catch(function () { A.toast('⚠️ ' + a.label + ' tidak bisa dibuka'); });
  }
  function launch(k) {
    var a = byKey[k];
    if (!a) return;
    if (reportLocked(a)) { openGate(a); return; }
    tryGo(a);
  }
  function tryGo(a) {
    var kl = klock(a);
    if (kl) { openKGate(a, kl); return; }
    go(a);
  }
  function openKGate(a, kl) {
    panel.innerHTML =
      '<div class="ahl-sh-t">' + esc(kl.title) + '</div>' +
      '<div class="ahl-sh-s">' + esc(kl.sub || '') + '</div>' +
      '<div class="ahl-sh-n">' + esc(kl.note || '') + '</div>' +
      '<button type="button" class="ahl-row ahl-center" data-act="sheet-close">👍 Batal, lanjut aksi</button>' +
      '<button type="button" class="ahl-row ahl-center ahl-muted" data-act="k-override">Buka darurat (dicatat pelanggaran)</button>';
    openSheet();
    gateApp = a;
  }

  /* ------------------------------------------------------------------ gerbang lapor (wajib) */
  var gateApp = null;
  function canQuick() { return !!(window.AH19 && typeof AH19.quick === 'function'); }
  function openGate(a) {
    var pr = pending();
    if (!pr) { if (a) tryGo(a); return; }
    var s = since();
    panel.innerHTML =
      '<div class="ahl-sh-t">⏰ ' + (a ? 'Lapor dulu, baru buka ' + esc(a.label) : 'Laporan menunggu') + '</div>' +
      '<div class="ahl-sh-s">' + (s ? 'Sejak ' + esc(s) + ' • ' : '') + esc(pr.target || 'Sesi fokus') + '</div>' +
      (canQuick()
        ? '<div class="ahl-sh-q">' + QB.map(function (q) {
            return '<button type="button" class="ahl-q ahl-q-' + q[0] + '" data-q="' + q[0] + '"><span>' + q[1] + '</span>' + q[2] + '</button>';
          }).join('') + '</div>' +
          '<div class="ahl-sh-n">Satu ketukan sudah cukup' + (a ? ', lalu ' + esc(a.label) + ' langsung terbuka.' : '.') + '</div>'
        : '') +
      '<button type="button" class="ahl-row ahl-center" data-act="full">📝 Lapor lengkap di Kokpit</button>' +
      '<button type="button" class="ahl-row ahl-center ahl-muted" data-act="sheet-close">Batal</button>';
    openSheet();
    gateApp = a || null;
  }
  function quickReport(kind) {
    var app = gateApp;
    try { AH19.quick(kind, { noAudit: true, next: '' }); } catch (e) { }
    if (pending()) { A.toast('⚠️ Laporan belum tersimpan. Coba Lapor lengkap di Kokpit.'); return; }
    closeSheet();
    render();
    if (app) setTimeout(function () { tryGo(app); }, 350);
  }
  function fullReport() {
    closeDrawer();
    goTab('fokus');
    setTimeout(function () {
      var el = document.getElementById('phase3View');
      if (el && el.scrollIntoView) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 300);
  }

  /* ------------------------------------------------------------------ menu tekan lama */
  function openMenu(k) {
    var a = byKey[k];
    if (!a) return;
    var fav = favs.indexOf(k) >= 0, fr = isFree(a);
    panel.innerHTML =
      '<div class="ahl-sh-t">' + esc(a.label) + '</div>' +
      '<div class="ahl-sh-s">' + esc(a.pkg) + '</div>' +
      '<button type="button" class="ahl-row" data-fav="' + esc(k) + '">' + (fav ? '☆ Hapus dari favorit' : '⭐ Jadikan favorit') + '</button>' +
      '<button type="button" class="ahl-row" data-free="' + esc(k) + '">' +
        (fr ? '🔒 Kunci saat laporan menunggu' : '🛡️ Aplikasi penting (selalu boleh dibuka)') + '</button>' +
      '<button type="button" class="ahl-row" data-info="' + esc(a.pkg) + '">ℹ️ Info aplikasi (hapus, izin, baterai)</button>' +
      '<button type="button" class="ahl-row ahl-center ahl-muted" data-act="sheet-close">Batal</button>';
    gateApp = null;
    openSheet();
  }
  function toggleFav(k) {
    var i = favs.indexOf(k);
    if (i >= 0) favs.splice(i, 1); else favs.push(k);
    writeJson(FAV_KEY, favs);
    closeSheet();
    render();
  }
  function toggleFree(k) {
    var a = byKey[k];
    if (!a) return;
    var p = a.pkg, nowFree = isFree(a);
    free.add = free.add.filter(function (x) { return x !== p; });
    free.del = free.del.filter(function (x) { return x !== p; });
    var autoFree = ESSENTIAL_PKG.test(p) || ESSENTIAL_LABEL.test(String(a.label || '').trim());
    if (nowFree && autoFree) free.del.push(p);
    if (!nowFree && !autoFree) free.add.push(p);
    writeJson(FREE_KEY, free);
    closeSheet();
    render();
    A.toast(nowFree ? '🔒 ' + a.label + ' dikunci saat laporan menunggu' : '🛡️ ' + a.label + ' selalu boleh dibuka');
  }

  /* ------------------------------------------------------------------ sentuhan */
  var lpTimer = null, lpStart = null, suppressClick = false;
  drawer.addEventListener('pointerdown', function (e) {
    var t = e.target.closest('[data-key]');
    suppressClick = false;
    if (!t) return;
    lpStart = [e.clientX, e.clientY];
    var k = t.getAttribute('data-key');
    clearTimeout(lpTimer);
    lpTimer = setTimeout(function () {
      suppressClick = true;
      lpStart = null;
      try { if (navigator.vibrate) navigator.vibrate(12); } catch (x) { }
      openMenu(k);
    }, 520);
  });
  drawer.addEventListener('pointermove', function (e) {
    if (lpStart && (Math.abs(e.clientX - lpStart[0]) > 10 || Math.abs(e.clientY - lpStart[1]) > 10)) {
      clearTimeout(lpTimer);
      lpStart = null;
    }
  });
  ['pointerup', 'pointercancel'].forEach(function (ev) {
    drawer.addEventListener(ev, function () { clearTimeout(lpTimer); lpStart = null; });
  });
  drawer.addEventListener('contextmenu', function (e) { if (e.target.closest('[data-key]')) e.preventDefault(); });

  drawer.addEventListener('click', function (e) {
    var t = e.target.closest('[data-key]');
    if (t) {
      if (suppressClick) { suppressClick = false; return; }
      launch(t.getAttribute('data-key'));
      return;
    }
    var b = e.target.closest('[data-act]');
    if (!b) return;
    var act = b.getAttribute('data-act');
    if (act === 'close') closeDrawer();
    else if (act === 'settings') W.openHomeSettings().catch(function () { });
    else if (act === 'other') W.openOtherLauncher().catch(function () { A.toast('⚠️ Launcher bawaan tidak ditemukan'); });
    else if (act === 'report') openGate(null);
  });
  search.addEventListener('input', render);
  search.addEventListener('keydown', function (e) {
    if (e.key !== 'Enter') return;
    var first = allGrid.querySelector('[data-key]');
    if (first) launch(first.getAttribute('data-key'));
  });

  sheet.addEventListener('click', function (e) {
    if (e.target === sheet) { closeSheet(); return; }
    var q = e.target.closest('[data-q]');
    if (q) { quickReport(q.getAttribute('data-q')); return; }
    var f = e.target.closest('[data-fav]');
    if (f) { toggleFav(f.getAttribute('data-fav')); return; }
    var fr = e.target.closest('[data-free]');
    if (fr) { toggleFree(fr.getAttribute('data-free')); return; }
    var inf = e.target.closest('[data-info]');
    if (inf) { W.openAppInfo({ pkg: inf.getAttribute('data-info') }).catch(function () { }); closeSheet(); return; }
    var b = e.target.closest('[data-act]');
    if (!b) return;
    var act = b.getAttribute('data-act');
    if (act === 'sheet-close') closeSheet();
    else if (act === 'full') fullReport();
    else if (act === 'k-override') {
      var app = gateApp;
      closeSheet();
      if (app) { try { if (window.LO_KONTRAK) LO_KONTRAK.appOverride(app); } catch (x) { } go(app); }
    }
  });

  /* ------------------------------------------------------------------ tombol ▦ di header */
  var GRID_ICON = '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true">' +
    '<rect x="4" y="4" width="6.5" height="6.5" rx="1.6"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.6"/>' +
    '<rect x="4" y="13.5" width="6.5" height="6.5" rx="1.6"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.6"/></svg>';
  function addButton() {
    if ($('ahlAppsBtn') || $('ahlAppsFab')) return;
    var acts = document.querySelector('#appHead .hd-acts');
    var b = document.createElement('button');
    b.type = 'button';
    b.setAttribute('aria-label', 'Aplikasi lain');
    b.title = 'Aplikasi';
    b.addEventListener('click', openDrawer);
    if (acts) {
      b.id = 'ahlAppsBtn';
      b.className = 'ib';
      b.innerHTML = GRID_ICON;
      acts.insertBefore(b, acts.firstChild);
    } else {
      b.id = 'ahlAppsFab';
      b.textContent = '▦';
      document.body.appendChild(b);
    }
  }
  addButton();

  /* ------------------------------------------------------------------ Back, Home, pembaruan */
  var prevBack = window.AH_back;
  window.AH_back = function () {
    if (sheetOpen()) { closeSheet(); return true; }
    if (drawerOpen()) { closeDrawer(); return true; }
    // Lembar kamera/perekam/backup (di atas jendela aplikasi) ditutup lebih dulu.
    if (typeof prevBack === 'function' && prevBack()) return true;
    return closeAppModal();
  };

  try {
    W.addListener('home', function (ev) {
      try { if (window.LO_KONTRAK && LO_KONTRAK.onHome) LO_KONTRAK.onHome(); } catch (e) { }
      var hadOverlay = sheetOpen() || drawerOpen();
      closeDrawer();
      if (hadOverlay) return;
      if (ev && ev.reset) {
        closeAppModal();
        goTab('fokus');
        try { window.scrollTo({ top: 0, behavior: 'smooth' }); } catch (e) { window.scrollTo(0, 0); }
      } else if (pending()) {
        goTab('fokus');
      }
    });
  } catch (e) { }

  // Status kunci berubah (sesi selesai / sudah lapor) saat laci terbuka -> gambar ulang.
  setInterval(function () {
    if (drawerOpen() && lockSig() !== lastLock) render();
  }, 1500);

  // Muat daftar aplikasi lebih awal supaya laci langsung terisi.
  setTimeout(function () { refresh(true); }, 2500);

  window.AH_launcher = { open: openDrawer, close: closeDrawer, gate: openGate };
})();
