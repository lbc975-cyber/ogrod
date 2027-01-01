'use strict';
/* Dane: IndexedDB. Magazyn „items” (rośliny, wpisy, filmy, prace, ustawienia)
   i „photos” (zdjęcia jako Blob). Usunięte elementy zostają jako znaczniki
   {deleted:true}, żeby przenoszenie kopii między telefonem a komputerem ich nie przywracało. */

const $ = (s, el = document) => el.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const M = ['', 'styczeń', 'luty', 'marzec', 'kwiecień', 'maj', 'czerwiec', 'lipiec', 'sierpień', 'wrzesień', 'październik', 'listopad', 'grudzień'];
const ML = ['', 'styczniu', 'lutym', 'marcu', 'kwietniu', 'maju', 'czerwcu', 'lipcu', 'sierpniu', 'wrześniu', 'październiku', 'listopadzie', 'grudniu'];
const MS = ['', 'sty', 'lut', 'mar', 'kwi', 'maj', 'cze', 'lip', 'sie', 'wrz', 'paź', 'lis', 'gru'];
const GROUPS = { krzew: 'Krzew', roza: 'Róża', bylina: 'Bylina', trawa: 'Trawa ozdobna', cebulowe: 'Cebulowa lub bulwiasta', pnacze: 'Pnącze', drzewo: 'Drzewo', iglak: 'Iglak', trawnik: 'Trawnik' };
const ALL = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const fmt = d => { const [y, m, dd] = String(d || '').split('-'); return dd ? `${+dd}.${m}.${y}` : ''; };
const plural = (n, a, b, c) => n === 1 ? a : (n % 10 >= 2 && n % 10 <= 4 && !(n % 100 >= 12 && n % 100 <= 14)) ? b : c;
const BY_ID = new Map(CATALOG.map(c => [c.id, c])), species = id => BY_ID.get(id);

// ---------- baza ----------
let db; const items = new Map(); const urls = new Map();
const req = r => new Promise((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
async function openDb() {
  const o = indexedDB.open('moj-ogrod', 1);
  o.onupgradeneeded = () => { o.result.createObjectStore('items', { keyPath: 'id' }); o.result.createObjectStore('photos', { keyPath: 'id' }); };
  db = await req(o);
  for (const i of await req(db.transaction('items').objectStore('items').getAll())) items.set(i.id, i);
}
function write(store, fn) {
  return new Promise((ok, no) => { const t = db.transaction(store, 'readwrite'); fn(t.objectStore(store)); t.oncomplete = () => { ok(); window.Sync?.soon(); }; t.onerror = t.onabort = () => no(t.error); }); // Sync jest tylko w aplikacji na telefon i w programie na komputerze
}
// Pamięć zmienia się od razu, a baza chwilę później, żeby następne szybkie stuknięcie liczyło już od nowej wartości. Gdy zapis się nie uda, wraca to, co jest w bazie.
async function store(l) {
  l.forEach(i => items.set(i.id, i));
  try { await write('items', s => l.forEach(i => s.put(i))); }
  catch (e) { for (const i of l) { const was = await req(db.transaction('items').objectStore('items').get(i.id)).catch(() => null); if (items.get(i.id) === i) was ? items.set(i.id, was) : items.delete(i.id); } throw e; }
}
// Przykład zmieniony przez użytkownika przestaje być przykładem (chyba że sample: samo podlanie, cofnięcie, wczytanie przykładów).
async function save(item, sample) { item = { ...item, updated: Date.now() }; if (!sample) delete item.demo; await store([item]); return item; }
async function remove(id) {
  const it = items.get(id); if (!it || it.deleted) return; const photos = [];
  for (const k of photoIds(it)) { const p = await req(db.transaction('photos').objectStore('photos').get(k)); if (p) photos.push(p); }
  await save({ id, type: it.type, deleted: true });
  await dropPhotos(photoIds(it)); return { it, photos };
}
// Przywraca to, co oddało remove. Nowa data zmiany sprawia, że wpis wraca też na innych urządzeniach.
async function giveBack(gone) {
  const ph = gone.flatMap(g => g.photos); if (ph.length) await write('photos', s => ph.forEach(p => s.put(p)));
  for (const g of gone) await save(g.it, true);
}
const photoIds = it => [...(it.photos || []), ...(it.photo ? [it.photo] : [])];
async function dropPhotos(ids) {
  const used = new Set([...items.values()].filter(i => !i.deleted).flatMap(photoIds));
  const gone = ids.filter(i => !used.has(i));
  if (gone.length) await write('photos', s => gone.forEach(i => s.delete(i)));
}
const list = type => [...items.values()].filter(i => i.type === type && !i.deleted);
const byName = (a, b) => a.name.localeCompare(b.name, 'pl');
const plants = () => list('plant').sort(byName);
const journal = () => list('entry').sort((a, b) => a.date.localeCompare(b.date) || a.updated - b.updated);
const config = () => items.get('config') || { id: 'config', type: 'config', title: 'Mój ogród' };

// ---------- zdjęcia ----------
async function addPhoto(file) {
  let bmp;
  try { bmp = await createImageBitmap(file, { imageOrientation: 'from-image' }); }
  catch { throw new Error(`Nie udało się odczytać zdjęcia „${file.name}”. Wybierz plik JPG lub PNG.`); }
  const k = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
  const c = document.createElement('canvas'); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
  c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height); bmp.close();
  const blob = await new Promise(r => c.toBlob(r, 'image/jpeg', .82));
  const id = 'f' + uid(); await write('photos', s => s.put({ id, blob })); return id;
}
async function photoUrl(id) {
  if (!urls.has(id)) { const p = await req(db.transaction('photos').objectStore('photos').get(id)); if (!p) return ''; urls.set(id, URL.createObjectURL(p.blob)); }
  return urls.get(id);
}
async function hydrate(root) { if (nearby) root.querySelectorAll('img[data-model]').forEach(i => nearby.observe(i)); for (const im of root.querySelectorAll('img[data-photo]')) { const u = await photoUrl(im.dataset.photo); if (u) im.src = u; } }

// ---------- rysunki zastępcze ----------
function art(group, color) {
  const g = '#5f8d6c', d = '#3f6b50', c = esc(color);
  const stem = (x, y, b = 92) => `<path d="M${x} ${b}Q${x + 2} ${(y + b) / 2} ${x} ${y}" stroke="${d}" stroke-width="2.2" fill="none"/>`;
  const petals = (x, y, r, n = 7) => Array.from({ length: n }, (_, i) => `<ellipse cx="${x}" cy="${y - r * .62}" rx="${r * .34}" ry="${r * .6}" fill="${c}" transform="rotate(${i * 360 / n} ${x} ${y})"/>`).join('') + `<circle cx="${x}" cy="${y}" r="${r * .26}" fill="#e9c14a"/>`;
  const leaf = (x, y, a) => `<ellipse cx="${x}" cy="${y}" rx="13" ry="4.6" fill="${g}" transform="rotate(${a} ${x} ${y})"/>`;
  const dots = pts => pts.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`).join('');
  const A = {
    krzew: () => stem(50, 45) + `<ellipse cx="50" cy="60" rx="35" ry="26" fill="${g}"/>` + dots([[30, 48, 10], [50, 38, 12], [70, 48, 10], [40, 62, 8], [62, 64, 9]]),
    roza: () => stem(50, 36) + leaf(37, 66, 25) + leaf(64, 74, -25) + `<circle cx="50" cy="32" r="20" fill="${c}"/><path d="M50 32m-5 0a5 5 0 1110 2a10 10 0 11-19-5a14 14 0 0127-2" fill="none" stroke="#fff9" stroke-width="2.4"/>`,
    bylina: () => stem(50, 34) + stem(27, 52) + stem(74, 50) + leaf(40, 82, 28) + leaf(62, 82, -28) + petals(50, 30, 19) + petals(27, 50, 13) + petals(74, 47, 14),
    trawa: () => [[16, 34], [30, 18], [44, 10], [58, 12], [72, 20], [86, 36]].map(([x, y]) => `<path d="M50 94Q${(x + 50) / 2} 50 ${x} ${y}" stroke="${g}" stroke-width="2.6" fill="none"/><ellipse cx="${x}" cy="${y}" rx="4" ry="11" fill="${c}" transform="rotate(${(x - 50) * .8} ${x} ${y})"/>`).join(''),
    cebulowe: () => stem(50, 40) + `<path d="M50 92Q26 78 28 48Q44 62 50 92Q56 62 72 52Q74 80 50 92" fill="${g}"/><path d="M33 16Q42 24 50 10Q58 24 67 16Q72 46 50 47Q28 46 33 16" fill="${c}"/>`,
    kula: () => stem(50, 34) + stem(26, 54) + leaf(40, 86, 35) + leaf(62, 86, -35) + dots([[50, 30, 19], [26, 52, 12]]) + [[42, 24], [52, 18], [60, 30], [48, 36], [22, 48], [29, 55]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2" fill="#fff8"/>`).join(''),
    pnacze: () => `<path d="M30 8V94M70 8V94M30 28H70M30 52H70M30 76H70" stroke="#a98d6b" stroke-width="3"/><path d="M50 94Q22 74 50 56T50 12" stroke="${d}" stroke-width="3" fill="none"/>` + leaf(34, 72, 30) + leaf(64, 40, -20) + petals(50, 56, 14, 6) + petals(40, 28, 13, 6) + petals(64, 78, 12, 6),
    drzewo: () => `<path d="M50 94V50M50 68L34 50M50 62L66 46" stroke="#7d6250" stroke-width="5" stroke-linecap="round"/>` + dots([[34, 42, 17], [66, 40, 17], [50, 27, 20], [50, 46, 15]]),
    iglak: () => `<path d="M50 94V80" stroke="#7d6250" stroke-width="6"/><path d="M50 6Q74 46 72 82Q50 90 28 82Q26 46 50 6" fill="${c}"/>`,
    trawnik: () => Array.from({ length: 13 }, (_, i) => `<path d="M${8 + i * 7} 80q${i % 2 ? 4 : -4}-16 ${i % 3 ? 2 : -3}-${24 + i % 4 * 5}" stroke="${c}" stroke-width="3.6" fill="none" stroke-linecap="round"/>`).join(''),
  };
  return `<svg viewBox="0 0 100 100" aria-hidden="true">${(A[group] || A.bylina)()}</svg>`;
}
const engraving = id => typeof RYCINY === 'object' && Object.hasOwn(RYCINY, id) ? RYCINY[id] : null;
// Gatunki bez ryciny mają obrazek z modelu 3D (folder modele). Inny kolor niż w katalogu maluje się na urządzeniu.
const TWIN = { krzew: 'krzewuszka', roza: 'roza-rabatowa', bylina: 'aster', trawa: 'turzyca', cebulowe: 'tulipan', pnacze: 'powojnik-pozny', drzewo: 'jablon-ozdobna', iglak: 'tuja' }, painted = new Map(), queue = []; let painting = false;
function model(p, alt = '') {
  const id = species(p.species) ? p.species : TWIN[p.group]; if (!id) return ''; const c = /^#[0-9a-f]{6}$/i.test(p.color || '') ? p.color.toLowerCase() : '', own = !c || c === species(id).color.toLowerCase(), k = `${id}|${c}`;
  return `<img class="mod" src="${!own && painted.get(k) || `modele/${id}.jpg`}" ${own || painted.has(k) ? '' : `data-model="${k}"`} alt="${alt}" loading="lazy">`;
}
// Kartka z rośliną: ten sam format co rycina.
function card3d(id, color) {
  const s = ROSLINY3D.sprite(id, 1, color, false, 24, 0); if (!s) return null; const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = 360; c.height = 480; const b = x.createRadialGradient(180, 200, 40, 180, 240, 340); b.addColorStop(0, '#fdf8ea'); b.addColorStop(1, '#eadcbd'); x.fillStyle = b; x.fillRect(0, 0, 360, 480);
  const W = s.c.width, H = s.c.height, d = s.c.getContext('2d').getImageData(0, 0, W, H).data; let l = W, t = H, e = 0, f = 0; for (let j = 0; j < H; j += 2) for (let i = 0; i < W; i += 2) if (d[(j * W + i) * 4 + 3] > 60) { l = Math.min(l, i); e = Math.max(e, i); t = Math.min(t, j); f = Math.max(f, j); }
  const sw = Math.max(8, e - l + 2), sh = Math.max(8, f - t + 2), k = Math.min(300 / sw, 408 / sh), w = sw * k, h = sh * k, y = 448 - (448 - h) * .28; x.save(); x.translate(180, y - 10); x.scale(1, .16); const g = x.createRadialGradient(0, 0, 0, 0, 0, w * .5); g.addColorStop(0, '#4a321e70'); g.addColorStop(1, '#4a321e00'); x.fillStyle = g; x.fillRect(-w, -w, w * 2, w * 2); x.restore(); x.imageSmoothingQuality = 'high'; x.drawImage(s.c, l, t, sw, sh, 180 - w / 2, y - h, w, h); ROSLINY3D.release(s.key); return c;
}
const nearby = 'IntersectionObserver' in window ? new IntersectionObserver(l => { for (const e of l) if (e.isIntersecting) { nearby.unobserve(e.target); queue.push(e.target); paintModels(); } }, { rootMargin: '200px' }) : null;
async function paintModels() {
  if (painting) return; painting = true;
  try { if (typeof ROSLINY3D !== 'object') await script('rosliny3d.js');
    while (queue.length) { const im = queue.shift(), k = im.dataset.model; if (!im.isConnected || !k) continue; if (!painted.has(k)) { const c = card3d(...k.split('|')); if (!c) break; painted.set(k, URL.createObjectURL(await new Promise(ok => c.toBlob(ok, 'image/jpeg', .86)))); } im.src = painted.get(k); im.removeAttribute('data-model'); await new Promise(ok => setTimeout(ok)); }
  } catch (e) { console.warn(e); } queue.length = 0; painting = false;
}
const picture = p => p.photo ? `<div class="pic"><img data-photo="${esc(p.photo)}" alt="${esc(p.name)}"></div>`
  : engraving(p.species) ? `<div class="pic scene"><div class="sheet"><img src="ryciny/${p.species}.jpg" alt="Rycina: ${esc(species(p.species)?.name)}" loading="lazy"></div></div>`
  : model(p) ? `<div class="pic scene"><div class="sheet">${model(p, `Obraz: ${esc(species(p.species)?.name || p.name || GROUPS[p.group])}`)}</div></div>` : `<div class="pic">${art(p.group, p.color)}</div>`;
const ava = p => `<span class="ava">${p.photo ? `<img data-photo="${esc(p.photo)}" alt="">` : engraving(p.species) ? `<img src="ryciny/${p.species}.jpg" alt="" loading="lazy">` : model(p) || art(p.group, p.color)}</span>`;

// ---------- prace ----------
// Praca zwykła ma jeden klucz na rok, powtarzalna osobny na każdy miesiąc.
function tasksFor(m, year) {
  const out = [], seen = new Map();
  for (const p of plants()) if (p.species && !p.quiet) seen.set(p.species, [...(seen.get(p.species) || []), p]);
  for (const [id, ps] of seen) {
    const s = species(id); if (!s) continue;
    s.tasks.forEach(([ms, text, rep], i) => { if (ms.includes(m)) out.push({ key: `d:${year}:${id}:${i}${rep ? ':' + m : ''}`, who: [...new Set(ps.map(p => p.name))].join(', '), text, p: ps[0], n: ps.length, rep: !!rep, last: !ms.includes(m % 12 + 1) }); });
  }
  for (const t of list('task')) if (t.months.includes(m)) { const p = items.get(t.plant); out.push({ key: `d:${year}:${t.id}:${m}`, who: p && !p.deleted ? p.name : 'Moja praca', p: p && !p.deleted ? p : null, text: t.text, own: t.id }); }
  return out;
}
const isDone = k => { const i = items.get(k); return !!i && !i.deleted; };
const taskRow = t => `<li><label><input type="checkbox" data-done="${esc(t.key)}" ${isDone(t.key) ? 'checked' : ''}>${t.p ? ava(t.p) : ''}<span class="${isDone(t.key) ? 'done' : ''}">${t.who ? `<strong>${esc(t.who)}</strong>` : ''}${esc(t.text)}</span></label>${t.own ? `<button class="x" data-act="del" data-id="${esc(t.own)}" data-what="tę pracę">Usuń</button>` : ''}</li>`;

// ---------- przykłady i galeria ----------
const DEMO = [['ciemiernik', 'Ciemiernik biały', 'Pod lilakiem'], ['tulipan', 'Tulipan Queen of Night', 'Rabata przy tarasie', '#5a2347'], ['czosnek', 'Czosnek Purple Sensation', 'Rabata przy tarasie'], ['piwonia', 'Piwonia Sarah Bernhardt', 'Rabata przy tarasie'], ['szalwia', 'Szałwia Caradonna', 'Rabata przy tarasie'], ['roza-rabatowa', 'Róża Leonardo da Vinci', 'Przy wejściu'], ['lawenda', 'Lawenda Hidcote', 'Przy wejściu'], ['hortensja-bukietowa', 'Hortensja Limelight', 'Pod płotem', '#cfdca0'], ['jezowka', 'Jeżówka Magnus', 'Rabata przy tarasie'], ['rozplenica', 'Rozplenica Hameln', 'Pod płotem'],
  ['hortensja-ogrodowa', 'Hortensja Endless Summer', 'Przy wejściu'], ['lilak', 'Lilak Madame Lemoine', 'W rogu ogrodu', '#f1eee2'], ['magnolia', 'Magnolia Susan', 'Przed domem', '#b5467f'], ['klon-palmowy', 'Klon palmowy Bloodgood', 'Przed domem'], ['rozanecznik', 'Różanecznik Roseum Elegans', 'W półcieniu'], ['wrzos', 'Wrzos Dark Beauty', 'Przed domem', '#b02a5b'], ['powojnik-pozny', 'Powojnik Jackmanii', 'Na pergoli'], ['kocimietka', 'Kocimiętka Walker’s Low', 'Rabata przy tarasie'], ['funkia', 'Funkia Halcyon', 'W półcieniu'], ['zurawka', 'Żurawka Palace Purple', 'W półcieniu'], ['floks', 'Floks David', 'Pod płotem', '#f3f1ea'], ['liliowiec', 'Liliowiec Stella de Oro', 'Pod płotem', '#f0b92e'], ['rozchodnik', 'Rozchodnik Herbstfreude', 'Rabata przy tarasie'], ['aster', 'Aster Purple Dome', 'Pod płotem'], ['trzcinnik', 'Trzcinnik Karl Foerster', 'Pod płotem'], ['narcyz', 'Narcyz Tête-à-Tête', 'Pod lilakiem'], ['krokus', 'Krokus Pickwick', 'Na trawniku'], ['dalia', 'Dalia Bishop of Llandaff', 'Rabata przy tarasie', '#d0282f']];
const demoLeft = () => { const have = new Set(plants().map(p => p.name)); return DEMO.filter(d => !have.has(d[1])); };
const card = x => `<div class="spec"><a href="#/gatunek/${x.id}">${picture({ species: x.id, group: x.group, color: x.color })}<span>${esc(x.name)}</span></a>${plants().some(p => p.species === x.id) ? '<i class="have" title="Masz w ogrodzie">✓</i>' : `<button class="plus" data-act="quick" data-id="${x.id}" aria-label="Dodaj do ogrodu: ${esc(x.name)}">+</button>`}</div>`;

// ---------- podlewanie ----------
// Młoda roślina (do dwóch lat od posadzenia) potrzebuje regularnej wody, zadomowiona tylko w suszę.
// Własna wartość w polu „every” ma pierwszeństwo i nie liczy deszczu (na przykład donica pod dachem), 0 wyłącza.
const WATER = { 'duże': 3, 'średnie': 7, 'małe': 14 }, CALM = { 'duże': 7, 'średnie': 14, 'małe': 28 };
const wet = () => { const m = new Date().getMonth() + 1; return m >= 4 && m <= 10; };
const ownTime = p => Number.isFinite(p.every);
const young = p => { const d = (Date.parse(today()) - Date.parse(p.planted)) / 864e5; return d >= 0 && d < 730; };
const autoOf = p => EARLY.includes(p.species) ? 0 : (young(p) ? WATER : CALM)[species(p.species)?.water] || 0;
const everyOf = p => ownTime(p) ? p.every : autoOf(p);
const often = p => ownTime(p) || young(p), waterTime = p => { const m = new Date().getMonth() + 1; return often(p) ? wet() : m >= 5 && m <= 9; };
// Ostatni dzień, w którym roślina dostała wodę: z konewki albo z porządnego deszczu.
const lastWet = p => [p.watered, ownTime(p) ? '' : wx?.soak, often(p) ? '' : wx?.from || `${new Date().getFullYear()}-04-30`].filter(Boolean).sort().at(-1);
const daysTo = p => { const l = lastWet(p); return l ? everyOf(p) - Math.round((Date.parse(today()) - Date.parse(l)) / 864e5) : 0; };
const thirsty = () => plants().filter(p => everyOf(p) && waterTime(p) && (p.watered === today() || daysTo(p) <= 0));
const dryPlaces = () => { const by = new Map(); for (const p of thirsty()) { const k = p.place || 'Ogród'; by.set(k, [...(by.get(k) || []), p]); } return [...by].map(([k, v]) => ({ k, v, left: v.filter(p => p.watered !== today()) })); };
// Wiele roślin naraz jednym zapisem do bazy, żeby cały ogród odhaczał się od razu.
async function waterMany(ps, on) {
  const l = ps.filter(p => (p.watered === today()) !== on).map(p => ({ ...p, watered: on ? today() : p.wateredPrev || '', wateredPrev: on ? p.watered || '' : '', updated: Date.now() })); if (!l.length) return;
  await store(l);
}
const inDays = n => n === 1 ? 'codziennie' : `co ${n} dni`;
const setWater = (p, on) => save({ ...p, watered: on ? today() : p.wateredPrev || '', wateredPrev: on ? p.watered || '' : '' }, true);

