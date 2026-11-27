/**
 * Göktaşı - Service Worker
 * PWA / APK için offline cache ve performans desteği.
 * Oyunun tüm dosyaları önbelleğe alınır, internet kesilse bile oyun çalışır.
 */

const CACHE_NAME = 'goktasi-v2.0.0';

// Önbelleğe alınacak tüm oyun dosyaları
const ASSETS_TO_CACHE = [
  './',
  './index.html',
  './manifest.json',
  './css/style.css',
  './js/config.js',
  './js/storage.js',
  './js/camera.js',
  './js/audio.js',
  './js/particle.js',
  './js/fairy.js',
  './js/monster.js',
  './js/bullet.js',
  './js/asteroid.js',
  './js/player.js',
  './js/shop.js',
  './js/touch.js',
  './js/game.js',
  './js/main.js',
  './icon.svg',
  './icon.png',
  './icon-72.png',
  './icon-96.png',
  './icon-128.png',
  './icon-144.png',
  './icon-152.png',
  './icon-192.png',
  './icon-256.png',
  './icon-384.png',
  './icon-512.png',
  './screenshot-landscape.png'
];

// Yükleme: tüm dosyaları önbelleğe al
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      console.log('[SW] Göktaşı dosyaları önbelleğe alınıyor...');
      return cache.addAll(ASSETS_TO_CACHE);
    }).then(() => {
      console.log('[SW] Tüm Göktaşı dosyaları önbelleğe alındı.');
      return self.skipWaiting();
    }).catch((err) => {
      console.warn('[SW] Önbellek uyarısı:', err);
    })
  );
});

// Aktivasyon: eski önbellekleri temizle
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames
          .filter((name) => name !== CACHE_NAME)
          .map((name) => {
            console.log('[SW] Eski önbellek siliniyor:', name);
            return caches.delete(name);
          })
      );
    }).then(() => {
      return self.clients.claim();
    })
  );
});

// Fetch: önce önbellekten sun, yoksa ağdan al
self.addEventListener('fetch', (event) => {
  if (!event.request.url.startsWith('http')) return;

  event.respondWith(
    caches.match(event.request).then((cachedResponse) => {
      if (cachedResponse) {
        return cachedResponse;
      }

      return fetch(event.request).then((networkResponse) => {
        if (
          networkResponse &&
          networkResponse.status === 200 &&
          event.request.method === 'GET' &&
          !event.request.url.includes('fonts.googleapis') &&
          !event.request.url.includes('fonts.gstatic')
        ) {
          const responseClone = networkResponse.clone();
          caches.open(CACHE_NAME).then((cache) => {
            cache.put(event.request, responseClone);
          });
        }
        return networkResponse;
      }).catch(() => {
        return new Response('', { status: 408, statusText: 'Offline' });
      });
    })
  );
});
