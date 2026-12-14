/* LIFE OS 1.2 — Compact: pasang kelas .lc sebelum halaman tampil (tanpa kedip),
   dan pindahkan pengguna lama ke tampilan Compact satu kali (tema lama tetap bisa dipilih lagi). */
(function () {
  try {
    var ls = window.localStorage, H = document.documentElement;
    var raw = ls.getItem('ah_look_v1');
    if (!ls.getItem('lo_compact_v1')) {
      ls.setItem('lo_compact_v1', '1');
      if (raw) {
        var L = {}; try { L = JSON.parse(raw) || {}; } catch (e) { }
        if (!/^lo-compact/.test(L.theme || '')) {
          ls.setItem('lo_compact_prev', JSON.stringify({ theme: L.theme || '', font: L.font || '' }));
          L.theme = /gelap|malam|samudra/.test(L.theme || '') ? 'lo-compact-malam' : 'lo-compact';
          L.font = 'compact';
          ls.setItem('ah_look_v1', JSON.stringify(L));
          ls.setItem('lo_compact_toast', '1');
          raw = ls.getItem('ah_look_v1');
        }
      }
    }
    var th = '';
    try { th = (JSON.parse(raw || '{}') || {}).theme || ''; } catch (e) { }
    if (!th || /^lo-compact/.test(th)) H.classList.add('lc');
  } catch (e) { }
})();