// ---------- pogoda ----------
// Zapytanie do Open-Meteo wychodzi dopiero, gdy ktoś sam poda miejscowość; współrzędne są zaokrąglone do ok. 10 km.
let wx = null;
const SKY = c => c === 0 ? 'słonecznie' : c <= 2 ? 'lekkie chmury' : c === 3 ? 'pochmurno' : c <= 48 ? 'mgła' : c <= 57 ? 'mżawka' : c <= 67 ? 'deszcz' : c <= 77 ? 'śnieg' : c <= 82 ? 'przelotny deszcz' : c <= 86 ? 'śnieg' : 'burza';
function wxPill() {
  const c = config(); $('#wx').hidden = !c.city; $('#wx').textContent = !c.city ? '' : wx ? `${c.city}, ${SKY(wx.code)} ${wx.t > 0 ? '+' : ''}${wx.t}°C` : c.city;
}
// Czy na ekranie (poza okienkiem) ktoś coś wpisuje albo zostawił niezapisany tekst. Wtedy nie wolno rysować go od nowa.
const typing = () => $('#view').contains(document.activeElement) && /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName) || [...$('#view').querySelectorAll('input, textarea')].some(x => !/^(checkbox|radio|range|file|hidden)$/.test(x.type) && x.value !== x.defaultValue);
const wxShow = () => dlg.open || typing() ? wxPill() : render();
async function weather() {
  const spot = () => { const c = config(); return Number.isFinite(c.lat) ? `${c.lat},${c.lon}` : ''; };
  const c = config(), key = spot(); if (!key) { wx = null; return; }
  if (wx && wx.key !== key) { wx = null; wxPill(); }
  let old = null; try { old = JSON.parse(localStorage.getItem('pogoda')); } catch { /* uszkodzony zapis pomijamy */ }
  if (old?.key === key && old.from && Date.now() - old.at < 6 * 36e5) wx = old;
  if (wx?.key === key && Date.now() - wx.at < 36e5) return wxShow();
  try {
    const r = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${c.lat}&longitude=${c.lon}&current=temperature_2m,weather_code&daily=precipitation_sum,temperature_2m_min,temperature_2m_max&timezone=auto&forecast_days=2&past_days=31`, { signal: AbortSignal.timeout(8000) });
    if (!r.ok) return; const j = await r.json(); if (spot() !== key) return; /* w międzyczasie zmieniono miejscowość */ const D = j.daily, mm = D.precipitation_sum.map(x => x || 0), i = Math.max(0, D.time.indexOf(today())); let k = i - 1; while (k >= 0 && mm[k] + (mm[k - 1] || 0) < 10) k--; if (k > 0 && mm[k - 1] > mm[k]) k--;
    wx = { key, at: Date.now(), day: today(), t: Math.round(j.current.temperature_2m), code: j.current.weather_code, rain: mm[i], next: mm[i + 1] || 0, min: Math.min(...D.temperature_2m_min.slice(i)), lows: D.temperature_2m_min.slice(i, i + 2), max: D.temperature_2m_max[i], from: D.time[0], soak: k >= 0 ? D.time[k] : '' };
    localStorage.setItem('pogoda', JSON.stringify(wx)); wxShow();
  } catch { /* bez internetu zostaje ostatnia pogoda */ }
}
// Wschód i zachód liczone na urządzeniu ze współrzędnych ogrodu (dokładność około kilku minut).
function sun(lat, lon, d = new Date()) {
  const R = Math.PI / 180, day = Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()), n = Math.round(day / 864e5 - 10957) + .0008 - lon / 360, m = (357.5291 + .98560028 * n) % 360;
  const l = m + 1.9148 * Math.sin(m * R) + .02 * Math.sin(2 * m * R) + 282.9372, noon = n + .0053 * Math.sin(m * R) - .0069 * Math.sin(2 * l * R), dec = Math.asin(Math.sin(l * R) * Math.sin(23.44 * R));
  const w = (Math.sin(-.833 * R) - Math.sin(lat * R) * Math.sin(dec)) / (Math.cos(lat * R) * Math.cos(dec)); if (Math.abs(w) > 1) return null;
  const h = Math.acos(w) / R / 360, at = x => new Date((x + 10957.5) * 864e5); return { up: at(noon - h), down: at(noon + h), min: Math.round(h * 2880) };
}
function sunLine() {
  const c = config(), s = Number.isFinite(c.lat) && Number.isFinite(c.lon) && sun(c.lat, c.lon), t = d => d.toLocaleTimeString('pl', { hour: '2-digit', minute: '2-digit' });
  return s ? `<p class="sun"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 18h18M7 18a5 5 0 0110 0M12 9V5M5 12l-2-1.500M19 12l2-1.500"/></svg><span>Słońce od <strong>${t(s.up)}</strong> do <strong>${t(s.down)}</strong>, dzień ${Math.floor(s.min / 60)} h ${s.min % 60} min</span></p>` : '';
}
const here = () => new Promise((ok, no) => navigator.geolocation ? navigator.geolocation.getCurrentPosition(p => ok(p.coords), e => no(e), { maximumAge: 6e5, timeout: 15000 }) : no({}));

function alertCard() {
  if (!wx || wx.day !== today() || localStorage.getItem('alert') === today()) return '';
  const a = wx.min <= 0 && wet() ? ['Uwaga na przymrozek', `W nocy może być ${Math.round(wx.min)}°C. Okryj włókniną młode i wrażliwe rośliny.`, 'mroz']
    : wx.rain >= 3 && wet() ? ['Dziś może popadać', `Zapowiadają około ${Math.round(wx.rain)} mm deszczu. Sprawdź ziemię, może nie trzeba podlewać.`, 'deszcz']
    : wx.max >= 30 ? ['Będzie upał', `Do ${Math.round(wx.max)}°C. Podlej rano lub wieczorem, pod korzeń.`, 'upal'] : null;
  if (!a) return '';
  const pic = a[2] === 'upal' ? '<circle cx="32" cy="32" r="15" fill="#ffe07a"/><path d="M32 6v7M32 51v7M6 32h7M51 32h7M14 14l5 5M45 45l5 5M50 14l-5 5M19 45l-5 5" stroke="#ffe07a" stroke-width="4" stroke-linecap="round"/>'
    : `<path d="M18 42a12 12 0 01-1-24 16 16 0 0131-1 12.500 12.500 0 011 25z" fill="#fff"/>${a[2] === 'mroz' ? '<path d="M20 50v10M15 55h10M34 50v10M29 55h10M48 50v10M43 55h10" stroke="#e8f4ff" stroke-width="2.500"/>' : '<path d="M22 48l-3 8M33 48l-3 8M44 48l-3 8" stroke="#dff0ff" stroke-width="4" stroke-linecap="round"/>'}`;
  return `<section class="alert ${a[2]}"><svg viewBox="0 0 64 64" aria-hidden="true">${pic}</svg><div><small>Pogoda</small><h2>${a[0]}</h2><p>${a[1]}</p></div><button data-act="noalert" aria-label="Ukryj na dziś">×</button></section>`;
}

// ---------- dedykacja i ochrona danych ----------
// Tekst widać przy każdym uruchomieniu aplikacji, raz na uruchomienie (sessionStorage), nie po odświeżeniu. Strona jest publiczna, więc bez nazwisk.
const GIFT = {
  title: 'Dla Ciebie',
  text: ['Niech ten ogród napawa Cię radością.', 'Zapisuj tu swoje kwiaty, planuj rabaty i zbieraj najładniejsze chwile z każdej pory roku.'],
  sign: 'Z miłością',
};
function gift() {
  open(`<div class="fan" aria-hidden="true">${['tulipan', 'magnolia', 'roza-rabatowa'].map(i => `<div class="sheet"><img src="ryciny/${i}.jpg" alt=""></div>`).join('')}${moving() ? Ruch.flower() : ''}</div><h2>${esc(GIFT.title)}</h2>${GIFT.text.map(t => `<p>${esc(t)}</p>`).join('')}<p class="sign">${esc(GIFT.sign)}</p><button class="main" data-act="enter">Wejdź do ogrodu</button>`, 'gift');
  dlg.addEventListener('close', () => sessionStorage.setItem('dedykacja', '1'), { once: true });
}
// Przeglądarka może skasować dane, gdy brakuje miejsca, chyba że zgodzi się je chronić. Kopii to nie zastępuje.
let safe = null;
async function guard(ask) {
  try { safe = await navigator.storage?.persisted?.() ?? null; if (ask && safe === false) safe = await navigator.storage.persist(); } catch { safe = null; }
  if (location.hash === '#/ustawienia' && !dlg.open && !typing()) render();
  return safe;
}
const daysAgo = d => Math.round((Date.parse(today()) - Date.parse(d)) / 864e5);
function copyCard() {
  const last = localStorage.getItem('kopia'), later = localStorage.getItem('kopia-pozniej');
  if (later && daysAgo(later) < 7 || last && daysAgo(last) < 30) return '';
  const mine = [...items.values()].filter(i => !i.deleted && !i.demo && ['plant', 'entry', 'bed', 'film', 'task'].includes(i.type));
  if (mine.length < 5 || last && !mine.some(i => i.updated > Date.parse(last))) return '';
  return `<section class="kopia"><p><strong>Zapisz kopię ogrodu.</strong> ${last ? `Ostatnia jest z ${fmt(last)}.` : 'Zdjęcia i wpisy są tylko na tym urządzeniu.'}</p><button class="small" data-act="export">Zapisz</button><button class="x" data-act="copylater">Za tydzień</button></section>`;
}

// ---------- widoki ----------
// Widok zwraca [nagłówek na zielonym tle, treść].
let month = (new Date().getMonth() + 1) % 12 + 1, when = 'dzis', tab = 'opieka', filter = '';
const yearOf = m => { const d = new Date(); return d.getFullYear() + (m < d.getMonth() + 1 ? 1 : 0); };
const empty = (t, sub, btn) => `<div class="card"><h2>${t}</h2><p>${sub}</p><div class="row">${btn}</div></div>`;
const title = t => `<h1>${t}</h1>`;
const garden = on => `<div class="switch">${[['dzis', 'Do zrobienia'], ['rosliny', 'Moje rośliny']].map(([r, n]) => r === on ? `<h1>${n}</h1>` : `<a href="#/${r}">${n}</a>`).join('<i></i>')}</div>`;
const seg = (act, on, opts, label) => `<div class="seg" role="group" aria-label="${label}">${opts.map(([k, n]) => `<button data-act="${act}" data-k="${k}" aria-pressed="${k === on}">${n}</button>`).join('')}</div>`;
const ICON = {
  woda: '<path d="M12 3c4 5 6.500 8 6.500 11.500a6.500 6.500 0 01-13 0C5.500 11 8 8 12 3zM9 15a3.200 3.200 0 003 3"/>', praca: '<path d="M5 20l7-7M10 11l3 3M13 14l6-6a3 3 0 00-4-4l-5 6z"/>',
  ogrod: '<path d="M12 21v-9M12 14c-5 0-7-3-7-7 5 0 7 3 7 7zM12 11c0-4 2-7 7-7 0 5-3 7-7 7z"/>', kalendarz: '<path d="M4 6h16v14H4zM4 10h16M8 3v4M16 3v4"/>', miejsce: '<path d="M12 21c5-6 7-9 7-12a7 7 0 00-14 0c0 3 2 6 7 12zM12 11.500a2.500 2.500 0 100-5 2.500 2.500 0 000 5z"/>',
  aparat: '<path d="M4 8h4l2-3h4l2 3h4v11H4zM12 10a3.200 3.200 0 100 6.400 3.200 3.200 0 000-6.400z"/>', film: '<path d="M3 6h18v12H3zM10 9.500v5l4.500-2.500z"/>', skan: '<path d="M3 8V4h4M17 4h4v4M21 16v4h-4M7 20H3v-4M12 17v-6M12 13c-3 0-4-2-4-4 3 0 4 2 4 4zM12 11c0-2 1-4 4-4 0 3-2 4-4 4z"/>',
};
const ico = n => `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true">${ICON[n]}</svg>`;
const list2 = (icon, t, n, side, rows) => `<section class="todo">${n ? `<b class="badge" aria-label="Zostało: ${n}">${n}</b>` : ''}<header>${ico(icon)}<h2>${t}</h2>${side}</header>${rows}</section>`;
const spot = t => `<h3 class="spot">${ico('miejsce')}<span>${esc(t)}</span></h3>`;

const wetOpen = new Set();
const wetRow = p => `<li><label><input type="checkbox" data-water="${esc(p.id)}" ${p.watered === today() ? 'checked' : ''}>${ava(p)}<span class="${p.watered === today() ? 'done' : ''}"><strong>${esc(p.name)}</strong><small>${young(p) && !ownTime(p) ? 'młoda, ' : ''}${inDays(everyOf(p))}${p.dose ? `, ${esc(p.dose)}` : ''}</small></span></label></li>`;
function rainLine() {
  if (!wx) return 'Sprawdź palcem ziemię kilka centymetrów w głąb. Jeśli jest wilgotna, poczekaj.';
  const soon = wx.day === today() ? Math.round(wx.rain + (wx.next || 0)) : 0; if (soon >= 10) return `Do jutra ma spaść około ${soon} mm deszczu. Możesz poczekać.`;
  return wx.soak ? `Ostatni porządny deszcz: ${fmt(wx.soak)}.` : 'Od miesiąca nie było porządnego deszczu.';
}
function waterCard() {
  const g = dryPlaces(); if (!g.length) return '';
  const left = g.filter(x => x.left.length).length;
  return list2('woda', 'Podlewanie', left, left ? '<button class="pill" data-act="waterall">Gotowe</button>' : '<span class="soft">Gotowe</span>',
    `<p class="soft deszcz">${rainLine()}</p><ul class="tasks">${g.map(({ k, v, left: l }) => v.length === 1 ? wetRow(v[0]) : `<li class="grzadka"><label><input type="checkbox" data-bedwater="${esc(k)}" ${l.length ? '' : 'checked'}><span class="${l.length ? '' : 'done'}"><strong>${esc(k)}</strong><small>${esc(andList([...new Set(v.map(p => p.name))]))}</small></span></label><details data-wet="${esc(k)}" ${wetOpen.has(k) ? 'open' : ''}><summary>Wybierz rośliny</summary><ul class="tasks">${v.map(wetRow).join('')}</ul></details></li>`).join('')}</ul>`);
}
document.addEventListener('toggle', e => { const k = e.target.dataset?.wet; if (k !== undefined) wetOpen[e.target.open ? 'add' : 'delete'](k); }, true);
// ---------- rośliny trujące ----------
const HARM = { 3: 'Silnie trująca', 2: 'Trująca', 1: 'Może zaszkodzić zwierzętom', kot: 'Śmiertelnie groźna dla kotów' };
function harmCard(id, mild = false) {
  const t = TOXIC[id]; if (!t || (t[0] === 1) !== mild) return '';
  return `<section class="trucizna ${t[0] === 1 ? 'lekka' : ''}"><svg viewBox="0 0 48 48" aria-hidden="true"><path d="M24 5l21 37H3z"/><path d="M24 19v11M24 35.500v.5"/></svg><div><h2>${HARM[t[0]]}</h2><p>${t[1]}</p><p class="soft">${t[0] === 1 ? 'Gdy zwierzę źle się poczuje po zjedzeniu rośliny, zadzwoń do weterynarza.' : 'Przy podejrzeniu zatrucia człowieka dzwoń pod 112, a zwierzęcia do weterynarza.'}</p></div></section>`;
}
const general = (m, y) => GENERAL[m].map((text, i) => ({ key: `d:${y}:ogolne:${m}:${i}`, text }));
function jobsCard(m, skip = []) {
  const y = yearOf(m), rest = t => !skip.includes(t.key), ts = tasksFor(m, y).filter(rest), gen = general(m, y).filter(rest);
  return list2('praca', `Prace w ${ML[m]}`, [...ts, ...gen].filter(t => !isDone(t.key)).length, '',
    (ts.length ? spot('Przy roślinach') + `<ul class="tasks">${ts.map(taskRow).join('')}</ul>` : '') + (gen.length ? spot('W całym ogrodzie') + `<ul class="tasks">${gen.map(taskRow).join('')}</ul>` : ''));
}
const stripOf = ps => `<div class="strip">${ps.map(p => `<a href="#/roslina/${esc(p.id)}">${picture(p)}<span>${esc(p.name)}</span></a>`).join('')}</div>`;
const andList = (a, n = 2) => a.length <= n + 1 ? a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} i ${a.at(-1)}` : `${a.slice(0, n).join(', ')} i jeszcze ${a.length - n} ${plural(a.length - n, 'roślina', 'rośliny', 'roślin')}`;

// ---------- karta dnia ----------
// Najwyżej trzy prace na dziś. Zrobione dziś zostają do jutra, więc lista nie rośnie w miarę odhaczania.
const doneToday = k => { const i = items.get(k); return isDone(k) && new Date(i.updated).toDateString() === new Date().toDateString(); };
const weight = t => (t.own ? 9 : 0) + (t.last ? 3 : 0) - (t.rep ? 1 : 0) + (/okryj|osłoń|gąsienic|przymroz/i.test(t.text) ? 3 : 0) + (/przytnij|zetnij|wytnij|wyłam|posadź/i.test(t.text) ? 1 : 0) + Math.min(t.n || 0, 3) * .3;
function topJobs() {
  const m = new Date().getMonth() + 1, y = yearOf(m), open = t => !isDone(t.key) || doneToday(t.key), dry = dryPlaces(), out = [], who = new Set();
  if (dry.length) out.push({ water: dry, done: dry.every(x => !x.left.length) });
  for (const t of [...tasksFor(m, y).filter(open).sort((a, b) => weight(b) - weight(a)), ...general(m, y).filter(open)]) {
    if (out.length > 2) break; const k = t.own ? '' : t.p?.species; if (k && who.has(k)) continue; if (k) who.add(k); out.push({ ...t, done: isDone(t.key) });
  }
  return out;
}
// Roślina dnia: co dzień inna z tych, które teraz kwitną. Zimą ta, która zakwitnie pierwsza.
function plantOfDay(ps) {
  const d = new Date(), now = d.getMonth() + 1, m = ALL.map(i => (now - 1 + i - 1) % 12 + 1).find(m => ps.some(p => (p.bloom || []).includes(m))); if (!m) return null;
  let l = ps.filter(p => p.bloom.includes(m)); for (const f of [p => !['trawa', 'iglak', 'trawnik'].includes(p.group), p => p.photo || engraving(p.species)]) { const x = l.filter(f); if (x.length) l = x; }
  const by = new Map(); for (const p of l) { const k = p.species || p.id; by.set(k, [...(by.get(k) || []), p]); }
  const n = Math.floor((d - d.getTimezoneOffset() * 6e4) / 864e5), g = [...by.values()][n % by.size]; return { p: g[Math.floor(n / by.size) % g.length], m, now: m === now };
}
function dayCard(ps, jobs) {
  const d = new Date(), h = d.getHours(), x = plantOfDay(ps), p = x?.p || ps[0], all = jobs.length && jobs.every(t => t.done);
  const pic = p.photo ? `<img data-photo="${esc(p.photo)}" alt="">` : engraving(p.species) ? `<img class="ryc" src="ryciny/${p.species}.jpg" alt="">` : model(p) || art(p.group, p.color);
  const row = t => t.water ? `<li><label><input type="checkbox" data-waterday ${t.done ? 'checked' : ''}><span class="${t.done ? 'done' : ''}"><strong>Podlej, jeśli ziemia jest sucha</strong>${esc(t.water.length > 2 ? `${t.water.length} ${plural(t.water.length, 'miejsce', 'miejsca', 'miejsc')}` : t.water.map(w => w.k).join(' i '))}</span></label></li>` : taskRow({ ...t, p: null, who: t.n > 2 ? species(t.p.species).name : t.who });
  return `<section class="dzien"><a class="okaz ${p.photo || engraving(p.species) ? '' : 'maly'}" href="#/roslina/${esc(p.id)}">${pic}<span class="podpis"><small>${!x ? 'W Twoim ogrodzie' : x.now ? 'Dziś kwitnie' : `Ogród odpoczywa. W ${ML[x.m]} zakwitnie`}</small><strong>${esc(p.name)}</strong>${p.place ? `<span>${esc(p.place)}</span>` : ''}</span></a>
    <div class="nadzis"><p class="data">${h >= 18 || h < 4 ? 'Dobry wieczór' : 'Dzień dobry'}, dziś ${d.toLocaleDateString('pl', { weekday: 'long', day: 'numeric', month: 'long' })}</p>${alertCard()}${jobs.length ? `<h2 class="nadzis-ile">Na dziś <small>${all ? 'wszystko zrobione' : (n => `${plural(n, 'została', 'zostały', 'zostało')} ${n}`)(jobs.filter(t => !t.done).length)}</small></h2>` : ''}<ul class="tasks">${jobs.map(row).join('')}</ul>${all ? '<p class="dosc">Na dziś wystarczy. Miłego dnia w ogrodzie!</p>' : ''}${walkButton()}</div></section>`;
}
let moreOpen = false; document.addEventListener('toggle', e => { if (e.target.classList?.contains('reszta') && !e.target.classList.contains('tabela')) moreOpen = e.target.open; }, true);
// ---------- spacer ----------
// Prace z całego ogrodu ułożone w trasę: rabata po rabacie. Kolejność i odhaczenia są pamiętane do końca dnia.
let walk = null;
const walkSave = () => { try { localStorage.setItem('spacer', JSON.stringify(walk)); } catch { /* bez zapisu */ } };
function walkStops() {
  const now = new Date().getMonth() + 1, tasks = tasksFor(now, yearOf(now)), wet = new Set(thirsty().map(p => p.id)), on = Mapa.stops(), used = new Set(on.flatMap(s => s.ps.map(p => p.id))), rest = new Map();
  for (const p of plants()) if (!used.has(p.id)) { const k = p.place || 'Ogród'; rest.set(k, [...(rest.get(k) || []), p]); }
  return [...on, ...[...rest].map(([k, ps]) => ({ id: 'm:' + k, name: k, ps }))].map(s => { const has = t => s.ps.filter(p => t.own ? p.id === t.p?.id : !p.quiet && p.species === t.p?.species);
    return { ...s, water: s.ps.filter(p => wet.has(p.id)), ts: tasks.map(t => ({ ...t, here: has(t) })).filter(t => t.here.length).sort((a, b) => weight(b) - weight(a)) }; }).filter(s => s.ts.length + s.water.length);
}
const tickOf = (s, t) => s.id + '|' + t.key, walkDone = (s, t) => isDone(t.key) || walk.tick.includes(tickOf(s, t)), walkLeft = s => s.ts.filter(t => !walkDone(s, t)).length + (s.water.some(p => p.watered !== today()) ? 1 : 0);
function walkNow() {
  const all = walkStops(); if (!walk) { try { walk = JSON.parse(localStorage.getItem('spacer')); } catch { /* od nowa */ } }
  if (!walk || walk.d !== today() || !Array.isArray(walk.ids) || !Array.isArray(walk.tick)) walk = { d: today(), ids: [], i: 0, tick: [] };
  if (all.some(s => !walk.ids.includes(s.id))) { const at = walk.ids[walk.i]; walk.ids = Mapa.route(all); walk.i = Math.max(0, walk.ids.indexOf(at)); }
  return walk.ids.map(id => all.find(s => s.id === id)).filter(Boolean);
}
// Następny przystanek, na którym coś zostało. -1 to koniec trasy.
const walkNext = (l, i) => l.findIndex((s, j) => j > i && walkLeft(s));
function vWalk() {
  const l = walkNow(), head = `<div class="bar2 flat"><a class="round" href="#/dzis" aria-label="Wróć do ekranu Dziś">‹</a><h1>Spacer</h1><span class="round none"></span></div>`; walkSave();
  if (!l.length) return [head, empty('Dziś nie ma dokąd iść', 'Na rabatach nie czeka żadna praca. Można po prostu pooglądać kwiaty.', '<a class="btn main" href="#/dzis">Wróć</a>')];
  const end = walk.i < 0, cur = end ? null : l[walk.i = Math.min(walk.i, l.length - 1)], open = l.filter(walkLeft);
  const pins = l.map((s, i) => { const left = walkLeft(s); return s.x === undefined ? '' : `<button class="punkt ${left ? '' : 'ok'}" data-act="walkto" data-i="${i}" aria-pressed="${s === cur}" aria-label="Przystanek ${i + 1}: ${esc(s.name)}${left ? '' : ', gotowe'}" style="left:${(s.x / s.w * 100).toFixed(2)}%;top:${(s.y / s.h * 100).toFixed(2)}%">${left ? i + 1 : '✓'}</button>`; }).join('');
  const row = t => { const d = walkDone(cur, t), rest = d && !isDone(t.key) ? l.filter(s => s !== cur && s.ts.some(x => x.key === t.key) && !walkDone(s, t)).map(s => s.name) : []; return `<li><label><input type="checkbox" data-walk="${esc(t.key)}" ${d ? 'checked' : ''}><span class="${d ? 'done' : ''}"><strong>${esc(andList([...new Set(t.here.map(p => p.name))]))}</strong>${esc(t.text)}</span></label>${rest.length ? `<small class="dalejw">Ta sama praca czeka jeszcze: ${esc(andList(rest))}</small>` : ''}</li>`; };
  const wet = cur && cur.water.length ? `<li><label><input type="checkbox" data-walkwet ${cur.water.some(p => p.watered !== today()) ? '' : 'checked'}><span class="${cur.water.some(p => p.watered !== today()) ? '' : 'done'}"><strong>Podlej, jeśli ziemia jest sucha</strong>${esc(andList([...new Set(cur.water.map(p => p.name))]))}</span></label></li>` : '';
  const m = new Date().getMonth() + 1, next = end ? -1 : walkNext(l, walk.i), top = cur ? cur.ts.slice(0, wet ? 2 : 3) : [], more = cur ? cur.ts.slice(top.length) : [];
  const card = cur ? `<p class="ktory">Przystanek ${walk.i + 1} z ${l.length}</p><h2 tabindex="-1">${esc(cur.name)}</h2><ul class="tasks">${wet}${top.map(row).join('')}</ul>${more.length ? `<details class="wiecej" ${walkMore === cur.id ? 'open' : ''}><summary>Na tej rabacie jest jeszcze ${more.length}</summary><ul class="tasks">${more.map(row).join('')}</ul></details>` : ''}
      <div class="krok">${walk.i ? '<button class="round" data-act="walkstep" data-d="-1" aria-label="Poprzedni przystanek">‹</button>' : ''}<button class="main" data-act="walkgo" data-i="${next}">${next < 0 ? 'Zakończ spacer' : 'Dalej: ' + esc(l[next].name)}</button></div>`
    : `<h2 tabindex="-1">${open.length ? 'Koniec trasy' : 'Wszystko zrobione!'}</h2><p>${open.length ? `Nie wszystko trzeba zrobić naraz. Na później: ${esc(andList(open.map(s => s.name), 6))}.` : 'Cały ogród obejrzany. Teraz pora na herbatę.'}</p><h3>W całym ogrodzie</h3><ul class="tasks">${general(m, yearOf(m)).map(taskRow).join('')}</ul>
      <div class="krok">${open.length ? `<button data-act="walkgo" data-i="${l.indexOf(open[0])}">Dokończ trasę</button>` : ''}<a class="btn main" href="#/dzis">Zakończ</a></div>`;
  return [head, `<div class="spacer">${Mapa.ground(l.filter(s => s.x !== undefined), end ? l.length : walk.i, pins)}<section class="przystanek ${end ? 'koniec' : ''}">${card}</section></div>`];
}
let walkMore = '';
document.addEventListener('toggle', e => { if (e.target.matches?.('.przystanek .wiecej')) walkMore = e.target.open ? walk.ids[walk.i] : ''; }, true);
function walkTo(i) { walkNow(); walk.i = i; walkMore = ''; walkSave(); render(); scrollTo(0, 0); $('.przystanek h2')?.focus({ preventScroll: true }); }
// Praca przy gatunku, który rośnie na kilku rabatach, jest zrobiona dopiero po odhaczeniu na każdej z nich.
async function walkTick(k, on) {
  const l = walkNow(), cur = l[walk.i], same = l.filter(s => s.ts.some(t => t.key === k)), id = s => s.id + '|' + k, was = isDone(k);
  if (on) walk.tick = [...new Set([...walk.tick, id(cur)])]; else walk.tick = [...new Set([...walk.tick, ...(was ? same.map(id) : [])])].filter(x => x !== id(cur));
  walkSave(); if (on && same.every(s => walk.tick.includes(id(s)))) await save({ id: k, type: 'done' }); else if (!on && was) await save({ id: k, type: 'done', deleted: true });
}
function walkButton() { const l = walkStops(); walkNow(); const go = l.filter(walkLeft), n = go.length, off = go.filter(s => s.id.startsWith('m:')).length; return n < 2 ? '' : `<a class="btn main spacerem" href="#/spacer">${walk.tick.length ? 'Wróć na spacer' : 'Zacznij spacer'}<small>${n} ${plural(n, 'miejsce', 'miejsca', 'miejsc')}${off && off < n ? `, w tym ${off} poza mapą` : ''}</small></a>`; }

function gardenCard() {
  const pic = Mapa.front(); if (Mapa.is() && !pic) return '';
  return `<section class="witaj">${pic}<div><h2>Cały ogród</h2>${Mapa.is() ? '<p>Dotknij widoku, aby otworzyć mapę.</p>' : '<p>Zobacz swoje rabaty na jednej mapie.</p><a class="btn small" href="#/plan" data-act="mapshow">Narysuj mapę ogrodu</a>'}</div></section>`;
}
function vToday() {
  const now = new Date().getMonth() + 1, ps = plants(), top = seg('when', when, [['dzis', 'Dziś'], ['dalej', 'Nadchodzące']], 'Zakres prac');
  const bloom = m => ps.filter(p => (p.bloom || []).includes(m));
  if (when === 'dalej') {
    const b = bloom(month), order = ALL.map((_, i) => (now - 1 + i) % 12 + 1);
    return [garden('dzis'), `${top}<section><h2>Rok w kwiatach</h2><div class="year" role="group" aria-label="Wybierz miesiąc">${order.map(m => { const c = bloom(m);
      return `<button data-act="month" data-m="${m}" aria-pressed="${m === month}" aria-label="${M[m]}, kwitnie: ${c.length}">${c.length > 7 ? `<small>+${c.length - 7}</small>` : ''}${c.slice(0, 7).map(p => `<i style="background:${esc(p.color)}"></i>`).join('')}<b>${MS[m]}</b></button>`; }).join('')}</div><p class="soft">Każdy płatek to kwitnąca roślina. Dotknij miesiąca, aby zobaczyć prace.</p></section>
      ${jobsCard(month)}${b.length ? `<section><h2>Kwitnie w ${ML[month]}</h2>${stripOf(b)}</section>` : ''}`];
  }
  const b = bloom(now), jobs = ps.length ? topJobs() : [], skip = jobs.map(t => t.key), more = ps.length ? [...tasksFor(now, yearOf(now)), ...general(now, yearOf(now))].filter(t => !skip.includes(t.key) && !isDone(t.key)).length : 0;
  return [garden('dzis'), `${ps.length ? dayCard(ps, jobs) : alertCard()}
  ${ps.length ? '' : empty('Zacznij od swoich roślin', 'Dodaj rośliny, które rosną w ogrodzie, a tutaj pojawią się prace właśnie dla nich.', '<button class="main" data-act="plant">Dodaj roślinę</button><button data-act="demo">Pokaż przykład</button>') + `<section><h2>Wybierz z rycin</h2><div class="strip">${CATALOG.filter(x => engraving(x.id)).map(card).join('')}</div></section>`}
  ${ps.length && !more && !dryPlaces().length ? '' : ps.length ? `<details class="reszta" ${moreOpen ? 'open' : ''}><summary>Pozostałe prace w ${ML[now]} <small>${more}</small></summary><div>${waterCard()}${jobsCard(now, skip)}</div></details>` : jobsCard(now)}${ps.length ? '<button class="dalej" data-act="when" data-k="dalej">Co czeka w kolejnych miesiącach</button>' : ''}${copyCard()}${ps.length ? gardenCard() : ''}${sunLine()}${ps.length ? `<section><div class="head"><h2>${b.length ? 'Teraz kwitnie' : 'W Twoim ogrodzie'}</h2><a class="btn small" href="#/plan" data-act="wheelshow">Koło roku</a></div>${stripOf(b.length ? b : ps)}</section>` : ''}`];
}

const plantCard = p => `<a class="kafel" href="#/roslina/${esc(p.id)}">${p.sick ? '<em class="sick">Wymaga uwagi</em>' : ''}${picture(p)}<span>${esc(p.name)}</span></a>`;
const fits = s => s.toLocaleLowerCase('pl').includes(filter.trim().toLocaleLowerCase('pl'));
// Rośliny są zebrane według miejsc. Długa lista zaczyna się zwinięta, a wyszukiwanie i filtr rozwijają znalezione miejsca.
const KINDS_PL = { krzew: 'Krzewy', roza: 'Róże', bylina: 'Byliny', trawa: 'Trawy', cebulowe: 'Cebulowe', pnacze: 'Pnącza', drzewo: 'Drzewa', iglak: 'Iglaki', trawnik: 'Trawnik' };
let only = ''; const opened = new Set(), wideOpen = () => !!filter.trim() || !!only || plants().length <= 24;
const inKind = p => !only || (only === 'kwitnie' ? (p.bloom || []).includes(new Date().getMonth() + 1) : only === 'uwaga' ? !!p.sick : only === 'trujace' ? !!TOXIC[p.species] : p.group === only);
function plantGrid() {
  const ps = plants().filter(p => inKind(p) && fits(`${p.name} ${p.place || ''} ${GROUPS[p.group] || ''} ${species(p.species)?.name || ''}`)); if (!ps.length) return `<p>${only === 'kwitnie' && !filter.trim() ? `W ${ML[new Date().getMonth() + 1]} nic nie kwitnie.` : 'Żadna roślina nie pasuje do wyszukiwania.'}</p>`;
  const by = new Map(), bed = new Set(beds().map(b => b.name)), all = wideOpen(); for (const p of ps) { const k = p.place || ''; by.set(k, [...(by.get(k) || []), p]); }
  return [...by].sort(([a], [b]) => !a - !b || bed.has(b) - bed.has(a) || a.localeCompare(b, 'pl')).map(([k, v]) => { const pics = [...v].sort((a, b) => !!(b.photo || engraving(b.species)) - !!(a.photo || engraving(a.species))).slice(0, 3); return `<details class="miejsce" data-k="${esc(k)}" ${all || opened.has(k) ? 'open' : ''}><summary><span class="stos">${pics.map(ava).join('')}</span><span><strong>${esc(k || 'Bez miejsca')}</strong><small>${v.length} ${plural(v.length, 'roślina', 'rośliny', 'roślin')}</small></span></summary><div class="siatka">${v.map(plantCard).join('')}</div></details>`; }).join('');
}
document.addEventListener('toggle', e => { const d = e.target; if (!d.classList?.contains('miejsce') || wideOpen()) return; if (d.open) opened.add(d.dataset.k); else opened.delete(d.dataset.k); }, true);
const sieve = ps => { const now = new Date().getMonth() + 1, opts = [['', 'Wszystkie'], ['kwitnie', 'Kwitnie teraz'], ...(ps.some(p => p.sick) ? [['uwaga', 'Wymaga uwagi']] : []), ...(ps.some(p => TOXIC[p.species]) ? [['trujace', 'Trujące']] : []), ...Object.entries(KINDS_PL).filter(([g]) => ps.some(p => p.group === g))]; if (!opts.some(o => o[0] === only)) only = ''; return `<div class="rzad filtry" role="group" aria-label="Pokaż rośliny">${opts.map(([k, n]) => { const c = !k ? ps.length : k === 'kwitnie' ? ps.filter(p => (p.bloom || []).includes(now)).length : k === 'uwaga' ? ps.filter(p => p.sick).length : k === 'trujace' ? ps.filter(p => TOXIC[p.species]).length : ps.filter(p => p.group === k).length; return `<button class="small" data-act="only" data-k="${k}" aria-pressed="${k === only}">${n} <small>${c}</small></button>`; }).join('')}</div>`; };
// „Odkrywaj”: rodzaje w kolejności filtrów. Róża jest przy krzewach, a trawnik przy trawach, bo mają po jednej pozycji.
const SHELF = [['bylina', 'Byliny'], ['krzew', 'Krzewy i róże', 'roza'], ['cebulowe', 'Cebulowe'], ['trawa', 'Trawy i trawnik', 'trawnik'], ['pnacze', 'Pnącza'], ['iglak', 'Iglaki'], ['drzewo', 'Drzewa']];
let shelf = '';
const shelfOf = ([g, , more]) => CATALOG.filter(x => x.group === g || x.group === more).sort(byName);
const shelves = () => [['', 'Wszystkie'], ...SHELF].map(([g, n]) => `<button data-act="shelf" data-k="${g}" aria-pressed="${g === shelf}">${n}</button>`).join('');
function exploreGrid() {
  const part = (n, l, side) => `<section><div class="nagl"><h2>${n}</h2>${side}</div><div class="gallery">${l.map(card).join('')}</div></section>`, count = l => `<span class="soft">${l.length}</span>`;
  if (filter.trim()) { const q = plain(filter.trim()), l = CATALOG.filter(x => plain(`${x.name} ${x.latin} ${GROUPS[x.group]}`).includes(q)).sort(byName); return l.length ? part('Znalezione', l, count(l)) : '<p>Nie ma takiego gatunku na liście. Możesz dodać roślinę ręcznie przyciskiem plus.</p>'; }
  const one = SHELF.find(s => s[0] === shelf); if (one) return part(one[1], shelfOf(one), count(shelfOf(one)));
  return SHELF.map(s => { const l = shelfOf(s); return part(s[1], l.slice(0, innerWidth > 900 ? 7 : 3), `<button data-act="shelf" data-k="${s[0]}" aria-label="${s[1]}, pokaż wszystkie: ${l.length}">Wszystkie ${l.length} ›</button>`); }).join('');
}
function shelfPaint() {
  $('.rodzaje .rzad').innerHTML = shelves(); $('#grid').innerHTML = exploreGrid(); hydrate($('#grid')); shelfShow();
}
function shelfShow() { const b = $('.rodzaje [aria-pressed=true]'); if (b) b.parentElement.scrollLeft = b.offsetLeft - b.parentElement.offsetLeft - 60; }
const search = ph => `<input type="search" id="q" placeholder="${ph}" aria-label="${ph}" value="${esc(filter)}">`;
function vPlants() {
  const ps = plants();
  return [garden('rosliny'), ps.length ? `<a class="dozielnika" href="#/zielnik"><span class="stosik" aria-hidden="true">${sheets().filter(g => engraving(g.k)).slice(0, 3).map(g => `<img src="ryciny/${g.k}.jpg" alt="">`).join('')}</span><span><strong>Zielnik</strong>${sheets().length} ${plural(sheets().length, 'strona', 'strony', 'stron')} z Twojego ogrodu</span></a>${search('Szukaj po nazwie lub miejscu')}${sieve(ps)}<div class="miejsca" id="grid">${plantGrid()}</div><div><a class="btn" href="#/etykiety">Etykiety z kodem QR</a></div>`
    : empty('Jeszcze pusto', 'Wybierz gatunek z listy, a wymagania, kwitnienie i prace uzupełnią się same.', '<a class="btn main" href="#/odkrywaj">Wybierz z rycin</a><button data-act="demo">Pokaż przykład</button>')];
}
const vExplore = () => [title('Odkrywaj'), `<button class="scan" data-act="identify"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 8V4h4M17 4h4v4M21 16v4h-4M7 20H3v-4M12 17v-6M12 13c-3 0-4-2-4-4 3 0 4 2 4 4zM12 11c0-2 1-4 4-4 0 3-2 4-4 4z"/></svg><span><strong>Rozpoznaj roślinę</strong>Zrób zdjęcie i sprawdź, co rośnie w ogrodzie</span></button>${search('Szukaj gatunku')}<div class="rodzaje"><div class="rzad" role="group" aria-label="Rodzaj rośliny">${shelves()}</div></div><div id="grid" class="stack">${exploreGrid()}</div>`];

