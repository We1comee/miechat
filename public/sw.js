const CACHE_NAME = 'michat-pwa-v2';
const urlsToCache = [
  '/',
  '/contacts',
  '/chat',
  '/manifest.json',
  '/socket.io/socket.io.js'
];

self.addEventListener('install', (event) => {
  console.log('Service Worker: Instalasi');
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => {
        console.log('Service Worker: Meng-cache file');
        return cache.addAll(urlsToCache);
      })
  );
});

self.addEventListener('activate', (event) => {
  console.log('Service Worker: Diaktifkan');
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((cache) => {
          if (cache !== CACHE_NAME) {
            console.log('Service Worker: Menghapus cache lama');
            return caches.delete(cache);
          }
        })
      );
    })
  );
});

self.addEventListener('fetch', (event) => {
  // Skip non-GET requests dan Chrome DevTools requests
  if (event.request.method !== 'GET' || 
      event.request.url.includes('.well-known/appspecific/com.chrome.devtools')) {
    return;
  }

  event.respondWith(
    caches.match(event.request)
      .then((response) => {
        // Return cached version atau fetch dari network
        if (response) {
          return response;
        }
        
        return fetch(event.request).then((response) => {
          // Cache hanya response yang valid
          if (!response || response.status !== 200 || response.type !== 'basic') {
            return response;
          }
          
          const responseToCache = response.clone();
          caches.open(CACHE_NAME)
            .then((cache) => {
              cache.put(event.request, responseToCache);
            });
            
          return response;
        });
      })
  );
});