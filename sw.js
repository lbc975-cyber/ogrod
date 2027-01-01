// Aplikacja otwiera się od razu z pamięci, a nowsza wersja pobiera się w tle
// i pojawia przy następnym uruchomieniu. Przy zmianie plików podnieś numer w CACHE i w index.html (id="wer").
const CACHE = 'ogrod-28';
const FILES = ['./', 'index.html', 'styl.css', 'katalog.js', 'app.js', 'rosliny3d.js', 'rabata3d.js', 'qr.js', 'ruch.js', 'mapa.js', 'warzywa.js', 'mapa3d.js', 'three.min.js', 'playfair-display-latin.woff2', 'playfair-display-latin-ext.woff2', 'manifest.webmanifest', 'ikony/terakota-192.png', 'ikony/terakota-512.png', 'ikony/zdrowie.webp'];
const IMAGES = ['hortensja-bukietowa', 'hortensja-ogrodowa', 'hortensja-krzewiasta', 'roza-rabatowa', 'roza-pnaca', 'lilak', 'forsycja', 'tawula', 'budleja', 'rozanecznik', 'bukszpan', 'wrzos', 'magnolia', 'klon-palmowy', 'tuja', 'cis', 'powojnik-pozny', 'powojnik-wczesny', 'lawenda', 'jezowka', 'rudbekia', 'szalwia', 'kocimietka', 'bodziszek', 'piwonia', 'funkia', 'zurawka', 'floks', 'liliowiec', 'rozchodnik', 'aster', 'ciemiernik', 'rozplenica', 'trzcinnik', 'tulipan', 'narcyz', 'krokus', 'czosnek', 'dalia', 'trawnik', 'pigwowiec', 'jasminowiec', 'krzewuszka', 'kalina', 'pieciornik', 'berberys', 'deren', 'oczar', 'ketmia', 'wisnia-ozdobna', 'jablon-ozdobna', 'jalowiec', 'swierk', 'kosodrzewina', 'glicynia', 'hortensja-pnaca', 'wiciokrzew', 'milin', 'winobluszcz', 'irys', 'ostrozka', 'lubin', 'naparstnica', 'tawulka', 'krwawnik', 'zawilec', 'przywrotnik', 'pierwiosnek', 'dzwonek', 'bergenia', 'barwinek', 'floks-plozacy', 'konwalia', 'kostrzewa', 'turzyca', 'lilia', 'hiacynt', 'szafirek', 'przebisnieg', 'mieczyk'].map(i => `ryciny/${i}.jpg`).concat(['miskant', 'brunera', 'hakonechloa', 'zawciag', 'osteospermum', 'orlik', 'ostnica', 'perukowiec', 'katalpa', 'wierzba-hakuro', 'jalowiec-skalny', 'sosna', 'jodla', 'tuja-zlota', 'ostrokrzew', 'winorosl', 'sloneczniczek', 'ambrowiec', 'pieris', 'skimmia', 'trzmielina', 'trzmielina-pien', 'perowskia', 'sadziec', 'trzeslica', 'proso', 'imperata', 'drzaczka', 'krzewuszka', 'roza-rabatowa', 'aster', 'turzyca', 'tulipan', 'powojnik-pozny', 'jablon-ozdobna', 'tuja'].map(i => `modele/${i}.jpg`), ['bazylia', 'bob', 'burak', 'cebula', 'cukinia', 'czosnek', 'dynia', 'fasola', 'groch', 'kapusta', 'koper', 'marchew', 'ogorek', 'papryka', 'pietruszka', 'pomidor', 'por', 'rzodkiewka', 'salata', 'szczypiorek', 'szpinak', 'truskawka', 'ziemniak'].map(i => `warzywa/${i}.jpg`));
const HOME = new URL('./', location).pathname;
self.addEventListener('install', e => e.waitUntil((async () => {
  const c = await caches.open(CACHE);
  await c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })));
  await Promise.allSettled(IMAGES.map(f => c.add(f))); // brak jednej ryciny nie może zablokować aplikacji
  await self.skipWaiting();
})()));
self.addEventListener('activate', e => e.waitUntil((async () => {
  const old = (await caches.keys()).filter(k => k.startsWith('ogrod-') && k !== CACHE);
  await Promise.all(old.map(k => caches.delete(k)));
  await self.clients.claim();
  // Wersje 1 i 2 nie umiały odświeżyć się same, więc robi to za nie service worker.
  if (old.some(k => k === 'ogrod-1' || k === 'ogrod-2')) for (const c of await self.clients.matchAll({ type: 'window' })) c.navigate(c.url).catch(() => {});
})()));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || !u.pathname.startsWith(HOME)) return;
  const page = e.request.mode === 'navigate';
  if (page && u.pathname !== HOME && u.pathname !== HOME + 'index.html') return;
  const key = page ? new Request('./') : e.request;
  e.respondWith((async () => {
    const c = await caches.open(CACHE), hit = await c.match(key);
    if (hit && /\/(ryciny|modele|warzywa)\//.test(u.pathname)) return hit;
    const net = fetch(key, { cache: 'no-cache' }).then(r => { if (r.ok) return c.put(key, r.clone()).then(() => r); return r; });
    if (hit) { e.waitUntil(net.catch(() => {})); return hit; }
    return net;
  })());
});