const whenOf = ms => ms.length > 2 && ms.at(-1) - ms[0] === ms.length - 1 ? `${MS[ms[0]]}–${MS[ms.at(-1)]}` : ms.map(m => MS[m]).join(', ');
const schedule = rows => `<div class="plan">${[...rows].sort((a, b) => a[0][0] - b[0][0]).map(([ms, t, id]) => `<div class="${['zima', 'wiosna', 'lato', 'jesien'][Math.floor(ms[0] % 12 / 3)]}"><b>${whenOf(ms)}</b><p>${esc(t)}${id ? ` <button class="x" data-act="del" data-id="${esc(id)}" data-what="tę pracę">Usuń</button>` : ''}</p></div>`).join('')}</div>`;
const bloomBar = (bloom, color) => bloom?.length ? `<section class="card"><h2>Kwitnienie</h2><div class="months">${ALL.map(m => `<span ${bloom.includes(m) ? `style="--c:${esc(color)}"` : ''}>${MS[m]}</span>`).join('')}</div></section>` : '';
const facts = rows => `<dl class="facts">${rows.filter(r => r[1]).map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>`;
const channels = q => `<section><h2>Poszukaj w ulubionych kanałach</h2><div class="chips">${CHANNELS.map(c => `<a href="${c.url}/search?query=${encodeURIComponent(q.replace(/\s*\(.*?\)/g, '').replace(/ (lub|i) .*/, ''))}" target="_blank" rel="noopener">${esc(c.name)}</a>`).join('')}</div></section>`;
const hero = (p, name, sub, back, side, badge = '') => `<div class="hero ${p.photo ? 'full' : ''}"><div class="bar2"><a class="round" href="${back}" aria-label="Wróć">‹</a>${side}</div>${picture(p)}${badge}<h1>${esc(name)}</h1><p>${esc(sub)}</p></div>`;

// Karta „Sadzenie”: odstęp, rodzaj ziemi i docelowa wysokość gatunku.
function planting(id) {
  const p = PLANTING[id]; if (!p) return '';
  const [a, b, soil, high, note] = p, mid = (a + b) / 200, x = 1 / (mid * mid), n = !['bylina', 'cebulowe', 'trawa'].includes(species(id).group) ? 0 : x > 20 ? Math.round(x / 10) * 10 : Math.round(x);
  const sprout = x => `<path d="M${x} 46v-16M${x} 32c-9 0-13-4-13-11 8 0 13 4 13 11zM${x} 28c0-8 4-12 12-13 1 8-4 13-12 13z"/><path d="M${x} 46c-6 3-8 9-5 16M${x} 46c6 3 8 9 5 16M${x} 46v20"/>`;
  return `<section class="card sow"><h2>Sadzenie</h2>${b ? `<p class="mid">Odległość między roślinami</p><strong class="big">${a}–${b} cm</strong>
    <svg viewBox="0 0 320 84" aria-hidden="true"><path d="M4 56C36 56 44 46 70 46s34 10 66 10h48c32 0 40-10 66-10s34 10 66 10"/>${sprout(70)}${sprout(250)}<path class="arrow" d="M96 28h128M104 21l-8 7 8 7M216 21l8 7-8 7"/></svg>${n > 1 ? `<p class="soft mid">To około ${n} ${plural(n, 'sztuka', 'sztuki', 'sztuk')} na m².</p>` : ''}` : ''}
    ${facts([['Rodzaj ziemi', soil], ['Wysokość', high && high + ' cm']])}${note ? `<p>${note}</p>` : ''}<p class="soft">Wartości orientacyjne dla gatunku. Odmiany się różnią, więc sprawdź też etykietę.</p></section>`;
}

// Asystent „Zdrowie”: najpierw chora część rośliny, potem pasujące objawy.
let part = '';
const signsFor = (k, p, s) => PARTS[k][1].filter(x => p.group === 'trawnik' ? ['susza', 'przelanie', 'zbita', 'rdza'].includes(x) : (!PROBLEMS[x][3] || PROBLEMS[x][3].includes(p.species)) && (x !== 'niekwitnie' || !s || s.bloom.length));
function assistant(p, s) {
  const chip = k => !signsFor(k, p, s).length ? '' : `<button class="part" data-act="part" data-k="${k}" aria-pressed="${part === k}">${PARTS[k][0]}</button>`;
  // Obrazek ma siedem klatek obok siebie: cała roślina i sześć osobnych części.
  const W = 479, H = 917, frame = i => `<svg width="${W}" height="${H}" viewBox="${i * W} 0 ${W} ${H}"><image href="ikony/zdrowie.webp" width="${W * 7}" height="${H}"/></svg>`, no = ['', 'kwiaty', 'liscie', 'lodygi', 'ziemia', 'korzenie', 'szkodniki'].indexOf(part);
  const zone = (k, inner) => `<g data-act="part" data-k="${k}">${inner}</g>`;
  const list = part && signsFor(part, p, s);
  return `<section class="doc"><p class="say">Co na roślinie wygląda źle? Wskaż część na rysunku lub wybierz z listy.</p>
    <div class="body"><div>${['kwiaty', 'liscie', 'lodygi', 'cala'].map(chip).join('')}</div>
    <svg viewBox="0 0 ${W} ${H}" class="${no > 0 ? 'picked' : ''}" aria-hidden="true">
      <g class="whole">${frame(0)}</g>${no > 0 ? `<g class="hot">${frame(no)}</g>` : ''}
      <g class="zones">${zone('ziemia', '<path d="M40 530H412L372 915H78z"/>')}${zone('korzenie', '<path d="M225 580C120 590 95 660 120 740S180 820 225 820 320 800 340 740 330 590 225 580z"/>')}
      ${zone('liscie', '<path d="M90 400Q220 330 390 350L440 520 340 590H100Z"/>')}${zone('lodygi', '<path class="line" d="M208 150V420M100 235L160 440M365 285L275 460M123 403L180 500M292 404L245 510"/>')}
      ${zone('kwiaty', [[205, 102, 90], [77, 184, 72], [398, 239, 76], [190, 339, 60], [73, 335, 34], [323, 335, 34]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}"/>`).join(''))}${zone('szkodniki', '<rect x="285" y="445" width="160" height="80" rx="34"/>')}</g>
    </svg><div>${['szkodniki', 'ziemia', 'korzenie'].map(chip).join('')}</div></div>
    ${list ? `<p class="say" id="odp">${list.length ? 'Który opis pasuje najlepiej?' : 'Nie mam tu typowych objawów dla tej rośliny. Wybierz inną część.'}</p><div class="signs">${list.map(k => `<button data-act="diag" data-id="${esc(p.id)}" data-k="${k}"><strong>${PROBLEMS[k][0]}</strong>${PROBLEMS[k][1]}</button>`).join('')}</div>` : ''}
    <p class="soft">To podpowiedź na podstawie objawów, nie pewna diagnoza. Podobne objawy mogą mieć różne przyczyny.</p></section>`;
}

function vSpecies(id) {
  const s = species(id); if (!s) return [title('Odkrywaj'), empty('Nie ma takiego gatunku', 'Wróć do listy i wybierz inny.', '<a class="btn" href="#/odkrywaj">Wróć</a>')];
  const mine = plants().filter(p => p.species === id);
  return [hero({ species: id, group: s.group, color: s.color }, s.name, s.latin, '#/odkrywaj', ''), `${harmCard(id)}<section><h2 class="lead">${ico('kalendarz')}Kalendarz prac</h2>${schedule(s.tasks)}</section>${harmCard(id, true)}${planting(id)}${bloomBar(s.bloom, s.color)}
  ${facts([['Rodzaj', GROUPS[s.group]], ['Światło', s.light], ['Woda', `${s.water} potrzeby`], ['Podlewanie', EARLY.includes(id) ? 'zwykle wystarcza wiosenna wilgoć' : `młoda ${inDays(WATER[s.water])}, starsza ${inDays(CALM[s.water])}, gdy nie pada`]])}
  ${mine.length ? `<section><h2>W Twoim ogrodzie</h2>${stripOf(mine)}</section>` : ''}${channels(s.name)}<div class="dock"><button class="main" data-act="quick" data-id="${id}">Dodaj do ogrodu</button></div>`];
}

const row = (icon, t, sub, side) => `<div class="care">${ico(icon)}<div><strong>${t}</strong><small>${sub}</small></div>${side}</div>`;
const sw = (k, p, on, label) => `<input type="checkbox" role="switch" class="sw" data-tog="${k}" data-id="${esc(p.id)}" aria-label="${label}" ${on ? 'checked' : ''}>`;
function vPlant(id) {
  const p = items.get(id);
  if (!p || p.deleted || p.type !== 'plant') return [title('Moje rośliny'), empty('Nie ma takiej rośliny', 'Mogła zostać usunięta.', '<a class="btn" href="#/rosliny">Wróć do roślin</a>')];
  const s = species(p.species), es = journal().filter(e => e.plant === id), fs = list('film').filter(f => f.plant === id), own = list('task').filter(t => t.plant === id), n = everyOf(p), d = daysTo(p), bad = PROBLEMS[p.sick];
  const rows = [...(s?.tasks || []).map(([ms, t]) => [ms, t]), ...own.map(t => [t.months, t.text, t.id])];
  const T = {
    opieka: () => `${harmCard(p.species)}<section>${row('woda', 'Podlewanie', !n ? ownTime(p) ? 'Wyłączone' : EARLY.includes(p.species) ? 'Wystarcza wiosenna wilgoć' : 'Wyłączone' : !waterTime(p) ? `${inDays(n)}, ${often(p) ? 'od kwietnia do października' : 'od maja do września'}` : p.watered === today() ? 'Dziś podlane' : d <= 0 ? 'Sprawdź dziś ziemię' : `Za ${d} ${d === 1 ? 'dzień' : 'dni'}`, sw('water', p, n > 0, 'Przypominaj o podlewaniu'))}
      ${n ? `<div class="two czesto"><label class="f">Jak często<select data-every="${esc(id)}">${autoOf(p) ? `<option value="">Samo dobiera: ${inDays(autoOf(p))}</option>` : ''}${[...new Set([1, 2, 3, 4, 5, 7, 10, 14, 21, 28, n])].sort((a, b) => a - b).map(x => `<option value="${x}" ${ownTime(p) && x === n ? 'selected' : ''}>${inDays(x)}</option>`).join('')}</select></label><button data-act="calc" data-id="${esc(id)}">${p.dose ? esc(p.dose) : 'Ile wody?'}</button></div><p class="soft">${ownTime(p) ? 'Twój własny odstęp. Deszcz go nie zmienia, więc pasuje do donic.' : young(p) ? 'Młoda roślina: przez dwa lata od posadzenia potrzebuje regularnej wody. Porządny deszcz się liczy.' : `Zadomowiona roślina potrzebuje wody tylko w suszę.${p.planted ? '' : ' Jeśli rośnie krócej niż dwa lata, wpisz w edycji datę posadzenia.'}`}</p>` : ''}
      ${s ? row('praca', 'Prace sezonowe', p.quiet ? 'Nie pokazuj ich na liście' : 'Pojawiają się na liście „Do zrobienia”', sw('quiet', p, !p.quiet, 'Pokazuj prace sezonowe')) : ''}</section>
      <section><div class="head"><h2 class="lead">${ico('kalendarz')}Kalendarz prac</h2><button class="small" data-act="task" data-plant="${esc(id)}">Dodaj pracę</button></div>${rows.length ? schedule(rows) : '<p class="soft">Dla tej rośliny nie ma gotowych prac. Dodaj własne.</p>'}</section>${harmCard(p.species, true)}${planting(p.species)}`,
    zdrowie: () => bad ? `<section class="diag"><em class="sick">Rozpoznanie</em><h2>${bad[0]}</h2><p>${bad[1]}</p><h3>Co zrobić</h3><p>${bad[2]}</p><button data-act="diag" data-id="${esc(id)}" data-k="">Usuń rozpoznanie</button></section>`
      : assistant(p, s),
    dziennik: () => `<section><div class="head"><h2>Dziennik rośliny</h2><button class="small" data-act="entry" data-plant="${esc(id)}">Dodaj wpis</button></div><button class="main" data-act="snap" data-plant="${esc(id)}">${ico('aparat')}Zrób zdjęcie</button>${compare(es)}${es.length ? [...es].reverse().map(entryCard).join('') : '<p class="soft">Zrób pierwsze zdjęcie. Za rok porównasz, jak roślina urosła.</p>'}</section>`,
    opis: () => `${facts([['Gatunek', s?.name], ['Rodzaj', GROUPS[p.group]], ['Miejsce', p.place], ['Posadzona', fmt(p.planted)], ['Skąd', p.source], ['Światło', s?.light], ['Woda', s && s.water + ' potrzeby'], ['Ziemia', PLANTING[p.species]?.[2]]])}${p.notes ? `<section class="card"><h2>Notatki</h2><p class="text">${esc(p.notes)}</p></section>` : ''}${bloomBar(p.bloom, p.color)}${channels(s ? s.name : p.name)}
      <section><div class="head"><h2>Zapisane filmy</h2><button class="small" data-act="film" data-plant="${esc(id)}">Dodaj film</button></div>${fs.length ? `<div class="films">${fs.map(filmCard).join('')}</div>` : '<p class="soft">Nie ma jeszcze filmów przypiętych do tej rośliny.</p>'}</section><div class="row"><a class="btn" href="#/zielnik/${esc(p.species || p.id)}">Strona w zielniku</a><a class="btn" href="#/etykiety/${esc(id)}">Etykieta z kodem QR</a><button class="danger" data-act="del" data-id="${esc(id)}" data-what="roślinę „${esc(p.name)}”">Usuń roślinę</button></div>`,
  };
  return [hero(p, p.name, s ? s.latin || s.name : GROUPS[p.group], '#/rosliny', `<span class="dwa"><button class="round" data-act="snap" data-plant="${esc(id)}" aria-label="Zrób zdjęcie do dziennika">${ico('aparat')}</button><button class="ghost" data-act="plant" data-id="${esc(id)}">Edytuj</button></span>`, bad ? '<em class="sick">Wymaga uwagi</em>' : ''), seg('tab', tab, [['opieka', 'Opieka'], ['zdrowie', 'Zdrowie'], ['dziennik', 'Dziennik'], ['opis', 'Opis']], 'Część karty rośliny') + T[tab]()];
}

// ---------- zielnik ----------
// Jedna strona to jeden gatunek z ogrodu: okaz, etykieta i notatki pisane ręką.
const ROMAN = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];
const sheetName = g => g.v.length === 1 ? g.v[0].name : species(g.k)?.name || g.v[0].name;
function sheets() { const by = new Map(); for (const p of plants()) { const k = p.species || p.id; by.set(k, [...(by.get(k) || []), p]); } return [...by].map(([k, v]) => ({ k, v })).sort((a, b) => sheetName(a).localeCompare(sheetName(b), 'pl')); }
// Techniczne dopiski o tym, skąd jest nazwa, zostają na karcie rośliny. W zielniku są tylko prawdziwe notatki.
const TECH = /Rozpoznane ze zdjęcia przez Pl@ntNet:[^\n]*|Gatunek rozpoznany ze zdjęcia\.|Warto sprawdzić z etykietą\.|Nazwa odczytana z etykiety na zdjęciu(, warto sprawdzić)?\.|Odmiany nie (da się odczytać z etykiety|widać na zdjęciach)\.|Etykieta (na zdjęciu jest )?słabo czytelna\.|Sprawdź nazwę( odmiany)?\./g;
const handNote = p => String(p.notes || '').replace(TECH, '').replace(/ {2,}/g, ' ').trim();
function sheetHtml(g) {
  const s = species(g.k), q = PLANTING[g.k], shot = g.v.find(p => p.photo), p = shot || g.v[0], notes = g.v.filter(handNote), places = [...new Set(g.v.map(x => x.place).filter(Boolean))], ms = ALL.filter(m => g.v.some(x => (x.bloom || []).includes(m))), t = TOXIC[g.k]?.[0], since = g.v.map(x => x.planted).filter(Boolean).sort()[0];
  const pic = shot ? `<img class="odbitka" data-photo="${esc(p.photo)}" alt="${esc(p.name)}">` : engraving(g.k) ? `<img class="ryc" src="ryciny/${g.k}.jpg" alt="Rycina: ${esc(s.name)}">` : model(p, esc(p.name)) || art(p.group, p.color);
  const life = ms.length ? runsOf(ms).map(x => x.n > 11 ? 'cały rok' : x.n === 1 ? ROMAN[x.a] : `${ROMAN[x.a]}–${ROMAN[mod12(x.a + x.n - 1)]}`).join(', ') : '';
  return `<article class="kartka" data-k="${esc(g.k)}"><div class="okazik">${pic}<i class="tasma"></i><i class="tasma"></i></div>
    <button class="recznie ${notes.length ? '' : 'pusta'}" data-act="sheetnote" data-k="${esc(g.k)}" ${notes.length ? 'aria-label="Zmień notatkę"' : ''}>${notes.length ? notes.map(x => `<span>${g.v.length > 1 ? `<b>${esc(x.name)}:</b> ` : ''}${esc(handNote(x))}</span>`).join('') : 'Dopisz coś od siebie…'}</button>
    <footer><div class="stemple">${life ? `<span class="stempel">kwitnie<b>${life}</b></span>` : ''}${t ? `<span class="stempel zly">${t === 'kot' ? 'groźna dla kotów' : t === 1 ? 'lekko trująca' : 'trująca'}</span>` : ''}</div>
    <div class="etykieta"><h2>${esc(sheetName(g))}</h2>${s?.latin ? `<em>${esc(s.latin)}</em>` : ''}${places.length ? `<span>${esc(andList(places))}</span>` : ''}${since ? `<span>posadzona ${fmt(since)}</span>` : ''}${q?.[0] ? `<span>sadzić co ${q[0]}${q[1] && q[1] !== q[0] ? '–' + q[1] : ''} cm</span>` : ''}${s?.light ? `<span>${esc(s.light.toLowerCase())}</span>` : ''}</div></footer></article>`;
}
function sheetFoot(l, i) {
  const g = l[i]; return `<div class="strony"><button class="round" data-act="sheet" data-d="-1" aria-label="Poprzednia strona">‹</button><label><span>Strona ${i + 1} z ${l.length}</span><select id="spis" aria-label="Spis roślin">${l.map((x, j) => `<option value="${j}" ${j === i ? 'selected' : ''}>${esc(sheetName(x))}</option>`).join('')}</select></label><button class="round" data-act="sheet" data-d="1" aria-label="Następna strona">›</button></div>
    <div class="lista"><ul>${g.v.map(p => `<li><a href="#/roslina/${esc(p.id)}"><i style="background:${esc(p.color)}"></i><span>${esc(p.name)}${p.place ? `<em>${esc(p.place)}</em>` : ''}</span><small>Karta rośliny</small></a></li>`).join('')}</ul></div>`;
}
const sheetAt = l => { const k = location.hash.split('/')[2], i = l.findIndex(g => g.k === k); if (i >= 0) return i; const d = plantOfDay(plants())?.p; return Math.max(0, d ? l.findIndex(g => g.v.some(p => p.id === d.id)) : 0); };
function vSheets() {
  const l = sheets(), head = '<div class="bar2 flat"><a class="round" href="#/rosliny" aria-label="Wróć do roślin">‹</a><h1>Zielnik</h1><span class="round none"></span></div>';
  if (!l.length) return [head, empty('Zielnik jest jeszcze pusty', 'Każda dodana roślina dostanie tu własną stronę.', '<button class="main" data-act="plant">Dodaj roślinę</button>')];
  const i = sheetAt(l); return [head, `<div class="zielnik"><div class="tom">${sheetHtml(l[i])}</div><div class="podtom">${sheetFoot(l, i)}</div></div>`];
}
// Przewracanie: stara strona odchyla się przy grzbiecie, a pod nią leży już nowa. Wstecz odwrotnie.
function sheetTo(j, dir) {
  const l = sheets(), box = $('.tom'); if (!box || !l.length) return; j = (j + l.length) % l.length; box.querySelectorAll('.leci').forEach(e => e.remove());
  const old = box.querySelector('.kartka'), tmp = document.createElement('div'); tmp.innerHTML = sheetHtml(l[j]); const now = tmp.firstElementChild; history.replaceState(history.state, '', '#/zielnik/' + l[j].k); box.append(now); hydrate(now);
  $('.podtom').innerHTML = sheetFoot(l, j); if (!old) return; if (!moving()) return old.remove();
  const top = dir > 0 ? old : now, turn = [{ transform: 'rotateY(0)', filter: 'brightness(1)' }, { transform: 'rotateY(-75deg)', filter: 'brightness(.86)', opacity: 1, offset: .7 }, { transform: 'rotateY(-105deg)', filter: 'brightness(.8)', opacity: 0 }]; if (dir < 0) turn.reverse(), turn[1].offset = .3;
  old.classList.add('leci'); old.inert = true; top.style.zIndex = 2; const a = top.animate(turn, { duration: 520, easing: 'cubic-bezier(.4,.1,.4,1)' }); a.onfinish = a.oncancel = () => { old.remove(); now.style.zIndex = ''; };
}
const sheetGo = d => { const l = sheets(); sheetTo(sheetAt(l) + d, d); };
let sheetTouch = null;
document.addEventListener('pointerdown', e => { sheetTouch = e.isPrimary && !e.button && e.target.closest?.('.tom') ? { id: e.pointerId, x: e.clientX, y: e.clientY } : null; });
document.addEventListener('pointermove', e => { const t = sheetTouch; if (!t || t.id !== e.pointerId) return; const x = e.clientX - t.x; if (Math.abs(x) < 45 || Math.abs(x) < Math.abs(e.clientY - t.y) * 1.3) return; sheetTouch = null; swiped = Date.now(); sheetGo(x < 0 ? 1 : -1); });
for (const k of ['pointerup', 'pointercancel']) document.addEventListener(k, () => { sheetTouch = null; });
// Po przewróceniu palcem puszczenie nie otwiera notatki.
let swiped = 0; document.addEventListener('click', e => { if (Date.now() - swiped < 500 && e.target.closest?.('.tom')) { e.preventDefault(); e.stopPropagation(); } }, true);
document.addEventListener('dragstart', e => { if (e.target.closest?.('.tom')) e.preventDefault(); });
document.addEventListener('keydown', e => { if (!$('.zielnik') || dlg.open || /^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName) || e.altKey || e.ctrlKey || e.metaKey) return; if (e.key === 'ArrowRight') sheetGo(1); else if (e.key === 'ArrowLeft') sheetGo(-1); });
function noteForm(k) {
  const g = sheets().find(x => x.k === k); if (!g) return; const p = g.v.find(handNote) || g.v[0];
  open(`<form data-form="sheetnote"><h2>Notatka w zielniku</h2>${g.v.length > 1 ? `<label class="f">O której roślinie<select name="id" id="ktora">${g.v.map(x => `<option value="${esc(x.id)}" ${x === p ? 'selected' : ''}>${esc(x.name)}${x.place ? ', ' + esc(x.place) : ''}</option>`).join('')}</select></label>` : `<input type="hidden" name="id" value="${esc(p.id)}">`}<label class="f">Notatka<textarea name="notes" maxlength="3000" placeholder="Od kogo jest, jak pachnie, co się udało">${esc(p.notes)}</textarea></label><p class="soft">Ta sama notatka jest na karcie rośliny.</p>${buttons('Zapisz notatkę')}</form>`);
}

function compare(es) {
  const ph = es.flatMap(e => (e.photos || []).map(id => ({ id, date: e.date }))); const a = ph[0], b = ph.at(-1);
  if (!a || a.date === b.date) return '';
  return `<div class="card"><h3>Tak się zmienia</h3><div class="compare">${[a, b].map(x => `<figure><img data-photo="${esc(x.id)}" alt="Zdjęcie z ${fmt(x.date)}"><figcaption class="soft">${fmt(x.date)}</figcaption></figure>`).join('')}</div></div>`;
}
function entryCard(e) {
  const p = items.get(e.plant);
  return `<article class="card"><div class="head"><div><h3>${fmt(e.date)}</h3><p class="soft">${p && !p.deleted ? `<a href="#/roslina/${esc(p.id)}">${esc(p.name)}</a>` : ''}${p && !p.deleted && e.place ? ', ' : ''}${esc(e.place || '')}</p></div>
  <div class="czyny"><button class="x" data-act="entry" data-id="${esc(e.id)}">Edytuj</button><button class="x" data-act="del" data-id="${esc(e.id)}" data-what="ten wpis">Usuń</button></div></div>
  ${e.text ? `<p class="text">${esc(e.text)}</p>` : ''}${e.photos?.length ? `<div class="photos">${e.photos.map(i => `<button data-act="photo" data-id="${esc(i)}" aria-label="Powiększ zdjęcie"><img data-photo="${esc(i)}" alt="Zdjęcie z ${fmt(e.date)}"></button>`).join('')}</div>` : ''}</article>`;
}
const places = () => [...new Set([...list('plant'), ...list('entry'), ...list('bed').map(b => ({ place: b.name }))].map(i => i.place).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'pl'));
let placeFilter = '';
function vJournal() {
  const pl = places(); if (!pl.includes(placeFilter)) placeFilter = '';
  const es = journal().filter(e => !placeFilter || (e.place || items.get(e.plant)?.place) === placeFilter);
  return [title('Dziennik'), `${pl.length ? `<label class="f">Miejsce w ogrodzie<select id="place"><option value="">Cały ogród</option>${pl.map(x => `<option ${x === placeFilter ? 'selected' : ''}>${esc(x)}</option>`).join('')}</select></label>` : ''}
  ${albumYears().length ? '<div><a class="btn" href="#/album">Album roku</a></div>' : ''}${placeFilter ? compare(es) : ''}
  ${es.length ? `<section>${[...es].reverse().map(entryCard).join('')}</section>` : empty('Tu zbierze się historia ogrodu', 'Rób zdjęcia tego samego miejsca co miesiąc. Po wybraniu miejsca zobaczysz obok siebie pierwsze i najnowsze.', '<button class="main" data-act="entry">Dodaj pierwszy wpis</button>')}`];
}

function filmCard(f) {
  const p = items.get(f.plant), u = `https://www.youtube.com/watch?v=${encodeURIComponent(f.video)}`;
  return `<article class="card"><a class="thumb" href="${u}" target="_blank" rel="noopener" aria-label="Otwórz film ${esc(f.title)}"><img src="https://i.ytimg.com/vi/${encodeURIComponent(f.video)}/mqdefault.jpg" alt="" loading="lazy"></a>
  <div class="body"><h3><a href="${u}" target="_blank" rel="noopener">${esc(f.title)}</a></h3>${f.author ? `<p class="soft">${esc(f.author)}</p>` : ''}${p && !p.deleted ? `<p class="soft">Roślina: <a href="#/roslina/${esc(p.id)}">${esc(p.name)}</a></p>` : ''}${f.note ? `<p class="text">${esc(f.note)}</p>` : ''}
  <div class="czyny"><button class="x" data-act="film" data-id="${esc(f.id)}">Edytuj</button><button class="x" data-act="del" data-id="${esc(f.id)}" data-what="ten film z listy">Usuń</button></div></div></article>`;
}
function vFilms() {
  const fs = list('film').sort((a, b) => (b.added || 0) - (a.added || 0));
  return [title('Filmy'), `<section><h2>Ulubione kanały</h2><div class="chips">${CHANNELS.map(c => `<a href="${c.url}" target="_blank" rel="noopener">${esc(c.name)}</a>`).join('')}</div></section>
  ${fs.length ? `<section><h2>Zapisane</h2><div class="films">${fs.map(filmCard).join('')}</div></section>` : empty('Zapisz film, do którego chcesz wrócić', 'Wklej link i dopisz, co z niego zapamiętać. W zainstalowanej aplikacji na Androidzie możesz też w YouTube dotknąć „Udostępnij” i wybrać ogród.', '<button class="main" data-act="film">Dodaj film</button>')}`];
}

