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
const species = id => CATALOG.find(c => c.id === id);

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
  return new Promise((ok, no) => { const t = db.transaction(store, 'readwrite'); fn(t.objectStore(store)); t.oncomplete = ok; t.onerror = t.onabort = () => no(t.error); });
}
async function save(item) { item = { ...item, updated: Date.now() }; await write('items', s => s.put(item)); items.set(item.id, item); return item; }
async function remove(id) {
  const it = items.get(id); if (!it) return;
  await save({ id, type: it.type, deleted: true });
  await dropPhotos(photoIds(it));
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
async function hydrate(root) { for (const im of root.querySelectorAll('img[data-photo]')) { const u = await photoUrl(im.dataset.photo); if (u) im.src = u; } }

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
const picture = p => p.photo ? `<div class="pic"><img data-photo="${esc(p.photo)}" alt="${esc(p.name)}"></div>`
  : engraving(p.species) ? `<div class="pic scene"><div class="sheet"><img src="ryciny/${p.species}.jpg" alt="Rycina: ${esc(species(p.species)?.name)}" loading="lazy"></div></div>`
  : `<div class="pic">${art(species(p.species)?.art || p.group, p.color)}</div>`;

// ---------- prace ----------
// Praca zwykła ma jeden klucz na rok, powtarzalna osobny na każdy miesiąc.
function tasksFor(m, year) {
  const out = [], seen = new Map();
  for (const p of plants()) if (p.species) seen.set(p.species, [...(seen.get(p.species) || []), p]);
  for (const [id, ps] of seen) {
    const s = species(id); if (!s) continue;
    s.tasks.forEach(([ms, text, rep], i) => { if (ms.includes(m)) out.push({ key: `d:${year}:${id}:${i}${rep ? ':' + m : ''}`, who: ps.map(p => p.name).join(', '), text }); });
  }
  for (const t of list('task')) if (t.months.includes(m)) { const p = items.get(t.plant); out.push({ key: `d:${year}:${t.id}:${m}`, who: p && !p.deleted ? p.name : 'Moja praca', text: t.text, own: t.id }); }
  return out;
}
const isDone = k => { const i = items.get(k); return !!i && !i.deleted; };
const taskRow = t => `<li><label><input type="checkbox" data-done="${esc(t.key)}" ${isDone(t.key) ? 'checked' : ''}><span class="${isDone(t.key) ? 'done' : ''}">${t.who ? `<strong>${esc(t.who)}</strong>` : ''}${esc(t.text)}</span></label>${t.own ? `<button class="x" data-act="del" data-id="${esc(t.own)}" data-what="tę pracę">Usuń</button>` : ''}</li>`;

// ---------- przykłady i galeria ----------
const DEMO = [['ciemiernik', 'Ciemiernik biały', 'Pod lilakiem'], ['tulipan', 'Tulipan Queen of Night', 'Rabata przy tarasie', '#5a2347'], ['czosnek', 'Czosnek Purple Sensation', 'Rabata przy tarasie'], ['piwonia', 'Piwonia Sarah Bernhardt', 'Rabata przy tarasie'], ['szalwia', 'Szałwia Caradonna', 'Rabata przy tarasie'], ['roza-rabatowa', 'Róża Leonardo da Vinci', 'Przy wejściu'], ['lawenda', 'Lawenda Hidcote', 'Przy wejściu'], ['hortensja-bukietowa', 'Hortensja Limelight', 'Pod płotem', '#cfdca0'], ['jezowka', 'Jeżówka Magnus', 'Rabata przy tarasie'], ['rozplenica', 'Rozplenica Hameln', 'Pod płotem'],
  ['hortensja-ogrodowa', 'Hortensja Endless Summer', 'Przy wejściu'], ['lilak', 'Lilak Madame Lemoine', 'W rogu ogrodu', '#f1eee2'], ['magnolia', 'Magnolia Susan', 'Przed domem', '#b5467f'], ['klon-palmowy', 'Klon palmowy Bloodgood', 'Przed domem'], ['rozanecznik', 'Różanecznik Roseum Elegans', 'W półcieniu'], ['wrzos', 'Wrzos Dark Beauty', 'Przed domem', '#b02a5b'], ['powojnik-pozny', 'Powojnik Jackmanii', 'Na pergoli'], ['kocimietka', 'Kocimiętka Walker’s Low', 'Rabata przy tarasie'], ['funkia', 'Funkia Halcyon', 'W półcieniu'], ['zurawka', 'Żurawka Palace Purple', 'W półcieniu'], ['floks', 'Floks David', 'Pod płotem', '#f3f1ea'], ['liliowiec', 'Liliowiec Stella de Oro', 'Pod płotem', '#f0b92e'], ['rozchodnik', 'Rozchodnik Herbstfreude', 'Rabata przy tarasie'], ['aster', 'Aster Purple Dome', 'Pod płotem'], ['trzcinnik', 'Trzcinnik Karl Foerster', 'Pod płotem'], ['narcyz', 'Narcyz Tête-à-Tête', 'Pod lilakiem'], ['krokus', 'Krokus Pickwick', 'Na trawniku'], ['dalia', 'Dalia Bishop of Llandaff', 'Rabata przy tarasie', '#d0282f']];
const demoLeft = () => { const have = new Set(plants().map(p => p.name)); return DEMO.filter(d => !have.has(d[1])); };
function gallery(cls) {
  const have = new Set(plants().map(p => p.species)), c = CATALOG.filter(x => engraving(x.id) && !have.has(x.id));
  return c.length ? `<section><h2>Dodaj z rycin</h2><p class="soft">Dotknij ryciny, aby od razu dodać roślinę do ogrodu. Odmianę i miejsce dopiszesz później.</p><div class="${cls}">${c.map(x => `<button data-act="quick" data-id="${x.id}" aria-label="Dodaj: ${esc(x.name)}">${picture({ species: x.id })}<span>${esc(x.name)}</span></button>`).join('')}</div></section>` : '';
}

// ---------- widoki ----------
let month = new Date().getMonth() + 1;
const yearOf = m => { const d = new Date(); return d.getFullYear() + (m < d.getMonth() + 1 ? 1 : 0); };
const empty = (t, sub, btn) => `<div class="card"><h2>${t}</h2><p>${sub}</p><div class="row">${btn}</div></div>`;

function vToday() {
  const now = new Date().getMonth() + 1, ps = plants(), y = yearOf(month);
  const order = ALL.map((_, i) => (now - 1 + i) % 12 + 1);
  const blooming = m => ps.filter(p => (p.bloom || []).includes(m));
  const strip = order.map(m => { const b = blooming(m);
    return `<button data-act="month" data-m="${m}" aria-pressed="${m === month}" aria-label="${M[m]}, kwitnie: ${b.length}">${b.length > 7 ? `<small>+${b.length - 7}</small>` : ''}${b.slice(0, 7).map(p => `<i style="background:${esc(p.color)}"></i>`).join('')}<b>${MS[m]}</b></button>`; }).join('');
  const ts = tasksFor(month, y), left = ts.filter(t => !isDone(t.key)).length, b = blooming(month);
  const gen = GENERAL[month].map((text, i) => ({ key: `d:${y}:ogolne:${month}:${i}`, text }));
  return `<div class="head"><div><h1>Prace w ${ML[month]}</h1><p class="soft">${y}${ps.length ? ` · ${left ? `${left} ${plural(left, 'praca', 'prace', 'prac')} do zrobienia` : ts.length ? 'wszystko zrobione przy roślinach' : 'rośliny odpoczywają'}` : ''}</p></div>
    <button data-act="task">Dodaj własną pracę</button></div>
  <section><div class="year" role="group" aria-label="Wybierz miesiąc">${strip}</div><p class="soft">Każdy płatek to roślina, która kwitnie w danym miesiącu. Dotknij miesiąca, aby zobaczyć prace.</p></section>
  ${ps.length ? '' : empty('Zacznij od swoich roślin', 'Dodaj rośliny, które rosną w ogrodzie, a tutaj pojawią się prace właśnie dla nich. Możesz też najpierw obejrzeć przykładowy ogród.', '<button class="main" data-act="plant">Dodaj roślinę</button><button data-act="demo">Pokaż przykład</button>') + gallery('strip')}
  ${ps.length ? `<section><h2>${b.length ? (month === now ? 'Teraz kwitnie' : `Kwitnie w ${ML[month]}`) : 'W Twoim ogrodzie'}</h2><div class="strip">${(b.length ? b : ps).map(p => `<a href="#/roslina/${esc(p.id)}">${picture(p)}<span>${esc(p.name)}</span></a>`).join('')}</div></section>` : ''}
  <div class="cols"><section><h2>Przy Twoich roślinach</h2>${ts.length ? `<ul class="tasks">${ts.map(taskRow).join('')}</ul>` : `<p class="soft">${ps.length ? 'W tym miesiącu Twoje rośliny niczego nie potrzebują.' : 'Nie masz jeszcze żadnych roślin.'}</p>`}</section>
  <section><h2>W całym ogrodzie</h2><ul class="tasks">${gen.map(taskRow).join('')}</ul></section></div>`;
}

let filter = '';
const plantCard = p => `<a class="plant" href="#/roslina/${esc(p.id)}">${picture(p)}<div><h3>${esc(p.name)}</h3><p class="soft">${esc(p.place || GROUPS[p.group] || '')}</p></div></a>`;
const filteredPlants = () => { const q = filter.toLocaleLowerCase('pl'); return plants().filter(p => `${p.name} ${p.place || ''} ${GROUPS[p.group] || ''} ${species(p.species)?.name || ''}`.toLocaleLowerCase('pl').includes(q)); };
const plantGrid = () => filteredPlants().map(plantCard).join('') || '<p>Żadna roślina nie pasuje do wyszukiwania.</p>';
function vPlants() {
  const ps = plants();
  return `<div class="head"><div><h1>Rośliny</h1><p class="soft">${ps.length} ${plural(ps.length, 'roślina', 'rośliny', 'roślin')} w ogrodzie</p></div><button class="main" data-act="plant">Dodaj roślinę</button></div>
  ${ps.length ? `<input type="search" id="q" placeholder="Szukaj po nazwie lub miejscu" aria-label="Szukaj roślin" value="${esc(filter)}"><div class="grid" id="grid">${plantGrid()}</div>`
    : empty('Jeszcze pusto', 'Wybierz gatunek z listy, a wymagania, kwitnienie i prace uzupełnią się same.', '<button class="main" data-act="plant">Dodaj pierwszą roślinę</button><button data-act="demo">Pokaż przykład</button>')}
  ${gallery('gallery')}`;
}

function vPlant(id) {
  const p = items.get(id);
  if (!p || p.deleted || p.type !== 'plant') return empty('Nie ma takiej rośliny', 'Mogła zostać usunięta.', '<a class="btn" href="#/rosliny">Wróć do roślin</a>');
  const s = species(p.species), es = journal().filter(e => e.plant === id), fs = list('film').filter(f => f.plant === id), own = list('task').filter(t => t.plant === id);
  const fact = (k, v) => v ? `<dt>${k}</dt><dd>${esc(v)}</dd>` : '';
  const when = ms => ms.length > 2 && ms.at(-1) - ms[0] === ms.length - 1 ? `${MS[ms[0]]}–${MS[ms.at(-1)]}` : ms.map(m => MS[m]).join(', ');
  const rows = [...(s?.tasks || []).map(([ms, t]) => [ms, t]), ...own.map(t => [t.months, t.text])].sort((a, b) => a[0][0] - b[0][0]);
  const q = encodeURIComponent(s ? s.name.replace(/\s*\(.*?\)/g, '').replace(/ (lub|i) .*/, '') : p.name);
  return `<a href="#/rosliny">Wszystkie rośliny</a>
  <div class="hero">${picture(p)}<section><h1>${esc(p.name)}</h1><p class="soft">${esc(s ? `${s.name}${s.latin ? ', ' + s.latin : ''}` : GROUPS[p.group])}</p>
  <dl class="facts">${fact('Miejsce', p.place)}${fact('Posadzona', fmt(p.planted))}${fact('Skąd', p.source)}${fact('Światło', s?.light)}${fact('Woda', s && s.water + ' potrzeby')}</dl>
  ${p.notes ? `<p class="text">${esc(p.notes)}</p>` : ''}
  ${p.bloom?.length ? `<div><h3>Kwitnienie</h3><div class="months">${ALL.map(m => `<span ${p.bloom.includes(m) ? `style="--c:${esc(p.color)}"` : ''}>${MS[m]}</span>`).join('')}</div></div>` : ''}
  <div class="row"><button data-act="plant" data-id="${esc(id)}">Edytuj</button><button class="danger" data-act="del" data-id="${esc(id)}" data-what="roślinę „${esc(p.name)}”">Usuń</button></div></section></div>
  <div class="cols"><section><div class="head"><h2>Prace w ciągu roku</h2><button data-act="task" data-plant="${esc(id)}">Dodaj pracę</button></div>
  ${rows.length ? `<div class="card"><dl class="facts">${rows.map(([ms, t]) => `<dt>${when(ms)}</dt><dd>${esc(t)}</dd>`).join('')}</dl></div>` : '<p class="soft">Dla tej rośliny nie ma gotowych prac. Dodaj własne.</p>'}</section>
  <section><h2>Poszukaj w ulubionych kanałach</h2><div class="chips">${CHANNELS.map(c => `<a href="${c.url}/search?query=${q}" target="_blank" rel="noopener">${esc(c.name)}</a>`).join('')}</div>
  <div class="head"><h2>Zapisane filmy</h2><button data-act="film" data-plant="${esc(id)}">Dodaj film</button></div>${fs.length ? `<div class="films">${fs.map(filmCard).join('')}</div>` : '<p class="soft">Nie ma jeszcze filmów przypiętych do tej rośliny.</p>'}</section></div>
  <section><div class="head"><h2>Dziennik rośliny</h2><button data-act="entry" data-plant="${esc(id)}">Dodaj wpis</button></div>${compare(es)}${es.length ? [...es].reverse().map(entryCard).join('') : '<p class="soft">Zrób pierwsze zdjęcie. Za rok porównasz, jak roślina urosła.</p>'}</section>`;
}

function compare(es) {
  const ph = es.flatMap(e => (e.photos || []).map(id => ({ id, date: e.date }))); const a = ph[0], b = ph.at(-1);
  if (!a || a.date === b.date) return '';
  return `<div class="card"><h3>Tak się zmienia</h3><div class="compare">${[a, b].map(x => `<figure><img data-photo="${esc(x.id)}" alt="Zdjęcie z ${fmt(x.date)}"><figcaption class="soft">${fmt(x.date)}</figcaption></figure>`).join('')}</div></div>`;
}
function entryCard(e) {
  const p = items.get(e.plant);
  return `<article class="card"><div class="head"><div><h3>${fmt(e.date)}</h3><p class="soft">${p && !p.deleted ? `<a href="#/roslina/${esc(p.id)}">${esc(p.name)}</a>` : ''}${p && !p.deleted && e.place ? ' · ' : ''}${esc(e.place || '')}</p></div>
  <div><button class="x" data-act="entry" data-id="${esc(e.id)}">Edytuj</button><button class="x" data-act="del" data-id="${esc(e.id)}" data-what="ten wpis">Usuń</button></div></div>
  ${e.text ? `<p class="text">${esc(e.text)}</p>` : ''}${e.photos?.length ? `<div class="photos">${e.photos.map(i => `<button data-act="photo" data-id="${esc(i)}" aria-label="Powiększ zdjęcie"><img data-photo="${esc(i)}" alt="Zdjęcie z ${fmt(e.date)}"></button>`).join('')}</div>` : ''}</article>`;
}
const places = () => [...new Set([...list('plant'), ...list('entry')].map(i => i.place).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'pl'));
let placeFilter = '';
function vJournal() {
  const pl = places(); if (!pl.includes(placeFilter)) placeFilter = '';
  const placeOf = e => e.place || items.get(e.plant)?.place;
  const es = journal().filter(e => !placeFilter || placeOf(e) === placeFilter);
  return `<div class="head"><h1>Dziennik</h1><button class="main" data-act="entry">Dodaj wpis</button></div>
  ${pl.length ? `<label class="f">Miejsce w ogrodzie<select id="place"><option value="">Cały ogród</option>${pl.map(x => `<option ${x === placeFilter ? 'selected' : ''}>${esc(x)}</option>`).join('')}</select></label>` : ''}
  ${placeFilter ? compare(es) : ''}
  ${es.length ? `<section>${[...es].reverse().map(entryCard).join('')}</section>` : empty('Tu zbierze się historia ogrodu', 'Rób zdjęcia tego samego miejsca co miesiąc. Po wybraniu miejsca zobaczysz obok siebie pierwsze i najnowsze.', '<button class="main" data-act="entry">Dodaj pierwszy wpis</button>')}`;
}

function filmCard(f) {
  const p = items.get(f.plant), u = `https://www.youtube.com/watch?v=${encodeURIComponent(f.video)}`;
  return `<article class="card"><a class="thumb" href="${u}" target="_blank" rel="noopener" aria-label="Otwórz film ${esc(f.title)}"><img src="https://i.ytimg.com/vi/${encodeURIComponent(f.video)}/mqdefault.jpg" alt="" loading="lazy"></a>
  <div class="body"><h3><a href="${u}" target="_blank" rel="noopener">${esc(f.title)}</a></h3>${f.author ? `<p class="soft">${esc(f.author)}</p>` : ''}${p && !p.deleted ? `<p class="soft">Roślina: <a href="#/roslina/${esc(p.id)}">${esc(p.name)}</a></p>` : ''}${f.note ? `<p class="text">${esc(f.note)}</p>` : ''}
  <div><button class="x" data-act="film" data-id="${esc(f.id)}">Edytuj</button><button class="x" data-act="del" data-id="${esc(f.id)}" data-what="ten film z listy">Usuń</button></div></div></article>`;
}
function vFilms() {
  const fs = list('film').sort((a, b) => (b.added || 0) - (a.added || 0));
  return `<div class="head"><h1>Filmy</h1><button class="main" data-act="film">Dodaj film</button></div>
  <section><h2>Ulubione kanały</h2><div class="chips">${CHANNELS.map(c => `<a href="${c.url}" target="_blank" rel="noopener">${esc(c.name)}</a>`).join('')}</div></section>
  ${fs.length ? `<section><h2>Zapisane</h2><div class="films">${fs.map(filmCard).join('')}</div></section>` : empty('Zapisz film, do którego chcesz wrócić', 'Wklej link i dopisz, co z niego zapamiętać. W zainstalowanej aplikacji na Androidzie możesz też w YouTube dotknąć „Udostępnij” i wybrać ogród.', '<button class="main" data-act="film">Dodaj film</button>')}`;
}

let installEvt = null;
function vSettings() {
  const last = localStorage.getItem('kopia'), demo = [...items.values()].some(i => i.demo && !i.deleted);
  return `<h1>Kopia i ustawienia</h1><div class="cols"><section>
  <div class="card"><h2>Kopia i przenoszenie danych</h2><p>Dane są zapisane tylko na tym urządzeniu. Zapisz kopię, żeby ich nie stracić albo przenieść je na telefon lub komputer.</p>
  <p class="soft">${last ? `Ostatnia kopia: ${fmt(last)}` : 'Nie masz jeszcze kopii.'}</p><div class="row"><button class="main" data-act="export">Zapisz kopię</button><button data-act="import">Wczytaj kopię</button></div>
  <p class="soft">Wczytanie kopii dołącza dane do obecnych. Jeśli coś zmieniło się w obu miejscach, zostaje nowsza wersja.</p></div></section><section>
  <form class="card" data-form="config"><h2>Nazwa ogrodu</h2><label class="f">Nazwa widoczna u góry<input name="title" maxlength="40" required value="${esc(config().title)}"></label><div><button>Zapisz nazwę</button></div></form>
  ${installEvt ? '<div class="card"><h2>Instalacja</h2><p>Dodaj aplikację do ekranu głównego, żeby otwierać ją jednym dotknięciem.</p><div><button class="main" data-act="install">Zainstaluj</button></div></div>' : ''}
  ${demo ? `<div class="card"><h2>Przykładowy ogród</h2><p>Usunięcie obejmie tylko rośliny dodane jako przykład.</p><div class="row">${demoLeft().length ? '<button data-act="demo">Dołóż przykłady</button>' : ''}<button class="danger" data-act="undemo">Usuń przykładowe rośliny</button></div></div>` : ''}
  <details class="card"><summary>Źródła rycin</summary><p class="soft">Ryciny są w domenie publicznej lub bez znanych ograniczeń i pochodzą z Wikimedia Commons. Niektóre przedstawiają blisko spokrewniony gatunek.</p><ul>${typeof RYCINY === 'object' ? Object.entries(RYCINY).map(([id, [who, year, url]]) => `<li><a href="${esc(url)}" target="_blank" rel="noopener">${esc(species(id)?.name)}</a>: ${esc([who, year].filter(Boolean).join(', ') || 'autor nieopisany w źródle')}</li>`).join('') : ''}</ul></details></section></div>`;
}

function render(focus) {
  const [, r = 'dzis', id] = location.hash.split('/');
  const V = { dzis: vToday, rosliny: vPlants, roslina: () => vPlant(id), dziennik: vJournal, filmy: vFilms, ustawienia: vSettings };
  const v = $('#view'); v.innerHTML = (V[r] || vToday)(); hydrate(v);
  const on = { roslina: 'rosliny' }[r] || (V[r] ? r : 'dzis');
  document.querySelectorAll('[data-nav]').forEach(a => a.dataset.nav === on ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  $('#brand').textContent = document.title = config().title;
  if (focus) { scrollTo(0, 0); v.focus({ preventScroll: true }); }
}
let tt; function toast(t) { const e = $('#toast'); e.textContent = t; e.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => e.classList.remove('on'), 3500); }

// ---------- formularze ----------
const dlg = $('#dlg');
function open(html, cls = '') { dlg.className = cls; dlg.innerHTML = html; hydrate(dlg); dlg.showModal(); dlg.scrollTop = 0; }
const buttons = t => `<p class="err" role="alert" hidden></p><div class="row"><button class="main" type="submit">${t}</button><button type="button" data-act="close">Anuluj</button></div>`;
const plantSelect = sel => `<label class="f">Roślina<select name="plant"><option value="">Bez konkretnej rośliny</option>${plants().map(p => `<option value="${esc(p.id)}" ${p.id === sel ? 'selected' : ''}>${esc(p.name)}</option>`).join('')}</select></label>`;
const placeInput = v => `<label class="f">Miejsce w ogrodzie<input name="place" list="places" maxlength="60" placeholder="np. rabata przy tarasie" value="${esc(v)}"><datalist id="places">${places().map(p => `<option value="${esc(p)}">`).join('')}</datalist></label>`;
const monthPick = (sel, t) => `<fieldset><legend>${t}</legend><div class="mpick">${ALL.map(m => `<label><input type="checkbox" name="m" value="${m}" ${sel.includes(m) ? 'checked' : ''}>${MS[m]}</label>`).join('')}</div></fieldset>`;

function plantForm(id) {
  const p = items.get(id) || { group: 'bylina', color: '#c9568c', bloom: [] };
  open(`<form data-form="plant" data-id="${esc(id || '')}"><h2>${id ? 'Edytuj roślinę' : 'Dodaj roślinę'}</h2>
  <label class="f">Gatunek<select name="species"><option value="">Inna, nie ma jej na liście</option>${Object.entries(GROUPS).map(([g, n]) => { const c = CATALOG.filter(x => x.group === g).sort(byName); return c.length ? `<optgroup label="${n}">${c.map(x => `<option value="${x.id}" ${x.id === p.species ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</optgroup>` : ''; }).join('')}</select></label>
  <label class="f">Nazwa lub odmiana<input name="name" required maxlength="80" placeholder="np. Hortensja Limelight" value="${esc(p.name)}"></label>
  ${placeInput(p.place)}
  <label class="f">Zdjęcie<input type="file" name="photo" accept="image/*"></label>
  <label class="f">Data posadzenia<input type="date" name="planted" value="${esc(p.planted)}"></label>
  <label class="f">Skąd jest<input name="source" maxlength="80" placeholder="np. szkółka, prezent od mamy" value="${esc(p.source)}"></label>
  <label class="f">Rodzaj<select name="group">${Object.entries(GROUPS).map(([g, n]) => `<option value="${g}" ${g === p.group ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
  ${monthPick(p.bloom || [], 'Kiedy kwitnie')}
  <label class="f">Kolor kwiatów lub liści<input type="color" name="color" value="${esc(p.color)}"></label>
  <label class="f">Notatki<textarea name="notes" maxlength="3000">${esc(p.notes)}</textarea></label>${buttons('Zapisz roślinę')}</form>`);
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
  open(`<form data-form="task"><h2>Dodaj własną pracę</h2><label class="f">Co zrobić<input name="text" required maxlength="300"></label>${plantSelect(plant)}${monthPick([month], 'W których miesiącach, co roku')}${buttons('Zapisz pracę')}</form>`);
}
function videoId(s) {
  const m = String(s).match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:[^#\s]*&)?v=|shorts\/|live\/|embed\/))([\w-]{11})(?![\w-])/); return m && m[1];
}

const SUBMIT = {
  async plant(f, d, id) {
    const old = items.get(id) || {}, file = f.photo.files[0], photo = file ? await addPhoto(file) : old.photo;
    const p = await save({ ...old, id: id || uid(), type: 'plant', species: d.get('species'), name: d.get('name').trim(), place: d.get('place').trim(), planted: d.get('planted'), source: d.get('source').trim(), group: d.get('group'), color: d.get('color'), bloom: d.getAll('m').map(Number), notes: d.get('notes').trim(), photo });
    if (file && old.photo) await dropPhotos([old.photo]);
    toast('Zapisano roślinę'); if (!id) location.hash = '#/roslina/' + p.id;
  },
  async entry(f, d, id) {
    const old = items.get(id) || {}, rm = d.getAll('rm'), keep = (old.photos || []).filter(i => !rm.includes(i)), files = [...f.photos.files], text = d.get('text').trim();
    if (!text && !files.length && !keep.length) throw new Error('Dodaj zdjęcie albo napisz kilka słów.');
    for (const x of files) keep.push(await addPhoto(x));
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
    if (!title) throw new Error('Nie udało się pobrać tytułu. Wpisz go ręcznie.');
    await save({ ...old, id: id || uid(), type: 'film', added: old.added || Date.now(), video, title, author, plant: d.get('plant'), note: d.get('note').trim() }); toast('Zapisano film');
  },
  async task(f, d) {
    const months = d.getAll('m').map(Number); if (!months.length) throw new Error('Zaznacz co najmniej jeden miesiąc.');
    await save({ id: uid(), type: 'task', text: d.get('text').trim(), plant: d.get('plant'), months }); toast('Dodano pracę');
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
  if (!i || typeof i.id !== 'string' || !['plant', 'entry', 'film', 'task', 'config', 'done'].includes(i.type) || !Number.isFinite(i.updated)) return null;
  if (i.deleted) return { id: i.id, type: i.type, deleted: true, updated: i.updated };
  const o = { id: i.id, type: i.type, updated: i.updated };
  for (const k of ['name', 'place', 'planted', 'source', 'group', 'notes', 'photo', 'species', 'text', 'date', 'plant', 'video', 'title', 'author', 'note']) if (typeof i[k] === 'string') o[k] = i[k];
  for (const k of ['bloom', 'months']) if (Array.isArray(i[k])) o[k] = i[k].filter(m => ALL.includes(m));
  if (Array.isArray(i.photos)) o.photos = i.photos.filter(x => typeof x === 'string');
  if (Number.isFinite(i.added)) o.added = i.added; if (i.demo) o.demo = true;
  if (o.type === 'plant') { if (!o.name) return null; o.color = /^#[0-9a-f]{6}$/i.test(i.color) ? i.color : '#c9568c'; o.bloom ||= []; if (!GROUPS[o.group]) o.group = 'bylina'; }
  if (o.type === 'entry' && !/^\d{4}-\d\d-\d\d$/.test(o.date) || o.type === 'film' && !/^[\w-]{11}$/.test(o.video) || o.type === 'task' && !(o.text && o.months) || o.type === 'config' && !o.title) return null;
  return o;
}
async function importAll(file) {
  let j; try { j = JSON.parse(await file.text()); } catch { /* komunikat niżej */ }
  if (j?.app !== 'moj-ogrod' || !Array.isArray(j.items) || !Array.isArray(j.photos)) return toast('To nie jest kopia tej aplikacji');
  const fresh = j.items.map(clean).filter(i => i && !(items.get(i.id)?.updated >= i.updated));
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
  for (const [sid, name, place, color] of demoLeft()) { const s = species(sid); await save({ id: uid(), type: 'plant', demo: true, species: sid, name, place, group: s.group, color: color || s.color, bloom: s.bloom }); }
  toast('Dodano przykładowe rośliny. Usuniesz je w ustawieniach.');
}
const ACT = {
  plant: d => plantForm(d.id), entry: d => entryForm(d.id, d.plant), film: d => filmForm(d.id, d.plant), task: d => taskForm(d.plant), close: () => dlg.close(),
  quick: async d => { const s = species(d.id); await save({ id: uid(), type: 'plant', species: s.id, name: s.name, place: '', group: s.group, color: s.color, bloom: s.bloom }); if (location.hash === '#/rosliny') render(); else location.hash = '#/rosliny'; toast(`Dodano: ${s.name}`); navigator.storage?.persist?.(); },
  month: d => { month = +d.m; render(); $(`[data-m="${month}"]`).focus(); }, demo: async () => { await demo(); render(); },
  undemo: async () => { for (const i of [...items.values()].filter(i => i.demo && !i.deleted)) await remove(i.id); render(); toast('Usunięto przykładowe rośliny'); },
  del: d => open(`<h2>Usunąć ${esc(d.what)}?</h2><p>Tego nie da się cofnąć.</p><br><div class="row"><button class="main" data-act="delyes" data-id="${esc(d.id)}">Usuń</button><button data-act="close">Anuluj</button></div>`),
  delyes: async d => { const t = items.get(d.id)?.type; await remove(d.id); dlg.close(); if (t === 'plant') location.hash = '#/rosliny'; render(); toast('Usunięto'); },
  photo: d => open(`<img data-photo="${esc(d.id)}" alt="Powiększone zdjęcie"><button data-act="close">Zamknij</button>`, 'photo'),
  export: exportAll, import: () => { const i = document.createElement('input'); i.type = 'file'; i.accept = '.json,application/json'; i.onchange = () => i.files[0] && importAll(i.files[0]).catch(fail); i.click(); },
  install: async () => { await installEvt.prompt(); installEvt = null; render(); },
};
const fail = e => { console.error(e); toast(e?.name === 'QuotaExceededError' ? 'Brakuje miejsca na urządzeniu' : 'Coś się nie udało. Spróbuj ponownie.'); };
document.addEventListener('click', e => { const b = e.target.closest('[data-act]'); if (b) Promise.resolve().then(() => ACT[b.dataset.act](b.dataset)).catch(fail); });
document.addEventListener('submit', async e => {
  const f = e.target; if (!f.dataset.form) return; e.preventDefault();
  const b = $('button:not([type=button])', f), er = $('.err', f); if (b.disabled) return; b.disabled = true; if (er) er.hidden = true;
  try { await SUBMIT[f.dataset.form](f, new FormData(f), f.dataset.id); dlg.close(); render(); navigator.storage?.persist?.(); }
  catch (x) { if (er) { er.textContent = x.name === 'QuotaExceededError' ? 'Brakuje miejsca na urządzeniu.' : x.message; er.hidden = false; er.scrollIntoView({ block: 'nearest' }); } else fail(x); }
  finally { b.disabled = false; }
});
document.addEventListener('change', async e => {
  const t = e.target;
  if (t.dataset.done) { const k = t.dataset.done; try { await save(t.checked ? { id: k, type: 'done' } : { id: k, type: 'done', deleted: true }); } catch (x) { fail(x); } render(); document.querySelector(`[data-done="${CSS.escape(k)}"]`)?.focus(); }
  else if (t.id === 'place') { placeFilter = t.value; render(); $('#place').focus(); }
  else if (t.name === 'species' && species(t.value)) {
    const s = species(t.value), f = t.form; if (!f.name.value || CATALOG.some(c => c.name === f.name.value)) f.name.value = s.name;
    f.group.value = s.group; f.color.value = s.color; f.querySelectorAll('[name=m]').forEach(c => c.checked = s.bloom.includes(+c.value));
  }
});
document.addEventListener('input', e => { if (e.target.id === 'q') { filter = e.target.value; $('#grid').innerHTML = plantGrid(); hydrate($('#grid')); } });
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
addEventListener('hashchange', () => { if (dlg.open) dlg.close(); render(true); });
addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEvt = e; if (location.hash === '#/ustawienia') render(); });

(async () => {
  try { await openDb(); } catch (e) { console.error(e); $('#view').innerHTML = empty('Nie mogę otworzyć zapisanych danych', 'Sprawdź, czy przeglądarka nie działa w trybie prywatnym, i odśwież stronę.', ''); return; }
  // „Udostępnij” z aplikacji YouTube trafia tutaj (share_target w manifeście).
  const q = new URLSearchParams(location.search), shared = ['url', 'text', 'title'].map(k => q.get(k)).filter(Boolean).join(' ');
  if (shared) history.replaceState(null, '', location.pathname + '#/filmy');
  render();
  if (shared) { const v = videoId(shared); filmForm('', '', v ? 'https://youtu.be/' + v : '', v && !videoId(q.get('title') || '') ? q.get('title') || '' : ''); if (!v) toast('W udostępnionej treści nie ma linku do filmu'); }
  // Po pobraniu nowej wersji odśwież stronę sam, ale nie przerywaj wypełniania formularza.
  if (navigator.serviceWorker?.controller) navigator.serviceWorker.addEventListener('controllerchange', () => dlg.open ? dlg.addEventListener('close', () => setTimeout(() => location.reload(), 1500), { once: true }) : location.reload(), { once: true });
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(console.error);
})();
