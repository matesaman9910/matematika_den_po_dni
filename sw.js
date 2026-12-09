const prefix = 'kalendar-rovnic:' + self.registration.scope + ':';
const cacheName = prefix + 'landing-v1';
const assets = ['./index.html', './kalendar/icon-192.png', './assets/fox.png'];
const landing = new URL('./index.html', self.registration.scope).href;

self.addEventListener('install', event => {
  event.waitUntil(caches.open(cacheName).then(cache => cache.addAll(
    assets.map(asset => new Request(new URL(asset, self.registration.scope),{cache:'reload'})))));
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key.startsWith(prefix) && key !== cacheName).map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const {origin,pathname} = new URL(request.url);
  if (request.mode === 'navigate') {
    if (origin + pathname !== self.registration.scope && origin + pathname !== landing) return;
    event.respondWith(fetch(request).catch(async () =>
      (await (await caches.open(cacheName)).match(landing)) || Response.error()));
  } else if (assets.some(asset => new URL(asset, self.registration.scope).href === request.url)) {
    event.respondWith(fetch(request).catch(async () =>
      (await (await caches.open(cacheName)).match(request)) || Response.error()));
  }
});