let installEvt = null, towns = [];
// Krótka lista: pod nazwą stan, po dotknięciu szczegóły. Otwarta pozycja przetrwa odświeżenie ekranu.
let setting = '';
const pos = (k, name, state, body) => `<details class="poz" name="ust" data-poz="${k}" ${setting === k ? 'open' : ''}><summary><span><strong>${name}</strong><small ${k === 'sync' ? 'class="syncskrot"' : ''}>${state}</small></span></summary><div>${body}</div></details>`;
document.addEventListener('toggle', e => { const d = e.target; if (!d.classList?.contains('poz') || !d.isConnected) return; if (d.open) setting = d.dataset.poz; else if (setting === d.dataset.poz) setting = ''; }, true);
document.addEventListener('click', e => { const a = e.target.closest?.('a[data-ust]'); if (a) setting = a.dataset.ust; });
function vSettings() {
  const last = localStorage.getItem('kopia'), demo = samples().length, c = config(), group = (n, l) => `<section class="ustaw"><h2>${n}</h2><div>${l.filter(Boolean).join('')}</div></section>`;
  return [title('Ustawienia'), [group('Ogród', [
    pos('nazwa', 'Nazwa ogrodu', esc(c.title), `<form data-form="config"><label class="f">Nazwa widoczna u góry<input name="title" maxlength="40" required value="${esc(c.title)}"></label><div><button class="main">Zapisz nazwę</button></div></form>`),
    pos('miejsce', 'Lokalizacja i pogoda', c.city ? esc(c.city) : 'Nie wskazano miejsca', `<form data-form="town"><p>${c.city ? `Ogród jest tutaj: <strong>${esc(c.city)}</strong>` : 'Wskaż, gdzie jest ogród, a zobaczysz pogodę, wschód i zachód słońca oraz ostrzeżenia o deszczu, przymrozku i upale.'}</p>${sunLine()}
  <div><button type="button" class="main" data-act="here">Użyj mojego położenia</button></div><p class="soft">Dotknij, gdy jesteś w ogrodzie. Przeglądarka zapyta o zgodę.</p><label class="f">Albo wpisz miejscowość<input name="q" required maxlength="60" autocomplete="off"></label>
  <p class="err" role="alert" hidden></p><div class="row"><button>Szukaj</button>${c.city ? '<button type="button" class="danger" data-act="notown">Usuń lokalizację</button>' : ''}</div>
  ${towns.length ? `<div class="chips">${towns.map((t, i) => `<button type="button" data-act="town" data-k="${i}">${esc(t.label)}</button>`).join('')}</div>` : ''}<p class="soft">Zapisuję tylko przybliżone położenie, z dokładnością do około 10 km. Trafia ono, tak jak wpisana nazwa miejscowości, do serwisu <a href="https://open-meteo.com/" target="_blank" rel="noopener">Open-Meteo</a>, który podaje prognozę.</p></form>`),
    pos('ruch', 'Animacje', Ruch.state(), Ruch.setting()),
    pos('dedykacja', 'Dedykacja', 'Otwórz ją jeszcze raz', '<div><button class="main" data-act="gift">Pokaż dedykację</button></div>')]),
  group('Bezpieczeństwo danych', [
    pos('kopia', 'Kopia danych', last ? `Ostatnia: ${fmt(last)}` : 'Nie masz jeszcze kopii', `<p>${window.Sync ? '' : 'Dane są zapisane tylko na tym urządzeniu. '}Zapisz kopię, żeby ich nie stracić albo przenieść je na telefon lub komputer.</p><div class="row"><button class="main" data-act="export">Zapisz kopię</button><button data-act="import">Wczytaj kopię</button></div>
  <p class="soft">Wczytanie kopii dołącza dane do obecnych. Jeśli coś zmieniło się w obu miejscach, zostaje nowsza wersja.</p>`),
    window.Sync && pos('sync', Sync.name, esc(Sync.brief()), Sync.card()),
    safe !== null && pos('ochrona', 'Ochrona danych', safe ? 'Włączona' : 'Wyłączona', `<p>${safe ? 'Przeglądarka nie usunie ogrodu sama, gdy zabraknie miejsca.' : 'Gdy zabraknie miejsca, przeglądarka może usunąć dane ogrodu.'}</p>${safe ? '' : '<div><button class="main" data-act="guard">Włącz ochronę</button></div>'}<p class="soft">Ochrona nie obejmuje zgubienia telefonu, odinstalowania ani wyczyszczenia danych przeglądarki. Kopię przechowuj też poza tym urządzeniem.</p>`)]),
  group('Dodatkowe', [
    installEvt && pos('instalacja', 'Instalacja', 'Dodaj do ekranu głównego', '<p>Dodaj aplikację do ekranu głównego, żeby otwierać ją jednym dotknięciem.</p><div><button class="main" data-act="install">Zainstaluj</button></div>'),
    demo && pos('przyklady', 'Przykładowy ogród', 'Rośliny dodane jako przykład', `<p>Usuniesz tylko to, co dodał przykład. Zostanie wszystko, co już zmieniono, także rośliny na zmienionych rabatach.</p><div class="row">${demoLeft().length ? '<button data-act="demo">Dołóż przykłady</button>' : ''}<button class="danger" data-act="undemo">Usuń przykładowe rośliny</button></div>`),
    pos('klucz', 'Rozpoznawanie roślin', plantKey() ? 'Włączone' : 'Wyłączone, potrzebny klucz', keyCard()),
    pos('ryciny', 'Źródła rycin', 'Autorzy i licencje', `<p class="soft">Ryciny są w domenie publicznej lub bez znanych ograniczeń i pochodzą z Wikimedia Commons. Niektóre przedstawiają blisko spokrewniony gatunek. Pozostałe obrazki to modele 3D narysowane dla tej aplikacji.</p><ul>${Object.entries(RYCINY).map(([id, [who, year, url, kin]]) => `<li><a href="${esc(url)}" target="_blank" rel="noopener">${esc(species(id)?.name)}</a>: ${esc([who, year].filter(Boolean).join(', ') || 'autor nieopisany w źródle')}${kin ? ` (na rycinie ${esc(kin)})` : ''}</li>`).join('')}${Warzywa.sources()}</ul>`)])].join('')];
}

function render(focus) {
  if (drag) return; const side = $('.bedwrap')?.scrollLeft || 0;
  const [, r = 'dzis', id] = location.hash.split('/');
  const V = { pory: () => vSeasons(id), zielnik: vSheets, spacer: vWalk, dzis: vToday, rosliny: vPlants, roslina: () => vPlant(id), odkrywaj: vExplore, gatunek: () => vSpecies(id), plan: vPlan, rabata: () => vBed(id), zakupy: () => vShop(id), album: () => vAlbum(id), etykiety: () => vTags(id), dziennik: vJournal, filmy: vFilms, ustawienia: vSettings };
  const v = $('#view'), h = $('#title'), [head, body] = (V[r] || vToday)(); document.body.classList.toggle('hero-on', head.startsWith('<div class="hero')); h.innerHTML = head; v.innerHTML = body; hydrate(h); hydrate(v); if (side && $('.bedwrap')) $('.bedwrap').scrollLeft = side; if (r === 'odkrywaj') shelfShow();
  // Dotknięta roślina ma się przesuwać, a nie przewijać stronę.
  $('[data-bed]')?.addEventListener('touchstart', e => { if (moveOn && e.target.closest('[data-spot]')) e.preventDefault(); }, { passive: false });
  document.body.classList.toggle('bed-on', r === 'rabata'); document.body.classList.toggle('bez-plusa', ['zakupy', 'ustawienia', 'filmy'].includes(r));
  const on = { pory: 'plan', zielnik: 'dzis', spacer: 'dzis', rosliny: 'dzis', roslina: 'dzis', gatunek: 'odkrywaj', rabata: 'plan', zakupy: 'plan', album: 'dziennik', etykiety: 'dzis' }[r] || (V[r] ? r : 'dzis');
  document.querySelectorAll('[data-nav]').forEach(a => a.dataset.nav === on ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  const now = new Date().getMonth() + 1, left = plants().length ? topJobs().filter(t => !t.done).length : 0, b = $('#left');
  b.textContent = left; b.hidden = !left;
  const c = config(); $('#brand').textContent = document.title = c.title;
  document.body.classList.remove('w-dol'); wxPill();
  if (focus) { scrollTo(0, 0); v.focus({ preventScroll: true }); if (r === 'ustawienia' && setting) $(`[data-poz=${setting}]`)?.scrollIntoView(); }
  Ruch.after(focus, V[r] ? r : 'dzis'); Mapa.after(); if ($('.rok')) wheelPaint(wheelM); if ($('.sezony')) seasonPaint();
}
// Kółko myszy przesuwa w bok paski, które nie mieszczą się na szerokość.
document.addEventListener('wheel', e => { const r = e.target.closest?.('.rzad'); if (!r || e.ctrlKey || Math.abs(e.deltaX) > Math.abs(e.deltaY) || r.scrollWidth - r.clientWidth < 4) return; e.preventDefault(); r.scrollLeft += Math.sign(e.deltaY) * Math.max(90, Math.abs(e.deltaY)); }, { passive: false });
// Przycisk „+” chowa się przy przewijaniu w dół, a wraca przy ruchu w górę.
let lastY = 0; addEventListener('scroll', () => { const y = Math.max(0, scrollY), d = y - lastY; if (Math.abs(d) < 8) return; document.body.classList.toggle('w-dol', d > 0 && y > 60); lastY = y; }, { passive: true });
let tt; function toast(t, back) {
  const e = $('#toast'), hide = () => { e.classList.remove('on', 'cofka'); e.querySelector('button')?.remove(); }; clearTimeout(tt); hide(); e.textContent = t;
  if (back) { const b = document.createElement('button'); b.type = 'button'; b.textContent = 'Cofnij'; b.onclick = () => { clearTimeout(tt); hide(); Promise.resolve().then(back).catch(fail); }; e.append(b); e.classList.add('cofka'); }
  e.classList.add('on'); tt = setTimeout(hide, back ? 10000 : 3500);
}

// ---------- formularze ----------
const dlg = $('#dlg');
function open(html, cls = '') { dlg.className = cls; dlg.innerHTML = html; hydrate(dlg); if (!dlg.open) dlg.showModal(); dlg.scrollTop = 0; }
const buttons = t => `<p class="err" role="alert" hidden></p><div class="row"><button class="main" type="submit">${t}</button><button type="button" data-act="close">Anuluj</button></div>`;
const plantSelect = sel => `<label class="f">Roślina<select name="plant"><option value="">Bez konkretnej rośliny</option>${plants().map(p => `<option value="${esc(p.id)}" ${p.id === sel ? 'selected' : ''}>${esc(p.name)}</option>`).join('')}</select></label>`;
const placeInput = v => `<label class="f">Miejsce w ogrodzie<input name="place" list="places" maxlength="60" placeholder="np. rabata przy tarasie" value="${esc(v)}"><datalist id="places">${places().map(p => `<option value="${esc(p)}">`).join('')}</datalist></label>`;
const monthPick = (sel, t) => `<fieldset><legend>${t}</legend><div class="mpick">${ALL.map(m => `<label><input type="checkbox" name="m" value="${m}" ${sel.includes(m) ? 'checked' : ''}>${MS[m]}</label>`).join('')}</div></fieldset>`;

function plantForm(id) {
  const p = items.get(id) || { group: 'bylina', color: '#c9568c', bloom: [] };
  open(`<form data-form="plant" data-id="${esc(id || '')}" data-now="${esc(p.species || '')}"><h2>${id ? 'Edytuj roślinę' : 'Dodaj roślinę'}</h2>
  <label class="f">Nazwa lub odmiana<input name="name" required maxlength="80" list="nazwy" autocomplete="off" placeholder="np. Hortensja Limelight" value="${esc(p.name)}"><datalist id="nazwy">${[...CATALOG].sort(byName).map(c => `<option value="${esc(c.name)}">`).join('')}</datalist></label>
  <div id="kindhelp" role="status"></div>
  <details class="wiecej" ${id ? 'open' : ''}><summary>Więcej szczegółów</summary><div>
  <label class="f">Gatunek<select name="species"><option value="">Inna, nie ma jej na liście</option>${Object.entries(GROUPS).map(([g, n]) => { const c = CATALOG.filter(x => x.group === g).sort(byName); return c.length ? `<optgroup label="${n}">${c.map(x => `<option value="${x.id}" ${x.id === p.species ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</optgroup>` : ''; }).join('')}</select></label>
  ${placeInput(p.place)}
  <label class="f">Zdjęcie<input type="file" name="photo" accept="image/*"></label>
  <label class="f">Data posadzenia<input type="date" name="planted" value="${esc(p.planted)}"></label>
  <label class="f">Skąd jest<input name="source" maxlength="80" placeholder="np. szkółka, prezent od mamy" value="${esc(p.source)}"></label>
  <label class="f">Rodzaj<select name="group">${Object.entries(GROUPS).map(([g, n]) => `<option value="${g}" ${g === p.group ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
  ${monthPick(p.bloom || [], 'Kiedy kwitnie')}
  <label class="f">Kolor kwiatów lub liści<input type="color" name="color" value="${esc(p.color)}"></label>
  <label class="f">Notatki<textarea name="notes" maxlength="3000">${esc(p.notes)}</textarea></label></div></details>${buttons('Zapisz roślinę')}</form>`);
  if (id && !p.species) plantHint($('form', dlg), true);
}
function entryForm(id, plant) {
  const e = items.get(id) || { date: today(), plant };
  open(`<form data-form="entry" data-id="${esc(id || '')}"><h2>${id ? 'Edytuj wpis' : 'Nowy wpis'}</h2>
  <label class="f">${id ? 'Dodaj kolejne zdjęcia' : 'Zdjęcia'}<input type="file" name="photos" accept="image/*" multiple></label>
  ${e.photos?.length ? `<fieldset><legend>Zaznacz zdjęcia do usunięcia</legend><div class="photos">${e.photos.map((i, n) => `<label><img data-photo="${esc(i)}" alt="Zdjęcie ${n + 1}"><input type="checkbox" name="rm" value="${esc(i)}" aria-label="Usuń zdjęcie ${n + 1}"></label>`).join('')}</div></fieldset>` : ''}
  <label class="f">Co się dzieje w ogrodzie<textarea name="text" maxlength="5000">${esc(e.text)}</textarea></label>
  <label class="f">Data<input type="date" name="date" required value="${esc(e.date)}"></label>${plantSelect(e.plant)}${placeInput(e.place)}${buttons('Zapisz wpis')}</form>`);
}
function filmForm(id, plant, url = '', title = '') {
  const f = items.get(id) || { plant, title };
  open(`<form data-form="film" data-id="${esc(id || '')}"><h2>${id ? 'Edytuj film' : 'Dodaj film'}</h2>
  <label class="f">Link z YouTube<input name="url" required inputmode="url" value="${esc(f.video ? 'https://youtu.be/' + f.video : url)}"></label>
  <label class="f">Tytuł<input name="title" maxlength="200" placeholder="Zostaw puste, spróbuję go pobrać" value="${esc(f.title)}"></label>
  ${plantSelect(f.plant)}<label class="f">Co zapamiętać<textarea name="note" maxlength="3000">${esc(f.note)}</textarea></label>${buttons('Zapisz film')}</form>`);
}
function taskForm(plant) {
  open(`<form data-form="task"><h2>Dodaj własną pracę</h2><label class="f">Co zrobić<input name="text" required maxlength="300"></label>${plantSelect(plant)}${monthPick([when === 'dalej' ? month : new Date().getMonth() + 1], 'W których miesiącach, co roku')}${buttons('Zapisz pracę')}</form>`);
}
let idFile = null;
const plantKey = () => localStorage.getItem('plantnet') || '';
function identifyForm() {
  idFile = null; idRun++; const key = plantKey(), g = '<p class="soft">Obiektyw Google: na telefonie wybierz w menu udostępniania aplikację Google. Zdjęcie trafi tam dopiero, gdy je wyślesz.</p>';
  open(`<form><h2>Rozpoznaj roślinę</h2><p>Zrób wyraźne zdjęcie z bliska, najlepiej kwiatu. Dobry jest też liść lub owoc.</p><label class="f">Zdjęcie<input type="file" name="idphoto" accept="image/*"></label><div id="idnext" class="menu" hidden><img class="preview" alt="Wybrane zdjęcie">${key ? '<button type="button" class="main" data-act="idrun">Rozpoznaj</button><p class="soft">Zdjęcie zostanie wysłane do serwisu Pl@ntNet, bez informacji o miejscu.</p>' : ''}<div id="idres" role="status"></div><button type="button" ${key ? '' : 'class="main"'} data-act="lens">Sprawdź w Obiektywie Google</button><button type="button" data-act="idadd">Dodaj roślinę z tym zdjęciem</button>${g}</div>${key ? '' : '<p class="soft">Aplikacja może rozpoznawać rośliny sama. <a href="#/ustawienia" data-ust="klucz">Włącz to w Ustawieniach</a>.</p>'}<button type="button" data-act="close">Anuluj</button></form>`);
}
// Nazwy z Pl@ntNet, które w katalogu są pod starszą lub inną nazwą łacińską.
const SYN = { 'salvia yangii': 'perovskia atriplicifolia', 'salvia abrotanoides': 'perovskia atriplicifolia', 'cenchrus alopecuroides': 'pennisetum alopecuroides', 'cenchrus purpurascens': 'pennisetum alopecuroides', 'stipa tenuissima': 'nassella tenuissima', 'sedum spectabile': 'hylotelephium spectabile', 'hylotelephium telephium': 'hylotelephium spectabile', 'potentilla fruticosa': 'dasiphora fruticosa', 'hydrangea anomala': 'hydrangea petiolaris', 'eriocapitella hupehensis': 'anemone hupehensis', 'eriocapitella japonica': 'anemone hupehensis', 'anemone scabiosa': 'anemone hupehensis', 'aster': 'symphyotrichum', 'eupatorium rugosum': 'ageratina altissima' };
// same: ten sam gatunek albo rodzaj opisany w katalogu ogólnie. near: inny gatunek z tego samego rodzaju.
function fromLatin(name) {
  const w = plain(name).split(' '), two = SYN[w.slice(0, 2).join(' ')] || [SYN[w[0]] || w[0], w[1] || ''].join(' '), [g, sp] = two.split(' ');
  const mine = CATALOG.map(c => [c, plain(c.latin).split(' ')]).filter(([, l]) => l[0] === g), loose = l => !l[1] || /^\d/.test(l[1]);
  return { same: mine.filter(([, l]) => loose(l) || l[1] === sp).map(x => x[0]), near: mine.filter(([, l]) => !loose(l) && l[1] !== sp).map(x => x[0]) };
}
let idRun = 0, idHits = [];
async function idSend() {
  const run = ++idRun, box = $('#idres'), btn = $('[data-act=idrun]'), say = t => { if (run === idRun && box.isConnected) box.innerHTML = `<p class="warn">${esc(t)}</p>`; }; btn.disabled = true; box.innerHTML = '<p>Rozpoznaję…</p>';
  try {
    let bmp; try { bmp = await createImageBitmap(idFile, { imageOrientation: 'from-image' }); } catch { return say('Nie udało się odczytać tego zdjęcia. Wybierz plik JPG lub PNG.'); }
    // Obraz jest rysowany od nowa, więc dane z aparatu (miejsce, data) nie są wysyłane.
    const k = Math.min(1, 1280 / Math.min(bmp.width, bmp.height), 2400 / Math.max(bmp.width, bmp.height)), c = document.createElement('canvas'); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k); c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height); bmp.close();
    const f = new FormData(); f.append('images', await new Promise(ok => c.toBlob(ok, 'image/jpeg', .9)), 'roslina.jpg'); f.append('organs', 'auto');
    let res; try { res = await fetch('https://my-api.plantnet.org/v2/identify/all?lang=pl&nb-results=5&api-key=' + encodeURIComponent(plantKey()), { method: 'POST', body: f, signal: AbortSignal.timeout(40000) }); }
    catch (x) { return say(!navigator.onLine ? 'Nie ma internetu. Spróbuj, gdy wróci.' : x.name === 'TimeoutError' ? 'Pl@ntNet nie odpowiada. Spróbuj za chwilę.' : 'Nie udało się połączyć z Pl@ntNet. Sprawdź internet, a potem w ustawieniach klucza na stronie Pl@ntNet, czy dopisany jest adres ' + location.origin); }
    if (!res.ok) return say({ 401: 'Pl@ntNet nie przyjmuje klucza. Sprawdź go w Ustawieniach.', 403: 'Pl@ntNet nie przyjmuje klucza. Sprawdź go w Ustawieniach oraz to, czy dopisany jest adres ' + location.origin, 404: 'Nie widać tu rośliny. Zrób zdjęcie z bliska, jednego kwiatu albo liścia.', 413: 'Zdjęcie jest za duże.', 429: 'Wykorzystano dzisiejszy limit rozpoznań. Jutro znowu zadziała.' }[res.status] || 'Pl@ntNet ma teraz kłopot. Spróbuj za chwilę.');
    const j = await res.json(); if (run !== idRun || !box.isConnected) return;
    const big = t => t ? t[0].toLocaleUpperCase('pl') + t.slice(1) : '';
    idHits = (Array.isArray(j.results) ? j.results : []).filter(x => x?.species?.scientificNameWithoutAuthor && x.score >= .01).slice(0, 5).map(x => { const latin = String(x.species.scientificNameWithoutAuthor).slice(0, 80), m = fromLatin(latin); return { latin, ...m, score: x.score, name: m.same.length === 1 ? m.same[0].name : big(String(x.species.commonNames?.[0] || latin).slice(0, 80)) }; });
    if (!idHits.length) return say('Nie udało się rozpoznać rośliny. Spróbuj z innym zdjęciem.');
    box.innerHTML = `<h3>Która to roślina?</h3>${idHits[0].score < .3 ? '<p class="soft">Pl@ntNet nie ma pewności. Zdjęcie kwiatu z bliska może pomóc.</p>' : ''}<div class="hits">${idHits.map((h, i) => `<button type="button" data-act="idpick" data-k="${i}"><span><strong>${esc(h.name)}</strong><small><em>${esc(h.latin)}</em>${h.same.length ? ', są porady' : ''}</small></span><b>${h.score < .01 ? 1 : Math.round(h.score * 100)}%</b></button>`).join('')}</div><p class="soft">Rozpoznaje <a href="https://plantnet.org/" target="_blank" rel="noopener">Pl@ntNet</a>. Procent to pewność rozpoznania. Odmiany serwis nie podaje.</p>`;
    box.scrollIntoView({ block: 'nearest', behavior: moving() ? 'smooth' : 'auto' });
  } finally { if (run === idRun) btn.disabled = false; }
}
function idPick(i) {
  const h = idHits[i], t = new DataTransfer(); t.items.add(idFile); plantForm(); const f = $('[data-form=plant]', dlg), box = $('#kindhelp'); $('.wiecej', dlg).open = true; f.photo.files = t.files; f.name.value = h.name;
  f.notes.value = `Rozpoznane ze zdjęcia przez Pl@ntNet: ${h.latin}, pewność ${Math.round(h.score * 100)}%.`;
  const chips = (l, text) => `<p class="soft">${text}</p><div class="chips">${l.slice(0, 8).map(x => `<button type="button" data-act="kindis" data-k="${x.id}">${esc(x.name)}</button>`).join('')}</div>`;
  if (h.same.length === 1) ACT.kindis({ k: h.same[0].id }); else box.innerHTML = h.same.length ? chips(h.same, 'Który to gatunek? Dzięki temu pojawią się porady i prace.') : h.near.length ? chips(h.near, 'Tego gatunku nie ma w katalogu. Możesz użyć porad dla spokrewnionego:') : '<p class="soft">Tego gatunku nie ma w katalogu. Roślina zapisze się bez gotowych porad. Możesz niżej wybrać podobny gatunek.</p>';
}
const keyCard = () => `<form data-form="plantkey"><p>${plantKey() ? 'Aplikacja sama rozpozna roślinę ze zdjęcia.' : 'Po wpisaniu darmowego klucza Pl@ntNet aplikacja sama rozpozna roślinę ze zdjęcia, do 500 razy dziennie.'}</p>
  <details class="wiecej"><summary>Jak zdobyć klucz</summary><ol><li>Załóż konto na <a href="https://my.plantnet.org/signup" target="_blank" rel="noopener">my.plantnet.org</a>.</li><li>Otwórz <a href="https://my.plantnet.org/settings/api-key" target="_blank" rel="noopener">ustawienia klucza</a> i utwórz klucz.</li><li>Zaznacz „expose my API key”.</li><li>W polu „Authorized domains” dopisz <strong class="adres">${esc(location.origin)}</strong> i zapisz.</li><li>Skopiuj klucz i wklej go poniżej.</li></ol></details>
  <label class="f">Klucz Pl@ntNet<input type="password" name="key" required maxlength="100" autocomplete="off" spellcheck="false" placeholder="${plantKey() ? 'Klucz jest zapisany' : 'Wklej klucz'}"></label><p class="err" role="alert" hidden></p>
  <div class="row"><button class="main">Zapisz klucz</button>${plantKey() ? '<button type="button" class="danger" data-act="nokey">Usuń klucz</button>' : ''}</div>
  <p class="soft">Klucz zostaje tylko na tym urządzeniu i nie trafia do kopii danych. Zdjęcie jest wysyłane dopiero po dotknięciu „Rozpoznaj”. Rozpoznawanie roślin opiera się na <a href="https://my.plantnet.org/" target="_blank" rel="noopener">Pl@ntNet API</a>.</p></form>`;
