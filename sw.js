/* Service worker for the Research methods site.
   Keeps the shell and every page you have opened available offline.
   Bump CACHE when the site changes so phones pick the new files up. */
const CACHE = 'rm-v1';
const SHELL = [
  'index.html',
  'site.webmanifest',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'assets/css/restyle-base.css',
  'assets/css/elevate.css',
  'assets/js/restylejs.js'
];

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE);
    await Promise.all(SHELL.map(u => c.add(new Request(u, { cache: 'reload' })).catch(() => {})));
    self.skipWaiting();
  })());
});

self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener('message', e => { if (e.data === 'skip-waiting') self.skipWaiting(); });

async function fresh(req) {
  const res = await fetch(req);
  if (res && res.ok && res.type === 'basic') {
    const c = await caches.open(CACHE);
    c.put(req, res.clone());
  }
  return res;
}

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  if (req.mode === 'navigate') {
    // A page: try the network, fall back to the copy we have.
    e.respondWith((async () => {
      try { return await fresh(req); }
      catch (err) {
        const hit = await caches.match(req, { ignoreSearch: true });
        return hit || await caches.match('index.html') ||
          new Response('<!doctype html><meta charset=utf-8><title>Offline</title><body style="font:16px/1.5 system-ui;padding:2rem">This page has not been opened on this phone yet, so there is no copy to read offline.</body>',
            { headers: { 'Content-Type': 'text/html' } });
      }
    })());
    return;
  }

  // Everything else: serve the copy at once, refresh it in the background.
  e.respondWith((async () => {
    const hit = await caches.match(req);
    const net = fresh(req).catch(() => null);
    return hit || (await net) || Response.error();
  })());
});
