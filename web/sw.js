/* ANTI-HOLOGRAM v22 — service worker: buka offline + tombol di kartu status notifikasi */
const VERSION = 'ah-v22-1';
const CORE = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png', './maskable-512.png', './badge-96.png',
  './sc-posisi.png', './sc-fokus.png', './sc-hectic.png', './sc-tangkap.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION)
    .then(c => Promise.all(CORE.map(u => c.add(new Request(u, { cache: 'reload' })).catch(() => null))))
    .then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== VERSION && k !== VERSION + '-font').map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

const fromCache = () => caches.match('./index.html', { ignoreSearch: true }).then(m => m || caches.match('./', { ignoreSearch: true }));

self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET') return;
  const u = new URL(r.url);

  /* halaman: utamakan jaringan (versi terbaru), pakai simpanan kalau offline atau lambat */
  if (r.mode === 'navigate') {
    e.respondWith((async () => {
      const net = fetch(r).then(res => {
        if (res && res.ok) { const cp = res.clone(); caches.open(VERSION).then(c => c.put('./index.html', cp)); }
        return res;
      });
      const slow = new Promise(ok => setTimeout(() => ok(null), 4000));
      try {
        const res = await Promise.race([net, slow]);
        if (res) return res;
        const m = await fromCache();
        return m || await net;
      } catch (err) {
        const m = await fromCache();
        return m || Response.error();
      }
    })());
    return;
  }

  /* berkas sendiri (ikon, manifest): simpanan dulu */
  if (u.origin === self.location.origin) {
    e.respondWith(caches.match(r, { ignoreSearch: true }).then(m => m || fetch(r).then(res => {
      if (res && res.ok) { const cp = res.clone(); caches.open(VERSION).then(c => c.put(r, cp)); }
      return res;
    })));
    return;
  }

  /* Google Fonts: pakai simpanan, perbarui diam-diam */
  if (/(^|\.)fonts\.(googleapis|gstatic)\.com$/.test(u.hostname)) {
    e.respondWith(caches.open(VERSION + '-font').then(c => c.match(r).then(m => {
      const f = fetch(r).then(res => { if (res && (res.ok || res.type === 'opaque')) c.put(r, res.clone()); return res; }).catch(() => m);
      return m || f;
    })));
  }
});

/* tombol di kartu status: buka app (atau fokuskan yang sudah terbuka) lalu jalankan aksinya */
self.addEventListener('notificationclick', e => {
  const n = e.notification, d = n.data || {};
  const aksi = e.action || d.aksi || 'fokus';
  e.waitUntil((async () => {
    const scope = self.registration.scope;
    const list = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const c of list) {
      if (c.url.indexOf(scope) === 0) {
        try { await c.focus(); } catch (err) { }
        c.postMessage({ type: 'aksi', aksi });
        return;
      }
    }
    await self.clients.openWindow(scope + '?aksi=' + encodeURIComponent(aksi));
  })());
});
