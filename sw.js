
const CACHE = 'bot-v4';
const BASE = self.registration.scope;
const ASSETS = ['manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'apple-touch-icon.png'].map(p => new URL(p, BASE).href);
const DATA = new URL('data.bin', BASE).href;
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS)).catch(() => {}));
  self.skipWaiting();
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
function save(key, res) {
  if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(key, copy)); }
  return res;
}
self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin) return;
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).then(res => save(req, res)).catch(async () => {
      const c = await caches.open(CACHE);
      return (await c.match(req)) || (await c.match(req, {ignoreSearch: true})) || (await c.match(BASE)) ||
        new Response('<meta name=viewport content="width=device-width"><p style="font:16px sans-serif;padding:24px">' +
          'オフラインです。ネットにつながっているか確認してください。</p>',
          {headers: {'Content-Type': 'text/html; charset=utf-8'}});
    }));
    return;
  }
  if (url.origin + url.pathname === DATA) {
    e.respondWith(fetch(req).then(res => save(DATA, res)).catch(async () =>
      (await caches.match(DATA)) || Response.error()));
    return;
  }
  if (ASSETS.includes(url.href)) {
    e.respondWith(caches.match(req).then(r => r || fetch(req)));
  }
});
