const CACHE_NAME = 'game-spongebob_squarepants__tasty_pastry_party-v1';
const ASSETS = [
  '../spongebob_squarepants__tasty_pastry_party.html',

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
    caches.match(e.request).then(r => r || fetch(e.request).catch(() => caches.match('../spongebob_squarepants__tasty_pastry_party.html')))
  );
});
