// Service worker for skin-picking-log-v2. Scope is this folder only.
// Launch: try the network for up to 2.5s, otherwise use the cached copy.
// Late network responses still refresh the cache for the next launch.
const PREFIX = 'picklog2-';
const CACHE = PREFIX + 'a';
const SHELL = ['./', 'manifest.webmanifest', 'icon-180.png', 'icon-512.png'];
const WAIT_MS = 2500;

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  // Only remove caches this app created. Other pages share this origin.
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith(PREFIX) && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || !req.url.startsWith(self.registration.scope)) return;
  const key = req.mode === 'navigate' ? './' : req;
  const network = fetch(req.url, { cache: 'no-cache' }).then(async res => {
    if (res.ok) await (await caches.open(CACHE)).put(key, res.clone());
    return res;
  });
  e.waitUntil(network.catch(() => {}));
  e.respondWith((async () => {
    const timeout = new Promise(r => setTimeout(r, WAIT_MS));
    const fresh = await Promise.race([network.catch(() => null), timeout]);
    if (fresh && fresh.ok) return fresh;
    return (await caches.match(key, { cacheName: CACHE })) || network;
  })());
});
