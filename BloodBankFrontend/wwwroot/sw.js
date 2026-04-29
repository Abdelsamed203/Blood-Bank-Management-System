// Simple Service Worker for BBMS

const cacheName = 'bbms-cache-v1';

self.addEventListener('install', function (event) {
    console.log('Service Worker installed');
    event.waitUntil(
        caches.open(cacheName).then(function (cache) {
            return cache.addAll([
                '/dashboard.html',
                '/offline.html'
            ]);
        })
    );
});

self.addEventListener('fetch', function (event) {
    event.respondWith(
        caches.match(event.request).then(function (response) {
            if (response) {
                return response;
            }
            return fetch(event.request);
        }).catch(function () {
            return caches.match('/offline.html');
        })
    );
});

self.addEventListener('activate', function (event) {
    console.log('Service Worker activated');
    event.waitUntil(
        caches.keys().then(function (keys) {
            return Promise.all(keys.map(function (key) {
                if (key !== cacheName) {
                    return caches.delete(key);
                }
            }));
        })
    );
});