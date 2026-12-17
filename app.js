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
const ava = p => `<span class="ava">${p.photo ? `<img data-photo="${esc(p.photo)}" alt="">` : engraving(p.species) ? `<img src="ryciny/${p.species}.jpg" alt="" loading="lazy">` : art(species(p.species)?.art || p.group, p.color)}</span>`;

// ---------- prace ----------
// Praca zwykła ma jeden klucz na rok, powtarzalna osobny na każdy miesiąc.
function tasksFor(m, year) {
  const out = [], seen = new Map();
  for (const p of plants()) if (p.species && !p.quiet) seen.set(p.species, [...(seen.get(p.species) || []), p]);
  for (const [id, ps] of seen) {
    const s = species(id); if (!s) continue;
    s.tasks.forEach(([ms, text, rep], i) => { if (ms.includes(m)) out.push({ key: `d:${year}:${id}:${i}${rep ? ':' + m : ''}`, who: ps.map(p => p.name).join(', '), text, p: ps[0] }); });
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
// Odstęp w dniach zależy od potrzeb gatunku; własna wartość w polu „every”, 0 wyłącza.
const WATER = { 'duże': 3, 'średnie': 7, 'małe': 14 };
const wet = () => { const m = new Date().getMonth() + 1; return m >= 4 && m <= 10; };
const everyOf = p => Number.isFinite(p.every) ? p.every : WATER[species(p.species)?.water] || 0;
const daysTo = p => p.watered ? everyOf(p) - Math.round((Date.parse(today()) - Date.parse(p.watered)) / 864e5) : 0;
const thirsty = () => wet() ? plants().filter(p => everyOf(p) && (p.watered === today() || daysTo(p) <= 0)) : [];
const inDays = n => n === 1 ? 'codziennie' : `co ${n} dni`;
const setWater = (p, on) => save({ ...p, watered: on ? today() : p.wateredPrev || '', wateredPrev: on ? p.watered || '' : '' });

// ---------- pogoda ----------
// Zapytanie do Open-Meteo wychodzi dopiero, gdy ktoś sam poda miejscowość; współrzędne są zaokrąglone do ok. 10 km.
let wx = null;
const SKY = c => c === 0 ? 'słonecznie' : c <= 2 ? 'lekkie chmury' : c === 3 ? 'pochmurno' : c <= 48 ? 'mgła' : c <= 57 ? 'mżawka' : c <= 67 ? 'deszcz' : c <= 77 ? 'śnieg' : c <= 82 ? 'przelotny deszcz' : c <= 86 ? 'śnieg' : 'burza';
async function weather() {
  const c = config(); if (!Number.isFinite(c.lat)) { wx = null; return; }
  const key = `${c.lat},${c.lon}`; let old = null; try { old = JSON.parse(localStorage.getItem('pogoda')); } catch { /* uszkodzony zapis pomijamy */ }
  if (old?.key === key && Date.now() - old.at < 6 * 36e5) wx = old;
  if (wx?.key === key && Date.now() - wx.at < 36e5) return render();
  try {
    const r = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${c.lat}&longitude=${c.lon}&current=temperature_2m,weather_code&daily=precipitation_sum,temperature_2m_min,temperature_2m_max&timezone=auto&forecast_days=2`, { signal: AbortSignal.timeout(8000) });
    if (!r.ok) return; const j = await r.json();
    wx = { key, at: Date.now(), day: today(), t: Math.round(j.current.temperature_2m), code: j.current.weather_code, rain: j.daily.precipitation_sum[0], min: Math.min(...j.daily.temperature_2m_min), max: j.daily.temperature_2m_max[0] };
    localStorage.setItem('pogoda', JSON.stringify(wx)); if (!dlg.open) render();
  } catch { /* bez internetu zostaje ostatnia pogoda */ }
}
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
  film: '<path d="M3 6h18v12H3zM10 9.500v5l4.500-2.500z"/>', skan: '<path d="M3 8V4h4M17 4h4v4M21 16v4h-4M7 20H3v-4M12 17v-6M12 13c-3 0-4-2-4-4 3 0 4 2 4 4zM12 11c0-2 1-4 4-4 0 3-2 4-4 4z"/>',
};
const ico = n => `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true">${ICON[n]}</svg>`;
const list2 = (icon, t, n, side, rows) => `<section class="todo">${n ? `<b class="badge" aria-label="Zostało: ${n}">${n}</b>` : ''}<header>${ico(icon)}<h2>${t}</h2>${side}</header>${rows}</section>`;
const spot = t => `<h3 class="spot">${ico('miejsce')}<span>${esc(t)}</span></h3>`;

function waterCard() {
  const ps = thirsty(); if (!ps.length) return '';
  const left = ps.filter(p => p.watered !== today()).length, by = new Map();
  for (const p of ps) { const k = p.place || 'Ogród'; by.set(k, [...(by.get(k) || []), p]); }
  return list2('woda', 'Podlewanie', left, left ? '<button class="pill" data-act="waterall">Wszystko gotowe</button>' : '<span class="soft">Gotowe</span>',
    [...by].map(([k, v]) => spot(k) + `<ul class="tasks">${v.map(p => `<li><label><input type="checkbox" data-water="${esc(p.id)}" ${p.watered === today() ? 'checked' : ''}>${ava(p)}<span class="${p.watered === today() ? 'done' : ''}"><strong>${esc(p.name)}</strong><small>${inDays(everyOf(p))}${p.dose ? `, ${esc(p.dose)}` : ''}</small></span></label></li>`).join('')}</ul>`).join(''));
}
function jobsCard(m) {
  const y = yearOf(m), ts = tasksFor(m, y), gen = GENERAL[m].map((text, i) => ({ key: `d:${y}:ogolne:${m}:${i}`, text }));
  return list2('praca', `Prace w ${ML[m]}`, [...ts, ...gen].filter(t => !isDone(t.key)).length, '',
    (ts.length ? spot('Przy roślinach') + `<ul class="tasks">${ts.map(taskRow).join('')}</ul>` : '') + spot('W całym ogrodzie') + `<ul class="tasks">${gen.map(taskRow).join('')}</ul>`);
}
const stripOf = ps => `<div class="strip">${ps.map(p => `<a href="#/roslina/${esc(p.id)}">${picture(p)}<span>${esc(p.name)}</span></a>`).join('')}</div>`;
function vToday() {
  const now = new Date().getMonth() + 1, ps = plants(), top = seg('when', when, [['dzis', 'Dziś'], ['dalej', 'Nadchodzące']], 'Zakres prac');
  const bloom = m => ps.filter(p => (p.bloom || []).includes(m));
  if (when === 'dalej') {
    const b = bloom(month), order = ALL.map((_, i) => (now - 1 + i) % 12 + 1);
    return [garden('dzis'), `${top}<section><h2>Rok w kwiatach</h2><div class="year" role="group" aria-label="Wybierz miesiąc">${order.map(m => { const c = bloom(m);
      return `<button data-act="month" data-m="${m}" aria-pressed="${m === month}" aria-label="${M[m]}, kwitnie: ${c.length}">${c.length > 7 ? `<small>+${c.length - 7}</small>` : ''}${c.slice(0, 7).map(p => `<i style="background:${esc(p.color)}"></i>`).join('')}<b>${MS[m]}</b></button>`; }).join('')}</div><p class="soft">Każdy płatek to kwitnąca roślina. Dotknij miesiąca, aby zobaczyć prace.</p></section>
      ${jobsCard(month)}${b.length ? `<section><h2>Kwitnie w ${ML[month]}</h2>${stripOf(b)}</section>` : ''}`];
  }
  const b = bloom(now);
  return [garden('dzis'), `${top}${alertCard()}
  ${ps.length ? '' : empty('Zacznij od swoich roślin', 'Dodaj rośliny, które rosną w ogrodzie, a tutaj pojawią się prace właśnie dla nich.', '<button class="main" data-act="plant">Dodaj roślinę</button><button data-act="demo">Pokaż przykład</button>') + `<section><h2>Wybierz z rycin</h2><div class="strip">${CATALOG.filter(x => engraving(x.id)).map(card).join('')}</div></section>`}
  ${waterCard()}${jobsCard(now)}${ps.length ? `<section><h2>${b.length ? 'Teraz kwitnie' : 'W Twoim ogrodzie'}</h2>${stripOf(b.length ? b : ps)}</section>` : ''}`];
}

const plantCard = p => `<a class="plant" href="#/roslina/${esc(p.id)}">${p.sick ? '<em class="sick">Wymaga uwagi</em>' : ''}${picture(p)}<div><h3>${esc(p.name)}</h3><p class="soft">${esc(p.place || GROUPS[p.group] || '')}</p></div></a>`;
const fits = s => s.toLocaleLowerCase('pl').includes(filter.trim().toLocaleLowerCase('pl'));
const plantGrid = () => plants().filter(p => fits(`${p.name} ${p.place || ''} ${GROUPS[p.group] || ''} ${species(p.species)?.name || ''}`)).map(plantCard).join('') || '<p>Żadna roślina nie pasuje do wyszukiwania.</p>';
const exploreGrid = () => Object.entries(GROUPS).map(([g, n]) => { const c = CATALOG.filter(x => x.group === g && fits(`${x.name} ${x.latin} ${n}`)).sort(byName); return c.length ? `<section><h2>${n}</h2><div class="gallery">${c.map(card).join('')}</div></section>` : ''; }).join('') || '<p>Nie ma takiego gatunku na liście. Możesz dodać roślinę ręcznie przyciskiem plus.</p>';
const search = ph => `<input type="search" id="q" placeholder="${ph}" aria-label="${ph}" value="${esc(filter)}">`;
function vPlants() {
  const ps = plants();
  return [garden('rosliny'), ps.length ? `${search('Szukaj po nazwie lub miejscu')}<div class="grid" id="grid">${plantGrid()}</div>`
    : empty('Jeszcze pusto', 'Wybierz gatunek z listy, a wymagania, kwitnienie i prace uzupełnią się same.', '<a class="btn main" href="#/odkrywaj">Wybierz z rycin</a><button data-act="demo">Pokaż przykład</button>')];
}
const vExplore = () => [title('Odkrywaj'), `<button class="scan" data-act="identify"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 8V4h4M17 4h4v4M21 16v4h-4M7 20H3v-4M12 17v-6M12 13c-3 0-4-2-4-4 3 0 4 2 4 4zM12 11c0-2 1-4 4-4 0 3-2 4-4 4z"/></svg><span><strong>Rozpoznaj roślinę</strong>Zrób zdjęcie i sprawdź, co rośnie w ogrodzie</span></button>${search('Szukaj gatunku')}<div id="grid" class="stack">${exploreGrid()}</div>`];

const whenOf = ms => ms.length > 2 && ms.at(-1) - ms[0] === ms.length - 1 ? `${MS[ms[0]]}–${MS[ms.at(-1)]}` : ms.map(m => MS[m]).join(', ');
const schedule = rows => `<div class="plan">${[...rows].sort((a, b) => a[0][0] - b[0][0]).map(([ms, t, id]) => `<div><b>${whenOf(ms)}</b><p>${esc(t)}${id ? ` <button class="x" data-act="del" data-id="${esc(id)}" data-what="tę pracę">Usuń</button>` : ''}</p></div>`).join('')}</div>`;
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
  const chip = k => !signsFor(k, p, s).length ? '' : `<button class="part" data-act="part" data-k="${k}" aria-pressed="${part === k}">${PARTS[k][0]}</button>`, on = k => part === k || part === 'cala' ? 'on' : '';
  const leaf = (x, y, r) => `<path d="M0 0C10-15 32-18 46-4 32 10 12 12 0 0z" transform="translate(${x} ${y}) rotate(${r})"/>`;
  const flower = (x, y, k) => `<g transform="translate(${x} ${y}) scale(${k})">${[0, 72, 144, 216, 288].map(r => `<ellipse cy="-13" rx="9" ry="13" transform="rotate(${r})"/>`).join('')}<circle r="7" fill="#f6cf5f"/></g>`;
  const list = part && signsFor(part, p, s);
  return `<section class="doc"><p class="say">Co na roślinie wygląda źle? Wskaż część na rysunku lub wybierz z listy.</p>
    <div class="body"><div>${['kwiaty', 'liscie', 'lodygi', 'cala'].map(chip).join('')}</div>
    <svg viewBox="0 0 150 300" class="${part ? 'picked' : ''}" aria-hidden="true">
      <g data-act="part" data-k="lodygi" class="${on('lodygi')}" fill="none" stroke="#4d9a68" stroke-width="7" stroke-linecap="round"><path d="M75 196C73 150 78 110 74 52M75 150C62 128 48 112 38 96M76 128C90 112 102 100 112 82"/></g>
      <g data-act="part" data-k="liscie" class="${on('liscie')}" fill="#6dbb84">${leaf(75, 172, -18)}${leaf(74, 160, 198)}${leaf(76, 108, 12)}${leaf(74, 92, 170)}</g>
      <g data-act="part" data-k="kwiaty" class="${on('kwiaty')}" fill="#ee8fa6">${flower(74, 40, 1.15)}${flower(34, 88, .8)}${flower(116, 74, .85)}</g>
      <path d="M28 196h94l-11 96H39z" fill="#dd8d66"/>
      <g data-act="part" data-k="ziemia" class="${on('ziemia')}" fill="#6b4c3b"><path d="M36 204h78l-9 80H45z"/></g>
      <g data-act="part" data-k="korzenie" class="${on('korzenie')}" fill="none" stroke="#f1d9b8" stroke-width="4" stroke-linecap="round"><path stroke="#0000" stroke-width="26" d="M75 206v62"/><path d="M75 200v70M75 216c-10 6-18 14-20 30M75 222c11 6 17 15 19 32M75 242c-5 6-8 12-9 24M75 246c5 5 8 10 9 18"/></g>
      <g data-act="part" data-k="szkodniki" class="${on('szkodniki')}"><circle cx="112" cy="176" r="17" fill="#0000"/><ellipse cx="112" cy="176" rx="9" ry="7" fill="#8a6a3a"/><path d="M112 169v14M120 172l5-4M121 178l6 1M104 172l-5-4M103 178l-6 1" stroke="#3c2723" stroke-width="2" stroke-linecap="round"/><circle cx="112" cy="168" r="3.500" fill="#3c2723"/></g>
    </svg><div>${['szkodniki', 'ziemia', 'korzenie'].map(chip).join('')}</div></div>
    ${list ? `<p class="say" id="odp">${list.length ? 'Który opis pasuje najlepiej?' : 'Nie mam tu typowych objawów dla tej rośliny. Wybierz inną część.'}</p><div class="signs">${list.map(k => `<button data-act="diag" data-id="${esc(p.id)}" data-k="${k}"><strong>${PROBLEMS[k][0]}</strong>${PROBLEMS[k][1]}</button>`).join('')}</div>` : ''}
    <p class="soft">To podpowiedź na podstawie objawów, nie pewna diagnoza. Podobne objawy mogą mieć różne przyczyny.</p></section>`;
}

function vSpecies(id) {
  const s = species(id); if (!s) return [title('Odkrywaj'), empty('Nie ma takiego gatunku', 'Wróć do listy i wybierz inny.', '<a class="btn" href="#/odkrywaj">Wróć</a>')];
  const mine = plants().filter(p => p.species === id);
  return [hero({ species: id, group: s.group, color: s.color }, s.name, s.latin, '#/odkrywaj', ''), `<section><h2 class="lead">${ico('kalendarz')}Kalendarz prac</h2>${schedule(s.tasks)}</section>${planting(id)}${bloomBar(s.bloom, s.color)}
  ${facts([['Rodzaj', GROUPS[s.group]], ['Światło', s.light], ['Woda', `${s.water} potrzeby`], ['Podlewanie', `orientacyjnie ${inDays(WATER[s.water])} bez deszczu`]])}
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
    opieka: () => `<section>${row('woda', 'Podlewanie', !n ? 'Wyłączone' : !wet() ? `${inDays(n)}, od kwietnia do października` : p.watered === today() ? 'Dziś podlane' : d <= 0 ? 'Sprawdź dziś ziemię' : `Za ${d} ${d === 1 ? 'dzień' : 'dni'}`, sw('water', p, n > 0, 'Przypominaj o podlewaniu'))}
      ${n ? `<div class="two"><label class="f">Jak często<select data-every="${esc(id)}">${[...new Set([1, 2, 3, 4, 5, 7, 10, 14, 21, n])].sort((a, b) => a - b).map(x => `<option value="${x}" ${x === n ? 'selected' : ''}>${inDays(x)}</option>`).join('')}</select></label><button data-act="calc" data-id="${esc(id)}">${p.dose ? esc(p.dose) : 'Ile wody?'}</button></div>` : ''}
      ${s ? row('praca', 'Prace sezonowe', p.quiet ? 'Nie pokazuj ich na liście' : 'Pojawiają się na liście „Do zrobienia”', sw('quiet', p, !p.quiet, 'Pokazuj prace sezonowe')) : ''}</section>
      <section><div class="head"><h2 class="lead">${ico('kalendarz')}Kalendarz prac</h2><button class="small" data-act="task" data-plant="${esc(id)}">Dodaj pracę</button></div>${rows.length ? schedule(rows) : '<p class="soft">Dla tej rośliny nie ma gotowych prac. Dodaj własne.</p>'}</section>${planting(p.species)}`,
    zdrowie: () => bad ? `<section class="diag"><em class="sick">Rozpoznanie</em><h2>${bad[0]}</h2><p>${bad[1]}</p><h3>Co zrobić</h3><p>${bad[2]}</p><button data-act="diag" data-id="${esc(id)}" data-k="">Usuń rozpoznanie</button></section>`
      : assistant(p, s),
    dziennik: () => `<section><div class="head"><h2>Dziennik rośliny</h2><button class="small" data-act="entry" data-plant="${esc(id)}">Dodaj wpis</button></div>${compare(es)}${es.length ? [...es].reverse().map(entryCard).join('') : '<p class="soft">Zrób pierwsze zdjęcie. Za rok porównasz, jak roślina urosła.</p>'}</section>`,
    opis: () => `${facts([['Gatunek', s?.name], ['Rodzaj', GROUPS[p.group]], ['Miejsce', p.place], ['Posadzona', fmt(p.planted)], ['Skąd', p.source], ['Światło', s?.light], ['Woda', s && s.water + ' potrzeby'], ['Ziemia', PLANTING[p.species]?.[2]]])}${p.notes ? `<section class="card"><h2>Notatki</h2><p class="text">${esc(p.notes)}</p></section>` : ''}${bloomBar(p.bloom, p.color)}${channels(s ? s.name : p.name)}
      <section><div class="head"><h2>Zapisane filmy</h2><button class="small" data-act="film" data-plant="${esc(id)}">Dodaj film</button></div>${fs.length ? `<div class="films">${fs.map(filmCard).join('')}</div>` : '<p class="soft">Nie ma jeszcze filmów przypiętych do tej rośliny.</p>'}</section><div><button class="danger" data-act="del" data-id="${esc(id)}" data-what="roślinę „${esc(p.name)}”">Usuń roślinę</button></div>`,
  };
  return [hero(p, p.name, s ? s.latin || s.name : GROUPS[p.group], '#/rosliny', `<button class="ghost" data-act="plant" data-id="${esc(id)}">Edytuj</button>`, bad ? '<em class="sick">Wymaga uwagi</em>' : ''), seg('tab', tab, [['opieka', 'Opieka'], ['zdrowie', 'Zdrowie'], ['dziennik', 'Dziennik'], ['opis', 'Opis']], 'Część karty rośliny') + T[tab]()];
}

function compare(es) {
  const ph = es.flatMap(e => (e.photos || []).map(id => ({ id, date: e.date }))); const a = ph[0], b = ph.at(-1);
  if (!a || a.date === b.date) return '';
  return `<div class="card"><h3>Tak się zmienia</h3><div class="compare">${[a, b].map(x => `<figure><img data-photo="${esc(x.id)}" alt="Zdjęcie z ${fmt(x.date)}"><figcaption class="soft">${fmt(x.date)}</figcaption></figure>`).join('')}</div></div>`;
}
function entryCard(e) {
  const p = items.get(e.plant);
  return `<article class="card"><div class="head"><div><h3>${fmt(e.date)}</h3><p class="soft">${p && !p.deleted ? `<a href="#/roslina/${esc(p.id)}">${esc(p.name)}</a>` : ''}${p && !p.deleted && e.place ? ', ' : ''}${esc(e.place || '')}</p></div>
  <div><button class="x" data-act="entry" data-id="${esc(e.id)}">Edytuj</button><button class="x" data-act="del" data-id="${esc(e.id)}" data-what="ten wpis">Usuń</button></div></div>
  ${e.text ? `<p class="text">${esc(e.text)}</p>` : ''}${e.photos?.length ? `<div class="photos">${e.photos.map(i => `<button data-act="photo" data-id="${esc(i)}" aria-label="Powiększ zdjęcie"><img data-photo="${esc(i)}" alt="Zdjęcie z ${fmt(e.date)}"></button>`).join('')}</div>` : ''}</article>`;
}
const places = () => [...new Set([...list('plant'), ...list('entry')].map(i => i.place).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'pl'));
let placeFilter = '';
function vJournal() {
  const pl = places(); if (!pl.includes(placeFilter)) placeFilter = '';
  const es = journal().filter(e => !placeFilter || (e.place || items.get(e.plant)?.place) === placeFilter);
  return [title('Dziennik'), `${pl.length ? `<label class="f">Miejsce w ogrodzie<select id="place"><option value="">Cały ogród</option>${pl.map(x => `<option ${x === placeFilter ? 'selected' : ''}>${esc(x)}</option>`).join('')}</select></label>` : ''}
  ${placeFilter ? compare(es) : ''}
  ${es.length ? `<section>${[...es].reverse().map(entryCard).join('')}</section>` : empty('Tu zbierze się historia ogrodu', 'Rób zdjęcia tego samego miejsca co miesiąc. Po wybraniu miejsca zobaczysz obok siebie pierwsze i najnowsze.', '<button class="main" data-act="entry">Dodaj pierwszy wpis</button>')}`];
}

function filmCard(f) {
  const p = items.get(f.plant), u = `https://www.youtube.com/watch?v=${encodeURIComponent(f.video)}`;
  return `<article class="card"><a class="thumb" href="${u}" target="_blank" rel="noopener" aria-label="Otwórz film ${esc(f.title)}"><img src="https://i.ytimg.com/vi/${encodeURIComponent(f.video)}/mqdefault.jpg" alt="" loading="lazy"></a>
  <div class="body"><h3><a href="${u}" target="_blank" rel="noopener">${esc(f.title)}</a></h3>${f.author ? `<p class="soft">${esc(f.author)}</p>` : ''}${p && !p.deleted ? `<p class="soft">Roślina: <a href="#/roslina/${esc(p.id)}">${esc(p.name)}</a></p>` : ''}${f.note ? `<p class="text">${esc(f.note)}</p>` : ''}
  <div><button class="x" data-act="film" data-id="${esc(f.id)}">Edytuj</button><button class="x" data-act="del" data-id="${esc(f.id)}" data-what="ten film z listy">Usuń</button></div></div></article>`;
}
function vFilms() {
  const fs = list('film').sort((a, b) => (b.added || 0) - (a.added || 0));
  return [title('Filmy'), `<section><h2>Ulubione kanały</h2><div class="chips">${CHANNELS.map(c => `<a href="${c.url}" target="_blank" rel="noopener">${esc(c.name)}</a>`).join('')}</div></section>
  ${fs.length ? `<section><h2>Zapisane</h2><div class="films">${fs.map(filmCard).join('')}</div></section>` : empty('Zapisz film, do którego chcesz wrócić', 'Wklej link i dopisz, co z niego zapamiętać. W zainstalowanej aplikacji na Androidzie możesz też w YouTube dotknąć „Udostępnij” i wybrać ogród.', '<button class="main" data-act="film">Dodaj film</button>')}`];
}

let installEvt = null, towns = [];
function vSettings() {
  const last = localStorage.getItem('kopia'), demo = [...items.values()].some(i => i.demo && !i.deleted), c = config();
  return [title('Ustawienia'), `<div class="cols"><section>
  <div class="card"><h2>Kopia i przenoszenie danych</h2><p>Dane są zapisane tylko na tym urządzeniu. Zapisz kopię, żeby ich nie stracić albo przenieść je na telefon lub komputer.</p>
  <p class="soft">${last ? `Ostatnia kopia: ${fmt(last)}` : 'Nie masz jeszcze kopii.'}</p><div class="row"><button class="main" data-act="export">Zapisz kopię</button><button data-act="import">Wczytaj kopię</button></div>
  <p class="soft">Wczytanie kopii dołącza dane do obecnych. Jeśli coś zmieniło się w obu miejscach, zostaje nowsza wersja.</p></div></section><section>
  <form class="card" data-form="town"><h2>Pogoda</h2><p>${c.city ? `Ustawiona miejscowość: <strong>${esc(c.city)}</strong>` : 'Podaj miejscowość, a zobaczysz temperaturę oraz ostrzeżenia o deszczu, przymrozku i upale.'}</p><label class="f">Miejscowość<input name="q" required maxlength="60" autocomplete="off"></label>
  <p class="err" role="alert" hidden></p><div class="row"><button>Szukaj</button>${c.city ? '<button type="button" class="danger" data-act="notown">Wyłącz pogodę</button>' : ''}</div>
  ${towns.length ? `<div class="chips">${towns.map((t, i) => `<button type="button" data-act="town" data-k="${i}">${esc(t.label)}</button>`).join('')}</div>` : ''}<p class="soft">Nazwa miejscowości i jej przybliżone położenie trafiają do serwisu <a href="https://open-meteo.com/" target="_blank" rel="noopener">Open-Meteo</a>, który podaje prognozę.</p></form>
  <form class="card" data-form="config"><h2>Nazwa ogrodu</h2><label class="f">Nazwa widoczna u góry<input name="title" maxlength="40" required value="${esc(c.title)}"></label><div><button>Zapisz nazwę</button></div></form>
  ${installEvt ? '<div class="card"><h2>Instalacja</h2><p>Dodaj aplikację do ekranu głównego, żeby otwierać ją jednym dotknięciem.</p><div><button class="main" data-act="install">Zainstaluj</button></div></div>' : ''}
  ${demo ? `<div class="card"><h2>Przykładowy ogród</h2><p>Usunięcie obejmie tylko rośliny dodane jako przykład.</p><div class="row">${demoLeft().length ? '<button data-act="demo">Dołóż przykłady</button>' : ''}<button class="danger" data-act="undemo">Usuń przykładowe rośliny</button></div></div>` : ''}
  <details class="card"><summary>Źródła rycin</summary><p class="soft">Ryciny są w domenie publicznej lub bez znanych ograniczeń i pochodzą z Wikimedia Commons. Niektóre przedstawiają blisko spokrewniony gatunek.</p><ul>${Object.entries(RYCINY).map(([id, [who, year, url]]) => `<li><a href="${esc(url)}" target="_blank" rel="noopener">${esc(species(id)?.name)}</a>: ${esc([who, year].filter(Boolean).join(', ') || 'autor nieopisany w źródle')}</li>`).join('')}</ul></details></section></div>`];
}

function render(focus) {
  const [, r = 'dzis', id] = location.hash.split('/');
  const V = { dzis: vToday, rosliny: vPlants, roslina: () => vPlant(id), odkrywaj: vExplore, gatunek: () => vSpecies(id), dziennik: vJournal, filmy: vFilms, ustawienia: vSettings };
  const v = $('#view'), h = $('#title'), [head, body] = (V[r] || vToday)(); document.body.classList.toggle('hero-on', head.startsWith('<div class="hero')); h.innerHTML = head; v.innerHTML = body; hydrate(h); hydrate(v);
  const on = { rosliny: 'dzis', roslina: 'dzis', gatunek: 'odkrywaj' }[r] || (V[r] ? r : 'dzis');
  document.querySelectorAll('[data-nav]').forEach(a => a.dataset.nav === on ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  const now = new Date().getMonth() + 1, left = thirsty().filter(p => p.watered !== today()).length + tasksFor(now, yearOf(now)).filter(t => !isDone(t.key)).length, b = $('#left');
  b.textContent = left; b.hidden = !left;
  const c = config(); $('#brand').textContent = document.title = c.title;
  $('#wx').textContent = !c.city ? 'Ustaw pogodę' : wx ? `${c.city}, ${SKY(wx.code)} ${wx.t > 0 ? '+' : ''}${wx.t}°C` : c.city;
  if (focus) { scrollTo(0, 0); v.focus({ preventScroll: true }); }
}
let tt; function toast(t) { const e = $('#toast'); e.textContent = t; e.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => e.classList.remove('on'), 3500); }

// ---------- formularze ----------
const dlg = $('#dlg');
function open(html, cls = '') { dlg.className = cls; dlg.innerHTML = html; hydrate(dlg); if (!dlg.open) dlg.showModal(); dlg.scrollTop = 0; }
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
  open(`<form data-form="task"><h2>Dodaj własną pracę</h2><label class="f">Co zrobić<input name="text" required maxlength="300"></label>${plantSelect(plant)}${monthPick([when === 'dalej' ? month : new Date().getMonth() + 1], 'W których miesiącach, co roku')}${buttons('Zapisz pracę')}</form>`);
}
let idFile = null;
function identifyForm() {
  idFile = null;
  open('<form><h2>Rozpoznaj roślinę</h2><p>Zrób wyraźne zdjęcie kwiatu lub liścia.</p><label class="f">Zdjęcie<input type="file" name="idphoto" accept="image/*"></label><div id="idnext" class="menu" hidden><img class="preview" alt="Wybrane zdjęcie"><button type="button" class="main" data-act="lens">Sprawdź w Obiektywie Google</button><button type="button" data-act="idadd">Dodaj roślinę z tym zdjęciem</button><p class="soft">Na telefonie wybierz w menu udostępniania aplikację Google. Zdjęcie trafi do Google dopiero, gdy je tam wyślesz.</p></div><button type="button" data-act="close">Anuluj</button></form>');
}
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
  async calc(f, d, id) { const t = calc(); if (t === '–') throw new Error('Wpisz wymiary.'); await save({ ...items.get(id), dose: t }); toast('Zapisano ilość wody'); },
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
  if (!i || typeof i.id !== 'string' || !['plant', 'entry', 'film', 'task', 'config', 'done'].includes(i.type) || !Number.isFinite(i.updated)) return null;
  if (i.deleted) return { id: i.id, type: i.type, deleted: true, updated: i.updated };
  const o = { id: i.id, type: i.type, updated: i.updated };
  for (const k of ['name', 'place', 'planted', 'source', 'group', 'notes', 'photo', 'species', 'text', 'date', 'plant', 'video', 'title', 'author', 'note', 'watered', 'wateredPrev', 'dose', 'city']) if (typeof i[k] === 'string') o[k] = i[k];
  for (const k of ['bloom', 'months']) if (Array.isArray(i[k])) o[k] = i[k].filter(m => ALL.includes(m));
  if (Array.isArray(i.photos)) o.photos = i.photos.filter(x => typeof x === 'string');
  for (const k of ['added', 'every', 'lat', 'lon']) if (Number.isFinite(i[k])) o[k] = i[k];
  if (i.quiet === true) o.quiet = true; if (Object.hasOwn(PROBLEMS, i.sick)) o.sick = i.sick; if (i.demo) o.demo = true;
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
  quick: async d => { const s = species(d.id); await save({ id: uid(), type: 'plant', species: s.id, name: s.name, place: '', group: s.group, color: s.color, bloom: s.bloom }); if (location.hash === '#/odkrywaj') render(); else location.hash = '#/rosliny'; toast(`Dodano: ${s.name}`); navigator.storage?.persist?.(); },
  when: d => { when = d.k; render(); $(`[data-k="${when}"]`).focus(); }, tab: d => { tab = d.k; part = ''; render(); $(`[data-k="${tab}"]`).focus({ preventScroll: true }); },
  add: () => open(`<div class="menu"><h2>Co dodać?</h2><button data-act="plant">${ico('ogrod')}Roślinę</button><button data-act="identify">${ico('skan')}Rozpoznaj roślinę ze zdjęcia</button><button data-act="entry">${ico('kalendarz')}Wpis do dziennika</button><button data-act="task">${ico('praca')}Własną pracę</button><button data-act="film">${ico('film')}Film z YouTube</button><button class="close" data-act="close">Anuluj</button></div>`),
  identify: identifyForm, calc: d => calcForm(d.id), noalert: () => { localStorage.setItem('alert', today()); render(); },
  waterall: async () => { for (const p of thirsty()) if (p.watered !== today()) await setWater(p, true); render(); toast('Podlane'); },
  part: d => { part = part === d.k ? '' : d.k; render(); $('.part[data-k="' + d.k + '"]')?.focus({ preventScroll: true }); $('#odp')?.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); },
  diag: async d => { part = ''; await save({ ...items.get(d.id), sick: d.k }); render(); },
  town: async d => { const { city, lat, lon } = towns[d.k]; towns = []; await save({ ...config(), city, lat, lon }); render(); toast(`Pogoda: ${city}`); await weather(); },
  notown: async () => { const { city, lat, lon, ...c } = config(); await save(c); wx = null; localStorage.removeItem('pogoda'); render(); },
  lens: async () => { if (navigator.canShare?.({ files: [idFile] })) { try { await navigator.share({ files: [idFile] }); } catch (e) { if (e.name !== 'AbortError') throw e; } } else window.open('https://images.google.com/', '_blank', 'noopener'); },
  idadd: () => { const t = new DataTransfer(); t.items.add(idFile); plantForm(); $('[name=photo]', dlg).files = t.files; },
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
  else if (t.dataset.water) { try { await setWater(items.get(t.dataset.water), t.checked); } catch (x) { fail(x); } render(); document.querySelector(`[data-water="${CSS.escape(t.dataset.water)}"]`)?.focus(); }
  else if (t.dataset.tog) { const p = items.get(t.dataset.id), k = t.dataset.tog; try { await save(k === 'water' ? { ...p, every: t.checked ? WATER[species(p.species)?.water] || 7 : 0 } : { ...p, quiet: !t.checked }); } catch (x) { fail(x); } render(); $(`[data-tog="${k}"]`)?.focus(); }
  else if (t.dataset.every) { try { await save({ ...items.get(t.dataset.every), every: +t.value }); } catch (x) { fail(x); } render(); $('[data-every]')?.focus(); }
  else if (t.name === 'idphoto') { idFile = t.files[0]; const n = $('#idnext'); n.hidden = !idFile; if (idFile) $('img', n).src = URL.createObjectURL(idFile); }
  else if (t.id === 'place') { placeFilter = t.value; render(); $('#place').focus(); }
  else if (t.name === 'species' && species(t.value)) {
    const s = species(t.value), f = t.form; if (!f.name.value || CATALOG.some(c => c.name === f.name.value)) f.name.value = s.name;
    f.group.value = s.group; f.color.value = s.color; f.querySelectorAll('[name=m]').forEach(c => c.checked = s.bloom.includes(+c.value));
  }
});
document.addEventListener('input', e => { if (e.target.id === 'q') { filter = e.target.value; $('#grid').innerHTML = location.hash === '#/odkrywaj' ? exploreGrid() : plantGrid(); hydrate($('#grid')); } else if (e.target.closest('.calc')) calc(); });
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
addEventListener('hashchange', () => { if (dlg.open) dlg.close(); filter = ''; tab = 'opieka'; part = ''; render(true); });
document.addEventListener('visibilitychange', () => { if (!document.hidden && db && !dlg.open && !/^(INPUT|TEXTAREA)$/.test(document.activeElement?.tagName)) { render(); weather(); } });
addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEvt = e; if (location.hash === '#/ustawienia') render(); });

(async () => {
  try { await openDb(); } catch (e) { console.error(e); $('#view').innerHTML = empty('Nie mogę otworzyć zapisanych danych', 'Sprawdź, czy przeglądarka nie działa w trybie prywatnym, i odśwież stronę.', ''); return; }
  // „Udostępnij” z aplikacji YouTube trafia tutaj (share_target w manifeście).
  const q = new URLSearchParams(location.search), shared = ['url', 'text', 'title'].map(k => q.get(k)).filter(Boolean).join(' ');
  if (shared) history.replaceState(null, '', location.pathname + '#/filmy');
  render(); weather();
  if (shared) { const v = videoId(shared); filmForm('', '', v ? 'https://youtu.be/' + v : '', v && !videoId(q.get('title') || '') ? q.get('title') || '' : ''); if (!v) toast('W udostępnionej treści nie ma linku do filmu'); }
  // Po pobraniu nowej wersji odśwież stronę sam, ale nie przerywaj wypełniania formularza.
  if (navigator.serviceWorker?.controller) navigator.serviceWorker.addEventListener('controllerchange', () => dlg.open ? dlg.addEventListener('close', () => setTimeout(() => location.reload(), 1500), { once: true }) : location.reload(), { once: true });
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(console.error);
})();
