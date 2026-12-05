const CACHE_NAME = 'game-erc2_drift_hunters_2024-v1';
const ASSETS = [
  '../erc2_drift_hunters_2024.html',
  'https://escaperoadcity2.io/drift-hunters-2024',
];

self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(CACHE_NAME).then(c => c.addAll(ASSETS)).catch(() => {})
  );
  self.skipWaiting();
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', e => {
  e.respondWith(
    caches.match(e.request).then(r => r || fetch(e.request).catch(() => caches.match('../erc2_drift_hunters_2024.html')))
  );
});
