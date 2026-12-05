const C = 'ccs-app-0.60.0-mxad9fcb';
const PAGE = '/app';
const SHELL = [PAGE, '/app/sql-wasm.wasm', '/app/manifest.webmanifest', '/app/icon-192.png', '/app/apple-touch-icon.png'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(C).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('ccs-app-') && k !== C).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;   // cloud calls go straight to the network
  if (e.request.mode === 'navigate') {
    e.respondWith(fetch(e.request).then((r) => { if (r.ok && !r.redirected) { const cp = r.clone(); caches.open(C).then((c) => c.put(PAGE, cp)); } return r; }).catch(() => caches.match(PAGE)));
    return;
  }
  e.respondWith(caches.match(e.request).then((hit) => hit || fetch(e.request).then((r) => { const cp = r.clone(); caches.open(C).then((c) => c.put(e.request, cp)); return r; })));
});
