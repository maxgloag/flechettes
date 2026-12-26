// Offline shell for the darts counter. Page: network first, cache when offline. Other files: cache first.
const CACHE = 'flechettes-66f07ab232';
const FILES = ["/", "/manifest.webmanifest", "/scenes/kit.js?v=66f07ab232", "/scenes/cible.js?v=66f07ab232", "/scenes/regie.js?v=66f07ab232", "/scenes/melange.js?v=66f07ab232", "/fonts/saira-500.woff2", "/fonts/saira-700.woff2", "/fonts/saira-800.woff2", "/icons/icon-192.png", "/icons/icon-512.png", "/icons/apple-touch-icon.png"];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).then(r => { const copy = r.clone(); caches.open(CACHE).then(c => c.put('/', copy)); return r; })
      .catch(() => caches.match('/')));
    return;
  }
  e.respondWith(caches.match(req).then(hit => hit || fetch(req)));
});
