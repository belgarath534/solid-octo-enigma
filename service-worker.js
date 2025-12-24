const cacheName = 'puzzle-dynamic-cache-v1';

// Install service worker and cache core files
self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(cacheName).then(cache =>
      cache.addAll([
        '/',
        '/index.html',
        '/renderer.js',
        '/manifest.json'
      ])
    )
  );
  self.skipWaiting();
});

// Fetch & cache everything on demand
self.addEventListener('fetch', event => {
  event.respondWith(
    caches.match(event.request).then(cached => {
      return (
        cached ||
        fetch(event.request).then(response => {
          return caches.open(cacheName).then(cache => {
            cache.put(event.request, response.clone());
            return response;
          });
        })
      );
    })
  );
});