// Service worker for "Friday Night Funkin': FIRE IN THE HOLE: Lobotomy Dash Funkin'" - caches the page and any files it loads so it keeps working offline after the first visit.
const CACHE = 'game-gn-499-friday-night-funkin-fire-in-the-hole-lobotomy-dash-funkin-v1';
const PREFIX = 'game-gn-499-friday-night-funkin-fire-in-the-hole-lobotomy-dash-funkin-';

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE).then((c) => c.addAll(['./'])).catch(() => {})
  );
  self.skipWaiting();
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith(PREFIX) && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || req.headers.has('range')) return;
  e.respondWith(
    caches.match(req).then((hit) => {
      if (hit) return hit;
      return fetch(req)
        .then((res) => {
          if (res && (res.ok || res.type === 'opaque')) {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put(req, copy)).catch(() => {});
          }
          return res;
        })
        .catch(() => caches.match('./'));
    })
  );
});
