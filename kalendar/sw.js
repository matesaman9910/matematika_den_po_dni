importScripts('../exercises.js?v=1');

const prefix = 'kalendar-rovnic:' + self.registration.scope + ':';
const cacheName = prefix + 'web-v3';
const assets = ['./index.html', './calendar.js?v=21', '../exercises.js?v=1', './atlas-style.css',
  '../assets/atlas.jpg', '../assets/navigation.css', './manifest.webmanifest', './icon-192.png', './icon-512.png'];
const url = path => new URL(path,self.registration.scope).href;
const bankURL = url('./ulohy.json');

async function validBank(response) {
  try {
    if (!response.ok) return false;
    return exerciseData.validTasks(await response.clone().json());
  }
  catch { return false; }
}

async function refreshBank(request, cache) {
  const response = await fetch(request,{cache:'no-store'});
  if (!await validBank(response)) throw new Error('Invalid exercise data');
  try { await cache.put(bankURL,response.clone()); } catch {}
  return response;
}

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(cacheName);
    await cache.addAll(assets.map(asset => new Request(url(asset),{cache:'reload'})));
    try { await refreshBank(bankURL,cache); } catch {}
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const old = (await caches.keys()).filter(key => key.startsWith(prefix) && key !== cacheName);
    const cache = await caches.open(cacheName);
    if (!await cache.match(bankURL)) {
      for (const key of old.reverse()) {
        const saved = await (await caches.open(key)).match(bankURL);
        if (saved && await validBank(saved)) {
          await cache.put(bankURL,saved);
          break;
        }
      }
    }
    await Promise.all(old.map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const path = new URL(request.url);
  if (request.mode === 'navigate') {
    if (path.origin + path.pathname !== url('./') && path.origin + path.pathname !== url('./index.html')) return;
    event.respondWith((async () => {
      let response;
      try {
        response = await fetch(request);
        if (response.ok || response.status < 500) return response;
      } catch {}
      return (await (await caches.open(cacheName)).match(url('./index.html'))) || response || Response.error();
    })());
  } else if (path.href === bankURL) {
    event.respondWith((async () => {
      const cache = await caches.open(cacheName);
      try {
        return await refreshBank(request,cache);
      } catch {
        return (await cache.match(bankURL)) || Response.error();
      }
    })());
  } else if (assets.some(asset => url(asset) === request.url)) {
    event.respondWith((async () => {
      let response;
      try {
        response = await fetch(request,{cache:'no-cache'});
        if (response.ok) return response;
      } catch {}
      return (await (await caches.open(cacheName)).match(request)) || response || Response.error();
    })());
  }
});