function calcForm(id) {
  open(`<form class="calc" data-form="calc" data-id="${esc(id)}"><div class="drop"><svg viewBox="0 0 24 32" aria-hidden="true"><path d="M12 1c7 10 11 14 11 20a11 11 0 01-22 0C1 15 5 11 12 1z"/></svg></div><h2>Ile wody?</h2>
  <label class="f">Gdzie rośnie<select name="kind"><option value="rabata">W ziemi</option><option value="donica">W donicy</option></select></label>
  <div class="two" data-for="rabata"><label class="f">Powierzchnia, m²<input type="number" name="m2" min="0.1" max="500" step="0.1" value="0.5"></label></div>
  <div class="two" data-for="donica" hidden><label class="f">Średnica, cm<input type="number" name="d" min="5" max="200" value="30"></label><label class="f">Wysokość, cm<input type="number" name="h" min="5" max="200" value="30"></label></div>
  <p class="mid">Ta roślina potrzebuje</p><output></output><p class="mid">na jedno podlewanie</p><p class="soft">To szacunek: około 15 l na m² rabaty lub jedna piąta objętości donicy. Podlewaj, gdy wierzchnia warstwa ziemi przeschnie. Donica musi mieć otwory.</p>${buttons('Zapisz wynik')}</form>`); calc();
}
function calc() {
  const f = $('.calc'), pot = f.kind.value === 'donica', l = pot ? Math.PI * (f.d.value / 2) ** 2 * f.h.value / 1000 * .2 : f.m2.value * 15;
  f.querySelectorAll('[data-for]').forEach(x => x.hidden = x.dataset.for !== f.kind.value);
  return $('output', f).textContent = !(l > 0) ? '–' : l < 1 ? `≈ ${Math.max(50, Math.round(l * 20) * 50)} ml` : `≈ ${(l < 10 ? Math.round(l * 2) / 2 : Math.round(l)).toLocaleString('pl')} l`;
}
function videoId(s) {
  const m = String(s).match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:[^#\s]*&)?v=|shorts\/|live\/|embed\/))([\w-]{11})(?![\w-])/); return m && m[1];
}

// Formularz w okienku, które w trakcie zapisu zamknięto albo zastąpiono innym, nie może już nic zapisać.
const STOP = Symbol('anulowano'), shut = f => !f.isConnected || dlg.contains(f) && !dlg.open;
const SUBMIT = {
  async plant(f, d, id) {
    const old = items.get(id) || {}, file = f.photo.files[0], photo = file ? await addPhoto(file) : old.photo;
    if (shut(f)) { if (file) await dropPhotos([photo]); return STOP; }
    const p = await save({ ...old, id: id || uid(), type: 'plant', species: d.get('species'), name: d.get('name').trim(), place: d.get('place').trim(), planted: d.get('planted'), source: d.get('source').trim(), group: d.get('group'), color: d.get('color'), bloom: d.getAll('m').map(Number), notes: d.get('notes').trim(), photo });
    if (file && old.photo) await dropPhotos([old.photo]);
    toast('Zapisano roślinę'); if (!id) only = ''; if (!id) location.hash = '#/roslina/' + p.id;
  },
  async entry(f, d, id) {
    const old = items.get(id) || {}, rm = d.getAll('rm'), keep = (old.photos || []).filter(i => !rm.includes(i)), files = [...f.photos.files], text = d.get('text').trim();
    if (!text && !files.length && !keep.length) throw new Error('Dodaj zdjęcie albo napisz kilka słów.');
    const had = keep.length; for (const x of files) { keep.push(await addPhoto(x)); if (shut(f)) { await dropPhotos(keep.slice(had)); return STOP; } }
    await save({ ...old, id: id || uid(), type: 'entry', text, date: d.get('date'), plant: d.get('plant'), place: d.get('place').trim(), photos: keep });
    await dropPhotos(rm); toast('Zapisano wpis');
  },
  async film(f, d, id) {
    const video = videoId(d.get('url')); if (!video) throw new Error('To nie wygląda na link do filmu z YouTube. Skopiuj go przyciskiem „Udostępnij”.');
    const old = items.get(id) || {}; let title = d.get('title').trim(), author = old.video === video ? old.author : '';
    if (!title || !author) try {
      const r = await fetch(`https://www.youtube.com/oembed?format=json&url=${encodeURIComponent('https://www.youtube.com/watch?v=' + video)}`, { signal: AbortSignal.timeout(6000) });
      if (r.ok) { const j = await r.json(); title ||= j.title; author = j.author_name; }
    } catch { /* bez internetu tytuł wpisuje się ręcznie */ }
    if (shut(f)) return STOP;
    if (!title) throw new Error('Nie udało się pobrać tytułu. Wpisz go ręcznie.');
    await save({ ...old, id: id || uid(), type: 'film', added: old.added || Date.now(), video, title, author, plant: d.get('plant'), note: d.get('note').trim() }); toast('Zapisano film');
  },
  async sheetnote(f, d) { const p = items.get(d.get('id')); if (!p || p.deleted) throw new Error('Tej rośliny już nie ma.'); await save({ ...p, notes: d.get('notes').trim() }); toast('Zapisano notatkę'); },
  async task(f, d) {
    const months = d.getAll('m').map(Number); if (!months.length) throw new Error('Zaznacz co najmniej jeden miesiąc.');
    await save({ id: uid(), type: 'task', text: d.get('text').trim(), plant: d.get('plant'), months }); toast('Dodano pracę');
  },
  async calc(f, d, id) { const t = calc(); if (t === '–') throw new Error('Wpisz wymiary.'); await save({ ...items.get(id), dose: t }); toast('Zapisano ilość wody'); },
  async plantkey(f, d) {
    const k = d.get('key').trim(); if (!/^[\w-]{8,100}$/.test(k)) throw new Error('To nie wygląda na klucz. Skopiuj go w całości, bez spacji.');
    localStorage.setItem('plantnet', k); toast('Klucz zapisany. Rozpoznawanie jest włączone.');
  },
  async town(f, d) {
    let j; try { j = await (await fetch('https://geocoding-api.open-meteo.com/v1/search?count=6&language=pl&name=' + encodeURIComponent(d.get('q').trim()), { signal: AbortSignal.timeout(8000) })).json(); } catch { throw new Error('Nie udało się połączyć. Sprawdź internet.'); }
    towns = (j.results || []).map(t => ({ city: t.name, lat: +t.latitude.toFixed(1), lon: +t.longitude.toFixed(1), label: [t.name, t.admin2, t.admin1, t.country_code].filter(Boolean).join(', ') }));
    if (!towns.length) throw new Error('Nie znam takiej miejscowości. Spróbuj większej w pobliżu.');
  },
  async config(f, d) { await save({ ...config(), title: d.get('title').trim() || 'Mój ogród' }); toast('Zapisano nazwę'); },
};

// ---------- kopia ----------
const toData = b => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = () => no(r.error); r.readAsDataURL(b); });
async function exportAll() {
  toast('Przygotowuję kopię…');
  const parts = [`{"app":"moj-ogrod","version":1,"items":${JSON.stringify([...items.values()])},"photos":[`];
  const keys = await req(db.transaction('photos').objectStore('photos').getAllKeys()); let n = 0;
  for (const k of keys) { const p = await req(db.transaction('photos').objectStore('photos').get(k)); parts.push((n++ ? ',' : '') + JSON.stringify({ id: p.id, data: await toData(p.blob) })); }
  parts.push(']}');
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(parts, { type: 'application/json' })); a.download = `ogrod-kopia-${today()}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60000);
  localStorage.setItem('kopia', today()); toast('Kopia zapisana w pobranych plikach'); render();
}
// Kopia to plik z zewnątrz, więc każde pole sprawdzamy, zanim trafi do bazy.
function clean(i) {
  if (!i || typeof i.id !== 'string' || !['plant', 'entry', 'film', 'task', 'config', 'done', 'bed', 'map', 'vbed', 'veg'].includes(i.type) || !Number.isFinite(i.updated)) return null;
  if (i.deleted) return { id: i.id, type: i.type, deleted: true, updated: i.updated };
  const o = { id: i.id, type: i.type, updated: i.updated };
  for (const k of ['name', 'place', 'planted', 'source', 'group', 'notes', 'photo', 'species', 'text', 'date', 'plant', 'video', 'title', 'author', 'note', 'watered', 'wateredPrev', 'dose', 'city']) if (typeof i[k] === 'string') o[k] = i[k];
  for (const k of ['bloom', 'months']) if (Array.isArray(i[k])) o[k] = i[k].filter(m => ALL.includes(m));
  for (const k of ['hide', 'got', 'extra']) if (Array.isArray(i[k])) { const a = i[k].filter(x => typeof x === 'string').slice(0, 500); if (a.length) o[k] = a; }
  if (Array.isArray(i.photos)) o.photos = i.photos.filter(x => typeof x === 'string');
  for (const k of ['added', 'every', 'lat', 'lon']) if (Number.isFinite(i[k])) o[k] = i[k];
  if (o.type === 'config' && Warzywa.FROST.includes(i.frost)) o.frost = i.frost;
  if (o.type === 'vbed' || o.type === 'veg') { const v = Warzywa.clean(i); return v ? { id: o.id, type: o.type, updated: o.updated, ...v } : null; }
  if (i.quiet === true) o.quiet = true; if (Object.hasOwn(PROBLEMS, i.sick)) o.sick = i.sick; if (i.demo) o.demo = true;
  if (o.type === 'plant') { if (!o.name) return null; o.color = /^#[0-9a-f]{6}$/i.test(i.color) ? i.color : '#c9568c'; o.bloom ||= []; if (!GROUPS[o.group]) o.group = 'bylina'; }
  if (o.type === 'map') { const m = i.id === 'mapa' && Mapa.clean(i); return m ? Object.assign(o, m) : null; }
  if (o.type === 'bed') {
    if (!o.name || !Number.isFinite(i.w) || !Number.isFinite(i.h)) return null; const lim = v => Math.round(Math.max(30, Math.min(3000, v)));
    o.w = lim(i.w); o.h = lim(i.h); o.shape = i.shape === 'oval' ? 'oval' : 'rect'; if (i.edge === 'kostka') o.edge = 'kostka'; else delete o.edge;
    if (i.shape === 'free' && Array.isArray(i.pts) && i.pts.length > 3 && i.pts.length <= 60 && i.pts.every(p => Array.isArray(p) && Number.isFinite(p[0]) && Number.isFinite(p[1]))) { const a = i.pts.map(p => [Math.max(0, Math.min(o.w, p[0])), Math.max(0, Math.min(o.h, p[1]))]), s = turned(curve(a)); if (Math.abs(s) > 500) { o.shape = 'free'; o.pts = s < 0 ? a.reverse() : a; } }
    const str = v => typeof v === 'string' ? v : '';
    o.spots = (Array.isArray(i.spots) ? i.spots : []).slice(0, 300).filter(s => s && typeof s.id === 'string' && Number.isFinite(s.x) && Number.isFinite(s.y)).map(s => ({ id: s.id, plant: str(s.plant), species: str(s.species), ...keep(o, s.x, s.y, 1), n: Math.max(1, Math.min(99, Math.round(Number(s.n)) || 1)), ...(Number.isFinite(s.size) && s.size !== 1 ? { size: Math.max(.5, Math.min(2, s.size)) } : {}) }));
  }
  if (o.type === 'entry' && !/^\d{4}-\d\d-\d\d$/.test(o.date) || o.type === 'film' && !/^[\w-]{11}$/.test(o.video) || o.type === 'task' && !(o.text && o.months) || o.type === 'config' && !o.title) return null;
  return o;
}
async function importAll(file) {
  let j; try { j = JSON.parse(await file.text()); } catch { /* komunikat niżej */ }
  if (j?.app !== 'moj-ogrod' || !Array.isArray(j.items) || !Array.isArray(j.photos)) return toast('To nie jest kopia tej aplikacji');
  // Mapa przykładowa, usunięta albo pusta (najwyżej domyślny dom) nie blokuje mapy z kopii, nawet gdy jest nowsza.
  const bare = m => !m.beds?.length && (m.things || []).length < 2 && (m.things || []).every(t => t.kind === 'dom' && !t.plan), free = i => { const h = items.get(i.id); return i.type === 'map' && !i.deleted && h && (h.demo || h.deleted || bare(h) && !bare(i)); }, fresh = j.items.map(clean).filter(i => i && (free(i) || !(items.get(i.id)?.updated >= i.updated)));
  const want = new Set(fresh.flatMap(photoIds)), photos = [];
  for (const p of j.photos) if (want.has(p?.id) && /^data:image\/(jpeg|png|webp);base64,/.test(p.data)) photos.push({ id: p.id, blob: await (await fetch(p.data)).blob() });
  const replaced = fresh.flatMap(i => photoIds(items.get(i.id) || {}));
  await write('photos', s => photos.forEach(p => s.put(p)));
  await write('items', s => fresh.forEach(i => s.put(i)));
  fresh.forEach(i => items.set(i.id, i)); await dropPhotos(replaced); render();
  toast(fresh.length ? `Wczytano zmiany: ${fresh.length}` : 'Wszystko jest już aktualne');
}

// ---------- zdarzenia ----------
async function demo() {
  for (const [sid, name, place, color] of demoLeft()) { const s = species(sid); await save({ id: uid(), type: 'plant', demo: true, species: sid, name, place, group: s.group, color: color || s.color, bloom: s.bloom }, true); }
  if (!beds().length) { const name = 'Rabata przy tarasie', n = { tulipan: 12, czosnek: 5, szalwia: 3, jezowka: 3, kocimietka: 2 }; await save(arrange({ id: uid(), type: 'bed', demo: true, name, w: 420, h: 220, shape: 'rect', spots: [] }, plants().filter(p => p.demo && p.place === name).map(p => ({ ...newSpot(p), n: n[p.species] || 1 }))), true); }
  await Mapa.demo();
  toast('Dodano przykładowe rośliny. Usuniesz je w ustawieniach.');
}
// Przykłady do usunięcia: nietknięte i takie, których nie używa nic własnego (rabata, wpis, film, praca).
function samples() {
  const all = [...items.values()].filter(i => !i.deleted), used = new Set(all.filter(i => !i.demo).flatMap(i => [i.plant, ...(i.spots || []).map(s => s.plant)]));
  return all.filter(i => i.demo && !used.has(i.id));
}
const ACT = {
  plant: d => plantForm(d.id), entry: d => entryForm(d.id, d.plant), film: d => filmForm(d.id, d.plant), task: d => taskForm(d.plant), close: () => dlg.close(),
  quick: async d => { const s = species(d.id); await save({ id: uid(), type: 'plant', species: s.id, name: s.name, place: '', group: s.group, color: s.color, bloom: s.bloom }); only = ''; if (location.hash === '#/odkrywaj') render(); else location.hash = '#/rosliny'; toast(`Dodano: ${s.name}`); guard(true); },
  when: d => { when = d.k; render(); scrollTo(0, 0); $(`[data-act=when][data-k="${when}"]`)?.focus({ preventScroll: true }); }, tab: d => { tab = d.k; part = ''; render(); $(`[data-k="${tab}"]`).focus({ preventScroll: true }); },
  snap, add: () => open(`<div class="menu"><h2>Co dodać?</h2><button data-act="plant">${ico('ogrod')}Roślinę</button><button data-act="identify">${ico('skan')}Rozpoznaj roślinę ze zdjęcia</button><button data-act="entry">${ico('kalendarz')}Wpis do dziennika</button><button data-act="task">${ico('praca')}Własną pracę</button><button data-act="bed">${ico('miejsce')}Rabatę na planie</button><button data-act="film">${ico('film')}Film z YouTube</button><button class="close" data-act="close">Anuluj</button></div>`),
  identify: identifyForm, calc: d => calcForm(d.id), noalert: () => { localStorage.setItem('alert', today()); render(); },
  only: d => { only = d.k; document.querySelectorAll('[data-act=only]').forEach(b => b.setAttribute('aria-pressed', b.dataset.k === only)); $('#grid').innerHTML = plantGrid(); hydrate($('#grid')); },
  waterall: async () => { await waterMany(thirsty(), true); render(); toast('Podlane'); },
  part: d => { part = part === d.k ? '' : d.k; render(); $('.part[data-k="' + d.k + '"]')?.focus({ preventScroll: true }); $('#odp')?.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); },
  diag: async d => { part = ''; await save({ ...items.get(d.id), sick: d.k }); render(); },
  here: async () => {
    toast('Sprawdzam położenie…'); let p; try { p = await here(); } catch (e) { return toast(e.code === 1 ? 'Brak zgody na położenie. Wpisz miejscowość.' : 'Nie udało się ustalić położenia. Wpisz miejscowość.'); }
    towns = []; await save({ ...config(), city: 'Ogród', lat: +p.latitude.toFixed(1), lon: +p.longitude.toFixed(1) }); render(); toast('Lokalizacja ogrodu zapisana'); await weather();
  },
  town: async d => { const { city, lat, lon } = towns[d.k]; towns = []; await save({ ...config(), city, lat, lon }); render(); toast(`Lokalizacja ogrodu: ${city}`); await weather(); },
  notown: async () => { const { city, lat, lon, ...c } = config(); await save(c); wx = null; localStorage.removeItem('pogoda'); render(); },
  lens: async () => { if (navigator.canShare?.({ files: [idFile] })) { try { await navigator.share({ files: [idFile] }); } catch (e) { if (e.name !== 'AbortError') throw e; } } else Object.assign(document.createElement('a'), { href: 'https://images.google.com/', target: '_blank', rel: 'noopener' }).click(); /* window.open to tutaj własne okienko open() */ },
  idrun: idSend, idpick: d => idPick(+d.k), nokey: () => { localStorage.removeItem('plantnet'); render(); toast('Usunięto klucz'); },
  idadd: () => { const t = new DataTransfer(); t.items.add(idFile); plantForm(); $('.wiecej', dlg).open = true; $('[name=photo]', dlg).files = t.files; },
  month: d => { month = +d.m; render(); $(`[data-m="${month}"]`).focus(); }, demo: async () => { await demo(); render(); },
  undemo: () => {
    const l = samples(), n = t => l.filter(i => i.type === t).length, p = n('plant'), b = n('bed'), what = [p && `${p} ${plural(p, 'roślina', 'rośliny', 'roślin')}`, b && `${b} ${plural(b, 'rabata', 'rabaty', 'rabat')}`, n('map') && 'mapa ogrodu'].filter(Boolean).join(', ');
    open(`<h2>Usunąć przykłady?</h2><p>Do usunięcia: <strong>${what}</strong>.</p><p>To, co już zmieniono, zostanie. Zaraz po usunięciu możesz to jeszcze cofnąć.</p><br><div class="row"><button class="main" data-act="undemoyes">Usuń</button><button data-act="close">Anuluj</button></div>`);
  },
  undemoyes: async () => { dlg.close(); const gone = []; for (const i of samples()) { const g = await remove(i.id); if (g) gone.push(g); } render(); toast('Usunięto przykładowe rośliny', async () => { await giveBack(gone); render(); toast('Przywrócono przykładowe rośliny'); }); },
  del: d => open(`<h2>Usunąć ${esc(d.what)}?</h2><p>Zaraz po usunięciu możesz to jeszcze cofnąć.</p><br><div class="row"><button class="main" data-act="delyes" data-id="${esc(d.id)}">Usuń</button><button data-act="close">Anuluj</button></div>`),
  delyes: async d => { const t = items.get(d.id)?.type, gone = await remove(d.id); dlg.close(); if (!gone) return render(); if (t === 'plant') location.hash = '#/rosliny'; if (t === 'bed') location.hash = '#/plan'; render();
    toast('Usunięto', async () => { await giveBack([gone]); if (t === 'plant') location.hash = '#/roslina/' + d.id; if (t === 'bed') location.hash = '#/rabata/' + d.id; render(); toast('Przywrócono'); }); },
  photo: d => open(`<img data-photo="${esc(d.id)}" alt="Powiększone zdjęcie"><button data-act="close">Zamknij</button>`, 'photo'),
  export: exportAll, import: () => { const i = document.createElement('input'); i.type = 'file'; i.accept = '.json,application/json'; i.onchange = () => i.files[0] && importAll(i.files[0]).catch(fail); i.click(); },
  gift, enter: () => { dlg.close(); guard(true); }, copylater: () => { localStorage.setItem('kopia-pozniej', today()); render(); },
  guard: async () => { if (!await guard(true)) toast('Przeglądarka jeszcze nie włączyła ochrony. Zainstaluj aplikację i spróbuj ponownie.'); },
  install: async () => { await installEvt.prompt(); installEvt = null; render(); },
};
const fail = e => { console.error(e); toast(e?.name === 'QuotaExceededError' ? 'Brakuje miejsca na urządzeniu' : 'Coś się nie udało. Spróbuj ponownie.'); };
document.addEventListener('click', e => { const b = e.target.closest('[data-act]'); if (b) Promise.resolve().then(() => ACT[b.dataset.act](b.dataset)).catch(fail); });
document.addEventListener('submit', async e => {
  const f = e.target; if (!f.dataset.form) return; e.preventDefault();
  const b = $('button:not([type=button])', f), er = $('.err', f); if (b.disabled) return; b.disabled = true; if (er) er.hidden = true;
  const inside = dlg.contains(f);
  try { if (await SUBMIT[f.dataset.form](f, new FormData(f), f.dataset.id) === STOP) return; if (inside && !shut(f)) dlg.close(); render(); guard(true); }
  catch (x) { if (er) { er.textContent = x.name === 'QuotaExceededError' ? 'Brakuje miejsca na urządzeniu.' : x.message; er.hidden = false; er.scrollIntoView({ block: 'nearest' }); } else fail(x); }
  finally { b.disabled = false; }
});
document.addEventListener('change', async e => {
  const t = e.target;
  if (t.dataset.done) { const k = t.dataset.done; try { await save(t.checked ? { id: k, type: 'done' } : { id: k, type: 'done', deleted: true }); } catch (x) { fail(x); } render(); document.querySelector(`[data-done="${CSS.escape(k)}"]`)?.focus(); }
  else if (t.dataset.got) { const b = items.get(t.dataset.id), k = t.dataset.got; try { await save({ ...b, got: t.checked ? [...(b.got || []), k] : (b.got || []).filter(x => x !== k) }); } catch (x) { fail(x); } render(); document.querySelector(`[data-got="${CSS.escape(k)}"]`)?.focus({ preventScroll: true }); }
  else if (t.dataset.tag) { const k = t.dataset.tag; if (t.checked) tagged.add(k); else tagged.delete(k); render(); document.querySelector(`[data-tag="${CSS.escape(k)}"]`)?.focus({ preventScroll: true }); }
  else if (t.dataset.walk || t.dataset.walkwet !== undefined) { const k = t.dataset.walk; try { if (k) await walkTick(k, t.checked); else await waterMany(walkNow()[walk.i].water, t.checked); } catch (x) { fail(x); } render(); document.querySelector(k ? `[data-walk="${CSS.escape(k)}"]` : '[data-walkwet]')?.focus({ preventScroll: true }); }
  else if (t.dataset.waterday !== undefined) { try { await waterMany(thirsty(), t.checked); } catch (x) { fail(x); } render(); $('[data-waterday]')?.focus(); }
  else if (t.dataset.bedwater !== undefined) { const k = t.dataset.bedwater; try { await waterMany(dryPlaces().find(x => x.k === k)?.v || [], t.checked); } catch (x) { fail(x); } render(); document.querySelector(`[data-bedwater="${CSS.escape(k)}"]`)?.focus(); }
  else if (t.dataset.water) { try { await setWater(items.get(t.dataset.water), t.checked); } catch (x) { fail(x); } render(); document.querySelector(`[data-water="${CSS.escape(t.dataset.water)}"]`)?.focus(); }
  else if (t.dataset.tog) { const p = items.get(t.dataset.id), k = t.dataset.tog; try { await save(k === 'water' ? { ...p, every: !t.checked ? 0 : autoOf(p) ? undefined : 7 } : { ...p, quiet: !t.checked }); } catch (x) { fail(x); } render(); $(`[data-tog="${k}"]`)?.focus(); }
  else if (t.dataset.every) { try { await save({ ...items.get(t.dataset.every), every: t.value ? +t.value : undefined }); } catch (x) { fail(x); } render(); $('[data-every]')?.focus(); }
  else if (t.name === 'idphoto') { idFile = t.files[0]; const n = $('#idnext'); n.hidden = !idFile; idRun++; $('#idres').innerHTML = ''; $('[data-act=idrun]')?.removeAttribute('disabled'); if (idFile) $('img', n).src = URL.createObjectURL(idFile); }
  else if (t.id === 'spis') { const l = sheets(), i = sheetAt(l), j = +t.value; if (i !== j) sheetTo(j, j > i ? 1 : -1); $('#spis')?.focus({ preventScroll: true }); }
  else if (t.id === 'ktora') t.form.notes.value = items.get(t.value)?.notes || '';
  else if (t.id === 'bplace') { bloomPlace = t.value; render(); $('#bplace').focus(); }
  else if (t.id === 'place') { placeFilter = t.value; render(); $('#place').focus(); }
  else if (t.name === 'species') {
    const s = species(t.value), f = t.form; f.dataset.hand = '1'; $('#kindhelp').innerHTML = ''; if (!s) return; if (!f.name.value || CATALOG.some(c => c.name === f.name.value)) f.name.value = s.name;
    f.group.value = s.group; f.color.value = s.color; f.querySelectorAll('[name=m]').forEach(c => c.checked = s.bloom.includes(+c.value));
  }
});
document.addEventListener('input', e => { if (e.target.id === 'q') { filter = e.target.value; if (location.hash === '#/odkrywaj') { shelf = ''; shelfPaint(); } else { $('#grid').innerHTML = plantGrid(); hydrate($('#grid')); } } else if (e.target.closest('.calc')) calc(); });
// ---------- plan ogrodu ----------
// Rabata: wymiary w cm i lista miejsc {id, plant, species, x, y, n}. Miejsce bez rośliny z ogrodu to roślina planowana.
const SPACE = { krzew: 100, roza: 50, bylina: 35, trawa: 60, cebulowe: 15, pnacze: 100, drzewo: 250, iglak: 80, trawnik: 100 };
let moveOn = false, planTab = '', pick = '', seek = false, flash = false, bloomPlace = '', drag = null, clipNo = 0;
const beds = () => list('bed').sort(byName);
function who(s) {
  const p = items.get(s.plant); if (p && !p.deleted && p.type === 'plant') return p;
  const c = species(s.species); return c ? { name: c.name, species: c.id, group: c.group, color: c.color, planned: true } : null;
}
const spotsOf = b => (b.spots || []).filter(who);
const keyOf = s => who(s).id || 'g:' + s.species;
const gapOf = p => PLANTING[p.species]?.[0] || SPACE[p.group] || 40;
// Wielkość rośliny: 1 to zwykła dla gatunku. Większa potrzebuje odpowiednio więcej miejsca.
const growOf = s => s.size || 1, gapAt = s => gapOf(who(s)) * growOf(s);
// Średnica grupy: do 4 sztuk w kółku, większe jako gęsta kępa.
const sizeOf = s => Math.round(gapAt(s) * (s.n < 2 ? 1 : s.n < 5 ? 1 + 1 / Math.sin(Math.PI / s.n) : Math.sqrt(1.1 * s.n) + .35));
const tallOf = p => parseInt(String(PLANTING[p.species]?.[3] || '').split('–').pop(), 10) || SPACE[p.group] || 50;
// Cebule rosną między bylinami, a niskie rośliny pod koroną drzewka na pniu.
const onStem = s => ['trzmielina-pien', 'wierzba-hakuro'].includes(who(s).species);
const layered = (a, b) => EARLY.includes(who(a).species) !== EARLY.includes(who(b).species) || onStem(a) !== onStem(b);
// Ile centymetrów brakuje między dwoma miejscami (0 = odległość wystarcza).
function missing(a, b) { if (layered(a, b)) return 0; const need = (sizeOf(a) + sizeOf(b)) / 2, d = Math.hypot(a.x - b.x, a.y - b.y); return d < need * .95 ? Math.ceil(need - d) : 0; }
const clashes = (b, s, all = spotsOf(b)) => all.filter(o => o.id !== s.id).map(o => [o, missing(s, o)]).filter(x => x[1]);
// Własny kształt rabaty: pts to punkty w cm, przez które biegnie gładka, zamknięta linia (Catmull-Rom).
const lines = new WeakMap(), turned = o => o.reduce((a, [x, y], i) => { const [p, q] = o[(i + 1) % o.length]; return a + x * q - p * y; }, 0) / 2;
function curve(pts) {
  const n = pts.length, o = [], gap = (a, b) => Math.max(.1, Math.sqrt(Math.hypot(a[0] - b[0], a[1] - b[1]))), mix = (a, b, s, e, t) => { const k = (t - s) / (e - s); return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]; };
  for (let i = 0; i < n; i++) {
    const [a, b, c, d] = [-1, 0, 1, 2].map(k => pts[(i + k + n) % n]), t1 = gap(a, b), t2 = t1 + gap(b, c), t3 = t2 + gap(c, d);
    for (let j = 0; j < 7; j++) { const t = t1 + (t2 - t1) * j / 7, A = mix(a, b, 0, t1, t), B = mix(b, c, t1, t2, t), C = mix(c, d, t2, t3, t); o.push(mix(mix(A, B, 0, t2, t), mix(B, C, t1, t3, t), t1, t2, t)); }
  }
  return o;
}
function outline(b) {
  if (b.shape === 'free') { let o = lines.get(b.pts); if (!o) lines.set(b.pts, o = curve(b.pts)); return o; }
  if (b.shape === 'oval') return Array.from({ length: 90 }, (_, i) => [b.w / 2 * (1 + Math.cos(i / 45 * Math.PI)), b.h / 2 * (1 + Math.sin(i / 45 * Math.PI))]);
  return [[0, 0], [b.w, 0], [b.w, b.h], [0, b.h]];
}
// Najbliższy punkt obrysu. d: odległość, dodatnia w środku rabaty; (nx, ny) wskazuje do środka.
function near(o, x, y) {
  let best = { d: Infinity }, inn = false;
  for (let i = 0, j = o.length - 1; i < o.length; j = i++) {
    const [ax, ay] = o[j], [bx, by] = o[i], dx = bx - ax, dy = by - ay, l = dx * dx + dy * dy || 1, t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / l)), px = ax + dx * t, py = ay + dy * t, d = Math.hypot(x - px, y - py);
    if (ay > y !== by > y && x < dx * (y - ay) / dy + ax) inn = !inn; if (d < best.d) best = { d, x: px, y: py, nx: -dy / Math.sqrt(l), ny: dx / Math.sqrt(l), i: j };
  }
  if (!inn) best.d = -best.d; return best;
}
const boxOf = o => { const xs = o.map(p => p[0]), ys = o.map(p => p[1]), x = Math.min(...xs), y = Math.min(...ys); return { x, y, w: Math.max(...xs) - x, h: Math.max(...ys) - y }; };
const areaOf = b => Math.abs(turned(outline(b))) / 1e4, roundOf = b => outline(b).reduce((a, p, i, o) => { const q = o[(i + 1) % o.length]; return a + Math.hypot(p[0] - q[0], p[1] - q[1]); }, 0);
const about = b => `${areaOf(b).toLocaleString('pl', { maximumFractionDigits: 1 })} m², obwód ${(roundOf(b) / 100).toLocaleString('pl', { maximumFractionDigits: 1 })} m`;
const pathOf = o => 'M' + o.map(p => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join('L') + 'Z';
// Linie wymiarowe: długość pod rabatą (na wysokości y), szerokość z lewej (w miejscu x). u to centymetry na piksel.
function measures(x0, y0, w, h, x, y, u) {
  const e = 5 * u, txt = (tx, ty, v, turn) => `<text transform="translate(${tx} ${ty})${turn ? ' rotate(-90)' : ''} scale(${u})" text-anchor="middle" dy="4.500">${metres(v)} m</text>`;
  return `<g class="dim"><path d="M${x0} ${y}H${x0 + w}M${x0} ${y - e}v${2 * e}M${x0 + w} ${y - e}v${2 * e}M${x} ${y0}V${y0 + h}M${x - e} ${y0}h${2 * e}M${x - e} ${y0 + h}h${2 * e}"/>${txt(x0 + w / 2, y, w)}${txt(x, y0 + h / 2, h, true)}</g>`;
}
function keep(b, x, y, r) {
  if (b.shape === 'free') {
    const o = outline(b); let q; for (const m of [r, r * .5, r * .2, 1]) { q = [x, y]; for (let i = 0; i < 6; i++) { const c = near(o, ...q); if (c.d >= m) return { x: Math.round(q[0]), y: Math.round(q[1]) }; q = [c.x + c.nx * (m + .6), c.y + c.ny * (m + .6)]; } } return { x: Math.round(q[0]), y: Math.round(q[1]) };
  }
  const m = Math.min(r, b.w / 2 - 1, b.h / 2 - 1), cx = b.w / 2, cy = b.h / 2;
  if (b.shape === 'oval') { const k = Math.hypot((x - cx) / (cx - m), (y - cy) / (cy - m)); if (k > 1) { x = cx + (x - cx) / k; y = cy + (y - cy) / k; } }
  else { x = Math.max(m, Math.min(b.w - m, x)); y = Math.max(m, Math.min(b.h - m, y)); }
  return { x: Math.round(x), y: Math.round(y) };
}
// Szuka wolnego miejsca: wysokie rośliny bliżej tyłu, niskie bliżej przodu.
function nest(b, s) {
  const r = sizeOf(s) / 2, t = tallOf(who(s)), ty = b.h * (t >= 110 ? .2 : t >= 60 ? .5 : .85); let best = null;
  for (let i = 0; i <= 24; i++) for (let j = 0; j <= 12; j++) {
    const p = { ...s, ...keep(b, b.w * i / 24, b.h * j / 12, r) }; let free = 40, any = 60, lack = 0;
    for (const o of spotsOf(b)) { const d = Math.hypot(o.x - p.x, o.y - p.y); any = Math.min(any, d); if (!layered(o, p)) { free = Math.min(free, d - (sizeOf(o) + sizeOf(p)) / 2); lack += missing(o, p); } }
    const score = -lack * 100 + Math.max(free, -40) * .4 + any * .3 - Math.abs(p.y - ty) - Math.abs(p.x - b.w / 2) * .04;
    if (!best || score > best.score) best = { score, p };
  }
  return best.p;
}
function arrange(b, spots) { for (const s of spots.filter(who).sort((x, y) => sizeOf(y) - sizeOf(x))) b.spots.push(nest(b, s)); return b; }
const numbers = b => { const m = new Map(); for (const s of spotsOf(b)) { const k = keyOf(s); if (!m.has(k)) m.set(k, m.size + 1); } return m; };
const badCount = b => spotsOf(b).filter((s, i, all) => clashes(b, s, all).length).length;
// Odległości zaznaczonej rośliny, od środka do środka: do trzech najbliższych w różnych kierunkach i do brzegu.
function gapsOf(b, s, all = spotsOf(b)) {
  const out = []; for (const o of all.filter(o => o.id !== s.id).map(o => ({ o, x: o.x, y: o.y, d: Math.hypot(o.x - s.x, o.y - s.y) })).sort((p, q) => p.d - q.d)) {
    if (out.length > 2 || o.d > 250) break; const a = Math.atan2(o.y - s.y, o.x - s.x); if (out.every(q => Math.abs(Math.atan2(Math.sin(a - q.a), Math.cos(a - q.a))) > .7)) out.push({ ...o, a, bad: missing(s, o.o) > 0 });
  }
  const e = near(outline(b), s.x, s.y); return [...out, { edge: true, x: e.x, y: e.y, d: Math.hypot(e.x - s.x, e.y - s.y) }];
}
function gapLines(b, s, u) {
  const g = gapsOf(b, s), n1 = v => v.toFixed(1), put = [];
  const tags = g.map(q => {
    const t = Math.round(q.d) + ' cm', w = (t.length * 7.6 + 12) * u, h = 21 * u, dx = (q.x - s.x) / (q.d || 1), dy = (q.y - s.y) / (q.d || 1); let c = null;
    // Etykieta na środku linii; gdy zasłaniałaby inną albo samą roślinę, odsuwa się dalej.
    for (const [k, v] of [[.5, 0], [.62, 0], [.5, 18], [.5, -18], [.85, 18], [.85, -18], [1, 26], [1, -26], [1, 42], [1, -42]]) { const l = Math.max(q.d * k, 30 * u), x = s.x + dx * l - dy * v * u, y = s.y + dy * l + dx * v * u; c = [x, y, w, h]; if (put.every(p => Math.abs(p[0] - x) > (p[2] + w) / 2 || Math.abs(p[1] - y) > (p[3] + h) / 2)) break; }
    put.push(c); return `<g class="${q.bad ? 'zle' : q.edge ? 'brzeg' : ''}" transform="translate(${n1(c[0])} ${n1(c[1])}) scale(${u.toFixed(4)})"><rect x="${n1(-w / u / 2)}" y="-10.5" width="${n1(w / u)}" height="21" rx="10.5"/><text text-anchor="middle" dy="4.600">${t}</text></g>`;
  });
  return g.map(q => `<path class="${q.bad ? 'zle' : q.edge ? 'brzeg' : ''}" d="M${n1(s.x)} ${n1(s.y)}L${n1(q.x)} ${n1(q.y)}"/>`).join('') + tags.join('');
}
const metres = cm => (cm / 100).toLocaleString('pl');

// Rośliny na planie to modele 3D widziane z góry. Powstają po jednej w tle, a do tego czasu widać prosty rysunek.
const seen = new Map(), wanted = new Map(); let looking = false, noPics = false;
const picKey = (p, v) => `${p.species || p.group}|${v}|${p.color}`;
function fromTop(p, v) { const k = picKey(p, v), x = seen.get(k); if (!x && !noPics && !wanted.has(k)) { wanted.set(k, [p, v]); look(); } return x; }
async function look() {
  if (looking) return; looking = true;
  try {
    await new Promise(ok => setTimeout(ok, 30)); if (typeof ROSLINY3D !== 'object') await script('rosliny3d.js'); if (!ROSLINY3D.ready()) throw new Error('Brak WebGL2');
    while (wanted.size) {
      const [k, [p, v]] = wanted.entries().next().value, x = ROSLINY3D.sprite(ROSLINY3D.modelOf(p), v, p.color, true); if (!x) throw new Error('Nie narysowano rośliny');
      const file = await new Promise(ok => x.c.toBlob(ok)); seen.set(k, { url: URL.createObjectURL(file), w: x.w, h: x.h }); wanted.delete(k); if (!wanted.size) freshBeds(); await new Promise(ok => setTimeout(ok));
    }
  } catch (e) { console.warn(e); noPics = true; wanted.clear(); } looking = false;
}
function freshBeds() { Mapa.fresh(); if (drag) return; for (const svg of document.querySelectorAll('svg.bed')) { const b = items.get(svg.dataset.of), had = document.activeElement === svg; if (!b) continue; const box = document.createElement('div'); box.innerHTML = bedSvg(b, 'bed' in svg.dataset); const now = box.firstChild; svg.replaceWith(now); if (had) now.focus({ preventScroll: true }); } }
// Grudki ziemi: jeden mały kafelek powtarzany na całej rabacie.
const CLODS = (() => { let n = 11; const r = () => (n = n * 16807 % 2147483647) / 2147483647; return Array.from({ length: 330 }, () => { const s = .4 + r() * r() * 2.2, t = r(); return `<ellipse cx="${(r() * 90).toFixed(1)}" cy="${(r() * 90).toFixed(1)}" rx="${s.toFixed(1)}" ry="${(s * .75).toFixed(1)}" fill="${t < .45 ? '#2c1b11' : t < .82 ? '#775541' : t < .985 ? '#8a6952' : '#b39a83'}" opacity="${(.3 + r() * .35).toFixed(2)}"/>`; }).join(''); })();

function bedSvg(b, live) {
  const { w, h } = b, wide = Math.min(1600, 190 * w / h), min = !live ? 0 : wide > 430 ? wide : h > w && h > 500 ? Math.min(1000, w * .9) : 0, u = w / (Math.max(min, Math.min(innerWidth - 42, 1034, innerHeight * .62 * w / h)) - (live ? 34 : 0)), grid = w > 600 || h > 600 ? 100 : 50, no = numbers(b), all = spotsOf(b), id = 'rab' + ++clipNo, mine = live && seek && all.find(x => x.id === pick), twin = mine ? keyOf(mine) : '';
  const rim = Math.max(5, Math.min(12, Math.min(w, h) * .045)), pad = rim + 5, oval = b.shape === 'oval', free = b.shape === 'free', way = free && pathOf(outline(b)), side = live ? 30 * u : 0, foot = live ? 28 * u : 0, n1 = x => x.toFixed(1);
  const shape = (d, attr) => free ? `<path d="${way}" ${attr} ${d ? `${attr.match(/fill="[^"]+"/)[0].replace('fill', 'stroke')} stroke-width="${2 * d}" stroke-linejoin="round"` : ''}/>` : oval ? `<ellipse cx="${w / 2}" cy="${h / 2}" rx="${w / 2 + d}" ry="${h / 2 + d}" ${attr}/>` : `<rect x="${-d}" y="${-d}" width="${w + 2 * d}" height="${h + 2 * d}" rx="${d > 0 ? 3 : 1}" ${attr}/>`;
  let lines = ''; for (let x = grid; x < w; x += grid) lines += `M${x} 0V${h}`; for (let y = grid; y < h; y += grid) lines += `M0 ${y}H${w}`;
  const joints = () => { const a = 'fill="none" stroke="#4b322d" stroke-opacity=".7" stroke-dasharray="1.2 18.8"'; return free ? `<path d="${way}" ${a} stroke-width="${2 * rim}"/>` : shape(rim / 2, `${a} stroke-width="${rim}"`); };
  // Słoje na deskach i łączenia w narożnikach.
  let grain = ''; if (!oval && !free) { for (const f of [.24, .5, .78]) { const d = rim * f; grain += `M${n1(-d)} ${n1(-d)}H${n1(w + d)}V${n1(h + d)}H${n1(-d)}Z`; } for (const [x, y, sx, sy] of [[0, 0, -1, -1], [w, 0, 1, -1], [w, h, 1, 1], [0, h, -1, 1]]) grain += `M${x} ${y}l${n1(sx * rim)} ${n1(sy * rim)}`; }
  const one = s => {
    const p = who(s), r = sizeOf(s) / 2, g = gapAt(s), c = esc(p.color), bad = clashes(b, s, all).length, k = Math.min(s.n, 60), seed = [...s.id].reduce((a, x) => a * 31 + x.charCodeAt(0) | 0, 7) >>> 0;
    const at = Array.from({ length: k }, (_, i) => { const q = k < 2 ? 0 : k < 5 ? r - g / 2 : (r - g / 2) * Math.sqrt((i + .5) / (k - .5)), a = k < 5 ? i * 2 * Math.PI / k : i * 2.39996; return [q * Math.cos(a), q * Math.sin(a), i]; }).sort((x, y) => x[1] - y[1]);
    const pics = [fromTop(p, seed % 2), k > 1 ? fromTop(p, (seed + 1) % 2) : 0]; let inside;
    if (pics[0]) inside = at.map(([x, y, i]) => { const m = pics[i % 2] || pics[0], z = growOf(s) * (.92 + (seed * (i + 3) % 97) / 97 * .16); return `<image href="${m.url}" x="${n1(x - m.w * z / 2)}" y="${n1(y - m.h * z / 2)}" width="${n1(m.w * z)}" height="${n1(m.h * z)}"/>`; }).join('');
    else if (k > 1) inside = at.map(([x, y]) => `<circle cx="${n1(x)}" cy="${n1(y)}" r="${n1(g * .34)}" fill="${c}"/>`).join('');
    else { const z = r * .74; inside = art(species(p.species)?.art || p.group, p.color).replace('<svg ', `<svg x="${-z}" y="${-z}" width="${2 * z}" height="${2 * z}" `); }
    const tag = live ? `<g transform="translate(${n1(r * .72)} ${n1(-r * .72)}) scale(${u})"><circle r="10" class="no"/><text text-anchor="middle" dy="4">${no.get(keyOf(s))}</text></g>` : '';
    return `<g class="sp ${live && pick === s.id ? 'on' : ''} ${!twin ? '' : keyOf(s) === twin ? 'ten' : 'blady'} ${bad ? 'bad' : ''} ${p.planned ? 'new' : ''}" data-spot="${esc(s.id)}" transform="translate(${s.x} ${s.y})">${live ? `<circle class="hit" r="${Math.max(r, 22 * u)}"/>` : ''}<circle class="area" r="${r}"/>${inside}${tag}</g>`;
  };
  const order = spotsOf(b).sort((x, y) => (x.id === pick) - (y.id === pick) || (twin ? (keyOf(x) === twin) - (keyOf(y) === twin) : 0) || (onStem(y) ? 36 : sizeOf(y)) - (onStem(x) ? 36 : sizeOf(x)));
  return `<svg class="bed ${twin && flash ? 'miga' : ''}" viewBox="${-pad - side} ${-pad} ${w + 2 * pad + side} ${h + 2 * pad + foot}" data-of="${esc(b.id)}" ${live ? `data-u="${u}" data-bed="${esc(b.id)}" tabindex="0" role="group" aria-label="Rysunek rabaty ${esc(b.name)}. Wybraną roślinę przesuwają strzałki." style="width:min(100%, ${(62 * w / h).toFixed(1)}vh);min-width:${Math.round(min)}px"` : 'aria-hidden="true"'}>
  <defs><linearGradient id="${id}w" x2="1" y2="1">${b.edge === 'kostka' ? '<stop stop-color="#a98078"/><stop offset=".5" stop-color="#94695f"/><stop offset="1" stop-color="#7d5750"/>' : '<stop stop-color="#d9a775"/><stop offset=".5" stop-color="#c08a58"/><stop offset="1" stop-color="#a06c40"/>'}</linearGradient><radialGradient id="${id}s" cx=".45" cy=".4" r=".8"><stop stop-color="#604534"/><stop offset="1" stop-color="#432e21"/></radialGradient><pattern id="${id}c" width="90" height="90" patternUnits="userSpaceOnUse">${CLODS}</pattern><clipPath id="${id}">${shape(0, '')}</clipPath></defs>
  ${shape(rim + 1, 'transform="translate(1.500 3)" fill="#2a201a" opacity=".22"')}${shape(rim, `fill="url(#${id}w)"`)}${b.edge === 'kostka' ? joints() : `<path class="grain" d="${grain}"/>`}${shape(0, `fill="url(#${id}s)"`)}${shape(0, `fill="url(#${id}c)"`)}
  <g clip-path="url(#${id})"><path class="net" d="${lines}"/>${shape(0, `class="deep" stroke-width="${n1(rim * 1.3)}"`)}${shape(0, `class="deep" stroke-width="${n1(rim * .6)}"`)}</g>${live ? measures(0, 0, w, h, -pad - 15 * u, h + pad + 14 * u, u) : ''}${order.map(one).join('')}${live ? `<g class="odl">${(m => m && !seek ? gapLines(b, m, u) : '')(all.find(x => x.id === pick))}</g>` : ''}</svg>`;
}
const gridNote = b => `Kratka ma ${b.w > 600 || b.h > 600 ? 100 : 50} cm`;
const pieces = n => `${n} ${plural(n, 'sztuka', 'sztuki', 'sztuk')}`;

function vPlan() {
  const on = planTab || (Mapa.is() ? 'mapa' : 'rabaty'), top = seg('ptab', on, [['mapa', 'Mapa'], ['rabaty', 'Rabaty'], ['kwiaty', 'Kwitnienie'], ['warzywa', 'Warzywa']], 'Część planu');
  if (on === 'mapa') return [title('Plan ogrodu'), top + Mapa.view()];
  if (on === 'kwiaty') return [title('Plan ogrodu'), top + vBloom()];
  if (on === 'warzywa') return [title('Plan ogrodu'), top + Warzywa.view()];
  const bs = beds();
  return [title('Plan ogrodu'), top + (bs.length ? `<div class="bedlist">${bs.map(b => { const n = spotsOf(b).reduce((a, s) => a + s.n, 0), bad = badCount(b); return `<a class="card bedcard" href="#/rabata/${esc(b.id)}"><div class="mini">${bedSvg(b)}</div><div><h2>${esc(b.name)}</h2><p class="soft">${metres(b.w)} × ${metres(b.h)} m, ${n ? pieces(n) : 'jeszcze pusta'}</p>${bad ? '<em class="warn">Część roślin jest za blisko</em>' : ''}</div></a>`; }).join('')}</div><div><button class="main" data-act="bed">Dodaj rabatę</button></div>`
    : empty('Narysuj pierwszą rabatę', 'Podaj jej wymiary i poukładaj rośliny palcem. Aplikacja pilnuje odległości z karty „Sadzenie”.', '<button class="main" data-act="bed">Dodaj rabatę</button>'))];
}

function vBed(id) {
  const b = items.get(id);
  if (!b || b.deleted || b.type !== 'bed') return [title('Plan ogrodu'), empty('Nie ma takiej rabaty', 'Mogła zostać usunięta.', '<a class="btn" href="#/plan">Wróć do planu</a>')];
  const ss = spotsOf(b), s = ss.find(x => x.id === pick), no = numbers(b), bad = badCount(b), shots = journal().filter(e => e.place === b.name && !e.plant).flatMap(e => (e.photos || []).map(x => ({ id: x, date: e.date }))).reverse().slice(0, 12);
  const legend = [...no].map(([k, n]) => { const all = ss.filter(x => keyOf(x) === k), p = who(all[0]); return `<button data-act="pick" data-k="${esc(k)}" aria-pressed="${!!s && keyOf(s) === k}"><b>${n}</b>${ava(p)}<span><strong>${esc(p.name)}</strong><small>${pieces(all.reduce((a, x) => a + x.n, 0))}, co ${gapOf(p)} cm${p.planned ? ', planowana' : ''}</small></span></button>`; }).join('');
  return [`<div class="bar2 flat"><a class="round" href="#/plan" aria-label="Wróć do planu">‹</a><h1>${esc(b.name)}</h1><button class="ghost" data-act="bed" data-id="${esc(id)}">Edytuj</button></div>`, `<section class="draw">${ss.length ? `<div class="ukl"><button class="small ${moveOn ? 'main' : ''}" data-act="arrange">${moveOn ? 'Gotowe' : 'Przesuwaj rośliny'}</button>${moveOn ? '<p class="soft">Przeciągnij roślinę w nowe miejsce.</p>' : ''}</div>` : ''}<p class="edge">tył rabaty</p><div class="bedwrap ${moveOn ? 'uklada' : ''}">${bedSvg(b, true)}</div><p class="edge">przód rabaty</p><p class="soft mid">Wymiary ${metres(b.w)} × ${metres(b.h)} m, powierzchnia ${about(b)}. ${gridNote(b)}.</p></section>
  ${s ? spotCard(b, s) : `<p class="say">${ss.length ? 'Dotknij rośliny, a zobaczysz odległości w centymetrach i poprawisz jej nazwę albo liczbę sztuk. Żeby ją przenieść, włącz „Przesuwaj rośliny”.' : 'Rabata jest pusta. Dodaj pierwszą roślinę albo namaluj je w widoku 3D.'}</p>`}
  ${bad ? '<p class="soft">Czerwone kółka nachodzą na siebie, bo rośliny stoją za blisko. Wiosenne cebule mogą rosnąć między bylinami.</p>' : ''}
  <div class="row"><a class="btn main" href="#/rabata/${esc(id)}/3d" data-act="see3d">Maluj w 3D</a><button data-act="putform">Dodaj roślinę</button><button data-act="snap" data-bed="${esc(id)}">${ico('aparat')}Zrób zdjęcie</button>${ss.length ? `<a class="btn" href="#/zakupy/${esc(id)}">Lista zakupów</a>` : ''}</div>
  ${ss.length ? `<a class="dopor" href="#/pory/${esc(id)}"><span><svg viewBox="0 0 64 64" aria-hidden="true"><path fill="#dcebd2" d="M0 0h32v32H0z"/><path fill="#f6e7b4" d="M32 0h32v32H32z"/><path fill="#b4cadb" d="M0 32h32v32H0z"/><path fill="#f3d3b3" d="M32 32h32v32H32z"/><path fill="#e6eef4" d="M0 57q16-4 32-1v8H0z"/><path fill="#c98a55" d="M32 56q16-3 32 1v7H32z"/><path fill="#eeb3bd" d="M31 7a23 23 0 0 0-22 24h22z"/><path fill="#6f8f52" d="M33 7a23 23 0 0 1 22 24H33z"/><path fill="#c8662f" d="M33 33h22c0 9-9 14-22 14z"/><path fill="none" stroke="#6b4a37" stroke-width="2" stroke-linecap="round" d="M31 46C24 45 17 42 11 35M22 43l-9 1M18 40l1-6M26 45l-1-9"/><path fill="none" stroke="#fff" stroke-width="1.6" stroke-linecap="round" d="M12 34.500q5 5 10 7M14 42.400l6-.7"/><path fill="#6b4a37" d="M30 26h4l1 31q-3 1.500-6 0z"/><circle cx="17" cy="22" r="2.6" fill="#fff"/><circle cx="24" cy="14" r="2.6" fill="#fff"/><circle cx="25" cy="25" r="2.6" fill="#fff"/><circle cx="17" cy="22" r="1" fill="#e0a83c"/><circle cx="24" cy="14" r="1" fill="#e0a83c"/><circle cx="25" cy="25" r="1" fill="#e0a83c"/><circle cx="40" cy="16" r="2.2" fill="#8fae6b"/><circle cx="47" cy="24" r="2.2" fill="#8fae6b"/><circle cx="39" cy="26" r="2.2" fill="#8fae6b"/><circle cx="40" cy="39" r="2.2" fill="#eba24e"/><circle cx="48" cy="37" r="2.2" fill="#eba24e"/><circle cx="44" cy="52" r="1.8" fill="#b0481f"/><circle cx="54" cy="54" r="1.8" fill="#b0481f"/><circle cx="6" cy="40" r="1.3" fill="#fff"/><circle cx="8" cy="51" r="1.3" fill="#fff"/><circle cx="21" cy="52" r="1.3" fill="#fff"/></svg></span><span><strong>Cztery pory</strong>Ta rabata wiosną, latem, jesienią i zimą</span></a>` : ''}
  ${ss.length ? `<section><h2>Na tej rabacie</h2><div class="legend">${legend}</div></section><p class="soft">Kółko pokazuje najmniejszą zalecaną odległość dla gatunku. Duże odmiany potrzebują więcej miejsca.</p>` : ''}
  ${shots.length ? `<section><h2>Zdjęcia rabaty</h2><div class="strip">${shots.map(x => `<button class="klatka" data-act="photo" data-id="${esc(x.id)}" aria-label="Powiększ zdjęcie z ${fmt(x.date)}"><img data-photo="${esc(x.id)}" alt=""><span>${fmt(x.date)}</span></button>`).join('')}</div></section>` : ''}
  <div><button class="danger" data-act="del" data-id="${esc(id)}" data-what="rabatę „${esc(b.name)}” z planu">Usuń rabatę</button></div>`];
}
// ---------- cztery pory rabaty ----------
// Ta sama rabata przez cały rok. Na początek widok 3D, a z czasem własne zdjęcia z dziennika.
const SEASONS = [['wiosna', 'Wiosna', [3, 4, 5]], ['lato', 'Lato', [6, 7, 8]], ['jesien', 'Jesień', [9, 10, 11]], ['zima', 'Zima', [12, 1, 2]]], EVER = ['bukszpan', 'rozanecznik', 'wrzos', 'bergenia', 'barwinek', 'ostrokrzew', 'laurowisnia', 'mahonia'];
const season = { bed: '', on: '', m: {}, real: {} };
const bedPlants = b => { const ids = new Set(spotsOf(b).map(s => s.plant)), planned = spotsOf(b).map(who).filter(p => p.planned); return [...plants().filter(p => ids.has(p.id) || p.place === b.name), ...planned.map(p => ({ ...p, bloom: species(p.species)?.bloom || [] }))]; };
const bedShots = (b, ms) => journal().filter(e => e.place === b.name && !e.plant && ms.includes(+String(e.date).slice(5, 7))).flatMap(e => (e.photos || []).map(id => ({ id, date: e.date }))).sort((a, c) => c.date.localeCompare(a.date));
function seasonText(ps, m) {
  const names = l => [...new Set(l.map(p => p.name))], on = names(ps.filter(p => (p.bloom || []).includes(m))); if (on.length) return `${on.length === 1 ? 'Kwitnie' : 'Kwitną'}: ${andList(on, 3)}.`;
  const green = names(ps.filter(p => p.group === 'iglak' || EVER.includes(p.species))), grass = names(ps.filter(p => p.group === 'trawa'));
  if ([12, 1, 2].includes(m)) return green.length ? `Zielone zostają: ${andList(green, 3)}.` : grass.length ? `Zimę zdobią trawy: ${andList(grass, 3)}.` : 'Rabata odpoczywa.';
  if (m > 8 && grass.length) return `Kwiatów już nie ma, ale zdobią ją trawy: ${andList(grass, 3)}.`; return m < 6 ? 'Jeszcze nic nie kwitnie, rośliny dopiero ruszają.' : 'W tym miesiącu nic tu nie kwitnie.';
}
function vSeasons(id) {
  const b = items.get(id); if (!b || b.deleted || b.type !== 'bed') return vBed(id); const now = new Date().getMonth() + 1, ps = bedPlants(b), count = m => ps.filter(p => (p.bloom || []).includes(m)).length;
  if (season.bed !== id) Object.assign(season, { bed: id, on: SEASONS.find(s => s[2].includes(now))[0], m: {}, real: {} });
  const head = `<div class="bar2 flat"><a class="round" href="#/rabata/${esc(id)}" aria-label="Wróć do rabaty">‹</a><h1>${esc(b.name)}</h1><span class="round none"></span></div>`;
  if (!ps.length) return [head, empty('Najpierw posadź coś na rabacie', 'Wtedy zobaczysz tu, jak zmienia się przez cały rok.', `<a class="btn main" href="#/rabata/${esc(id)}">Wróć do rabaty</a>`)];
  return [head, `<div class="sezony">${SEASONS.map(([k, name, ms]) => {
    const on = season.on === k, m = season.m[k] ||= ms.includes(now) ? now : k === 'zima' ? 1 : [...ms].sort((x, y) => count(y) - count(x) || Math.abs(x - ms[1]) - Math.abs(y - ms[1]))[0], mine = bedShots(b, ms), show = mine.find(x => x.id === season.real[k]) || mine[0], real = show && season.real[k] !== '3d';
    return `<section class="sezon ${k} ${on ? 'on' : ''}"><h2><button data-act="season" data-k="${k}" aria-expanded="${on}"><strong>${name}</strong><small>${on ? seasonText(ps, m) : count(m) ? `${M[m]}, kwitnie ${count(m)} ${plural(count(m), 'roślina', 'rośliny', 'roślin')}` : M[m]}</small></button></h2>
      <div class="widok" data-act="season" data-k="${k}" data-m="${m}">${real ? `<img class="foto" data-photo="${esc(show.id)}" alt="${name}, zdjęcie z ${fmt(show.date)}">` : '<span class="czeka"></span>'}</div>
      ${on ? `<div class="wybor"><div class="mies" role="group" aria-label="Miesiąc">${ms.map(x => `<button data-act="seasonm" data-k="${k}" data-m="${x}" aria-pressed="${!real && x === m}">${M[x]}</button>`).join('')}</div>${mine.length ? `<div class="rzad klisze">${mine.map(x => `<button data-act="seasonp" data-k="${k}" data-id="${esc(x.id)}" aria-pressed="${!!real && x === show}" aria-label="Zdjęcie z ${fmt(x.date)}"><img data-photo="${esc(x.id)}" alt=""><span>${fmt(x.date)}</span></button>`).join('')}</div>` : ''}${ms.includes(now) ? `<button class="small" data-act="snap" data-bed="${esc(id)}">${ico('aparat')}Zrób zdjęcie</button>` : mine.length ? '' : '<p class="soft">Tu trafią zdjęcia rabaty zrobione o tej porze roku.</p>'}</div>` : ''}</section>`; }).join('')}</div>`];
}
// Obrazki 3D dochodzą po kolei, najpierw otwarta pora.
async function seasonPaint() {
  const id = location.hash.split('/')[2], l = [...document.querySelectorAll('.sezon')].sort((a, b) => b.classList.contains('on') - a.classList.contains('on')).map(e => e.querySelector('.widok')).filter(e => !e.querySelector('.foto'));
  for (const e of l) { const u = await Mapa.portrait(id, +e.dataset.m); if (!e.isConnected) return; if (u) e.innerHTML = `<img class="trzyde" src="${u}" alt="Rabata, ${M[+e.dataset.m]}">`; else if (items.get(id) && !e.querySelector('svg')) e.innerHTML = `<span class="plaska">${bedSvg(items.get(id))}</span>`; }
}
function seasonGo(d, k) { Object.assign(season, d); render(); document.querySelector(`.sezon [data-k="${k}"]${d.on ? '[aria-expanded]' : '[aria-pressed=true]'}`)?.focus({ preventScroll: true }); }

function spotCard(b, s) {
  const p = who(s), c = clashes(b, s), d = Math.round(sizeOf(s)), tw = twins(b);
  return `<section class="card" id="wybrana"><div class="chosen">${ava(p)}<div><h2>${esc(p.name)}</h2><p class="soft">Numer ${numbers(b).get(keyOf(s))}${p.planned ? ', planowana' : ''}, zajmuje około ${d} cm</p></div></div>
  ${tw.length > 1 ? `<div class="step"><span>Miejsce ${tw.findIndex(x => x.id === s.id) + 1} z ${tw.length}</span><button data-act="spotnext" data-k="-1" aria-label="Poprzednie miejsce">‹</button><button data-act="spotnext" data-k="1" aria-label="Następne miejsce">›</button></div>` : ''}
  <div class="row"><button class="small" data-act="rename">Popraw nazwę</button><button class="small" data-act="tolist">Wróć do listy</button></div>
  ${c.length ? `<p class="warn">Za blisko: ${c.slice(0, 3).map(([o, m]) => `${esc(who(o).name)} (brakuje około ${m} cm)`).join(', ')}${c.length > 3 ? ` i ${c.length - 3} inne` : ''}.</p>` : ''}
  <p class="soft">Od środka tej rośliny: ${gapsOf(b, s).map(q => `${q.edge ? 'brzeg rabaty' : esc(who(q.o).name)} ${Math.round(q.d)} cm`).join(', ')}.</p>
  <div class="step"><span>Ile sztuk</span><button data-act="count" data-k="-1" aria-label="Mniej" ${s.n < 2 ? 'disabled' : ''}>−</button><output>${s.n}</output><button data-act="count" data-k="1" aria-label="Więcej" ${s.n > 98 ? 'disabled' : ''}>+</button></div>
  <div class="step"><span>Wielkość</span><button data-act="grow" data-k="-1" aria-label="Mniejsza" ${growOf(s) <= .5 ? 'disabled' : ''}>−</button><output>${Math.round(growOf(s) * 100)}%</output><button data-act="grow" data-k="1" aria-label="Większa" ${growOf(s) >= 2 ? 'disabled' : ''}>+</button></div>
  <div class="row"><button class="small" data-act="copyspot">Powiel</button>${p.planned ? '<button class="small" data-act="bought">Mam już tę roślinę</button>' : ''}<a class="btn small" href="#/${p.planned ? 'gatunek/' + p.species : 'roslina/' + esc(p.id)}">Karta rośliny</a><button class="small danger" data-act="unspot">Zdejmij z planu</button></div></section>`;
}

// ---------- poprawianie nazwy zaznaczonej rośliny ----------
const plain = s => String(s || '').toLowerCase().replace(/ł/g, 'l').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
// Gatunek z katalogu pasujący do wpisanej nazwy: najpierw cały początek nazwy, potem pierwsze słowo, jeśli wskazuje tylko jeden gatunek.
function guess(name, now) {
  const n = plain(name) + ' ', first = n.split(' ')[0], len = c => Math.max(...[c.name, c.latin].map(x => { const k = plain(x) + ' '; return k.length > 3 && n.startsWith(k) ? k.length : 0; }));
  const best = CATALOG.map(c => [len(c), c.id]).filter(x => x[0]).sort((a, b) => b[0] - a[0])[0]; if (best) return best[1];
  if (first.length < 4) return ''; const same = CATALOG.filter(c => plain(c.name).split(' ')[0] === first).map(c => c.id); return same.includes(now) ? now : same.length === 1 ? same[0] : '';
}
function renameForm() {
  const b = nowBed(), s = b.spots.find(x => x.id === pick), p = who(s), k = keyOf(s), many = spotsOf(b).filter(x => keyOf(x) === k).length;
  open(`<form data-form="rename" data-id="${esc(b.id)}" data-now="${esc(p.species || '')}"><h2>Popraw nazwę</h2><p class="soft">Numer ${numbers(b).get(k)}, teraz: ${esc(p.name)}</p>
  <label class="f">Poprawna nazwa<input name="name" required maxlength="80" list="gatunki" autocomplete="off" placeholder="np. Hortensja Limelight" value="${esc(p.name)}"><datalist id="gatunki">${[...CATALOG].sort(byName).map(c => `<option value="${esc(c.name)}">`).join('')}</datalist></label>
  <label class="f">Rysunek i porady jak dla<select name="kind"><option value="">Inna, nie ma jej na liście</option>${[...CATALOG].sort(byName).map(c => `<option value="${c.id}" ${c.id === p.species ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select></label>
  <p class="soft" id="kindnote" role="status"></p>
  ${many > 1 ? `<label class="onlyone"><input type="checkbox" name="one"><span>Popraw tylko to jedno miejsce, a nie wszystkie ${many} z tym numerem</span></label>` : ''}${buttons('Zapisz nazwę')}</form>`);
  const i = $('[name=name]', dlg); i.focus(); i.select();
}
function renameHint(f) {
  const g = guess(f.name.value, f.dataset.now); if (!f.dataset.hand) f.kind.value = g || f.dataset.now;
  $('#kindnote').textContent = !g && !f.dataset.hand && f.name.value.trim() ? 'Tej nazwy nie ma w katalogu. Zapisze się tak, jak ją wpiszesz. Wyżej wybierz najbardziej podobny gatunek.' : '';
}
// Formularz rośliny: gatunek dobiera się sam z wpisanej nazwy. Przy kilku pasujących pokazuje je do wyboru.
function likely(name) {
  const w = plain(name).split(' ').filter(x => x.length > 3); if (!w.length) return [];
  const has = (c, x) => plain(c.name + ' ' + c.latin).split(' ').reduce((m, y) => Math.max(m, y === x ? 2 : y.startsWith(x) ? 1 : 0), 0), n = c => w.reduce((m, x) => m + has(c, x), 0), all = CATALOG.map(c => [n(c), c]).filter(x => x[0]), top = Math.max(0, ...all.map(x => x[0]));
  return all.filter(x => x[0] === top).map(x => x[1]).sort(byName);
}
function fillKind(f, c, back) {
  const g = c || back; f.species.value = c?.id || ''; for (const [k, v] of [['group', g.group], ['color', g.color]]) if (!f.dataset['t' + k]) f[k].value = v;
  if (!f.dataset.tm) f.querySelectorAll('[name=m]').forEach(x => x.checked = (g.bloom || []).includes(+x.value));
}
function plantHint(f, look) {
  const box = $('#kindhelp'), name = f.name.value, now = f.dataset.now, g = guess(name, now), old = items.get(f.dataset.id); if (f.dataset.hand) return;
  if (!look) { const want = g || now; if (f.species.value !== want) fillKind(f, want === now && old ? { ...old, id: now } : species(want), { group: 'bylina', color: '#c9568c', bloom: [] }); }
  const some = g && !look ? [] : g ? [species(g)] : likely(name).slice(0, 8), c = species(g);
  box.innerHTML = c && !look ? `<p class="soft">Gatunek: <strong>${esc(c.name)}</strong>. Porady i prace dobiorą się same.</p>` : some.length ? `<p class="soft">Który to gatunek? Dzięki temu pojawią się porady i prace.</p><div class="chips">${some.map(x => `<button type="button" data-act="kindis" data-k="${x.id}">${esc(x.name)}</button>`).join('')}</div>` : plain(name).length > 3 && !now ? '<p class="soft">Tej nazwy nie ma w katalogu. Roślina zapisze się bez gotowych porad. Podobny gatunek możesz wybrać w „Więcej szczegółów”.</p>' : '';
}
// Błąd w zwiniętej części formularza musi być widoczny.
document.addEventListener('invalid', e => { const d = e.target.closest?.('details'); if (d) d.open = true; }, true);
ACT.kindis = d => { const f = $('[data-form=plant]', dlg), c = species(d.k); f.dataset.hand = '1'; fillKind(f, c); $('#kindhelp').innerHTML = `<p class="soft">Gatunek: <strong>${esc(c.name)}</strong>. Porady i prace dobiorą się same.</p>`; };
document.addEventListener('input', e => { const f = e.target.form; if (f?.dataset.form !== 'plant') return; const n = e.target.name; if (n === 'name') plantHint(f); else if (['group', 'color', 'm'].includes(n)) f.dataset['t' + n] = '1'; });
async function rename(f, d, id) {
  const b = structuredClone(items.get(id)), s = b.spots.find(x => x.id === pick), p = who(s), k = keyOf(s), name = d.get('name').trim(), c = species(d.get('kind')), kind = c?.id || ''; if (!name) throw new Error('Wpisz nazwę rośliny.');
  const all = spotsOf(b).filter(x => keyOf(x) === k), these = d.get('one') ? [s] : all, look = kind === (p.species || '') ? {} : c ? { species: kind, group: c.group, color: c.color, bloom: c.bloom } : { species: '' };
  if (!p.planned && these.length === all.length) { await save({ ...p, ...look, name }); for (const x of these) x.species = kind; }
  else if (p.planned && c && c.name === name) for (const x of these) { x.plant = ''; x.species = kind; }
  else {
    // Własna nazwa potrzebuje osobnej karty. Planowana zostaje przy tym na liście zakupów.
    const { planned, id: _, ...base } = p, twin = plants().find(x => x.id !== p.id && x.place === b.name && x.species === kind && plain(x.name) === plain(name));
    const q = twin || await save({ type: 'plant', place: b.name, species: kind, group: base.group, color: base.color, bloom: base.bloom || c?.bloom || [], ...look, name, id: uid() });
    for (const x of these) { x.plant = q.id; x.species = kind; } if (planned) b.extra = [...new Set([...(b.extra || []), q.id])];
  }
  if (p.planned && !b.spots.some(x => who(x) && keyOf(x) === k)) b.got = (b.got || []).filter(x => x !== k);
  await save(b); toast('Poprawiono nazwę: ' + name);
}
SUBMIT.rename = rename;
document.addEventListener('input', e => { const f = e.target.form; if (f?.dataset.form !== 'rename') return; if (e.target.name === 'kind') f.dataset.hand = '1'; if (e.target.name !== 'one') renameHint(f); });

