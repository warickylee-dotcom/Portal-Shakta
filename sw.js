// Hanya berkas tampilan yang disimpan. Permintaan ke Apps Script tidak pernah lewat cache.
const VERSI = 'shakta-3.2.0';
const ASET = ['./', './index.html', './css/style.css', './js/config.js', './js/inti.js', './js/blok.js', './js/publik.js', './js/studio.js', './js/admin.js', './js/ai-setup.js', './manifest.json', './assets/logo-shakta.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(VERSI).then(c => c.addAll(ASET))); self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== VERSI && x !== 'shakta-foto').map(x => caches.delete(x))))); self.clients.claim(); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  // jaringan dulu agar pembaruan langsung terlihat; cache untuk saat offline
  e.respondWith(fetch(e.request).then(r => { if (r.ok) { const s = r.clone(); caches.open(VERSI).then(c => c.put(e.request, s)); } return r; })
    .catch(() => caches.match(e.request, { ignoreSearch: true })));
});
