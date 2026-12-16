// Aplikacja otwiera się od razu z pamięci, a nowsza wersja pobiera się w tle
// i pojawia przy następnym uruchomieniu. Przy zmianie plików podnieś numer w CACHE.
const CACHE = 'ogrod-2';
const FILES = ['./', 'index.html', 'styl.css', 'katalog.js', 'app.js', 'manifest.webmanifest', 'ikony/ikona-192.png', 'ikony/ikona-512.png'];
const IMAGES = ['hortensja-bukietowa', 'hortensja-ogrodowa', 'hortensja-krzewiasta', 'roza-rabatowa', 'roza-pnaca', 'lilak', 'forsycja', 'tawula', 'budleja', 'rozanecznik', 'bukszpan', 'wrzos', 'magnolia', 'klon-palmowy', 'tuja', 'cis', 'powojnik-pozny', 'powojnik-wczesny', 'lawenda', 'jezowka', 'rudbekia', 'szalwia', 'kocimietka', 'bodziszek', 'piwonia', 'funkia', 'zurawka', 'floks', 'liliowiec', 'rozchodnik', 'aster', 'ciemiernik', 'rozplenica', 'trzcinnik', 'tulipan', 'narcyz', 'krokus', 'czosnek', 'dalia', 'trawnik'].map(i => `ryciny/${i}.jpg`);
const HOME = new URL('./', location).pathname;
self.addEventListener('install', e => e.waitUntil((async () => {
  const c = await caches.open(CACHE);
  await c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })));
  await Promise.allSettled(IMAGES.map(f => c.add(f))); // brak jednej ryciny nie może zablokować aplikacji
  await self.skipWaiting();
})()));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('ogrod-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || !u.pathname.startsWith(HOME)) return;
  const page = e.request.mode === 'navigate';
  if (page && u.pathname !== HOME && u.pathname !== HOME + 'index.html') return;
  const key = page ? new Request('./') : e.request;
  e.respondWith((async () => {
    const c = await caches.open(CACHE), hit = await c.match(key);
    if (hit && u.pathname.includes('/ryciny/')) return hit;
    const net = fetch(key, { cache: 'no-cache' }).then(r => { if (r.ok) return c.put(key, r.clone()).then(() => r); return r; });
    if (hit) { e.waitUntil(net.catch(() => {})); return hit; }
    return net;
  })());
});