// ---------- lista zakupów ----------
// Domyślnie obejmuje rośliny planowane. extra: rośliny z ogrodu dopisane do listy, got: już kupione (klucze jak w keyOf).
function shopping(b) {
  const m = new Map(); for (const s of spotsOf(b)) { const k = keyOf(s), r = m.get(k) || { k, p: who(s), n: 0 }; r.n += s.n; m.set(k, r); }
  const all = [...m.values()].sort((x, y) => byName(x.p, y.p)), on = r => r.p.planned || (b.extra || []).includes(r.k);
  return { buy: all.filter(on), own: all.filter(r => !on(r)), got: new Set(b.got || []) };
}
function vShop(id) {
  const b = items.get(id); if (!b || b.deleted || b.type !== 'bed') return vBed(id);
  const { buy, own, got } = shopping(b), left = buy.filter(r => !got.has(r.k)).length, moved = buy.some(r => r.p.planned && got.has(r.k)), sub = p => [species(p.species)?.latin, p.planned ? '' : 'masz już w ogrodzie'].filter(Boolean).map(esc).join(', ');
  return [`<div class="bar2 flat"><a class="round" href="#/rabata/${esc(id)}" aria-label="Wróć do rabaty">‹</a><h1>Lista zakupów</h1><span class="round none"></span></div>`, `<p class="say">${esc(b.name)}. ${!buy.length ? 'Nie ma nic do kupienia.' : left ? `Zostało do kupienia: <strong>${left}</strong> z ${buy.length}.` : 'Wszystko kupione.'}</p>
  ${buy.length ? `<section class="todo shop"><ul class="tasks">${buy.map(r => `<li><label><input type="checkbox" data-got="${esc(r.k)}" data-id="${esc(id)}" ${got.has(r.k) ? 'checked' : ''}>${ava(r.p)}<span class="${got.has(r.k) ? 'done' : ''}"><strong>${esc(r.p.name)}</strong><small>${sub(r.p)}</small></span><b class="qty">× ${r.n}</b></label>${r.p.planned ? '' : `<button class="x" data-act="extra" data-id="${esc(id)}" data-k="${esc(r.k)}">Usuń</button>`}</li>`).join('')}</ul></section>
  <div class="row"><button class="main" data-act="sendlist" data-id="${esc(id)}">Wyślij listę</button>${moved ? `<button data-act="adopt" data-id="${esc(id)}">Dodaj kupione do ogrodu</button>` : ''}</div>` : ''}
  ${own.length ? `<section><h2>Masz już w ogrodzie</h2><p class="soft">Te rośliny z rabaty są w „Moich roślinach”. Dopisz je, jeśli brakuje Ci sztuk.</p><div class="legend">${own.map(r => `<button data-act="extra" data-id="${esc(id)}" data-k="${esc(r.k)}" aria-label="Dopisz do listy: ${esc(r.p.name)}">${ava(r.p)}<span><strong>${esc(r.p.name)}</strong><small>Na rabacie: ${pieces(r.n)}</small></span><i class="put">+</i></button>`).join('')}</div></section>` : ''}
  ${buy.length || own.length ? '' : empty('Rabata jest pusta', 'Najpierw zaplanuj na niej rośliny.', `<a class="btn main" href="#/rabata/${esc(id)}">Wróć do rabaty</a>`)}`];
}
async function adopt(b, cid) {
  const c = species(cid), p = await save({ id: uid(), type: 'plant', species: c.id, name: c.name, place: b.name, group: c.group, color: c.color, bloom: c.bloom, planted: today() });
  const now = structuredClone(items.get(b.id)); for (const s of now.spots) if (s.species === cid && who(s)?.planned) s.plant = p.id; now.got = (now.got || []).filter(k => k !== 'g:' + cid); await save(now); return c.name;
}
async function sendList(b) {
  const { buy, got } = shopping(b), rows = buy.filter(r => !got.has(r.k)); if (!rows.length) return toast('Wszystko jest już kupione');
  const text = `Lista zakupów, ${b.name}:\n` + rows.map(r => { const l = species(r.p.species)?.latin; return `• ${r.p.name}${l ? ` (${l})` : ''} × ${r.n}`; }).join('\n');
  if (navigator.share) { try { await navigator.share({ text }); } catch (e) { if (e.name !== 'AbortError') throw e; } return; } await navigator.clipboard.writeText(text); toast('Lista skopiowana. Wklej ją do wiadomości.');
}

