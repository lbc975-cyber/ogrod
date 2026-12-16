// Aplikacja otwiera się od razu z pamięci, a nowsza wersja pobiera się w tle
// i pojawia przy następnym uruchomieniu.
const CACHE = 'ogrod-1';
const FILES = ['./', 'index.html', 'styl.css', 'katalog.js', 'app.js', 'manifest.webmanifest', 'ikony/ikona-192.png', 'ikony/ikona-512.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('ogrod-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  const key = e.request.mode === 'navigate' ? new Request('./') : e.request;
  e.respondWith((async () => {
    const c = await caches.open(CACHE), hit = await c.match(key);
    const net = fetch(key, { cache: 'no-cache' }).then(r => { if (r.ok) return c.put(key, r.clone()).then(() => r); return r; });
    if (hit) { e.waitUntil(net.catch(() => {})); return hit; }
    return net;
  })());
});
