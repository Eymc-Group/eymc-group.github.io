const CACHE_NAME = 'game-sonic_the_hedgehog_3__angel_island_remastered-v1';
const ASSETS = [
  '../sonic_the_hedgehog_3__angel_island_remastered.html',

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
    caches.match(e.request).then(r => r || fetch(e.request).catch(() => caches.match('../sonic_the_hedgehog_3__angel_island_remastered.html')))
  );
});