// ---------- album roku ----------
// Zdjęcia z dziennika ułożone miesiącami. hide: zdjęcia pominięte w albumie, w dzienniku zostają.
const albumYears = () => [...new Set(journal().filter(e => e.photos?.length).map(e => e.date.slice(0, 4)))].reverse();
function vAlbum(y) {
  const ys = albumYears(), back = '<a class="round" href="#/dziennik" aria-label="Wróć do dziennika">‹</a>', head = t => `<div class="bar2 flat">${back}<h1>${t}</h1><span class="round none"></span></div>`;
  if (!ys.length) return [head('Album roku'), empty('Album czeka na zdjęcia', 'Dodawaj zdjęcia do dziennika, a tu ułożą się same, miesiąc po miesiącu.', '<button class="main" data-act="entry">Dodaj wpis ze zdjęciem</button>')];
  if (!ys.includes(y)) y = ys[0]; const all = journal().filter(e => e.date.startsWith(y) && e.photos?.length).flatMap(e => e.photos.map(id => ({ id, e }))), on = all.filter(x => !(x.e.hide || []).includes(x.id)), off = all.length - on.length, by = new Map();
  for (const x of on) { const m = +x.e.date.slice(5, 7); by.set(m, [...(by.get(m) || []), x]); }
  const fig = ({ id, e }) => { const p = items.get(e.plant), name = p && !p.deleted ? p.name : e.place || ''; return `<figure><button class="shot" data-act="photo" data-id="${esc(id)}" aria-label="Powiększ zdjęcie z ${fmt(e.date)}"><img data-photo="${esc(id)}" alt="${esc(name || 'Ogród')}, ${fmt(e.date)}"></button><figcaption>${name ? `<strong>${esc(name)}</strong>` : ''}<small>${fmt(e.date)}</small>${e.text ? `<p>${esc(e.text.length > 140 ? e.text.slice(0, 137).trimEnd() + '…' : e.text)}</p>` : ''}<button class="x" data-act="hidepic" data-id="${esc(e.id)}" data-k="${esc(id)}">Pomiń w albumie</button></figcaption></figure>`; };
  return [head('Album roku'), `${ys.length > 1 ? `<div class="chips noprint">${ys.map(v => `<a href="#/album/${v}" ${v === y ? 'aria-current="page"' : ''}>${v}</a>`).join('')}</div>` : ''}
  <section class="cover"><p>${esc(config().title)}</p><h2>${y}</h2><p>${on.length} ${plural(on.length, 'zdjęcie', 'zdjęcia', 'zdjęć')}, ${by.size} ${plural(by.size, 'miesiąc', 'miesiące', 'miesięcy')}</p></section>
  ${[...by].map(([m, v]) => `<section class="page"><h2>${M[m][0].toUpperCase() + M[m].slice(1)}</h2><div class="pics n${Math.min(v.length, 3)}">${v.map(fig).join('')}</div></section>`).join('')}
  <div class="row noprint">${on.length ? '<button class="main" data-act="print">Drukuj lub zapisz PDF</button>' : ''}${off ? `<button data-act="showpics" data-k="${y}">Przywróć pominięte (${off})</button>` : ''}</div>`];
}

// ---------- etykiety z kodem QR ----------
// Kod zawiera tylko adres karty rośliny. Nazwa i zdjęcia zostają na urządzeniu.
let tagged = null, tagSize = 'male';
const tagUrl = p => location.origin + location.pathname.replace(/index\.html$/, '') + '#/roslina/' + p.id;
function vTags(id) {
  const ps = plants(), head = `<div class="bar2 flat"><a class="round" href="#/${id ? 'roslina/' + esc(id) : 'rosliny'}" aria-label="Wróć">‹</a><h1>Etykiety</h1><span class="round none"></span></div>`;
  if (!ps.length) return [head, empty('Najpierw dodaj rośliny', 'Dla każdej wydrukujesz etykietę z kodem QR.', '<button class="main" data-act="plant">Dodaj roślinę</button>')];
  if (typeof QR !== 'object') { script('qr.js').then(() => location.hash.startsWith('#/etykiety') && render()).catch(fail); return [head, '<p class="say">Przygotowuję kody…</p>']; }
  tagged ||= new Set(id && ps.some(p => p.id === id) ? [id] : ps.map(p => p.id)); const on = ps.filter(p => tagged.has(p.id));
  return [head, `<p class="say noprint">Wydrukuj etykiety i wetknij je przy roślinach. Po zeskanowaniu kodu aparatem otworzy się karta rośliny.</p>
  <div class="noprint">${seg('tagsize', tagSize, [['male', 'Małe, 6 × 3 cm'], ['duze', 'Duże, 9 × 4,5 cm']], 'Wielkość etykiet')}</div>
  <section class="labels ${tagSize}">${on.map(p => `<div class="label">${QR.svg(tagUrl(p))}<div><strong>${esc(p.name)}</strong><i>${esc(species(p.species)?.latin || '')}</i></div></div>`).join('')}</section>
  <div class="row noprint"><button class="main" data-act="print" ${on.length ? '' : 'disabled'}>Drukuj ${on.length} ${plural(on.length, 'etykietę', 'etykiety', 'etykiet')}</button></div>
  ${/^(localhost|127\.|\[)/.test(location.hostname) ? '<p class="warn noprint">To podgląd na komputerze. Etykiety do ogrodu drukuj ze strony w internecie, bo te kody nie zadziałają na telefonie.</p>' : ''}
  <section class="noprint"><div class="head"><h2>Które rośliny</h2><button class="small" data-act="tagall">${on.length === ps.length ? 'Odznacz wszystkie' : 'Zaznacz wszystkie'}</button></div><ul class="tasks box">${ps.map(p => `<li><label><input type="checkbox" data-tag="${esc(p.id)}" ${tagged.has(p.id) ? 'checked' : ''}>${ava(p)}<span><strong>${esc(p.name)}</strong><small>${esc(p.place || '')}</small></span></label></li>`).join('')}</ul></section>
  <p class="soft noprint">Karta otworzy się tylko na urządzeniu, na którym jest ten ogród. Po przeniesieniu danych kopią etykiety działają dalej. Papier ochroni laminat albo przezroczysta taśma.</p>`];
}

// ---------- koło roku ----------
// Miesiące biegną w koło, każdy łuk to jeden gatunek. Wybrany miesiąc stoi zawsze na górze.
const MG = ['', 'stycznia', 'lutego', 'marca', 'kwietnia', 'maja', 'czerwca', 'lipca', 'sierpnia', 'września', 'października', 'listopada', 'grudnia'];
let wheelM = 0, wheelR = 0, wheelDrag = null;
const mod12 = m => ((m - 1) % 12 + 12) % 12 + 1, wheelPlants = () => plants().filter(p => p.bloom?.length && (!bloomPlace || p.place === bloomPlace));
// Ciągłe okresy kwitnienia, także przez przełom roku, na przykład od grudnia do marca.
const runsOf = ms => ms.length > 11 ? [{ a: 1, n: 12 }] : ms.filter(m => !ms.includes(mod12(m - 1))).map(a => { let n = 1; while (ms.includes(mod12(a + n))) n++; return { a, n }; });
function wheelKinds(ps) {
  const by = new Map(); for (const p of ps) { const k = p.species || p.id; by.set(k, [...(by.get(k) || []), p]); }
  return [...by].map(([k, v]) => ({ k, v, ms: ALL.filter(m => v.some(p => p.bloom.includes(m))), c: v[0].color }));
}
const wheelNear = m => { const t = -(m - .5) * 30; return t + 360 * Math.round((wheelR - t) / 360); };
function wheelSvg(ps) {
  const R0 = 62, R1 = 158, tr = [], at = (q, m) => { const w = m * Math.PI / 6 - Math.PI / 2; return `${(q * Math.cos(w)).toFixed(1)} ${(q * Math.sin(w)).toFixed(1)}`; };
  const arcs = wheelKinds(ps).flatMap(g => runsOf(g.ms).map(x => ({ ...x, g }))).sort((x, y) => x.a - y.a || y.n - x.n);
  for (const x of arcs) { const on = Array.from({ length: x.n }, (_, i) => mod12(x.a + i)); let t = tr.findIndex(u => !on.some(m => u.has(m))); if (t < 0) t = tr.push(new Set()) - 1; on.forEach(m => tr[t].add(m)); x.t = t; }
  const st = Math.min(11, (R1 - R0) / (tr.length || 1)), now = new Date().getMonth() + 1;
  const arc = x => { const q = R1 - st * (x.t + .5), pad = Math.min(.3, st * .5 / q * 6 / Math.PI + .05); return `<path data-ms="${x.g.ms.join(' ')}" d="M${at(q, x.a - 1 + pad)}A${q.toFixed(1)} ${q.toFixed(1)} 0 ${x.n - 2 * pad > 6 ? 1 : 0} 1 ${at(q, x.a - 1 + x.n - pad)}" stroke="${esc(x.g.c)}"/>`; };
  return `<svg class="kolo" viewBox="-195 -195 390 390" style="--r:${wheelR}deg" tabindex="0" role="slider" aria-label="Miesiąc na kole roku" aria-valuemin="1" aria-valuemax="12">
    <path class="klin" d="M${at(R0 - 4, -.5)}L${at(190, -.5)}A190 190 0 0 1 ${at(190, .5)}L${at(R0 - 4, .5)}A${R0 - 4} ${R0 - 4} 0 0 0 ${at(R0 - 4, -.5)}Z"/>
    <g class="obrot"><g class="szprychy">${ALL.map(m => `<path d="M${at(R0 - 4, m)}L${at(R1 + 4, m)}"/>`).join('')}</g><g class="luki" stroke-width="${(st * .78).toFixed(2)}">${arcs.map(arc).join('')}</g>
    ${ALL.map(m => `<g transform="translate(${at(176, m - .5)})"><text data-mies="${m}" class="${m === now ? 'teraz' : ''}" y="5">${MS[m]}</text></g>`).join('')}</g>
    <text class="ile" y="6"></text><text class="podile" y="27"></text></svg>`;
}
function wheelList(ps, m) {
  const l = wheelKinds(ps.filter(p => p.bloom.includes(m))).map(g => { const run = runsOf(ALL.filter(x => g.v.some(p => p.bloom.includes(x)))).find(x => Array.from({ length: x.n }, (_, i) => mod12(x.a + i)).includes(m)), end = mod12(run.a + run.n - 1), left = (end - m + 12) % 12;
    return { ...g, left, first: run.a === m, t: run.n > 11 ? 'cały rok' : !left ? 'ostatni miesiąc' : `${run.a === m ? 'zaczyna, ' : ''}do ${MG[end]}` }; }).sort((a, b) => b.first - a.first || a.left - b.left || a.v[0].name.localeCompare(b.v[0].name, 'pl'));
  if (!l.length) { const x = ALL.map(i => mod12(m + i)).find(x => ps.some(p => p.bloom.includes(x))); return `<p class="soft">Nic nie kwitnie.${x ? ` Najbliższe kwiaty będą w ${ML[x]}: ${esc(andList([...new Set(ps.filter(p => p.bloom.includes(x)).map(p => p.name))]))}.` : ''}</p>`; }
  const dot = p => `<i style="background:${esc(p.color)}"></i>`, row = g => g.v.length === 1 ? `<li><a href="#/roslina/${esc(g.v[0].id)}">${dot(g.v[0])}<span>${esc(g.v[0].name)}</span><small>${g.t}</small></a></li>`
    : `<li><details><summary>${dot(g.v[0])}<span>${esc(species(g.k)?.name || g.v[0].name)} <b>× ${g.v.length}</b></span><small>${g.t}</small></summary>${g.v.map(p => `<a href="#/roslina/${esc(p.id)}">${dot(p)}<span>${esc(p.name)}${p.place && !bloomPlace ? `<em>${esc(p.place)}</em>` : ''}</span></a>`).join('')}</details></li>`;
  return `<ul>${l.slice(0, 7).map(row).join('')}</ul>${l.length > 7 ? `<details class="wiecej"><summary>Pokaż jeszcze ${l.length - 7}</summary><ul>${l.slice(7).map(row).join('')}</ul></details>` : ''}`;
}
function wheelPaint(m) {
  const e = $('.rok'), v = e?.querySelector('.kolo'), ps = wheelPlants(); if (!v) return; const n = ps.filter(p => p.bloom.includes(m)).length, say = `${n ? `${n} ${plural(n, 'roślina', 'rośliny', 'roślin')}` : 'nic nie kwitnie'}`;
  wheelM = m; v.setAttribute('aria-valuenow', m); v.setAttribute('aria-valuetext', `${M[m]}, ${say}`);
  v.querySelectorAll('[data-ms]').forEach(x => x.classList.toggle('on', x.dataset.ms.split(' ').includes(String(m)))); v.querySelectorAll('[data-mies]').forEach(x => x.classList.toggle('on', +x.dataset.mies === m));
  v.querySelector('.ile').textContent = n; v.querySelector('.podile').textContent = plural(n, 'roślina', 'rośliny', 'roślin'); e.querySelector('.miesiac').textContent = `Kwitnie w ${ML[m]}`; e.querySelector('.lista').innerHTML = wheelList(ps, m);
}
function wheelTo(m) { wheelR = wheelNear(m); wheelPaint(m); $('.kolo')?.style.setProperty('--r', wheelR + 'deg'); }
function wheelCard() {
  if (!wheelM) wheelM = new Date().getMonth() + 1; wheelR = wheelNear(wheelM);
  return `<section class="rok"><div class="tarczka">${wheelSvg(wheelPlants())}<div class="obroc"><button data-act="wheel" data-d="-1" aria-label="Poprzedni miesiąc">‹</button><p class="soft">Przesuń koło w bok albo dotknij miesiąca</p><button data-act="wheel" data-d="1" aria-label="Następny miesiąc">›</button></div></div><div class="kwitnace"><h2 class="miesiac" aria-live="polite"></h2><div class="lista"></div></div></section>`;
}
const wheelAngle = (v, e) => { const b = v.getBoundingClientRect(), x = e.clientX - b.left - b.width / 2, y = e.clientY - b.top - b.height / 2; return { a: Math.atan2(x, -y) * 180 / Math.PI, q: Math.hypot(x, y) / b.width * 390 }; };
document.addEventListener('pointerdown', e => { const v = e.target.closest?.('.kolo'); if (!v || e.button || wheelDrag) return; const w = wheelAngle(v, e); wheelDrag = { v, id: e.pointerId, a: w.a, q: w.q, x: e.clientX, y: e.clientY, on: false }; });
document.addEventListener('pointermove', e => {
  const g = wheelDrag; if (!g || e.pointerId !== g.id) return; if (!g.on) { if (Math.hypot(e.clientX - g.x, e.clientY - g.y) < 7) return; if (g.q < 40) { wheelDrag = null; return; } g.on = true; g.v.classList.add('ciag'); try { g.v.setPointerCapture(e.pointerId); } catch { /* palec już puszczony */ } }
  const { a } = wheelAngle(g.v, e); wheelR += ((a - g.a + 540) % 360) - 180; g.a = a; g.v.style.setProperty('--r', wheelR + 'deg'); const m = mod12(Math.floor(-wheelR / 30) + 1); if (m !== wheelM) wheelPaint(m);
});
const wheelDrop = e => { const g = wheelDrag; if (!g || e.pointerId !== g.id) return; wheelDrag = null; g.v.classList.remove('ciag'); if (g.on) wheelTo(wheelM); else if (e.type === 'pointerup' && g.q > 58) wheelTo(mod12(Math.floor((g.a - wheelR) / 30) + 1)); };
document.addEventListener('pointerup', wheelDrop); document.addEventListener('pointercancel', wheelDrop);
document.addEventListener('keydown', e => { if (!e.target.classList?.contains('kolo')) return; const m = { ArrowRight: wheelM + 1, ArrowUp: wheelM + 1, ArrowLeft: wheelM - 1, ArrowDown: wheelM - 1, Home: 1, End: 12 }[e.key]; if (m === undefined) return; e.preventDefault(); wheelTo(mod12(m)); });

// Kalendarz kwitnienia: rośliny w wierszach, miesiące w kolumnach, niżej podpowiedzi na puste miesiące.
function vBloom() {
  const all = plants(), pl = [...new Set(all.map(p => p.place).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'pl')); if (!pl.includes(bloomPlace)) bloomPlace = '';
  const ps = all.filter(p => !bloomPlace || p.place === bloomPlace), fl = ps.filter(p => p.bloom?.length).sort((a, b) => Math.min(...a.bloom) - Math.min(...b.bloom) || Math.max(...a.bloom) - Math.max(...b.bloom) || byName(a, b)), green = ps.filter(p => !p.bloom?.length);
  if (!all.length) return empty('Najpierw dodaj rośliny', 'Zobaczysz tu, co kwitnie w każdym miesiącu i kiedy w ogrodzie jest pusto.', '<button class="main" data-act="plant">Dodaj roślinę</button><button data-act="demo">Pokaż przykład</button>');
  const now = new Date().getMonth() + 1, count = m => fl.filter(p => p.bloom.includes(m)).length, season = [2, 3, 4, 5, 6, 7, 8, 9, 10], none = season.filter(m => !count(m)), few = season.filter(m => count(m) === 1), gaps = [...none, ...few];
  const have = new Set(ps.map(p => p.species)), names = ms => ms.map(m => M[m]).join(', ');
  const ideas = m => CATALOG.filter(c => c.bloom.includes(m) && !have.has(c.id)).sort((a, b) => gaps.filter(g => b.bloom.includes(g)).length - gaps.filter(g => a.bloom.includes(g)).length || !!engraving(b.id) - !!engraving(a.id)).slice(0, 8);
  return `${pl.length ? `<label class="f">Miejsce w ogrodzie<select id="bplace"><option value="">Cały ogród</option>${pl.map(x => `<option ${x === bloomPlace ? 'selected' : ''}>${esc(x)}</option>`).join('')}</select></label>` : ''}
  ${fl.length ? wheelCard() : ''}
  <p class="say">${none.length ? `Nic nie kwitnie: <strong>${names(none)}</strong>.` : 'Od lutego do października zawsze coś kwitnie.'}${few.length ? ` Tylko jedna roślina: <strong>${names(few)}</strong>.` : ''}</p>
  ${fl.length ? `<details class="reszta tabela"><summary>Tabela wszystkich roślin <small>${fl.length}</small></summary><div><section class="card cal"><div class="cr ch" aria-hidden="true"><span></span>${ALL.map(m => `<b class="${m === now ? 'now' : ''}">${MS[m]}</b>`).join('')}</div>
  ${fl.map(p => `<a class="cr" href="#/roslina/${esc(p.id)}" aria-label="${esc(p.name)}, kwitnie: ${names(p.bloom)}"><span>${esc(p.name)}</span>${ALL.map(m => `<i class="${p.bloom.includes(m) ? `f ${p.bloom.includes(m - 1) ? '' : 'l'} ${p.bloom.includes(m + 1) ? '' : 'r'}` : ''}" ${p.bloom.includes(m) ? `style="--c:${esc(p.color)}"` : ''}></i>`).join('')}</a>`).join('')}
  <div class="cr sum"><span>Razem</span>${ALL.map(m => `<b class="${season.includes(m) && !count(m) ? 'zero' : ''}">${count(m)}</b>`).join('')}</div></section></div></details>` : ''}
  ${green.length ? `<p class="soft">Bez wpisanego kwitnienia: ${green.map(p => esc(p.name)).join(', ')}.</p>` : ''}
  ${gaps.slice(0, 4).sort((a, b) => a - b).map(m => { const c = ideas(m); return c.length ? `<section><h2>Co może zakwitnąć w ${ML[m]}</h2><div class="strip">${c.map(x => `<a href="#/gatunek/${x.id}">${picture({ species: x.id, group: x.group, color: x.color })}<span>${esc(x.name)}</span></a>`).join('')}</div></section>` : ''; }).join('')}`;
}

// Przeciąganie roślin po rabacie. Zapis następuje dopiero po puszczeniu.
const nowBed = () => items.get(location.hash.split('/')[2]);
const setSpots = (b, spots) => save({ ...b, spots });
function at(svg, e) { const q = new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.getScreenCTM().inverse()); return { x: q.x, y: q.y }; }
function redraw(svg, b) { const all = spotsOf(b); for (const s of all) { const g = svg.querySelector(`[data-spot="${CSS.escape(s.id)}"]`); if (g) { g.setAttribute('transform', `translate(${s.x} ${s.y})`); g.classList.toggle('bad', !!clashes(b, s, all).length); } } const m = all.find(x => x.id === pick), o = svg.querySelector('.odl'); if (o) o.innerHTML = m ? gapLines(b, m, +svg.dataset.u) : ''; }
document.addEventListener('pointerdown', e => {
  const g = e.target.closest?.('[data-spot]'), svg = g?.closest('[data-bed]'); if (!svg || !moveOn || drag || e.button) return;
  const b = structuredClone(items.get(svg.dataset.bed)), s = b.spots.find(x => x.id === g.dataset.spot), p = at(svg, e);
  drag = { svg, b, s, dx: s.x - p.x, dy: s.y - p.y, x0: e.clientX, y0: e.clientY, id: e.pointerId, moved: false }; pick = s.id; if (seek) { seek = false; svg.classList.remove('miga'); svg.querySelectorAll('.blady, .ten').forEach(x => x.classList.remove('blady', 'ten')); }
  svg.querySelectorAll('.sp.on').forEach(x => x.classList.remove('on')); g.classList.add('on'); redraw(svg, b); svg.setPointerCapture(e.pointerId); e.preventDefault();
});
// Bez włączonego przesuwania palec przewija plan, a dotknięcie tylko wybiera roślinę.
document.addEventListener('click', e => { const g = e.target.closest?.('[data-bed] [data-spot]'); if (!g || moveOn) return; pick = g.dataset.spot; seek = false; render(); });
document.addEventListener('pointermove', e => {
  if (!drag || e.pointerId !== drag.id) return; if (!drag.moved && Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0) < 5) return;
  drag.moved = true; const p = at(drag.svg, e); Object.assign(drag.s, keep(drag.b, p.x + drag.dx, p.y + drag.dy, Math.min(sizeOf(drag.s) / 2, 15))); redraw(drag.svg, drag.b);
});
function drop(e) { if (!drag || e.pointerId !== drag.id) return; const d = drag; drag = null; if (e.type !== 'pointerup' || !d.moved) return render();
  const id = d.b.id, old = items.get(id).spots.find(x => x.id === d.s.id);
  setSpots(items.get(id), d.b.spots).then(() => toast('Przesunięto roślinę', async () => { const b = items.get(id); if (!b || b.deleted) return; await setSpots(b, b.spots.map(x => x.id === old.id ? { ...x, x: old.x, y: old.y } : x)); render(); toast('Roślina wróciła na miejsce'); })).catch(fail).finally(() => render()); }
