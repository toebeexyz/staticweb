const CACHE = 'toebee-tools-v20';
const FILES = [
  '/',
  '/index.html',
  '/download.html',
  '/styles.css',
  '/script.js',
  '/qr.js',
  '/download-qr.js',
  '/manifest.webmanifest',
  '/assets/tesco-modern-custom-700-normal.woff2',
  '/assets/app-192.png',
  '/assets/app-512.png',
  '/assets/GateKeeperCartKeyUnlock78.wav',
  '/assets/GateKeeperCartKeyLock78.wav',
];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin) return;

  if (request.mode === 'navigate') {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE);
      const key = new URL(url);
      key.search = '';
      try {
        const response = await fetch(request);
        if (response.ok) await cache.put(key.href, response.clone());
        return response;
      } catch {
        return await cache.match(key.href) || await cache.match('/index.html');
      }
    })());
    return;
  }

  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const cached = await cache.match(request);
    if (cached) return cached;
    try {
      const response = await fetch(request);
      if (response.ok) await cache.put(request, response.clone());
      return response;
    } catch {
      return Response.error();
    }
  })());
});
