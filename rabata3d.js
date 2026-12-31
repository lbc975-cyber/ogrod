'use strict';
// Widok 3D rabaty: malowanie roślin pędzlem. Adres: #/rabata/<id>/3d.
// Zmienia te same miejsca (spots), które pokazuje widok z góry, i zapisuje je po każdym ruchu.
const Rabata3d = (() => {
  const R3 = ROSLINY3D, { ART } = R3, hsl = (h, s, l) => `hsl(${h} ${s}% ${l}%)`, LIMIT = 300;
  const RIM = 5, DEEP = 24, SETS = [['moje', 'Moje'], ['bylina', 'Byliny'], ['krzew', 'Krzewy i róże'], ['cebulowe', 'Cebulowe'], ['trawa', 'Trawy'], ['pnacze', 'Pnącza'], ['drzewo', 'Drzewa i iglaki']];
  const inSet = (g, k) => g === k || k === 'krzew' && g === 'roza' || k === 'drzewo' && g === 'iglak';
  let still = !moving(), rise = false, list = [], under, ug, gust = 0, breezeTo = 0, windAt = 0, slow = 0; // ruch: wyrastanie po otwarciu i wiatr
  let el, bed = null, W, H, CAM, spots = [], past = [], tool = 'maluj', brush = 60, grow = 1, dens = 12, apart = true, set = 'moje', sel = new Map(), cursor = null, down = false, last = null, full = false, mark = '', sizing = null;
  let cv, g, base, bg, scene, sg, yaw = -.45, yawTo = yaw, F = 1, OX = 0, OY = 0, vw = 0, vh = 0, dpr = 1, stale = true, fresh = true, dirty = true, loop = 0, clods = [], pieces = [], saving = Promise.resolve();
  // Kąt patrzenia w stopniach. Obrazki roślin powstają dla jednego z kątów LOOKS, a różnicę wyrównuje lekkie rozciągnięcie.
  const LOOKS = [28, 40, 52, 64], RAD = Math.PI / 180, TILT = [24, 70]; let tilt = 40, look = 40, SE, CE, grab = null, relooking = 0; const fingers = new Map(), aim = t => { tilt = Math.max(TILT[0], Math.min(TILT[1], t)); SE = Math.sin(tilt * RAD); CE = Math.cos(tilt * RAD); }; aim(40);
  // Przybliżenie: zoom razy dopasowanie do ekranu, px i py to przesunięcie w pikselach. Na telefonie paleta jest wysuwana (sheet).
  let zoom = 1, px = 0, py = 0, sheet = false; const ZOOM = 5, phone = () => innerWidth < 900;
  // Pora roku. month to wybór na suwaku (0: wszystko kwitnie), shown to miesiąc już narysowany.
  let month = 0, shown = 0, seasoning = 0; const EVER = ['bukszpan', 'rozanecznik', 'wrzos', 'lawenda', 'bergenia', 'barwinek', 'ciemiernik', 'kostrzewa', 'turzyca', 'zurawka', 'floks-plozacy'];
  const blooms = p => p.id ? p.bloom || [] : species(p.species)?.bloom || [];
  const season = R3.season;
  function tell() {
    const l = [...new Map(spots.filter(who).map(s => [keyOf(s), who(s)])).values()], now = l.filter(p => blooms(p).includes(shown)).map(p => p.name), name = M[shown][0].toUpperCase() + M[shown].slice(1);
    if (l.length) say(now.length ? `${name}: ${now.length === 1 ? 'kwitnie' : 'kwitną'} ${now.slice(0, 3).join(', ')}${now.length > 3 ? ` i jeszcze ${now.length - 3}` : ''}.` : `${name}: na tej rabacie nic nie kwitnie.`);
  }
  // Nowe obrazki powstają po kilka naraz, a rabata zmienia się, gdy wszystkie są gotowe.
  function reseason() {
    clearTimeout(seasoning); const to = month, todo = [...new Map(spots.filter(who).flatMap(s => spread(s, to)).filter(p => p.st >= 0).map(p => [p.m + p.v + p.color + p.st, p])).values()];
    const step = () => { if (!bed) return; if (grab || down !== false) { seasoning = setTimeout(step, 120); return; } const t = performance.now(); while (todo.length && performance.now() - t < 16) img(todo.pop()); if (todo.length) { seasoning = setTimeout(step, 8); return; } shown = to; rebuild(); R3.only(new Set(pieces.map(p => img(p)?.key))); if (shown) tell(); };
    seasoning = setTimeout(step, 90);
  }
  const img = p => p.st < 0 ? null : R3.sprite(p.m, p.v, p.color, false, look, p.st), tallAt = (m, e) => ART[m].H * Math.cos(e * RAD) + ART[m].R * Math.sin(e * RAD), stretch = m => tallAt(m, tilt) / tallAt(m, look);
  const q = s => el.querySelector(s), icon = d => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;

  const HTML = `<div class="stage3"><canvas tabindex="-1" role="img"></canvas>
    <div class="over3"><div class="line3"><button class="r3" data-b="close" aria-label="Wróć do widoku z góry">‹</button><div class="num3" aria-live="polite"></div><button class="r3" data-b="undo" aria-label="Cofnij" disabled>${icon('M9 5 4 10l5 5M4 10h10a6 6 0 0 1 0 12h-3')}</button></div>
      <div class="tools3" role="group" aria-label="Narzędzie">${[['zaznacz', 'Zaznacz', 'M5 3l5 17 3-7 7-3z'], ['maluj', 'Maluj', 'M14 4l6 6-8 7-5-5zM7 12c-4 1-2 5-5 7 4 2 9 1 10-2'], ['gumka', 'Gumka', 'M4 15 14 5l6 6-9 9H8zM9 10l6 6M11 20h9'], ['jedna', 'Jedna', 'M12 21v-9M12 14c-5 0-7-3-7-6 4 0 7 2 7 6zM12 12c0-5 3-7 7-7 0 4-2 7-7 7z'], ['wypelnij', 'Wypełnij', 'M12 3 3 8l9 5 9-5zM3 12l9 5 9-5M3 16l9 5 9-5']].map(([k, n, d]) => `<button data-t="${k}">${icon(d)}${n}</button>`).join('')}</div></div>
    <div class="hint3" role="status"></div>
    <div class="size3" role="group" aria-label="Wielkość zaznaczonej rośliny" hidden><button data-size="-1" aria-label="Mniejsza">−</button><div aria-live="polite"><b></b><span></span></div><button data-size="1" aria-label="Większa">+</button></div>
    <div class="turn3"><button class="r3" data-zoom="-1" aria-label="Oddal">${icon('M5 12h14')}</button><button class="r3" data-zoom="1" aria-label="Przybliż">${icon('M5 12h14M12 5v14')}</button><button class="r3" data-turn="-1" aria-label="Obróć w lewo">${icon('M4 12a8 8 0 1 0 3-6.200M4 4v5h5')}</button><button class="r3" data-turn="1" aria-label="Obróć w prawo">${icon('M20 12a8 8 0 1 1-3-6.200M20 4v5h-5')}</button></div></div>
  <div class="panel3"><button class="grip3" data-b="panel" aria-expanded="false"><i></i><span><strong></strong><small></small></span><b></b></button><header><h2>Paleta roślin</h2><span class="soft"></span></header><div class="sets3" role="group" aria-label="Rodzaj roślin"></div><div class="pal3"></div>
    <div class="two3"><label class="range3">Wielkość <output></output><input type="range" data-i="grow" min="50" max="200" step="10"></label><label class="range3">Pędzel <output></output><input type="range" data-i="brush" min="20" max="200" step="10"></label><label class="range3" data-l="dens">Gęstość <output></output><input type="range" data-i="dens" min="1" max="40" step="1"></label><label class="range3" data-l="month">Pora roku <output></output><input type="range" data-i="month" min="0" max="12" step="1"></label></div>
    <label class="sw3"><span>Zachowaj odstępy<br><span class="soft">Z karty „Sadzenie”</span></span><input type="checkbox" role="switch" data-i="apart"></label>
    <button class="danger" data-b="clear">Wyczyść rabatę</button></div>`;

  /* ---------- Rzut ---------- */
  const raw = (x, y, z = 0) => { const a = x - W / 2, b = y - H / 2, c = Math.cos(yaw), s = Math.sin(yaw), u = a * c - b * s, v = -(a * s + b * c), t = CAM + v * CE - z * SE; return [u / t, -(v * SE + z * CE) / t, t]; };
  const P = (x, y, z = 0) => { const p = raw(x, y, z); return [OX + p[0] * F, OY + p[1] * F, F / p[2]]; };
  const ground = (X, Y) => { const sx = (X - OX) / F, sy = -(Y - OY) / F, far = SE - sy * CE, v = far > .02 ? sy * CAM / far : 1e6, u = sx * (CAM + v * CE), c = Math.cos(yaw), s = Math.sin(yaw); return [u * c - v * s + W / 2, -u * s - v * c + H / 2]; };
  // Własny kształt: obrys odsunięty na zewnątrz o d.
  const rings = new Map(), grown = d => { if (!rings.has(d)) { const o = outline(bed), n = o.length; rings.set(d, o.map((p, i) => { const a = o[(i + n - 1) % n], b = o[(i + 1) % n], x = b[0] - a[0], y = b[1] - a[1], l = Math.hypot(x, y) || 1; return [p[0] + y / l * d, p[1] - x / l * d]; })); } return rings.get(d); };
  // Linie wymiarowe leżą na ziemi, po stronie bliższej patrzącemu.
  const sizes = () => { const m = 8 + Math.max(18, Math.max(W, H) * .06), y = raw(0, H + m)[2] < raw(0, -m)[2] ? H + m : -m, x = raw(W + m, 0)[2] < raw(-m, 0)[2] ? W + m : -m; return [[0, y, W, y, W], [x, 0, x, H, H]]; };
  function drawSizes(c) {
    c.strokeStyle = '#6f5e51'; c.lineWidth = 1.5; c.font = '600 13px Roboto, "Segoe UI", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
    for (const [x0, y0, x1, y1, v] of sizes()) {
      const e = Math.max(W, H) * .014, ex = x0 === x1 ? e : 0, ey = e - ex, L = (...q) => { c.beginPath(); q.forEach(([x, y], i) => { const p = P(x, y, -DEEP); c[i ? 'lineTo' : 'moveTo'](p[0], p[1]); }); c.stroke(); }; L([x0, y0], [x1, y1]); L([x0 - ex, y0 - ey], [x0 + ex, y0 + ey]); L([x1 - ex, y1 - ey], [x1 + ex, y1 + ey]);
      const m = P((x0 + x1) / 2, (y0 + y1) / 2, -DEEP), t = metres(v) + ' m', w = c.measureText(t).width + 16; c.fillStyle = '#fffdf9'; c.beginPath(); c.roundRect(m[0] - w / 2, m[1] - 12, w, 24, 12); c.fill(); c.save(); c.strokeStyle = '#e0cbb8'; c.lineWidth = 1; c.stroke(); c.restore(); c.fillStyle = '#2a201a'; c.fillText(t, m[0], m[1] + 1);
    }
  }
  const ring = d => bed.shape === 'free' ? grown(d) : bed.shape === 'oval' ? Array.from({ length: 48 }, (_, i) => { const a = i / 48 * Math.PI * 2; return [W / 2 + Math.cos(a) * (W / 2 + d), H / 2 + Math.sin(a) * (H / 2 + d)]; }) : [[-d, -d], [W + d, -d], [W + d, H + d], [-d, H + d]];
  function fit() { if (!bed) return; dpr = Math.min(devicePixelRatio || 1, 2.5); const r = q('.stage3').getBoundingClientRect(); vw = r.width; vh = r.height; for (const c of [cv, base, scene, under]) { c.width = Math.round(vw * dpr); c.height = Math.round(vh * dpr); } if (phone() && vw && vw < vh !== tilted && !zoomedIn()) upright(); else scale(); }
  function scale() {
    const top = Math.min(vh * .4, q('.over3').offsetTop + q('.over3').offsetHeight + 8), bot = phone() ? Math.min(vh * .62, q('.panel3').offsetHeight + (sheet || vh < 480 ? 10 : 74)) : vh >= 480 ? 88 : 22, side = phone() ? 30 : 12; let x0 = 9, x1 = -9, y0 = 9, y1 = -9; const see = (x, y, z) => { const p = raw(x, y, z); x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); };
    for (const [x, y] of ring(8)) for (const z of [-DEEP, 45]) see(x, y, z); for (const [a, b, c, d] of sizes()) { see(a, b, -DEEP); see(c, d, -DEEP); } for (const p of pieces) { const a = ART[p.m]; see(p.x, p.y, a.H * 1.02 * growOf(p.s)); }
    F = Math.min((vw - side * 2) / (x1 - x0), (vh - top - bot) / (y1 - y0)) * zoom; if (zoom === 1) px = py = 0; else { const mx = (x1 - x0) * F / 2, my = (y1 - y0) * F / 2; px = Math.max(-mx, Math.min(mx, px)); py = Math.max(-my, Math.min(my, py)); } OX = vw / 2 - (x0 + x1) / 2 * F + px; OY = top + (vh - top - bot) / 2 - (y0 + y1) / 2 * F + py; stale = fresh = dirty = true;
  }
  // Punkt pod palcami zostaje na swoim miejscu.
  function zoomTo(z, X = vw / 2, Y = vh / 2) { z = Math.max(1, Math.min(ZOOM, z)); if (z < 1.03) z = 1; if (z === zoom) return; const a = (X - OX) / F, b = (Y - OY) / F; zoom = z; scale(); if (z > 1) { px += X - a * F - OX; py += Y - b * F - OY; scale(); } zoomed(); }
  const zoomedIn = () => zoom > 1;
  const zoomed = () => { q('[data-zoom="-1"]').disabled = zoom <= 1; q('[data-zoom="1"]').disabled = zoom >= ZOOM; };
  const poly = (c, pts) => { c.beginPath(); pts.forEach((p, i) => c[i ? 'lineTo' : 'moveTo'](p[0], p[1])); c.closePath(); };
  function drawBase() {
    const turning = yaw !== yawTo || !!grab?.moved; // w czasie obrotu mniej grudek i prosty cień, pełny rysunek po zatrzymaniu
    const c = bg, O = ring(8), I = ring(0), n = O.length, oval = n > 4; c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, vw, vh);
    c.save(); if (!turning) c.filter = 'blur(14px)'; c.fillStyle = turning ? '#2a201a22' : '#2a201a50'; poly(c, O.map(([x, y]) => { const p = P(x, y, -DEEP); return [p[0] + 8, p[1] + 14]; })); c.fill(); c.restore();
    const E = I.map(p => P(...p)), ys = E.map(p => p[1]), soil = c.createLinearGradient(0, Math.min(...ys), 0, Math.max(...ys)); soil.addColorStop(0, '#4a3427'); soil.addColorStop(1, '#3a271c'); const ground3 = () => { c.fillStyle = soil; poly(c, E); c.fill(); c.save(); c.clip(); for (const [x, y, s, t, rot] of turning ? clods.slice(0, 900) : clods) { const p = P(x, y), k = s * p[2]; c.fillStyle = t < .42 ? '#23150e66' : t < .8 ? '#6a4b3870' : t < .97 ? '#83624a75' : '#b9a08a80'; c.beginPath(); c.ellipse(p[0], p[1], k, k * .66, rot * .3, 0, 7); c.fill(); } c.restore(); };
    const brick = bed.edge === 'kostka', wood = (pts, l, seed, a, b) => { if (brick) { c.fillStyle = hsl(8 + seed * 7 % 9, 19 + seed * 5 % 6, l * .72 + seed * 13 % 7); poly(c, pts); c.fill(); c.strokeStyle = '#4b322d99'; c.lineWidth = .9; c.stroke(); return; } c.fillStyle = hsl(31, 42, l); poly(c, pts); c.fill(); if (oval || turning) { c.strokeStyle = c.fillStyle; c.lineWidth = .8; c.stroke(); return; } c.save(); c.clip(); const r = R3.rnd(seed); for (let i = 0; i < 16; i++) { const t = r(), A = [a[0][0] + (a[1][0] - a[0][0]) * t, a[0][1] + (a[1][1] - a[0][1]) * t], B = [b[0][0] + (b[1][0] - b[0][0]) * t, b[0][1] + (b[1][1] - b[0][1]) * t]; c.strokeStyle = hsl(27, 40, l - 9 + r() * 13); c.globalAlpha = .4; c.lineWidth = .5 + r() * 1.1; c.beginPath(); c.moveTo(...A); c.quadraticCurveTo((A[0] + B[0]) / 2, (A[1] + B[1]) / 2 + (r() - .5) * 3, ...B); c.stroke(); } c.restore(); };
    const edges = O.map((o, i) => { const j = (i + 1) % n, a = P(...o, RIM), b = P(...O[j], RIM), e = P(...o, -DEEP); return { i, j, a, b, d: raw((o[0] + O[j][0]) / 2, (o[1] + O[j][1]) / 2)[2], front: (b[0] - a[0]) * (e[1] - a[1]) - (b[1] - a[1]) * (e[0] - a[0]) < 0, l: 46 + 10 * Math.abs(b[0] - a[0]) / (Math.abs(b[0] - a[0]) + Math.abs(b[1] - a[1]) + .01) }; }).sort((a, b) => b.d - a.d);
    // Ziemia zakrywa ścianki, które w zatoczkach pofalowanej rabaty stoją za nią, dlatego idzie po nich.
    const outer = () => { for (const { i, j, a, b, front, l } of edges) if (front) { const d = P(...O[j], -DEEP), e = P(...O[i], -DEEP); wood([a, b, d, e], l, i + 9, [a, e], [b, d]); const m = P(...O[i], -9), k = P(...O[j], -9); c.strokeStyle = '#4a2f1a88'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(m[0], m[1]); c.lineTo(k[0], k[1]); c.stroke(); } }, free = bed.shape === 'free';
    if (free) outer(); ground3();
    for (const { i, j, front } of edges) if (!front) { const a = P(...I[i], RIM), b = P(...I[j], RIM), d = P(...I[j]), e = P(...I[i]); wood([a, b, d, e], 48, i + 1, [a, e], [b, d]); }
    if (!free) outer();
    for (const { i, j, a, b } of edges) { const d = P(...I[j], RIM), e = P(...I[i], RIM); wood([a, b, d, e], 68, i + 20, [a, e], [b, d]); if (!oval) { c.strokeStyle = '#6b452655'; c.lineWidth = .8; poly(c, [a, b, d, e]); c.stroke(); } }
    drawSizes(c); stale = false;
  }

  /* ---------- Rośliny ---------- */
  // Jedno miejsce z planu to jedna roślina albo grupa n sztuk, ułożona tak samo jak w widoku z góry.
  const born = new Map(), hash = s => { let h = 7; for (const c of s) h = h * 31 + c.charCodeAt(0) | 0; return Math.abs(h); };
  function spread(s, m0 = shown) {
    const p = who(s), gap = gapAt(s), R = sizeOf(s) / 2 - gap / 2, n = Math.min(s.n, 60), h = hash(s.id), m = R3.modelOf(p), color = p.color, [st, high] = season(p, m0);
    return Array.from({ length: n }, (_, i) => { const d = n < 2 ? 0 : n < 5 ? R : R * Math.sqrt((i + .5) / (n - .5)), a = n < 5 ? i * 2 * Math.PI / n : i * 2.39996; return { s, m, color, st, v: (h + i * 7) % 4, k: (.9 + (h * (i + 3) % 97) / 97 * .2) * growOf(s) * high, x: s.x + Math.cos(a) * d, y: s.y + Math.sin(a) * d }; });
  }
  const rebuild = () => { pieces = spots.filter(who).flatMap(s => spread(s)); fresh = dirty = true; };
  const inside = (x, y, m = 7) => bed.shape === 'free' ? near(outline(bed), x, y).d > m : bed.shape === 'oval' ? Math.hypot((x - W / 2) / (W / 2 - m), (y - H / 2) / (H / 2 - m)) < 1 : x > m && y > m && x < W - m && y < H - m;
  const free = s => spots.every(o => !who(o) || (apart ? !missing(s, o) : Math.hypot(o.x - s.x, o.y - s.y) >= 78 / Math.sqrt(dens)));
  // Drobne cebule pędzel sadzi od razu w grupach po 7, bo tak rosną i wyglądają najlepiej.
  const make = (p, x, y, one) => ({ id: uid(), plant: p.id || '', species: p.species || '', x: Math.round(x), y: Math.round(y), n: !one && gapOf(p) <= 20 ? 7 : 1, ...(grow !== 1 ? { size: grow } : {}) });
  function put(p, x, y, one) {
    if (spots.length >= LIMIT) { full = true; return 0; } if (!inside(x, y)) return 0; const s = make(p, x, y, one); if (!free(s)) return 0;
    spots.push(s); if (!still) born.set(s.id, performance.now() + Math.random() * 120); pieces.push(...spread(s)); fresh = dirty = true; return 1;
  }
  const pick3 = () => { const a = [...sel.values()]; return a[Math.floor(Math.random() * a.length)]; };
  function dab(x, y) {
    const R = brush / 2;
    if (tool === 'gumka') { const hit = new Set(pieces.filter(p => Math.hypot(p.x - x, p.y - y) < R).map(p => p.s)); if (hit.size) { spots = spots.filter(s => !hit.has(s)); rebuild(); } return; }
    for (let i = 0; i < 22; i++) { const a = Math.random() * 6.283, d = Math.sqrt(Math.random()) * R; put(pick3(), x + Math.cos(a) * d, y + Math.sin(a) * d); }
  }
  function stroke(x, y) { const st = brush * .22; if (!last) { dab(x, y); last = [x, y]; } else { const d = Math.hypot(x - last[0], y - last[1]); for (let t = st; t <= d; t += st) dab(last[0] + (x - last[0]) * t / d, last[1] + (y - last[1]) * t / d); if (d >= st) last = [x, y]; } count(); }
  const same = (a, b) => a.length === b.length && a.every((s, i) => s === b[i]);
  // Koniec ruchu: zapamiętaj poprzedni stan do cofnięcia i zapisz rabatę.
  function commit(before) {
    if (same(before, spots)) return; past.push(before); if (past.length > 40) past.shift(); store(); scaleIfTall();
  }
  function store() { const id = bed.id, now = spots.slice(); count(); saving = saving.then(() => { const b = items.get(id); if (b && !b.deleted) return setSpots(b, now); }).catch(fail); }
  const tallest = () => pieces.reduce((a, p) => Math.max(a, ART[p.m].H * growOf(p.s)), 0);
  let tall = 0; function scaleIfTall() { const t = tallest(); if (t !== tall) { tall = t; scale(); } }
  let ht; const say = t => { const h = q('.hint3'); h.textContent = t; h.classList.add('on'); clearTimeout(ht); ht = setTimeout(() => h.classList.remove('on'), 3200); };
  const spot = e => { const r = cv.getBoundingClientRect(); return ground(e.clientX - r.left, e.clientY - r.top); };
  let before = null;
  /* Zaznaczona roślina: mark to id miejsca. Zmiana wielkości tworzy nowe miejsce, więc „Cofnij” działa jak przy malowaniu. */
  const marked = () => mark && tool === 'zaznacz' ? spots.find(s => s.id === mark && who(s)) : null;
  function hit(X, Y) {
    const front = pieces.map(p => [p, P(p.x, p.y)]).sort((a, b) => b[1][2] - a[1][2]);
    for (const [p, o] of front) {
      const im = img(p); if (!im) continue; const k = o[2] * p.k / im.res, x = (X - o[0]) / k + im.ax, y = (Y - o[1]) / k / stretch(p.m) + im.ay;
      if (x >= 0 && y >= 0 && x < im.c.width && y < im.c.height && im.c.getContext('2d').getImageData(x, y, 1, 1).data[3] > 40) return p.s;
    }
    // Palec obok rośliny: bierzemy najbliższą, jeśli jest w zasięgu kciuka.
    let best = null, far = 26; for (const [p, o] of front) { const d = Math.hypot(o[0] - X, o[1] - (p.st < 0 ? 0 : ART[p.m].H * p.k * o[2] * .35) - Y); if (d < far) { far = d; best = p.s; } } return best;
  }
  function resize(to) {
    const s = marked(); if (!s) return; const v = Math.round(Math.max(.5, Math.min(2, to)) * 10) / 10; if (v === growOf(s)) return;
    if (!sizing) sizing = spots.slice(); const now = { ...s, size: v }; if (v === 1) delete now.size; spots = spots.map(o => o === s ? now : o); rebuild(); ui();
  }
  function sized() {
    if (!sizing) return; const was = sizing; sizing = null; commit(was); const s = marked(); if (!s) return;
    const near = clashes(bed, s, spots.filter(who)).sort((a, b) => b[1] - a[1])[0]; if (near) say(`Za blisko: ${who(near[0]).name}. Brakuje około ${near[1]} cm.`);
  }
  /* ---------- Obracanie ----------
     Dwa palce albo prawy przycisk myszy obracają zawsze. Jeden palec obraca, gdy rusza obok rabaty,
     a w narzędziach na dotknięcie (Zaznacz, Jedna, Wypełnij) także na niej: krótki dotyk działa, przeciągnięcie obraca. */
  const brushing = () => tool === 'maluj' || tool === 'gumka', outside = (x, y) => !inside(x, y, -brush / 2 - 12);
  function middle() { const [a, b] = [...fingers.values()]; return { x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2, a: Math.atan2(b[1] - a[1], b[0] - a[0]), d: Math.hypot(b[0] - a[0], b[1] - a[1]) || 1 }; }
  function hold(e) { try { cv.setPointerCapture(e.pointerId); } catch {} }
  function swing(dx, dy, twist = 0) { yaw = yawTo = yaw - dx * .008 + twist; aim(tilt + dy * .22); scale(); }
  function letGo(e) {
    const g = grab; grab = null; if (!g) return; if (!g.moved) { if (g.tap && e.type === 'pointerup') g.tap(); return; }
    if (!still && !g.two && performance.now() - g.t < 60) yawTo = yaw - Math.max(-.7, Math.min(.7, g.v * 1.1)); // lekki rozpęd po puszczeniu
    try { localStorage.setItem('obrot3d', '1'); } catch {} scale(); relook();
  }
  // Po pochyleniu rabaty rośliny rysują się na nowo dla najbliższego kąta, po kilka naraz, i podmieniają się wszystkie razem.
  function relook() {
    clearTimeout(relooking); const want = LOOKS.reduce((a, b) => Math.abs(b - tilt) < Math.abs(a - tilt) ? b : a); if (want === look) return;
    const todo = [...new Map(pieces.filter(p => p.st >= 0).map(p => [p.m + p.v + p.color + p.st, p])).values()];
    const step = () => { if (!bed || grab) return; const t = performance.now(); while (todo.length && performance.now() - t < 16) { const p = todo.pop(); R3.sprite(p.m, p.v, p.color, false, want, p.st); } if (todo.length) { relooking = setTimeout(step, 8); return; } const was = look; look = want; R3.forget(was); fresh = dirty = true; };
    relooking = setTimeout(step, 30);
  }
  function press(e) {
    if (sheet && phone() && e.isPrimary) { panel(false); fingers.clear(); grab = null; return; }
    if (e.isPrimary) { fingers.clear(); grab = null; } const at = [e.clientX, e.clientY]; fingers.set(e.pointerId, at); if (fingers.size > 2) return;
    if (fingers.size === 2) {
      // Drugi palec zamienia malowanie w obracanie. Świeżo zaczęty ślad znika, dłuższy zostaje.
      if (down !== false) { down = false; last = null; if (performance.now() - since < 400) { spots = before; rebuild(); count(); } else commit(before); }
      hold(e); cursor = null; grab = { two: true, moved: false, ...middle() }; grab.x0 = grab.x; grab.y0 = grab.y; grab.a0 = grab.a; grab.d0 = grab.d; dirty = true; return;
    }
    if (down !== false || grab) return; const c = spot(e), right = e.button === 2; if (e.button && !right) return; q('.hint3').classList.remove('on');
    if (right || !brushing() || outside(...c)) { hold(e); cursor = null; dirty = true; grab = { id: e.pointerId, x: at[0], y: at[1], x0: at[0], y0: at[1], t: 0, v: 0, moved: false, tap: right || brushing() ? null : () => act(e, c) }; return; }
    act(e, c);
  }
  let since = 0;
  function act(e, [x, y]) {
    full = false; if (e.pointerType === 'mouse') cursor = [x, y];
    if (tool === 'zaznacz') { sized(); const r = cv.getBoundingClientRect(), s = hit(e.clientX - r.left, e.clientY - r.top); mark = s ? s.id : ''; fresh = true; ui(); if (!s) say(spots.length ? 'Dotknij rośliny, żeby zmienić jej wielkość.' : 'Rabata jest pusta. Najpierw coś namaluj.'); return; }
    if (tool !== 'gumka' && !sel.size) return say('Najpierw wybierz roślinę z palety.'); if (shown && tool !== 'gumka' && [...sel.values()].every(p => season(p, shown)[0] < 0)) say('W tym miesiącu tej rośliny nie widać nad ziemią. Jasne kropki pokazują, gdzie rośnie.');
    before = spots.slice(); auto = false; since = performance.now();
    if (brushing()) { cursor = [x, y]; hold(e); down = e.pointerId; last = null; stroke(x, y); return; }
    if (!inside(x, y, 0)) return;
    if (tool === 'jedna') { const p = pick3(); if (!put(p, x, y, true) && !full) say(inside(x, y) ? `Za blisko. ${p.name} potrzebuje około ${Math.round(gapOf(p) * grow)} cm.` : 'Za blisko krawędzi rabaty.'); }
    else { for (let i = 0; i < 3000 && !full; i++) put(pick3(), Math.random() * W, Math.random() * H); if (same(before, spots) && !full) say('Nie ma już wolnego miejsca dla tych roślin.'); }
    if (full) tooMany(); commit(before);
  }
  const tooMany = () => say(`Na jednej rabacie zmieści się najwyżej ${LIMIT} miejsc.`);
  function move(e) {
    if (fingers.has(e.pointerId)) fingers.set(e.pointerId, [e.clientX, e.clientY]);
    if (grab?.two) {
      if (fingers.size < 2) return; const m = middle(), turn = Math.atan2(Math.sin(m.a - grab.a), Math.cos(m.a - grab.a));
      if (!grab.moved && Math.hypot(m.x - grab.x0, m.y - grab.y0) < 6 && Math.abs(m.a - grab.a0) < .06 && Math.abs(Math.log(m.d / grab.d0)) < .06) return;
      const b = cv.getBoundingClientRect(); if (!grab.pinch && Math.abs(Math.log(m.d / grab.d0)) > .1) { grab.pinch = true; grab.d = m.d; }
      if (grab.moved) { const dx = m.x - grab.x, dy = m.y - grab.y; if (zoom > 1 || grab.pinch) { px += dx; py += dy; swing(0, 0, turn); } else swing(dx, dy, turn); if (grab.pinch) zoomTo(zoom * m.d / grab.d, m.x - b.left, m.y - b.top); } grab.moved = true; Object.assign(grab, m); return;
    }
    if (grab) {
      if (e.pointerId !== grab.id) return; if (!grab.moved) { if (Math.hypot(e.clientX - grab.x0, e.clientY - grab.y0) < 8) return; grab.moved = true; grab.x = e.clientX; grab.y = e.clientY; cv.style.cursor = 'grabbing'; return; }
      const dx = e.clientX - grab.x, now = performance.now(); grab.v = grab.v * .6 + dx * .008 / Math.max(8, now - (grab.t || now - 16)) * 100 * .4; grab.t = now; swing(dx, e.clientY - grab.y); grab.x = e.clientX; grab.y = e.clientY; return;
    }
    if (down === false && fingers.size) return; const l = down === e.pointerId && e.getCoalescedEvents ? e.getCoalescedEvents() : []; for (const p of l.length ? l : [e]) { cursor = spot(p); if (down === e.pointerId) stroke(...cursor); } if (down === false) cv.style.cursor = tool === 'zaznacz' ? 'pointer' : brushing() && outside(...cursor) ? 'grab' : ''; dirty = true; }
  function lift(e) { fingers.delete(e.pointerId); if (grab && (grab.two || e.pointerId === grab.id)) { letGo(e); cv.style.cursor = tool === 'zaznacz' ? 'pointer' : ''; } if (down !== false && e.pointerId === down) { down = false; last = null; if (full) tooMany(); commit(before); } if (e.pointerType !== 'mouse') cursor = null; dirty = true; }

  /* ---------- Panel ---------- */
  function count() { const n = spots.filter(who).reduce((a, s) => a + s.n, 0); q('.num3').innerHTML = `<b>${esc(bed.name)}</b><span>${n ? `${n} ${plural(n, 'roślina', 'rośliny', 'roślin')}` : 'pusta'}, ${metres(W)} × ${metres(H)} m</span>`; q('[data-b=undo]').disabled = !past.length; q('[data-b=clear]').disabled = !spots.length;
    const m = new Map(); for (const s of spots) if (who(s)) m.set(keyOf(s), (m.get(keyOf(s)) || 0) + s.n); for (const b of el.querySelectorAll('.pal3 button')) b.querySelector('em').textContent = m.get(b.dataset.k) || '–'; }
  const thing = c => ({ name: c.name, species: c.id, group: c.group, color: c.color, planned: true }), kOf = p => p.id || 'g:' + p.species;
  const mine = () => plants().filter(p => p.group !== 'trawnik');
  function offer() {
    if (set !== 'moje') return CATALOG.filter(c => inSet(c.group, set)).sort(byName).map(thing);
    const a = mine(), have = new Set(a.map(kOf)); for (const s of spots) { const p = who(s); if (p && !have.has(kOf(p))) { have.add(kOf(p)); a.push(p); } } return a;
  }
  let icons = new Map(), queue = [], ticking = 0, auto = false; // auto: roślina wybrana za użytkownika, znika przy pierwszym własnym wyborze
  function palette() {
    const a = offer(), sets = SETS.filter(([k]) => k !== 'moje' || a.length || mine().length || spots.length);
    q('.sets3').innerHTML = sets.map(([k, n]) => `<button data-set="${k}" aria-pressed="${k === set}">${n}</button>`).join('');
    q('.pal3').innerHTML = a.map(p => `<button data-k="${esc(kOf(p))}" aria-pressed="${sel.has(kOf(p))}"><i></i><b>${esc(p.name)}</b><em></em></button>`).join(''); q('.pal3').scrollLeft = 0;
    queue = queue.filter(x => !x.btn); [...q('.pal3').children].forEach((btn, i) => { const p = a[i], key = R3.modelOf(p) + p.color; if (icons.has(key)) btn.firstChild.append(copy(icons.get(key))); else queue.push({ btn, p, key }); }); tick(); count();
  }
  const copy = c => { const d = document.createElement('canvas'); d.width = c.width; d.height = c.height; d.getContext('2d').drawImage(c, 0, 0); return d; };
  // Obrazki roślin powstają po jednym, żeby palec i pędzel reagowały bez zacięć.
  function tick() { if (!ticking) ticking = setTimeout(() => { ticking = 0; const x = queue.shift(); if (!x || !bed) return; if (x.btn) { if (x.btn.isConnected) { if (!icons.has(x.key)) icons.set(x.key, makeIcon(x.p)); x.btn.firstChild.append(copy(icons.get(x.key))); } } else if (x.st >= 0) R3.sprite(x.m, x.v, x.color, false, look, x.st); if (queue.length) tick(); }, 12); }
  function makeIcon(p) { const c = document.createElement('canvas'), m = R3.modelOf(p), s = R3.sprite(m, 0, p.color); c.width = c.height = 144; if (!s) return c; const k = Math.min(134 / s.c.width, 134 / s.c.height), x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(s.c, 72 - s.c.width * k / 2, 140 - s.c.height * k, s.c.width * k, s.c.height * k); if (look !== 40 || !sel.has(kOf(p)) && !pieces.some(y => y.m === m)) R3.release(s.key); return c; }
  const warm = p => { const m = R3.modelOf(p); for (let v = 0; v < 4; v++) queue.unshift({ m, v, color: p.color, st: season(p, shown)[0] }); tick(); };
  function ui() {
    for (const b of q('.tools3').children) b.setAttribute('aria-pressed', b.dataset.t === tool); for (const b of q('.pal3').children) b.setAttribute('aria-pressed', tool !== 'zaznacz' && sel.has(b.dataset.k));
    q('.panel3 header span').textContent = sel.size > 1 ? `Mieszasz: ${sel.size}` : sel.size ? [...sel.values()][0].name : 'Nic nie wybrano';
    grip();
    const m = marked(), size = m ? growOf(m) : grow, pill = q('.size3'); pill.hidden = !m; cv.style.cursor = tool === 'zaznacz' ? 'pointer' : '';
    if (m) { q('.panel3 header span').textContent = 'Zaznaczona: ' + who(m).name; pill.querySelector('b').textContent = who(m).name + (m.n > 1 ? ` (${m.n})` : ''); pill.querySelector('span').textContent = `${Math.round(size * 100)}%, wys. ${Math.round(tallOf(who(m)) * size)} cm`; q('[data-size="-1"]').disabled = size <= .5; q('[data-size="1"]').disabled = size >= 2; }
    const [z, a, b] = el.querySelectorAll('.range3 output'); z.textContent = Math.round(size * 100) + '%'; q('[data-i=grow]').value = size * 100; a.textContent = brush + ' cm'; b.textContent = `do ${dens} / m²`; q('[data-i=brush]').value = brush; q('[data-i=dens]').value = dens; q('[data-l=dens]').hidden = apart; q('[data-i=apart]').checked = apart; const mo = q('[data-i=month]'), mt = month ? M[month] : 'wszystko kwitnie'; mo.value = month; mo.setAttribute('aria-valuetext', mt); q('[data-l=month] output').textContent = mt; dirty = true;
  }
  // Pasek palety na telefonie: co jest wybrane.
  function grip() {
    const sg = tool === 'zaznacz', m = marked(), one = m ? who(m) : sg ? null : [...sel.values()][0], key = one && R3.modelOf(one) + one.color; if (key && !icons.has(key)) icons.set(key, makeIcon(one));
    q('.grip3 i').replaceChildren(...key ? [copy(icons.get(key))] : []); q('.grip3 strong').textContent = m || !sg && sel.size < 2 ? one?.name || 'Wybierz roślinę' : sg ? 'Zaznacz roślinę' : `Wybrane: ${sel.size}`;
    q('.grip3 small').textContent = m ? 'Zmień jej wielkość' : sg ? 'Dotknij jej na rabacie' : { maluj: `Pędzel ${brush} cm`, gumka: `Gumka ${brush} cm`, jedna: 'Dotknij miejsca na rabacie', wypelnij: 'Dotknij rabaty' }[tool];
  }
  function panel(on) { sheet = on; q('.panel3').classList.toggle('open', on); q('.grip3').setAttribute('aria-expanded', on); q('.grip3 b').textContent = on ? 'Gotowe' : 'Rośliny'; scale(); }
  function click(e) {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
    if (d.size) { const s = marked(); if (s) { resize(growOf(s) + d.size * .1); sized(); } }
    else if (d.t) { sized(); tool = d.t; if (tool !== 'zaznacz') mark = ''; ui(); scale(); if (tool === 'zaznacz') say(spots.length ? 'Dotknij rośliny, żeby zmienić jej wielkość.' : 'Rabata jest pusta. Najpierw coś namaluj.'); if (tool === 'wypelnij') say('Dotknij rabaty, żeby ją wypełnić.'); }
    else if (d.zoom) zoomTo(d.zoom > 0 ? zoom * 1.5 : zoom / 1.5);
    else if (d.b === 'panel') panel(!sheet);
    else if (d.turn) { yawTo += d.turn * Math.PI / 6; if (still) yaw = yawTo; scale(); }
    else if (d.set) { set = d.set; palette(); ui(); q(`[data-set="${set}"]`).focus(); }
    else if (d.k) { if (auto && !sel.has(d.k)) sel.clear(); auto = false; if (!sel.delete(d.k)) { const p = offer().find(p => kOf(p) === d.k); sel.set(d.k, p); warm(p); } if (tool === 'gumka' || tool === 'zaznacz') { tool = 'maluj'; mark = ''; scale(); } ui(); }
    else if (d.b === 'close') leave3d(bed.id);
    else if (d.b === 'undo' && past.length) { spots = past.pop(); rebuild(); scaleIfTall(); store(); ui(); }
    else if (d.b === 'clear' && spots.length) { const was = spots; spots = []; rebuild(); commit(was); ui(); say('Rabata wyczyszczona. Możesz to cofnąć.'); }
  }
  function slide(e) { const i = e.target.dataset.i; if (i === 'month') { month = +e.target.value; reseason(); } else if (i === 'apart') apart = e.target.checked; else if (i === 'grow') { if (marked()) return resize(e.target.value / 100); grow = e.target.value / 100; } else if (i === 'brush') brush = +e.target.value; else if (i === 'dens') dens = +e.target.value; ui(); }

  /* ---------- Klatka ---------- */
  const circle = (c, s) => { const r = Math.max(sizeOf(s) / 2, 9); poly(c, Array.from({ length: 48 }, (_, i) => P(s.x + Math.cos(i / 48 * 6.283) * r, s.y + Math.sin(i / 48 * 6.283) * r))); };
  /* Wiatr: rośliny przechylają się od ziemi. Ustaje w czasie malowania i obracania, po 40 s bez dotyku oraz gdy urządzenie nie nadąża. */
  const breeze = now => !still && slow < 12 && now < breezeTo && !grab && down === false && !sizing && yaw === yawTo && !born.size && !rise && list.length < 1500;
  const wake = () => { breezeTo = performance.now() + 40000; };
  const paint = (im, o, z, up) => { const k = z / im.res; sg.drawImage(im.c, o[0] - im.ax * k, o[1] - im.ay * k * up, im.c.width * k, im.c.height * k * up); };
  function plantsOn(now) {
    const t = now / 1000; for (const [im, o, z, up, p] of list) {
      if (gust > .01) { const a = p.x * .011 + p.y * .007, w = gust * .075 / (1 + ART[p.m].H / 150) * (Math.sin(t * 1.5 - a) * .7 + Math.sin(t * 3.1 - a * 2 + p.v) * .3 + .25); sg.setTransform(dpr, 0, -w * dpr, dpr, w * o[1] * dpr, 0); }
      paint(im, o, z, up);
    } sg.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  function sway(now) { sg.setTransform(1, 0, 0, 1, 0, 0); sg.clearRect(0, 0, scene.width, scene.height); sg.drawImage(under, 0, 0); sg.setTransform(dpr, 0, 0, dpr, 0, 0); plantsOn(now); }
  function drawScene(now) {
    if (rise) { rise = false; pieces.forEach(img); const t = performance.now() + 60; for (const s of spots) born.set(s.id, t + Math.hypot(s.x - W / 2, s.y - H / 2) / Math.hypot(W, H) * 1300 + Math.random() * 120); }
    let busy = false; const asleep = []; sg.setTransform(1, 0, 0, 1, 0, 0); sg.clearRect(0, 0, scene.width, scene.height); sg.drawImage(base, 0, 0); sg.setTransform(dpr, 0, 0, dpr, 0, 0); sg.imageSmoothingQuality = 'high';
    const l = []; for (const p of pieces) { const t = born.get(p.s.id); let s = 1; if (t !== undefined) { const a = Math.min(1, Math.max(0, (now - t) / 480)); if (a < 1) busy = true; s = a <= 0 ? 0 : 1 + 2.2 * (a - 1) ** 3 + 1.2 * (a - 1) ** 2; } if (s > 0 && p.st < 0) asleep.push(P(p.x, p.y)); else if (s > 0) { const im = img(p); if (im) { const o = P(p.x, p.y); l.push([im, o, o[2] * p.k * s, stretch(p.m), p]); } } }
    if (!busy) born.clear(); l.sort((a, b) => a[1][2] - b[1][2]);
    const flat = SE / Math.sin(look * RAD);
    for (const o of asleep) { sg.fillStyle = '#e6d3b8b0'; sg.beginPath(); sg.ellipse(o[0], o[1], 2.6 * o[2], 2.6 * o[2] * SE, 0, 0, 7); sg.fill(); } // śpiące pod ziemią
    sg.save(); poly(sg, ring(0).map(p => P(...p))); sg.clip(); sg.globalAlpha = .42; for (const [im, o, z] of l) paint(im.sh, o, z, flat); sg.restore(); const m = marked(); if (m) { circle(sg, m); sg.fillStyle = '#ffffff38'; sg.fill(); sg.lineWidth = 3; sg.strokeStyle = '#fff'; sg.stroke(); } list = l; if (!still && !busy) { ug.setTransform(1, 0, 0, 1, 0, 0); ug.clearRect(0, 0, under.width, under.height); ug.drawImage(scene, 0, 0); } plantsOn(now); return busy;
  }
  function frame(now) {
    if (!bed) return; loop = requestAnimationFrame(frame);
    if (Math.abs(yawTo - yaw) > .002) { yaw += (yawTo - yaw) * .16; if (Math.abs(yawTo - yaw) <= .002) yaw = yawTo; scale(); }
    // Wiatr rysuje najwyżej 30 klatek na sekundę i tylko rośliny; ziemia z cieniami jest zapamiętana.
    const blow = breeze(now); let puff = false; if ((blow || gust) && now - windAt > 30) { const gap = now - windAt; if (blow && gust > .2 && gap < 400) slow = gap > 60 ? slow + 1 : Math.max(0, slow - .2); windAt = now; gust = blow ? Math.min(1, gust + .03) : Math.max(0, gust - .08); puff = vw > 0; }
    if (puff && !fresh && !stale) { sway(now); dirty = true; }
    if (!dirty || !vw) return; dirty = false; if (stale) { drawBase(); fresh = true; } if (fresh) { fresh = drawScene(now); if (fresh) dirty = true; }
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height); g.drawImage(scene, 0, 0);
    const m = marked(); if (m) { g.setTransform(dpr, 0, 0, dpr, 0, 0); circle(g, m); g.setLineDash([5, 5]); g.lineWidth = 1.6; g.strokeStyle = '#ffffffb0'; g.stroke(); g.setLineDash([]); } // przerywana linia także tam, gdzie okrąg zasłaniają liście
    if (cursor && (tool === 'maluj' || tool === 'gumka') && inside(...cursor, -40)) { g.setTransform(dpr, 0, 0, dpr, 0, 0); poly(g, Array.from({ length: 48 }, (_, i) => P(cursor[0] + Math.cos(i / 48 * 6.283) * brush / 2, cursor[1] + Math.sin(i / 48 * 6.283) * brush / 2))); g.fillStyle = tool === 'gumka' ? '#ffffff30' : '#8be07a30'; g.fill(); g.lineWidth = 2.5; g.strokeStyle = tool === 'gumka' ? '#fff' : '#9cf08a'; g.stroke(); }
  }

  function build() {
    el = document.createElement('div'); el.id = 'b3'; el.hidden = true; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', 'Rabata w 3D'); el.innerHTML = HTML; document.body.append(el);
    cv = q('canvas'); g = cv.getContext('2d'); base = document.createElement('canvas'); bg = base.getContext('2d'); scene = document.createElement('canvas'); sg = scene.getContext('2d'); under = document.createElement('canvas'); ug = under.getContext('2d'); el.addEventListener('pointerdown', wake); el.addEventListener('keydown', wake);
    cv.addEventListener('pointerdown', press); cv.addEventListener('pointermove', move); cv.addEventListener('pointerup', lift); cv.addEventListener('pointercancel', lift); cv.addEventListener('contextmenu', e => e.preventDefault()); cv.addEventListener('wheel', e => { e.preventDefault(); const b = cv.getBoundingClientRect(); zoomTo(zoom * Math.exp(-e.deltaY * (e.deltaMode ? .05 : .0015)), e.clientX - b.left, e.clientY - b.top); }, { passive: false }); cv.addEventListener('pointerleave', () => { if (down === false) { cursor = null; dirty = true; } });
    el.addEventListener('click', click); el.addEventListener('input', slide); el.addEventListener('change', e => { if (e.target.dataset.i === 'grow') sized(); }); el.addEventListener('keydown', e => { if (e.key === 'Escape' && bed) leave3d(bed.id); }); new ResizeObserver(fit).observe(q('.stage3'));
  }
  let tilted = true;
  // Na wysokim ekranie długa rabata ustawia się tak, żeby była jak największa.
  function upright() { tilted = vw < vh; let best = [0, yaw]; for (const y of [yaw, 0, -.2, .2, -.45, .45, -.8, .8, -1.12, 1.12, -1.4, 1.4]) { yaw = y; scale(); if (F > best[0] * 1.04) best = [F, y]; } yaw = yawTo = best[1]; scale(); }
  function open(id) {
    const b = items.get(id); if (!b || b.deleted || b.type !== 'bed') return false; if (!R3.ready()) return false; if (!el) build();
    bed = b; still = !moving(); rise = !still; gust = slow = 0; list = []; wake(); rings.clear(); W = b.w; H = b.h; CAM = Math.max(620, 2.2 * Math.max(W, H)); spots = (b.spots || []).slice(); past = []; sel = new Map(); born.clear(); down = false; cursor = null; tool = 'maluj'; mark = ''; sizing = null; tall = 0; queue = []; fingers.clear(); grab = null; clearTimeout(relooking); clearTimeout(seasoning); month = shown = 0; zoom = 1; px = py = 0; if (phone() && spots.length) tool = 'zaznacz'; aim(40); if (look !== 40) { R3.forget(look); look = 40; }
    yaw = yawTo = innerWidth < 700 && W > H ? -1.12 : -.45; const r = R3.rnd(7), n = Math.min(9000, Math.round(W * H * .093)), big = Math.max(1, Math.sqrt(W * H * .093 / n)); clods = Array.from({ length: n }, () => [r() * W, r() * H, (.5 + r() * r() * 2.6) * big, r(), r() * 3]);
    el.hidden = false; document.body.classList.add('b3-on'); for (const x of document.body.children) if (x !== el && x.id !== 'toast' && x.id !== 'dlg') x.inert = true;
    rebuild(); tall = tallest(); grow = 1; set = mine().length || spots.length ? 'moje' : 'bylina'; cv.setAttribute('aria-label', `Rabata ${b.name}. Maluj po niej palcem albo myszą.`);
    const first = offer()[0]; auto = !!first; if (first) sel.set(kOf(first), first); palette(); panel(false); ui(); if (first) warm(first); fit(); if (phone()) upright(); zoomed(); cancelAnimationFrame(loop); loop = requestAnimationFrame(frame); q('[data-b=close]').focus({ preventScroll: true }); if (!spots.length) say('Wybierz rośliny z palety i maluj po ziemi.'); else if (!localStorage.getItem('obrot3d')) say(phone() ? 'Przeciągnij palcem, żeby obrócić. Dwoma palcami przybliżysz.' : 'Przeciągnij obok rabaty, żeby ją obrócić. Kółkiem myszy przybliżysz.'); return true;
  }
  function close() { if (!bed) return; sized(); if (down !== false) { down = false; commit(before); } grab = null; fingers.clear(); clearTimeout(relooking); clearTimeout(seasoning); bed = null; el.hidden = true; cancelAnimationFrame(loop); document.body.classList.remove('b3-on'); for (const x of document.body.children) x.inert = false; return saving; }
  return { open, close };
})();