document.addEventListener('pointerup', drop); document.addEventListener('pointercancel', drop);
document.addEventListener('keydown', e => {
  const svg = e.target.closest?.('[data-bed]'), d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (!svg || !d || !pick) return;
  const b = structuredClone(items.get(svg.dataset.bed)), s = b.spots.find(x => x.id === pick); if (!s) return; e.preventDefault();
  const k = e.shiftKey ? 25 : 5; Object.assign(s, keep(b, s.x + d[0] * k, s.y + d[1] * k, Math.min(sizeOf(s) / 2, 15)));
  setSpots(b, b.spots).then(() => { render(); $('[data-bed]')?.focus({ preventScroll: true }); }).catch(fail);
});
const putGrid = (q = '') => {
  const b = nowBed(), ok = t => t.toLocaleLowerCase('pl').includes(q.trim().toLocaleLowerCase('pl')), here = p => p.place === b.name;
  const a = plants().filter(p => p.group !== 'trawnik' && ok(`${p.name} ${species(p.species)?.name || ''}`)).sort((x, y) => here(y) - here(x) || byName(x, y)), c = CATALOG.filter(x => x.group !== 'trawnik' && ok(`${x.name} ${x.latin}`)).sort(byName);
  const btn = (p, attr) => `<button type="button" data-act="put" ${attr}>${ava(p)}<span><strong>${esc(p.name)}</strong><small>co ${gapOf(p)} cm${p.place ? ', ' + esc(p.place) : ''}</small></span></button>`;
  return (a.length ? `<h3>Z Twojego ogrodu</h3>${a.map(p => btn(p, `data-id="${esc(p.id)}"`)).join('')}` : '') + (c.length ? `<h3>Z katalogu, jako planowana</h3>${c.map(x => btn({ name: x.name, species: x.id, group: x.group, color: x.color }, `data-k="${x.id}"`)).join('')}` : '') || '<p>Nic nie pasuje do wyszukiwania.</p>';
};
function putForm() { open(`<div class="put"><h2>Co posadzić?</h2><input type="search" id="pq" placeholder="Szukaj rośliny" aria-label="Szukaj rośliny"><div id="plist" class="legend">${putGrid()}</div><button class="x" data-act="close">Anuluj</button></div>`); }
// ---------- rysowanie własnego kształtu ----------
// Kartka ma proporcje 4:3 i szerokość ed.bw cm. Punkty są we współrzędnych kartki, (ox, oy) to róg dotychczasowej rabaty.
let ed = null; const SHEETS = [200, 300, 400, 600, 800, 1000, 1500, 2000, 3000, 4000], sheetFor = (w, h) => SHEETS.find(s => s >= w * 1.3 && s * .75 >= h * 1.3) || 4000;
const READY = {
  fala: [[.04, .42], [.16, .1], [.34, .02], [.5, .2], [.66, .26], [.84, .08], [.97, .3], [.98, .62], [.84, .9], [.68, .98], [.52, .78], [.36, .7], [.2, .92], [.07, .8]],
  nerka: [[.02, .55], [.1, .15], [.32, 0], [.55, .05], [.8, .02], [.97, .3], [.95, .75], [.8, 1], [.64, .82], [.48, .62], [.32, .78], [.16, .98]],
};
function fitTo(pts, x, y, w, h) { for (let i = 0; i < 4; i++) { const b = boxOf(curve(pts)); pts = pts.map(p => [x + (p[0] - b.x) * w / b.w, y + (p[1] - b.y) * h / b.h]); } return pts; }
function cross(a, b, c, d) { const s = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]); return s(a, b, c) * s(a, b, d) < 0 && s(c, d, a) * s(c, d, b) < 0; }
function knotted(o) { const n = o.length; for (let i = 0; i < n; i++) for (let j = i + 2; j < n; j++) if ((j + 1) % n !== i && cross(o[i], o[i + 1], o[j], o[(j + 1) % n])) return true; return false; }
// Zamknięta linia podzielona na n równych odcinków.
function evenly(o, n) {
  const c = [...o, o[0]], at = [0]; for (let i = 1; i < c.length; i++) at.push(at[i - 1] + Math.hypot(c[i][0] - c[i - 1][0], c[i][1] - c[i - 1][1]));
  let i = 1; return Array.from({ length: n }, (_, k) => { const t = at.at(-1) * k / n; while (at[i] < t) i++; const f = (t - at[i - 1]) / (at[i] - at[i - 1] || 1); return [c[i - 1][0] + (c[i][0] - c[i - 1][0]) * f, c[i - 1][1] + (c[i][1] - c[i - 1][1]) * f]; });
}
// Ślad palca zamienia w gładki obrys z możliwie małą liczbą punktów.
function tidy(t) {
  const n = t.length, k = Math.floor(n * .3); if (n < 8) return null;
  let cut = null; for (let i = 0; i < k && !cut; i++) for (let j = n - 2; j > n - k; j--) if (cross(t[i], t[i + 1], t[j], t[j + 1])) { cut = t.slice(i + 1, j + 1); break; }
  if (!cut) { let e = n - 1; const far = i => Math.hypot(t[i][0] - t[0][0], t[i][1] - t[0][1]); for (let i = n - k; i < n; i++) if (far(i) < far(e)) e = i; cut = t.slice(0, e + 1); }
  let s = evenly(cut, 96); for (let r = 0; r < 3; r++) s = s.map((p, i) => { const a = s[(i + 95) % 96], b = s[(i + 1) % 96]; return [(a[0] + 2 * p[0] + b[0]) / 4, (a[1] + 2 * p[1] + b[1]) / 4]; });
  if (turned(s) < 0) s.reverse(); const b = boxOf(s), ok = Math.hypot(b.w, b.h) * .009; let pts;
  for (const m of [8, 10, 12, 14, 16, 20, 24, 28]) { pts = evenly(s, m); const o = curve(pts); if (s.every(p => Math.abs(near(o, ...p).d) < ok)) break; } return pts;
}
const edSnap = () => ({ pts: ed.pts, ox: ed.ox, oy: ed.oy, bw: ed.bw }), edSay = t => { const e = $('#bmsg'); if (e) e.textContent = t; };
function edStart(b, id) { const bw = sheetFor(b.w, b.h), ox = (bw - b.w) / 2, oy = (bw * .75 - b.h) / 2; ed = { bw, ox, oy, bed: id ? b : null, pts: b.shape === 'free' ? b.pts.map(p => [p[0] + ox, p[1] + oy]) : null, past: [], sel: -1, trace: null, grab: null }; }
function edSheet(bw) { const b = ed.pts ? boxOf(curve(ed.pts)) : { x: ed.bw / 2, y: ed.bw * .375, w: 0, h: 0 }, dx = bw / 2 - b.x - b.w / 2, dy = bw * .375 - b.y - b.h / 2; ed.bw = bw; ed.ox += dx; ed.oy += dy; if (ed.pts) ed.pts = ed.pts.map(p => [p[0] + dx, p[1] + dy]); }
// Przyjmuje nowy obrys: wymiary zaokrągla do 10 cm i wpisuje w pola formularza.
function edTake(pts, was, size) {
  const o = pts && curve(pts), b = o && boxOf(o), to = (v, a) => Math.max(a, Math.min(3000, Math.round(v / 10) * 10));
  if (!o || b.w < 45 || b.h < 25) { edSay('Ten kształt jest za mały. Najmniejsza rabata ma 50 × 30 cm.'); return false; } if (knotted(o)) { edSay('Linia przecina sama siebie. Spróbuj jeszcze raz.'); return false; }
  const w = size ? size[0] : to(b.w, 50), h = size ? size[1] : to(b.h, 30); ed.past.push(was); ed.pts = fitTo(pts, b.x, b.y, w, h); if (b.x + w > ed.bw || b.y + h > ed.bw * .75) edSheet(Math.max(ed.bw, sheetFor(w, h)));
  const f = $('[data-form=bed]'); f.elements.w.value = w / 100; f.elements.h.value = h / 100; edSay('Przeciągnij kropkę, żeby poprawić brzeg. Dotknij linii, żeby dodać nową.'); return true;
}
function edFields() { const f = $('[data-form=bed]'), w = Math.round(f.elements.w.value * 100), h = Math.round(f.elements.h.value * 100); if (f.elements.shape.value !== 'free' || !(w >= 50 && h >= 30 && w <= 3000 && h <= 3000)) return; if (!ed.pts) return edSheet(sheetFor(w, h)); const b = boxOf(curve(ed.pts)); if (Math.abs(b.w - w) > 1 || Math.abs(b.h - h) > 1) edTake(ed.pts, edSnap(), [w, h]); }
function board() {
  const box = $('#board'), f = $('[data-form=bed]'), free = f.elements.shape.value === 'free'; $('#own').hidden = !free; if (!free) return;
  const { bw, pts, trace } = ed, bh = bw * .75, u = bw / (box.clientWidth || 320), grid = bw > 800 ? 100 : 50, o = pts && curve(pts), b = o && boxOf(o); let net = ''; for (let x = grid; x < bw; x += grid) net += `M${x} 0V${bh}`; for (let y = grid; y < bh; y += grid) net += `M0 ${y}H${bw}`;
  const old = ed.bed && !pts ? `<path class="old" transform="translate(${ed.ox} ${ed.oy})" d="${pathOf(outline(ed.bed))}"/>` : '', dots = ed.bed ? spotsOf(ed.bed).map(s => `<circle cx="${s.x + ed.ox}" cy="${s.y + ed.oy}" r="${Math.max(5 * u, sizeOf(s) / 2)}" fill="${esc(who(s).color)}" fill-opacity=".55" stroke="#fff" stroke-width="${u}"/>`).join('') : '';
  box.innerHTML = `<svg viewBox="0 0 ${bw} ${bh}" role="img" aria-label="${b ? `Rysunek rabaty ${metres(Math.round(b.w))} na ${metres(Math.round(b.h))} m` : 'Pusta kartka do rysowania'}"><path class="net2" d="${net}"/>${old}${o ? `<path d="${pathOf(o)}" fill="#513a2b" stroke="#c08a58" stroke-width="${5 * u}" stroke-linejoin="round"/>` : ''}${dots}${o ? measures(b.x, b.y, Math.round(b.w), Math.round(b.h), Math.max(b.x - 20 * u, 12 * u), Math.min(b.y + b.h + 20 * u, bh - 12 * u), u) : ''}
  ${pts ? pts.map((p, i) => `<circle cx="${p[0]}" cy="${p[1]}" r="${(i === ed.sel ? 9 : 6.5) * u}" fill="${i === ed.sel ? '#b55239' : '#fffdf9'}" stroke="${i === ed.sel ? '#fffdf9' : '#b55239'}" stroke-width="${2 * u}"/>`).join('') : ''}${trace ? `<path class="trace" d="M${trace.map(p => p.map(v => v.toFixed(1)).join(' ')).join('L')}"/>` : ''}</svg>`;
  $('#bsize').textContent = `${o ? `Powierzchnia ${(Math.abs(turned(o)) / 1e4).toLocaleString('pl', { maximumFractionDigits: 1 })} m². ` : ''}Kartka ${metres(bw)} × ${metres(bh)} m, kratka ${grid} cm.`;
  $('[data-act=edundo]').disabled = !ed.past.length; $('[data-act=edcut]').disabled = ed.sel < 0 || !pts || pts.length < 5; $('[data-act=edblank]').disabled = !pts; const at = SHEETS.indexOf(bw); $('[data-act=edsheet][data-k="-1"]').disabled = !at || !!b && (b.w > SHEETS[at - 1] || b.h > SHEETS[at - 1] * .75); $('[data-act=edsheet][data-k="1"]').disabled = at === SHEETS.length - 1;
}
Object.assign(ACT, {
  edundo: () => { const p = ed.past.pop(); if (!p) return; Object.assign(ed, p, { sel: -1 }); if (ed.pts) { const b = boxOf(curve(ed.pts)), f = $('[data-form=bed]'); f.elements.w.value = Math.round(b.w) / 100; f.elements.h.value = Math.round(b.h) / 100; } board(); },
  edblank: () => { ed.past.push(edSnap()); ed.pts = null; ed.sel = -1; edSay('Narysuj palcem obrys rabaty, jednym ruchem dookoła.'); board(); },
  edcut: () => { const was = edSnap(), i = ed.sel; if (i < 0 || ed.pts.length < 5) return; if (edTake(ed.pts.filter((_, k) => k !== i), was)) ed.sel = -1; board(); },
  edsheet: d => { const s = SHEETS[SHEETS.indexOf(ed.bw) + +d.k]; if (s) edSheet(s); board(); },
  edready: d => { const f = $('[data-form=bed]'), w = Math.max(50, Math.min(3000, f.elements.w.value * 100 || 400)), h = Math.max(30, Math.min(3000, f.elements.h.value * 100 || 200)), was = edSnap(), bw = sheetFor(w, h); ed.pts = null; edSheet(bw); if (edTake(fitTo(READY[d.k], (bw - w) / 2, (bw * .75 - h) / 2, w, h), was)) ed.sel = -1; board(); },
});
const edAt = e => { const r = $('#board svg').getBoundingClientRect(), k = ed.bw / r.width, lim = (v, m) => Math.max(0, Math.min(m, v)); return [lim((e.clientX - r.left) * k, ed.bw), lim((e.clientY - r.top) * k, ed.bw * .75), k]; };
document.addEventListener('pointerdown', e => {
  const box = e.target.closest?.('#board'); if (!box || !ed || ed.grab || e.button) return; const [x, y, k] = edAt(e); e.preventDefault();
  if (!ed.pts) { ed.grab = { id: e.pointerId }; ed.trace = [[x, y]]; }
  else {
    const was = edSnap(); let i = -1, d = 24 * k; ed.pts.forEach((p, j) => { const l = Math.hypot(p[0] - x, p[1] - y); if (l < d) { d = l; i = j; } });
    if (i < 0 || d > 12 * k) { const c = near(curve(ed.pts), x, y); if (Math.abs(c.d) < 20 * k && ed.pts.length < 40) { i = Math.floor(c.i / 7) + 1; ed.pts = ed.pts.toSpliced(i, 0, [c.x, c.y]); } }
    ed.sel = i; if (i >= 0) ed.grab = { id: e.pointerId, i, was, dx: ed.pts[i][0] - x, dy: ed.pts[i][1] - y, x, y, k, moved: ed.pts !== was.pts };
  }
  if (ed.grab) try { box.setPointerCapture(e.pointerId); } catch {} board();
});
document.addEventListener('pointermove', e => {
  const g = ed?.grab; if (!g || e.pointerId !== g.id || !$('#board')) return; const l = e.getCoalescedEvents?.() || [];
  if (ed.trace) { for (const p of l.length ? l : [e]) { const q = edAt(p), z = ed.trace.at(-1); if (Math.hypot(q[0] - z[0], q[1] - z[1]) > 2 * q[2]) ed.trace.push([q[0], q[1]]); } }
  else { const [x, y] = edAt(e); if (!g.moved && Math.hypot(x - g.x, y - g.y) < 4 * g.k) return; g.moved = true; ed.pts = ed.pts.with(g.i, [x + g.dx, y + g.dy]); } board();
});
function edDrop(e) {
  const g = ed?.grab; if (!g || e.pointerId !== g.id) return; ed.grab = null; const t = ed.trace; ed.trace = null; if (!$('#board')) return; const off = e.type === 'pointercancel';
  if (t) { if (!off) edTake(tidy(t), edSnap()); } else if (g.moved && (off || !edTake(ed.pts, g.was))) { Object.assign(ed, g.was); ed.sel = -1; } board();
}
document.addEventListener('pointerup', edDrop); document.addEventListener('pointercancel', edDrop);
document.addEventListener('change', e => { if (!e.target.closest?.('[data-form=bed]')) return; if (e.target.name === 'shape') { edFields(); if (!ed.pts) edSay('Narysuj palcem obrys rabaty, jednym ruchem dookoła.'); board(); } else if (e.target.name === 'w' || e.target.name === 'h') { edFields(); board(); } });
function bedForm(id) {
  const b = items.get(id) || { w: 300, h: 150, shape: 'rect' }; edStart(b, id);
  open(`<form data-form="bed" data-id="${esc(id || '')}"><h2>${id ? 'Edytuj rabatę' : 'Dodaj rabatę'}</h2>
  <label class="f">Nazwa<input name="name" required maxlength="60" list="places" placeholder="np. Rabata przy tarasie" value="${esc(b.name)}"><datalist id="places">${places().map(p => `<option value="${esc(p)}">`).join('')}</datalist></label>
  <label class="f">Kształt<select name="shape"><option value="rect">Prostokąt</option><option value="oval" ${b.shape === 'oval' ? 'selected' : ''}>Owal lub koło</option><option value="free" ${b.shape === 'free' ? 'selected' : ''}>Własny, rysowany palcem</option></select></label>
  <label class="f">Obrzeże<select name="edge"><option value="">Deski</option><option value="kostka" ${b.edge === 'kostka' ? 'selected' : ''}>Kostka brukowa</option></select></label>
  <div id="own" hidden><p id="bmsg" role="status">Przeciągnij kropkę, żeby poprawić brzeg. Dotknij linii, żeby dodać nową.</p><p class="edge">tył rabaty</p><div id="board"></div><p class="edge">przód rabaty</p><p class="soft mid" id="bsize"></p>
  <div class="row"><button type="button" class="small" data-act="edundo">Cofnij</button><button type="button" class="small" data-act="edblank">Narysuj od nowa</button><button type="button" class="small" data-act="edcut">Usuń kropkę</button></div>
  <div class="row"><button type="button" class="small" data-act="edready" data-k="fala">Wstaw falę</button><button type="button" class="small" data-act="edready" data-k="nerka">Wstaw nerkę</button><button type="button" class="small" data-act="edsheet" data-k="-1">Mniejsza kartka</button><button type="button" class="small" data-act="edsheet" data-k="1">Większa kartka</button></div></div>
  <div class="two"><label class="f">Długość, m<input type="number" name="w" required min="0.5" max="30" step="any" value="${b.w / 100}"></label><label class="f">Szerokość, m<input type="number" name="h" required min="0.3" max="30" step="any" value="${b.h / 100}"></label></div>
  ${id ? '' : '<label class="tick"><input type="checkbox" name="fill" checked><span>Ułóż od razu rośliny, które mają wpisane to miejsce</span></label>'}${buttons('Zapisz rabatę')}</form>`); board();
}
Object.assign(ACT, Mapa.act); SUBMIT.mapa = Mapa.submit; Object.assign(ACT, Warzywa.act); Object.assign(SUBMIT, Warzywa.submit);
SUBMIT.bed = async (f, d, id) => {
  const old = items.get(id) || {}, name = d.get('name').trim(), cm = k => Math.round(Number(d.get(k)) * 100), b = { ...old, id: id || uid(), type: 'bed', name, w: cm('w'), h: cm('h'), shape: d.get('shape'), edge: d.get('edge') || '', spots: [] };
  if (!name) throw new Error('Wpisz nazwę rabaty.'); let dx = 0, dy = 0; delete b.pts;
  if (b.shape === 'free') {
    edFields(); if (!ed.pts) throw new Error('Najpierw narysuj kształt rabaty.');
    const x = boxOf(curve(ed.pts)); b.w = Math.round(x.w); b.h = Math.round(x.h); b.pts = ed.pts.map(p => [Math.max(0, Math.min(b.w, Math.round(p[0] - x.x))), Math.max(0, Math.min(b.h, Math.round(p[1] - x.y)))]); dx = ed.ox - x.x; dy = ed.oy - x.y;
  }
  if (id) b.spots = (old.spots || []).map(s => ({ ...s, ...keep(b, s.x + dx, s.y + dy, 10) }));
  else if (d.get('fill')) arrange(b, plants().filter(p => p.group !== 'trawnik' && (p.place || '').toLocaleLowerCase('pl') === name.toLocaleLowerCase('pl')).map(p => newSpot(p)));
  await save(b); toast(!id && badCount(b) ? 'Nie wszystko się zmieściło, sprawdź czerwone kółka' : 'Zapisano rabatę'); if (!id) location.hash = '#/rabata/' + b.id;
};
// Widok 3D doczytuje się dopiero przy pierwszym otwarciu.
let from2d = false;
const loads = {}, script = src => loads[src] ||= new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => { s.remove(); delete loads[src]; no(new Error('Nie wczytano ' + src)); }; document.head.append(s); });
async function sync3d() {
  const now = () => { const [, r, id, v] = location.hash.split('/'); return r === 'rabata' && v === '3d' ? id : ''; }, id = now();
  if (!id) { if (typeof Rabata3d === 'object') { const done = Rabata3d.close(); if (done) { await done; render(); } } return; }
  try {
    if (typeof ROSLINY3D !== 'object') await script('rosliny3d.js'); if (typeof Rabata3d !== 'object') await script('rabata3d.js'); if (now() !== id) return;
    if (!Rabata3d.open(id)) { if (items.get(id) && !items.get(id).deleted) toast('To urządzenie nie wyświetla widoku 3D. Widok z góry działa dalej.'); leave3d(id); }
  } catch (e) { console.error(e); toast('Nie udało się otworzyć widoku 3D. Sprawdź internet i spróbuj ponownie.'); if (now() === id) leave3d(id); }
}
function leave3d(id) { if (from2d) { from2d = false; history.back(); } else location.replace('#/rabata/' + id); }
const newSpot = p => ({ id: uid(), plant: p.id || '', species: p.species || '', x: 0, y: 0, n: EARLY.includes(p.species) ? 10 : 1 });
async function addSpot(s) { const b = structuredClone(nowBed()); s = nest(b, s); b.spots.push(s); await save(b); pick = s.id; if (dlg.open) dlg.close(); render(); if (clashes(b, s).length) toast('Brakuje wolnego miejsca, sprawdź odległości'); }
// Wszystkie miejsca zaznaczonego gatunku na rabacie, od lewej.
const twins = b => { const ss = spotsOf(b), s = ss.find(x => x.id === pick); return s ? ss.filter(x => keyOf(x) === keyOf(s)).sort((x, y) => x.x - y.x) : []; };
function showSpot() {
  seek = flash = true; render(); flash = false; const g = $(`[data-bed] [data-spot="${CSS.escape(pick)}"] .area`), w = $('.bedwrap'); if (!g || !w) return; const a = g.getBoundingClientRect(), b = w.getBoundingClientRect(), behavior = moving() ? 'smooth' : 'auto';
  w.scrollTo({ left: w.scrollLeft + a.left + a.width / 2 - b.left - b.width / 2, behavior }); scrollBy({ top: a.top + a.height / 2 - innerHeight * .36, behavior });
}
// Zdjęcie od razu do dziennika: na telefonie otwiera aparat, na komputerze wybór pliku.
function snap(d) {
  document.querySelector('.klisza')?.remove(); const i = document.createElement('input'); i.type = 'file'; i.accept = 'image/*'; i.setAttribute('capture', 'environment'); i.className = 'klisza'; i.hidden = true; document.body.append(i); i.addEventListener('cancel', () => i.remove());
  i.onchange = async () => {
    const f = i.files[0]; i.remove(); if (!f) return; toast('Zapisuję zdjęcie…');
    try { const p = items.get(d.plant), b = items.get(d.bed); await save({ id: uid(), type: 'entry', text: '', date: today(), plant: p ? p.id : '', place: b?.name || p?.place || '', photos: [await addPhoto(f)] }); if (p && location.hash === '#/roslina/' + p.id) tab = 'dziennik'; render(); toast('Zdjęcie jest w dzienniku'); guard(true); }
    catch (e) { console.warn(e); toast(e?.name === 'QuotaExceededError' ? 'Brakuje miejsca na urządzeniu' : e?.message || 'Nie udało się zapisać zdjęcia'); }
  }; i.click();
}
const editSpot = fn => { const b = structuredClone(nowBed()), s = b.spots.find(x => x.id === pick); if (s) fn(b, s); return save(b).then(() => render()); };
Object.assign(ACT, {
  season: d => { if (season.on !== d.k) seasonGo({ on: d.k }, d.k); }, seasonm: d => { season.m[d.k] = +d.m; season.real[d.k] = '3d'; seasonGo({}, d.k); }, seasonp: d => { season.real[d.k] = d.id; seasonGo({}, d.k); },
  sheet: d => sheetGo(+d.d), sheetnote: d => noteForm(d.k),
  walkto: d => walkTo(+d.i), walkgo: d => walkTo(+d.i), walkstep: d => walkTo(Math.max(0, walk.i + +d.d)),
  wheel: d => wheelTo(mod12(wheelM + +d.d)), wheelshow: () => { planTab = 'kwiaty'; bloomPlace = ''; wheelM = 0; },
  shelf: d => {
    shelf = d.k; filter = $('#q').value = ''; shelfPaint(); $('.rodzaje [aria-pressed=true]').focus({ preventScroll: true });
    const y = $('#q').getBoundingClientRect().bottom + scrollY + 8; if (scrollY > y) scrollTo(0, y);
  },
  arrange: () => { moveOn = !moveOn; render(); $('[data-act=arrange]')?.focus({ preventScroll: true }); },
  ptab: d => { planTab = d.k; render(); $(`[data-act=ptab][data-k="${d.k}"]`).focus(); }, bed: d => bedForm(d.id), putform: putForm, rename: renameForm,
  put: d => { const c = species(d.k); return addSpot(newSpot(d.id ? items.get(d.id) : { species: c.id })); },
  pick: d => { const ss = spotsOf(nowBed()).filter(s => keyOf(s) === d.k); if (!ss.some(s => s.id === pick)) pick = ss[0].id; showSpot(); }, spotnext: d => { const ss = twins(nowBed()); pick = ss[(ss.findIndex(s => s.id === pick) + Number(d.k) + ss.length) % ss.length].id; showSpot(); $(`[data-act=spotnext][data-k="${d.k}"]`)?.focus({ preventScroll: true }); },
  tolist: () => { $('.legend [aria-pressed=true]')?.scrollIntoView({ block: 'center', behavior: moving() ? 'smooth' : 'auto' }); $('.legend [aria-pressed=true]')?.focus({ preventScroll: true }); },
  count: async d => { await editSpot((b, s) => { s.n = Math.max(1, Math.min(99, s.n + Number(d.k))); }); $(`[data-act=count][data-k="${d.k}"]`)?.focus({ preventScroll: true }); },
  grow: async d => { await editSpot((b, s) => { s.size = Math.max(5, Math.min(20, Math.round(growOf(s) * 10) + Number(d.k))) / 10; }); $(`[data-act=grow][data-k="${d.k}"]`)?.focus({ preventScroll: true }); },
  copyspot: () => { const s = nowBed().spots.find(x => x.id === pick); return addSpot({ ...s, id: uid() }); },
  see3d: () => { from2d = true; },
  unspot: async () => { await editSpot((b, s) => { b.spots = b.spots.filter(x => x !== s); }); pick = ''; render(); toast('Zdjęto z planu'); },
  bought: async () => { const b = nowBed(), name = await adopt(b, b.spots.find(x => x.id === pick).species); render(); toast(`Dodano do ogrodu: ${name}`); },
  adopt: async d => { const b = items.get(d.id), { buy, got } = shopping(b), l = buy.filter(r => r.p.planned && got.has(r.k)); for (const r of l) await adopt(b, r.p.species); render(); toast(`Dodano do ogrodu: ${l.length}`); },
  extra: async d => { const b = items.get(d.id), has = (b.extra || []).includes(d.k); await save({ ...b, extra: has ? b.extra.filter(k => k !== d.k) : [...(b.extra || []), d.k], got: (b.got || []).filter(k => k !== d.k) }); render(); },
  sendlist: d => sendList(items.get(d.id)), print: async () => { await Promise.all([...document.querySelectorAll('#view img')].map(i => i.decode().catch(() => {}))); window.print(); },
  hidepic: async d => { const e = items.get(d.id); await save({ ...e, hide: [...(e.hide || []), d.k] }); render(); toast('Pominięto w albumie. W dzienniku zdjęcie zostaje.'); },
  showpics: async d => { for (const e of journal()) if (e.hide?.length && e.date.startsWith(d.k)) await save({ ...e, hide: [] }); render(); },
  tagsize: d => { tagSize = d.k; render(); $(`[data-k="${tagSize}"]`).focus({ preventScroll: true }); }, tagall: () => { const ps = plants(); tagged = new Set(ps.every(p => tagged.has(p.id)) ? [] : ps.map(p => p.id)); render(); },
});
document.addEventListener('input', e => { if (e.target.id === 'pq') $('#plist').innerHTML = putGrid(e.target.value), hydrate($('#plist')); });

// Przechylanie arkusza z ryciną za myszą lub palcem.
let tilted = null;
function flatten() { if (tilted) { tilted.classList.remove('move'); tilted.style.removeProperty('--x'); tilted.style.removeProperty('--y'); tilted = null; } }
function tilt(e) {
  const s = e.target.closest?.('.scene'); if (s !== tilted) flatten(); if (!s) return;
  const r = s.getBoundingClientRect(), k = v => Math.max(-1, Math.min(1, v * 2 - 1)).toFixed(3);
  s.style.setProperty('--x', k((e.clientX - r.left) / r.width)); s.style.setProperty('--y', k((e.clientY - r.top) / r.height)); s.classList.add('move'); tilted = s;
}
document.addEventListener('pointermove', tilt, { passive: true }); document.addEventListener('pointerdown', tilt, { passive: true });
document.addEventListener('pointercancel', flatten); document.addEventListener('pointerup', e => { if (e.pointerType !== 'mouse') flatten(); });
document.documentElement.addEventListener('pointerleave', flatten);
addEventListener('hashchange', () => { if (dlg.open) dlg.close(); filter = ''; if (!/^#\/(odkrywaj|gatunek)/.test(location.hash)) shelf = ''; if (location.hash !== '#/ustawienia') setting = ''; tab = 'opieka'; part = ''; pick = ''; moveOn = false; seek = false; drag = null; tagged = null; Ruch.go(() => render(true)).then(sync3d); });
document.addEventListener('visibilitychange', () => { if (!document.hidden && db && !dlg.open && !typing()) { render(); weather(); } });
addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEvt = e; if (location.hash === '#/ustawienia') render(); });
addEventListener('appinstalled', () => guard(true));

(async () => {
  try { await openDb(); } catch (e) { console.error(e); $('#view').innerHTML = empty('Nie mogę otworzyć zapisanych danych', 'Sprawdź, czy przeglądarka nie działa w trybie prywatnym, i odśwież stronę.', ''); return; }
  // „Udostępnij” z aplikacji YouTube trafia tutaj (share_target w manifeście).
  const q = new URLSearchParams(location.search), shared = ['url', 'text', 'title'].map(k => q.get(k)).filter(Boolean).join(' ');
  if (shared) history.replaceState(null, '', location.pathname + '#/filmy');
  if (q.has('prezent')) { sessionStorage.removeItem('dedykacja'); history.replaceState(null, '', location.pathname + '#/dzis'); }
  render(); weather(); sync3d(); guard();
  if (!shared && !sessionStorage.getItem('dedykacja')) gift();
  if (shared) { const v = videoId(shared); filmForm('', '', v ? 'https://youtu.be/' + v : '', v && !videoId(q.get('title') || '') ? q.get('title') || '' : ''); if (!v) toast('W udostępnionej treści nie ma linku do filmu'); }
  // Po pobraniu nowej wersji odśwież stronę sam, ale nie przerywaj wypełniania formularza.
  if (navigator.serviceWorker?.controller) navigator.serviceWorker.addEventListener('controllerchange', () => dlg.open ? dlg.addEventListener('close', () => setTimeout(() => location.reload(), 1500), { once: true }) : location.reload(), { once: true });
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(console.error);
})();
