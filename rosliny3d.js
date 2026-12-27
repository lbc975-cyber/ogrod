'use strict';
const ROSLINY3D = (() => {
// Modele roślin do widoku 3D rabaty. Jednostka: cm. Osie: x w prawo, y w głąb, z w górę.
// Każda roślina to siatka liści, łodyg i płatków, oświetlona raz i zapisana jako obrazek.
const rnd = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const TAU = Math.PI * 2, GOLD = 2.39996, { sin, cos, sqrt, abs, min, max, PI } = Math;
const norm = v => { const l = Math.hypot(...v) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const times = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
// Kolor HSL zapisany liniowo, żeby światło liczyło się poprawnie.
// Pora roku: FL to kwiaty, LV liście, AUT zmienia zieleń w kolory jesieni.
let FL = true, LV = true, AUT = null; const fl = n => FL ? n : 0;
const C = (h, s, l) => { if (AUT && h > 55 && h < 140) [h, s, l] = AUT(h, s, l); s /= 100; l /= 100; const f = n => { const k = (n + h / 30) % 12; return (l - s * min(l, 1 - l) * max(-1, min(k - 3, 9 - k, 1))) ** 2.2; }; return [f(0), f(8), f(4)]; };

// Kwiaty z ręcznie dobranym kolorem: gdy roślina ma inny kolor niż w katalogu, przesuwamy barwę.
let TINT = null; const F = (h, s, l) => TINT ? C(h + TINT[0], max(0, min(100, s * TINT[1])), max(4, min(97, l + TINT[2]))) : C(h, s, l);
let buf = [], T = null;
const ID = { o: [0, 0, 0], x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1] };
function vert(p, n, c) {
  const a = T.x, b = T.y, d = T.z, o = T.o;
  buf.push(o[0] + a[0] * p[0] + b[0] * p[1] + d[0] * p[2], o[1] + a[1] * p[0] + b[1] * p[1] + d[1] * p[2], o[2] + a[2] * p[0] + b[2] * p[1] + d[2] * p[2],
    a[0] * n[0] + b[0] * n[1] + d[0] * n[2], a[1] * n[0] + b[1] * n[1] + d[1] * n[2], a[2] * n[0] + b[2] * n[1] + d[2] * n[2], c[0], c[1], c[2]);
}
// Rysuje fn w układzie, którego oś z patrzy wzdłuż axis (np. główka kwiatu na łodydze).
function at(o, axis, fn) { const z = norm(axis), x = norm(cross(abs(z[1]) > .9 ? [1, 0, 0] : [0, 1, 0], z)), y = cross(z, x), old = T, dir = v => [0, 1, 2].map(k => old.x[k] * v[0] + old.y[k] * v[1] + old.z[k] * v[2]); T = { o: dir(o).map((q, k) => q + old.o[k]), x: dir(x), y: dir(y), z: dir(z) }; fn(); T = old; }

const SHAPE = {
  flat: t => .42 + t * .5,
  lance: t => sin(PI * min(1, .06 + t * .94) ** .8) ** .9, ovate: t => sin(PI * min(1, .05 + t * .95) ** .62), heart: t => sin(PI * min(1, .1 + t * .9) ** .5) ** .8,
  strap: t => min(1, .55 + t * 2) * (1 - t ** 3), grass: t => (1 - t) ** .7 * .8 + .2 * (1 - t), petal: t => min(1, .3 + t * 1.5) * sqrt(max(0, 1 - t ** 5)), tip: t => min(1, .35 + t * 1.4) * sqrt(max(0, 1 - t ** 2.6)),
};
const MID = [-1, 0, 1];
// Liść albo płatek: el to kąt startu nad ziemią, bend to ugięcie na całej długości.
function leaf(o, az, el, len, wid, { bend = 0, cup = .25, roll = 0, c0, c1 = c0, rib = 1.1, seg = 4, shape = 'lance', cols = MID, edge = null, wave = 0 }) {
  const rows = [], w = SHAPE[shape]; let c = o; const ca = cos(az), sa = sin(az);
  for (let i = 0; i <= seg; i++) {
    const t = i / seg, e = el + bend * t, d = [cos(e) * ca, cos(e) * sa, sin(e)], s0 = [-sa, ca, 0], n0 = cross(d, s0), s = [0, 1, 2].map(k => s0[k] * cos(roll) + n0[k] * sin(roll)), n = cross(d, s), hw = w(t) * wid / 2, base = mix(c0, c1, t);
    rows.push(cols.map((q, j) => { const lift = cup * q * q * hw + (wave ? sin(t * 9 + j * 2) * wave * abs(q) : 0); return { p: [0, 1, 2].map(k => c[k] + s[k] * q * hw + n[k] * lift), n: norm([0, 1, 2].map(k => n[k] - s[k] * q * cup * 1.6)), c: edge && abs(q) > .74 ? edge : q === 0 ? times(base, rib) : cols.length > 5 && j % 2 ? times(base, .84) : base }; }));
    c = [0, 1, 2].map(k => c[k] + d[k] * len / seg);
  }
  for (let i = 0; i < seg; i++) for (let j = 0; j < cols.length - 1; j++) { const a = rows[i][j], b = rows[i][j + 1], d = rows[i + 1][j], e = rows[i + 1][j + 1]; for (const q of [a, b, e, a, e, d]) vert(q.p, q.n, q.c); }
}
// Łodyga wygięta na zewnątrz. Zwraca koniec i kierunek, w którym rośnie.
function stem(o, az, lean, h, w, c, pow = 1.7, seg = 5) {
  const f = t => [o[0] + cos(az) * lean * t ** pow, o[1] + sin(az) * lean * t ** pow, o[2] + h * t], ring = t => { const p = f(t), d = norm(f(min(1, t + .05)).map((q, k) => q - f(max(0, t - .05))[k])), x = norm(cross([0, 1, 0], d)), y = cross(d, x); return [0, 1, 2, 3].map(i => { const a = i / 3 * TAU, n = [0, 1, 2].map(k => x[k] * cos(a) + y[k] * sin(a)); return { p: n.map((q, k) => p[k] + q * w / 2 * (1 - t * .35)), n }; }); };
  let a = ring(0); for (let i = 1; i <= seg; i++) { const b = ring(i / seg); for (let j = 0; j < 3; j++) for (const q of [a[j], a[j + 1], b[j + 1], a[j], b[j + 1], b[j]]) vert(q.p, q.n, c); a = b; }
  const e = f(1), p = f(.9); return { p: e, d: norm(e.map((q, k) => q - p[k])), f };
}
// Elipsoida: mała (8 ścian) lub gładka.
function blob(o, rx, rz, c, c2 = c, smooth = 0) {
  const U = smooth ? 10 : 4, V = smooth ? 6 : 2, q = (i, j) => { const a = i / U * TAU, b = j / V * PI - PI / 2, n = [cos(b) * cos(a), cos(b) * sin(a), sin(b)]; return { p: [o[0] + n[0] * rx, o[1] + n[1] * rx, o[2] + n[2] * rz], n, c: mix(c, c2, j / V) }; };
  for (let i = 0; i < U; i++) for (let j = 0; j < V; j++) { const a = q(i, j), b = q(i + 1, j), d = q(i, j + 1), e = q(i + 1, j + 1); if (j) for (const x of [a, b, e]) vert(x.p, x.n, x.c); if (j < V - 1) for (const x of [a, e, d]) vert(x.p, x.n, x.c); }
}
// Kępa liści na kopule: gęsta z wierzchu, ciemna w środku.
function mound(r, n, R, H, len, wid, h, s, l, opt = {}) {
  if (!LV) return;
  blob([0, 0, H * .4], R * .66, H * .4, C(h + 6, s, l * .42), C(h + 4, s, l * .7), 1); // ciemny środek, żeby krzew nie prześwitywał
  for (let i = 0; i < n; i++) {
    const up = i % 3 === 1 ? r() * .3 : r(), az = i * GOLD + r() * .5, deep = i % 4 === 0 ? .62 : 1, q = sqrt(1 - up * up) * (.66 + r() * .28) * deep, z = H * up * (.74 + r() * .2) * deep, k = .75 + r() * .5, L = l * (.82 + r() * .36);
    leaf([cos(az) * R * q, sin(az) * R * q, z + 1], az + (r() - .5) * 1.5, up * 1.1 - .4 + (r() - .5) * .6, len * k, wid * k, { bend: -.7 - r() * .5, cup: .3, roll: (r() - .5) * .7, c0: C(h + 4, s, L * .82), c1: C(h - 8 + r() * 10, s, L * 1.12), shape: 'ovate', ...opt });
  }
}
const up = (d, k = .7) => norm([d[0] * .8, d[1] * .6 - .42, d[2] + k]); // kwiaty lekko zwrócone do patrzącego

const ART = {
  lawenda: { R: 26, H: 46, draw(r) {
    for (let i = 0; i < 330; i++) { const az = i * GOLD, e = .25 + r() * 1.2, q = r() * 8; leaf([cos(az) * q, sin(az) * q, r() * 9], az + (r() - .5), e, 9 + r() * 8, 1, { bend: -.2 - r() * .5, c0: C(100, 13, 27), c1: C(92, 16, 47 + r() * 12), seg: 3 }); }
    for (let i = 0; i < fl(84); i++) { const az = i * GOLD, q = sqrt(i / 84), h = 34 + r() * 10 - q * 9, e = stem([cos(az) * 5 * q, sin(az) * 5 * q, 5], az + (r() - .5) * .5, 2 + q * 17 + r() * 3, h, .42, C(88, 20, 42), 1.5), hue = 254 + r() * 12;
      at(e.p, e.d, () => { for (let k = 0; k < 9; k++) { const z = -2 + k * 1.1, w = (k < 1 ? .7 : 1.2 - k * .08); for (let j = 0; j < 6; j++) { const a = j / 6 * TAU + k * .5 + r() * .3; blob([cos(a) * w, sin(a) * w, z + r() * .5], .5, .85, F(hue, 28, 30 + r() * 8), F(hue + 4 + r() * 12, 42, 58 + r() * 15)); } } }); }
  } },
  szalwia: { R: 24, H: 58, draw(r) {
    mound(r, 260, 19, 24, 9, 4.2, 94, 25, 36, { wave: .25 });
    for (let i = 0; i < fl(27); i++) { const az = i * GOLD, q = sqrt(i / 27), e = stem([cos(az) * 7 * q, sin(az) * 7 * q, 6], az, 2 + q * 12 + r() * 2, 47 + r() * 8 - q * 9, .6, C(285, 22, 24), 1.5), hue = 252 + r() * 10;
      at(e.p, e.d, () => { for (let k = 0; k < 17; k++) { const z = -15 + k * 1.1, w = 1.35 - k * .062; for (let j = 0; j < 6; j++) { const a = j / 6 * TAU + k * .55, b = r(); blob([cos(a) * w, sin(a) * w, z + b * .5], .6, .8, C(280, 36, 24 + b * 8), F(hue + 8 + b * 12, 50, 47 + b * 18)); } } }); }
  } },
  jezowka: { R: 26, H: 86, draw(r) {
    for (let i = 0; i < 46; i++) { const az = i * GOLD, k = .7 + r() * .6; leaf([cos(az) * 4, sin(az) * 4, r() * 10], az, .6 + r() * .7, 20 * k, 5.4 * k, { bend: -1.1, cup: .35, c0: C(104, 32, 20), c1: C(98, 32, 30 + r() * 7), seg: 5 }); }
    for (let i = 0; i < fl(10); i++) { const az = i * GOLD, q = sqrt((i + .4) / 10), e = stem([cos(az) * 4 * q, sin(az) * 4 * q, 0], az, 4 + q * 17, 80 - q * 22 + r() * 8, 1, C(92, 26, 30), 1.6, 7), hue = 322 + r() * 9, rad = 5.600 + r() * .9;
      for (let k = 1; k < 5; k++) leaf(e.f(k * .17), az + k * 2.4, .6, 13 - k * 1.5, 3.8, { bend: -1, c0: C(102, 31, 22), c1: C(96, 31, 34) });
      at(e.p, up(e.d, .9), () => { for (let j = 0; j < 17; j++) { const a = j / 17 * TAU + (r() - .5) * .15, b = r(); leaf([cos(a) * 1.7, sin(a) * 1.7, .2], a, -.05 - b * .2, rad, 2, { bend: -.65 - r() * .3, cup: -.3, c0: F(hue - 6, 42, 43 + b * 6), c1: F(hue - 2, 43, 59 + b * 9), shape: 'petal', rib: .9 }); }
        blob([0, 0, .6], 2.2, 1.7, C(20, 60, 20), C(22, 62, 22), 1); for (let j = 0; j < 95; j++) { const z = 1 - j / 95, q = sqrt(1 - z * z), a = j * GOLD, n = [cos(a) * q, sin(a) * q, z]; leaf([n[0] * 2.1, n[1] * 2.1, .6 + n[2] * 1.6], a, Math.asin(z), 1.05, .34, { c0: C(14, 66, 26), c1: C(30 + z * 8, 88, 46 + z * 10), seg: 1, shape: 'grass', cup: 0 }); } }); }
  } },
  rudbekia: { R: 26, H: 60, draw(r) {
    mound(r, 330, 21, 33, 9, 4, 97, 33, 30);
    for (let i = 0; i < fl(24); i++) { const az = i * GOLD, q = sqrt((i + .3) / 24), e = stem([cos(az) * 8 * q, sin(az) * 8 * q, 8], az, 3 + q * 16, 44 - q * 15 + r() * 9, .7, C(88, 28, 28), 1.5), rad = 3.700 + r() * .7;
      at(e.p, up(e.d, .8), () => { for (let j = 0; j < 13; j++) { const a = j / 13 * TAU + (r() - .5) * .12, b = r(); leaf([cos(a) * 1, sin(a) * 1, 0], a, .14 + b * .12, rad, 1.75, { bend: -.35 - r() * .25, cup: -.2, c0: F(36, 95, 44), c1: F(44 + b * 4, 96, 51 + b * 6), shape: 'tip', rib: .88, seg: 3 }); }
        blob([0, 0, .35], 1.3, 1.15, C(18, 45, 8), C(20, 42, 13), 1); for (let j = 0; j < 46; j++) { const z = 1 - j / 50, q = sqrt(1 - z * z), a = j * GOLD; blob([cos(a) * q * 1.3, sin(a) * q * 1.3, .35 + z * 1.15], .16, .2, C(20, 40, 10), C(28, 45, 24)); } }); }
  } },
  rozplenica: { R: 44, H: 70, draw(r) {
    for (let i = 0; i < 520; i++) { const az = i * GOLD + r(), q = sqrt(r()) * 6, e = .75 + r() * .75; leaf([cos(az) * q, sin(az) * q, 0], az, e, 42 + r() * 26, .95, { bend: -1.1 - r() * .9, cup: .5, c0: C(84, 28, 20), c1: C(70 + r() * 14, 36, 42 + r() * 16), seg: 7, shape: 'grass', rib: 1.25 }); }
    for (let i = 0; i < fl(30); i++) { const az = i * GOLD, q = sqrt(i / 30), e = stem([cos(az) * 4 * q, sin(az) * 4 * q, 10], az, 5 + q * 30, 58 - q * 17 + r() * 6, .4, C(66, 26, 42), 2), h = 22 + r() * 12;
      at(e.p, norm([e.d[0], e.d[1], e.d[2] * .8]), () => { for (let k = 0; k < 170; k++) { const t = r(), a = r() * TAU, w = sin(PI * min(1, .12 + t * .86)); leaf([cos(a) * .4, sin(a) * .4, t * 10 - 1.5], a, .55 + r() * .5, 1.2 + w * 1.5, .2, { c0: C(h, 34, 44), c1: C(h + 8, 36, 72 + r() * 16), seg: 1, shape: 'grass', cup: 0 }); } for (let k = 0; k < 26; k++) blob([(r() - .5) * .7, (r() - .5) * .7, k * .36 - 1], .42, .6, C(h, 32, 44), C(h, 32, 60)); }); }
  } },
  czosnek: { R: 12, H: 88, draw(r) {
    for (let i = 0; i < 6; i++) leaf([0, 0, 0], i * 1.05 + r() * .4, 1.05, 21 + r() * 6, 3, { bend: -1.5 - r() * .5, cup: .5, c0: C(92, 30, 27), c1: C(78, 34, 42), seg: 7, shape: 'strap' });
    if (!FL) return; const e = stem([0, 0, 0], r() * TAU, 3, 78 + r() * 8, 1.1, C(88, 27, 36), 1.4, 8), hue = 280 + r() * 10;
    at(e.p, [0, 0, 1], () => { blob([0, 0, 2], 3.8, 3.8, C(280, 34, 26), C(280, 34, 34), 1); for (let i = 0; i < 260; i++) { const z = 1 - 2 * (i + .5) / 260, q = sqrt(1 - z * z), a = i * GOLD, n = [cos(a) * q, sin(a) * q, z], R = 5.700 + r() * .7, p = [n[0] * R, n[1] * R, 2 + n[2] * R], b = r(); leaf([n[0], n[1], 2 + n[2]], a, Math.asin(z), R - 1, .16, { c0: C(285, 20, 34), c1: C(285, 30, 45), seg: 1, cup: 0 });
      at(p, n, () => { for (let j = 0; j < 6; j++) leaf([0, 0, 0], j / 6 * TAU + b, .2, 1.35, .68, { c0: F(hue, 44, 40 + b * 8), c1: F(hue + 6, 50, 58 + b * 12), seg: 1, shape: 'tip', cup: 0 }); blob([0, 0, .25], .2, .25, C(110, 25, 40)); }); } });
  } },
  tulipan: { R: 9, H: 40, draw(r, v) {
    const [h, s, l] = [[353, 72, 38], [336, 58, 58], [45, 90, 52], [16, 82, 50]][TINT ? 0 : v % 4];
    for (let i = 0; i < 4; i++) leaf([0, 0, 0], i * 2.2 + r(), 1.25 - i * .06, 23 - i * 3, 5.200 - i * .6, { bend: -.75 - r() * .4, cup: .75, c0: C(122, 17, 29), c1: C(112, 20, 43), seg: 7, wave: .35 });
    if (!FL) return; const e = stem([0, 0, 0], r() * TAU, 2, 33 + r() * 5, .95, C(96, 27, 41), 1.4);
    at(e.p, up(e.d, 2), () => { for (let j = 0; j < 6; j++) { const a = j / 6 * TAU, inn = j % 2; leaf([cos(a) * .35, sin(a) * .35, 0], a, inn ? .62 : .5, 8.6, 5.4, { bend: inn ? 1.45 : 1.5, cup: .55, c0: F(h + 8, s, l * .98), c1: F(h, s, l * 1.22), seg: 7, shape: 'tip', rib: .9 }); } for (let j = 0; j < 6; j++) { const a = j * 1.05; blob([cos(a) * .8, sin(a) * .8, 3.2], .22, .9, C(300, 20, 12)); } });
  } },
  piwonia: { R: 42, H: 64, draw(r) {
    for (let i = 0; i < 12; i++) stem([(r() - .5) * 9, (r() - .5) * 9, 0], i * GOLD, 22, 42, 1, C(60, 25, 26));
    mound(r, 900, 37, 56, 11, 3.700, 102, 31, 28, { shape: 'lance' });
    for (let i = 0; i < fl(12); i++) { const az = i * GOLD + .4, q = sqrt((i + .2) / 12), e = stem([cos(az) * 10 * q, sin(az) * 10 * q, 22], az, 6 + q * 20, 37 - q * 15 + r() * 4, 1, C(90, 28, 28)), hue = 336 + r() * 8;
      if (i % 5 === 4) { at(e.p, up(e.d), () => { blob([0, 0, 1.2], 1.9, 1.9, C(100, 30, 34), F(hue, 55, 62), 1); }); continue; }
      at(e.p, up(e.d, .9), () => { const N = 74; for (let j = 0; j < N; j++) { const t = j / N, a = j * GOLD, b = r(), el = .02 + t * 1.4 + (r() - .5) * .2, q0 = .5 + (1 - t) * .7; leaf([cos(a) * q0, sin(a) * q0, t * 1.6], a, el, 7.3 - t * 3 + r(), 5 - t * 2.4, { bend: .35 + t * .5, cup: .5, c0: F(hue - 4, 72, 56 + b * 7), c1: F(hue, 78, 79 - t * 5 + b * 7), seg: 4, shape: 'petal', rib: .97, wave: .3, roll: (r() - .5) * .4 }); } for (let j = 0; j < 5; j++) leaf([0, 0, -.6], j * 1.26, -.1, 4, 2, { c0: C(100, 30, 26), c1: C(98, 30, 32) }); }); }
  } },
  funkia: { R: 32, H: 34, draw(r) {
    const cols = [-1, -.76, -.5, -.25, 0, .25, .5, .76, 1];
    for (let i = 0; i < 40; i++) { const t = i / 40, az = i * GOLD + r() * .2, lean = 21 * (1 - t) + 2, h = 9 + t * 19 + r() * 3, e = stem([cos(az) * 2, sin(az) * 2, 0], az, lean, h, .9, C(92, 28, 42), 1.5), k = 1.1 - t * .42 + r() * .1, L = 30 + r() * 6; leaf(e.p, az + (r() - .5) * .35, .35 + t * .75, 17 * k, 12.5 * k, { bend: -1.05 - r() * .25, cup: .22, roll: (r() - .5) * .3, c0: C(126, 24, L * .88), c1: C(118, 25, L * 1.05), edge: C(66, 44, 74), seg: 7, shape: 'heart', cols, rib: .85 }); }
    for (let i = 0; i < fl(3); i++) { const az = i * 2.1 + r(), e = stem([0, 0, 6], az, 8, 44 + r() * 6, .7, C(96, 22, 42), 1.4); for (let j = 0; j < 12; j++) { const p = e.f(.68 + j * .028); leaf(p, j * GOLD, .35, 3.3, 1.5, { bend: -1.1, cup: .9, c0: C(268, 26, 60), c1: C(268, 34, 80), shape: 'tip', seg: 4 }); } }
  } },
  'hortensja-ogrodowa': { R: 54, H: 92, draw(r, v) {
    const hue = [214, 226, 322, 206][TINT ? 0 : v % 4], sat = [50, 42, 48, 46][TINT ? 0 : v % 4];
    for (let i = 0; i < (LV ? 10 : 26); i++) stem([(r() - .5) * 12, (r() - .5) * 12, 0], i * GOLD, 26, 55, 1.4, C(28, 26, 27), 1.5);
    mound(r, 760, 45, 80, 13, 8.500, 98, 31, 31, { wave: .3, rib: 1.2, seg: 5 });
    for (let i = 0; i < fl(17); i++) { const t = (i + .6) / 18, az = i * GOLD, z = 1 - t * .86, q = sqrt(1 - z * z), n = [cos(az) * q, sin(az) * q, z], R = 9.500 + r() * 2, o = [n[0] * 50, n[1] * 50, n[2] * 82 + 5], dh = (r() - .5) * 12;
      at(o, norm([n[0], n[1], n[2] + .6]), () => { blob([0, 0, 0], R * .8, R * .62, F(hue, 26, 34), F(hue, 30, 44), 1); for (let j = 0; j < 125; j++) { const c = 1 - j / 125 * 1.35, s = sqrt(max(0, 1 - c * c)), a = j * GOLD, m = [cos(a) * s, sin(a) * s, c], b = r(), k = .93 + r() * .12;
        at([m[0] * R * k, m[1] * R * k, m[2] * R * .8 * k], norm([m[0] + (r() - .5) * .5, m[1] + (r() - .5) * .5, m[2]]), () => { const c0 = F(hue + dh + b * 10, sat, 58 + b * 10), c1 = F(hue + dh + b * 14 - 4, sat + 4, 70 + b * 11), ro = r() * 2; for (let p = 0; p < 4; p++) leaf([0, 0, 0], p * PI / 2 + ro, .12, 1.9, 2, { c0, c1, seg: 2, shape: 'petal', cup: .12, rib: .96 }); blob([0, 0, .12], .24, .24, C(200, 30, 78)); }); } }); }
  } },
};

/* ---------- Pozostałe gatunki: wspólne części, różne kolory i proporcje ---------- */
let K = [330, 50, 55]; // kolor kwiatów bieżącej rośliny (HSL)
const lim = (v, a, b) => max(a, min(b, v)), k = (dl = 0, dh = 0, ds = 0) => C(K[0] + dh, lim(K[1] + ds, 0, 100), lim(K[2] + dl, 4, 97));
const GREEN = C(96, 28, 30), WOOD = C(28, 24, 30);
// Łodygi rozchodzące się z kępy; fn rysuje kwiat na końcu.
function stalks(r, n, { r0 = 6, z0 = 4, spread = 12, h = 40, drop = 10, jit = 6, w = .6, c = GREEN, pow = 1.5, leaves = 0, ll = 8, lw = 2.4, lc = [98, 30, 30] }, fn) {
  if (!FL && leaves < 10) return; // same łodygi kwiatowe, bez liści
  for (let i = 0; i < n; i++) {
    const az = i * GOLD + (r() - .5) * .3, q = sqrt((i + .3) / n), e = stem([cos(az) * r0 * q, sin(az) * r0 * q, z0], az, 1 + q * spread, h - q * drop + (r() - .5) * jit, w, c, pow);
    for (let j = 0; j < leaves; j++) { const t = .08 + j / leaves * .8, s = 1 - t * .5; leaf(e.f(t), j * GOLD + i, .5, ll * s, lw * s, { bend: -.9, c0: C(lc[0] + 4, lc[1], lc[2] * .8), c1: C(lc[0], lc[1], lc[2] * 1.15), seg: 3 }); }
    if (FL) fn(e, i, q);
  }
}
// Kwiat z płatkami w układzie główki.
function disc({ n = 5, rad = 2.5, wid = min(rad * .95, rad * TAU / n * .85), el = .2, bend = -.3, rows = 1, eye = C(46, 85, 50), er = rad * .16, shape = 'petal', dl = 0, dh = 0, c0, c1, cup = -.15, seg = 3 }) {
  for (let q = 0; q < rows; q++) for (let j = 0; j < n; j++) { const a = (j + q * .5) / n * TAU, s = 1 - q * .6 / rows; leaf([cos(a) * er * .6, sin(a) * er * .6, q * rad * .05], a, el + q * 1.1 / rows, rad * s, wid * s, { bend, cup, c0: c0 || k(dl - 8, dh), c1: c1 || k(dl + 6 + (j % 3) * 2, dh), shape: seg < 2 ? 'flat' : shape, seg, rib: .94 }); }
  if (eye) blob([0, 0, rad * .06 + rows * .1], er, er * .7, eye, eye, rad > 2.5 ? 1 : 0);
}
// Drobny kwiatek w gronie.
const floret = (p, n, s, pet, c0, c1) => at(p, n, () => { for (let j = 0; j < pet; j++) leaf([0, 0, 0], j / pet * TAU, .15, s, s * (pet < 5 ? 1.05 : .85), { c0, c1, seg: 1, shape: 'flat', cup: 0 }); });
// Kłos: drobne kwiaty wokół końca łodygi. kind: blob, bell (dzwonki), cup (otwarte).
function spike(r, len, w, rows, per, kind = 'blob', { taper = .8, tip = 0, dl = 0 } = {}) {
  for (let i = 0; i < rows; i++) { const t = i / rows, z = -len * (1 - t) + 1, q = w * (1 - t * taper), s = 1 - t * .55; for (let j = 0; j < per; j++) { const a = j / per * TAU + i * 1.1 + r() * .3, b = r(), n = [cos(a), sin(a), 0], l = dl + (t > .85 ? tip : 0);
    if (kind === 'blob') blob([n[0] * q * .7, n[1] * q * .7, z + b * .5], w * .42 * s, w * .52 * s, k(l - 16 + b * 6), k(l + b * 12, b * 8));
    else if (kind === 'bell') { if (j % 3 === 2 && t < .6) continue; leaf([n[0] * .3, n[1] * .3, z + .5], a, -.25, w * 1.1 * s, w * .78 * s, { bend: -.7, cup: 1.2, c0: k(l - 10), c1: k(l + 10 + b * 5), shape: 'strap', seg: 3 }); leaf([n[0] * .3, n[1] * .3, z - .1], a, -.5, w * .95 * s, w * .7 * s, { bend: -.5, cup: -1, c0: k(l - 20), c1: k(l + 2), shape: 'strap', seg: 2 }); }
    else at([n[0] * q * .6, n[1] * q * .6, z], [n[0], n[1], .35], () => disc({ n: 5, rad: w * .62 * s, rows: 1, dl: l + b * 8, eye: C(50, 30, 85), er: w * .1, seg: 1 })); } }
}
// Stożkowata wiecha z drobnych kwiatków.
function panicle(r, len, w, n, { pet = 4, s = 1.5, dl = 0, dh = 0, down = 0 } = {}) {
  blob([0, 0, len * .4], w * .8, len * .52, k(dl - 22, dh), k(dl - 14, dh), 1);
  for (let i = 0; i < n; i++) { const t = i / n, a = i * GOLD, q = w * sqrt(max(0, 1 - t)) * (.8 + r() * .3), b = r(); floret([cos(a) * q, sin(a) * q, t * len], [cos(a), sin(a), down ? -.4 : .35 + t], s * (1 - t * .4), pet, k(dl - 6 + b * 8, dh), k(dl + 6 + b * 8, dh + b * 6)); }
}
// Baldach lub kula: dome 0 = płaski, 1 = półkula, 2 = pełna kula.
function umbel(r, R, n, { dome = .5, pet = 5, s = 1.1, dl = 0, dh = 0, core = 1 } = {}) {
  if (core) blob([0, 0, -R * .1], R * .85, R * max(.18, dome * .62), k(dl - 24, dh), k(dl - 14, dh), 1);
  for (let i = 0; i < n; i++) { const u = (i + .5) / n, a = i * GOLD, b = r(), c = dome > 1 ? 1 - u * 1.7 : 0, q = dome > 1 ? sqrt(max(0, 1 - c * c)) : sqrt(u), z = dome > 1 ? c : dome * sqrt(max(0, 1 - u)); floret([cos(a) * q * R * .9, sin(a) * q * R * .9, z * R * .92 + b * .25], [cos(a) * q * (dome + .1), sin(a) * q * (dome + .1), max(.12, z + .2)], s, pet, k(dl - 5 + b * 8, dh + b * 5), k(dl + 7 + b * 9, dh + b * 8)); } // kwiatki częściowo wtopione w środek
}
// Róża lub dalia: płatki zwinięte do środka.
function rosette(r, R, n, { open = 1.35, wid = .72, shape = 'petal', dl = 0 } = {}) {
  for (let j = 0; j < n; j++) { const t = j / n, a = j * GOLD, b = r(); leaf([cos(a) * R * .1 * (1 - t), sin(a) * R * .1 * (1 - t), t * R * .22], a, .05 + t * open + (r() - .5) * .12, R * (1 - t * .5), R * wid * (1 - t * .35), { bend: .25 + t * .5, cup: .45, c0: k(dl - 12 - t * 6), c1: k(dl + 6 + b * 6 - t * 8), seg: 3, shape, rib: .97 }); }
}
// Punkty na powierzchni krzewu, w których siedzą kwiaty.
function tops(r, n, R, H, fn, low = .8) { if (FL) for (let i = 0; i < n; i++) { const t = (i + .5) / n, az = i * GOLD + r() * .3, z = 1 - t * low, q = sqrt(1 - z * z), v = [cos(az) * q, sin(az) * q, z], j = .95 + r() * .08; fn([v[0] * R * j, v[1] * R * j, v[2] * H * j + 2], v, i); } }
const twigs = (r, n, R, H, w = 1.2, c = WOOD) => { if (!LV) { n = max(20, n * 2.2); c = c === GREEN ? c : WOOD; } for (let i = 0; i < n; i++) stem([(r() - .5) * 10, (r() - .5) * 10, 0], i * GOLD, R * (.35 + r() * .35), H * (.55 + r() * .3), w, c); };
// Trawa: źdźbła i opcjonalne wiechy.
function grass(r, { n = 320, len = 40, wid = .8, h = 84, s = 30, l = 36, bend = 1.2, el = .8, r0 = 5, edge = null, tip = 1.25 }) {
  for (let i = 0; i < n; i++) { const az = i * GOLD + r(), q = sqrt(r()) * r0, L = l * (.85 + r() * .3); leaf([cos(az) * q, sin(az) * q, 0], az, el + r() * (1.5 - el), len * (.65 + r() * .45), wid, { bend: -bend * (.6 + r() * .7), cup: .4, c0: C(h, s * .8, L * .6), c1: C(h - 6 + r() * 10, s, L * tip), seg: 6, shape: 'grass', rib: edge ? .7 : 1.2, edge }); }
}
// Kępy liści w kilku kulach (korony drzew i luźne krzewy).
function cloud(r, lumps, n, fn, core) { if (LV) for (const [x, y, z, R, Rz] of lumps) { if (core) blob([x, y, z], R * .66, Rz * .66, core[0], core[1], 1); for (let i = 0; i < n; i++) { const c = 1 - 2 * (i + .5) / n, q = sqrt(1 - c * c), a = i * GOLD + r() * .4, d = .72 + r() * .32; fn([x + cos(a) * q * R * d, y + sin(a) * q * R * d, z + c * Rz * d], [cos(a) * q, sin(a) * q, c], a, [x, y, z]); } } }
function tree(r, { H = 200, R = 62, n = 190, leafOf, core, w = 8, bare = 0, blossom = 0 }) {
  if (!LV) bare = 1; else if (blossom && !FL) { leafOf = leafy(98, 32, 33, 8.5, 5, r); core = [C(100, 28, 18), C(98, 28, 24)]; n = 250; }
  const t = stem([0, 0, 0], r() * TAU, 5, H * .5, w, C(26, 20, 27), 1.4, 6), L = [[0, 0, H * .78, R * .6, R * .52]];
  for (let i = 0; i < 7; i++) { const a = i / 7 * TAU + r() * .5, z = H * (.56 + (i % 3) * .1), q = R * (.52 + r() * .12); stem(t.f(.55 + i * .06), a, q, z - H * (.3 + i * .025), w * .42, C(26, 20, 25), 1.2); L.push([cos(a) * q, sin(a) * q, z, R * .5, R * .42]); }
  if (bare) for (let i = 0; i < 60; i++) { const l = L[i % 8], a = r() * TAU; stem([l[0] * .5, l[1] * .5, l[2] - R * .3], a, R * .45, R * (.3 + r() * .5), 1.1, C(26, 18, 28), 1.1, 3); }
  cloud(r, L, n, leafOf, core);
}
// Iglak o zadanym obrysie; f(t) to promień na wysokości t.
function conifer(r, { H, n, f, len, wid, el, bend = 0, h, s, l, shape = 'ovate', tuft = 0 }) {
  stem([0, 0, 0], 0, 0, H * .8, 4, C(24, 22, 24)); for (let i = 0; i < 9; i++) { const t = i / 9.5; blob([0, 0, H * (t + .05)], f(t + .05) * .66, H * .075, C(h, s, l * .5), C(h, s, l * .6), 1); }
  for (let i = 0; i < n; i++) { const t = 1 - sqrt(1 - (i + .5) / n * .9995), a = i * GOLD + r() * .5, q = f(t) * (.72 + r() * .22), L = l * (.78 + r() * .45), kk = 1 - t * .45; for (let j = 0; j <= tuft; j++) leaf([cos(a) * q, sin(a) * q, H * t * .97 + 2], a + (tuft ? (j / tuft - .5) * 2.2 : (r() - .5) * .9), el + (r() - .5) * .5, len * kk * (.8 + r() * .4), wid, { bend, cup: .3, c0: C(h + 4, s, L * .75), c1: C(h - 8, s, L * 1.3), shape, seg: 2 }); }
}
// Pnącze na drewnianej kratce, zwróconej do patrzącego.
function climber(r, { H = 165, W = 38, n = 560, len = 9, wid = 6, h = 100, s = 30, l = 30, fl = 16, low = .2, c }, fn) {
  if (!FL) fl = 0; if (!LV) n = 0;
  const wood = C(30, 32, 42); for (const x of [-W, 0, W]) stem([x, 0, 0], 0, .01, H, 3.2, wood, 1, 2); for (let i = 1; i < 6; i++) stem([-W - 4, -1.5, H * i / 5.5], 0, W * 2 + 8, .01, 2.6, wood, 1, 2);
  for (let i = 0; i < (LV ? 4 : 11); i++) stem([(i % 4 - 1.5) * 8, -2, 0], i * 1.7, 12, H * .85, 1.6, WOOD, 1.2, 8);
  for (let i = 0; i < n; i++) { const t = sqrt(r()), x = (r() - .5) * 2.15 * W * (.55 + t * .45), L = l * (.8 + r() * .4), kk = .75 + r() * .5; leaf([x, -2 - r() * 7, H * (.03 + t * 1.0)], -PI / 2 + (r() - .5) * 2.4, .1 + r() * .5, len * kk, wid * kk, { bend: -1 - r() * .5, cup: .25, roll: (r() - .5) * .6, shape: 'ovate', ...(c ? c(r) : { c0: C(h + 4, s, L * .8), c1: C(h - 4, s, L * 1.15) }) }); }
  for (let i = 0; i < fl; i++) { const t = low + (1 - low) * (i + .5) / fl; fn([((i * .618) % 1 - .5) * 1.9 * W, -15 - r() * 2, H * t], norm([(r() - .5) * .9, -1, .55 + r() * .3]), i); }
}
const basal = (r, n, len, wid, h, s, l, o = {}) => { for (let i = 0; i < n; i++) { const az = i * GOLD, kk = .75 + r() * .4; leaf([cos(az) * 1.5, sin(az) * 1.5, 0], az, (o.el ?? .7) + r() * .5, len * kk, wid * kk, { bend: -1, cup: .35, c0: C(h + 4, s, l * .8), c1: C(h - 4, s, l * (1.05 + r() * .2)), seg: 5, shape: 'lance', ...o }); } };
const leafy = (h, s, l, len, wid, r, o = {}) => (p, n) => at(p, n, () => leaf([0, 0, 0], r() * TAU, .2 + r() * .6, len, wid, { bend: -.7, cup: .25, c0: C(h, s, l * (.7 + r() * .3)), c1: C(h - 5, s, l * (1 + r() * .35)), shape: 'ovate', seg: 2, ...o }));
const bush = (r, R, H, n, len, wid, h, s, l, o) => { twigs(r, 8, R * .7, H * .8); mound(r, n, R, H, len, wid, h, s, l, o); };
const M3 = (R, H, draw) => ({ R, H, draw, any: 1 });

Object.assign(ART, {
  // krzewy
  'hortensja-bukietowa': M3(50, 112, r => { bush(r, 42, 84, 620, 12, 6.5, 98, 30, 31); tops(r, 17, 45, 86, (o, n) => at(o, up(n, 1.2), () => panicle(r, 17, 7, 150, { s: 1.9, dl: 6 })), .75); }),
  'hortensja-krzewiasta': M3(52, 100, r => { bush(r, 44, 78, 620, 13, 8.5, 96, 30, 32); tops(r, 15, 48, 82, (o, n) => at(o, up(n, 1), () => umbel(r, 10.5, 170, { dome: 1.2, pet: 4, s: 1.7, dl: 4 })), .8); }),
  'roza-rabatowa': M3(28, 78, r => { twigs(r, 8, 18, 55, 1, C(100, 25, 25)); mound(r, 420, 23, 58, 6.5, 4, 110, 28, 26); tops(r, 13, 25, 62, (o, n) => at(o, up(n, 1), () => rosette(r, 5.2, 34)), .8); }),
  lilak: M3(50, 150, r => { twigs(r, 9, 34, 120, 2); mound(r, 640, 42, 122, 11, 7.5, 104, 28, 30); tops(r, 26, 44, 124, (o, n) => at(o, norm([n[0] * .8, n[1] * .8 - .2, 1]), () => panicle(r, 20, 6.4, 170, { s: 1.8 })), .75); }),
  forsycja: M3(58, 125, r => { for (let i = 0; i < 46; i++) { const a = i * GOLD, q = sqrt((i + .5) / 46), e = stem([cos(a) * 5, sin(a) * 5, 0], a, 6 + q * 50, 118 - q * 46, 1.1, C(34, 30, 34), 2, 7); for (let j = 0; j < 34; j++) { const p = e.f(.2 + j * .0235), b = j * GOLD; if (FL) floret([p[0] + cos(b) * 1.2, p[1] + sin(b) * 1.2, p[2]], [cos(b), sin(b) - .3, .4], 4.6, 4, k(-4), k(6 + r() * 8)); else if (LV) leaf(p, b, .4, 8, 3.4, { bend: -.8, c0: C(100, 30, 26), c1: C(94, 32, 38), seg: 3 }); } } }),
  tawula: M3(36, 62, r => { bush(r, 31, 50, 760, 6, 2.8, 84, 34, 34, { shape: 'lance' }); tops(r, 24, 32, 54, (o, n) => at(o, up(n, 1.2), () => umbel(r, 5, 60, { dome: .35, s: .95 })), .72); }),
  budleja: M3(56, 150, r => { for (let i = 0; i < 26; i++) { const a = i * GOLD, q = sqrt((i + .4) / 26), e = stem([cos(a) * 5, sin(a) * 5, 0], a, 5 + q * 46, 132 - q * 48, 1.3, C(80, 18, 34), 1.8, 7); for (let j = 0; j < (LV ? 12 : 0); j++) leaf(e.f(.18 + j * .065), j * GOLD, .4, 14, 3.4, { bend: -1.1, c0: C(104, 18, 28), c1: C(98, 20, 40) }); if (FL) at(e.p, norm([e.d[0] * 1.2, e.d[1] * 1.2, e.d[2] * .9]), () => panicle(r, 21, 2.9, 130, { s: 1.15 })); } }),
  rozanecznik: M3(46, 95, r => { bush(r, 40, 78, 560, 12, 4.6, 110, 32, 23, { shape: 'lance', bend: -.5 }); tops(r, 22, 42, 80, (o, n) => at(o, up(n, .8), () => { for (let j = 0; j < 11; j++) { const u = j / 11, a = j * GOLD, q = sqrt(u); at([cos(a) * q * 5.5, sin(a) * q * 5.5, 3 * (1 - u)], [cos(a) * q, sin(a) * q, 1.1 - u * .7], () => disc({ n: 5, rad: 3.3, el: .6, bend: -.8, eye: k(-25), er: .5 })); } }), .85); }),
  bukszpan: M3(26, 50, r => { blob([0, 0, 23], 21, 22, C(106, 30, 12), C(104, 30, 18), 1); cloud(r, [[0, 0, 24, 25, 25]], 1500, leafy(96, 36, 31, 3.2, 2.1, r)); }),
  wrzos: M3(20, 32, r => { for (let i = 0; i < 95; i++) { const a = i * GOLD, q = sqrt(i / 95), e = stem([cos(a) * 6 * q, sin(a) * 6 * q, 0], a, 1 + q * 12, 27 - q * 10 + r() * 3, .4, C(40, 24, 28)); for (let j = 0; j < 9; j++) leaf(e.f(j * .07), j * GOLD, .7, 2, .5, { c0: C(100, 28, 24), c1: C(94, 30, 34), seg: 1 }); if (FL) at(e.p, e.d, () => spike(r, 13, .95, 9, 4)); } }),
  pigwowiec: M3(44, 92, r => { twigs(r, 22, 46, 100, 1.4); cloud(r, [[0, 0, 48, 36, 38]], 300, leafy(100, 34, 32, 5, 2.8, r)); if (FL) cloud(r, [[0, 0, 48, 38, 40], [0, 0, 44, 26, 30]], 60, (p, n) => at(p, up(n, .3), () => disc({ n: 5, rad: 3, el: .5, er: .8 }))); }),
  jasminowiec: M3(48, 132, r => { twigs(r, 12, 36, 110, 1.4); mound(r, 720, 41, 112, 8, 4.6, 94, 32, 33); tops(r, 70, 43, 116, (o, n) => at(o, up(n, .5), () => disc({ n: 4, rad: 3.6, wid: 3.4, er: .9 })), .9); }),
  krzewuszka: M3(50, 112, r => { twigs(r, 12, 40, 95, 1.3); mound(r, 640, 43, 94, 9, 4.4, 94, 32, 31); tops(r, 85, 45, 97, (o, n) => at(o, up(n, .2), () => disc({ n: 5, rad: 3.1, el: .75, bend: -.7, eye: k(22), er: .5 })), .95); }),
  kalina: M3(50, 135, r => { twigs(r, 10, 36, 110, 1.6); mound(r, 600, 43, 112, 11, 8, 100, 30, 30); tops(r, 30, 45, 116, (o, n) => at(o, up(n, .5), () => umbel(r, 6.2, 100, { dome: 1.8, s: 1.35, dl: 3 })), .9); }),
  pieciornik: M3(34, 60, r => { bush(r, 29, 50, 900, 4.2, 2, 100, 26, 33, { shape: 'lance' }); tops(r, 60, 30.5, 53, (o, n) => at(o, up(n, .7), () => disc({ n: 5, rad: 2.5 })), .92); }),
  berberys: M3(34, 66, r => { twigs(r, 16, 30, 64, 1); cloud(r, [[0, 0, 34, 30, 31]], 1700, (p, n) => at(p, n, () => leaf([0, 0, 0], r() * TAU, .2 + r() * .8, 4.4, 2.9, { bend: -.5, c0: k(-12), c1: k(4 + r() * 10), shape: 'ovate', seg: 2 })), [k(-22), k(-16)]); }),
  deren: M3(48, 118, r => { for (let i = 0; i < 30; i++) stem([(r() - .5) * 12, (r() - .5) * 12, 0], i * GOLD, 18 + r() * 24, 74 + r() * 24, 1.5, k(-4), 1.5); mound(r, 470, 41, 106, 10, 6.5, 96, 26, 36, { edge: C(58, 40, 84), cols: [-1, -.7, 0, .7, 1] }); }),
  oczar: M3(52, 130, r => { for (let i = 0; i < 34; i++) { const a = i * GOLD, q = sqrt((i + .5) / 34), e = stem([cos(a) * 4, sin(a) * 4, 0], a, 8 + q * 44, 122 - q * 44, 1.5, C(28, 16, 32), 1.3, 6); for (let j = 0; j < 9; j++) { const p = e.f(.35 + j * .078); if (!FL && LV) for (let m = 0; m < 3; m++) leaf(p, m * 2.1 + j, .4, 10, 7, { bend: -.8, c0: C(98, 28, 28), c1: C(92, 32, 40), shape: 'ovate', seg: 3 }); for (let m = 0; m < fl(14); m++) leaf(p, m * .45 + j, -.3 + r() * 1.4, 5, .85, { bend: r() - .5, c0: C(8, 60, 30), c1: k(r() * 10), shape: 'strap', seg: 2 }); } } }),
  ketmia: M3(42, 132, r => { twigs(r, 12, 26, 112, 1.4); mound(r, 620, 35, 112, 7.5, 5, 98, 30, 31); tops(r, 34, 37, 115, (o, n) => at(o, up(n, .2), () => { disc({ n: 5, rad: 5, wid: 5, el: .35, eye: C(340, 60, 30), er: 1.1 }); blob([0, 0, 2], .5, 1.8, C(50, 40, 84)); }), .95); }),
  // drzewa, pokazane jako młode
  magnolia: M3(70, 190, r => tree(r, { H: 185, R: 64, n: 12, w: 7, bare: 1, blossom: 1, leafOf: (p, n, a, o) => { stem([o[0] * .8, o[1] * .8, o[2] - 12], Math.atan2(p[1] - o[1] * .8, p[0] - o[0] * .8), Math.hypot(p[0] - o[0] * .8, p[1] - o[1] * .8), p[2] - o[2] + 12, 1, C(26, 18, 30), 1.2, 4); at(p, norm([n[0] * .5, n[1] * .5, 1]), () => { for (let j = 0; j < 8; j++) leaf([0, 0, 0], j / 8 * TAU, j % 2 ? .95 : .55, 8, 4.6, { bend: .45, cup: .55, c0: k(-22, 0, 10), c1: k(10), seg: 4, shape: 'petal', rib: .96 }); }); } })),
  'klon-palmowy': M3(74, 165, r => tree(r, { H: 155, R: 66, n: 190, w: 6, core: [k(-20), k(-12)], leafOf: (p, n, a) => { const c0 = k(-12 + r() * 6), c1 = k(2 + r() * 14, r() * 10); const z = r() * TAU; at(p, norm([n[0], n[1], n[2] + .4]), () => { for (let j = 0; j < 5; j++) leaf([0, 0, 0], z + (j - 2) * .6, .25, 9 - abs(j - 2) * 1.4, 2.8, { bend: -.5, c0, c1, seg: 2 }); }); } })),
  'wisnia-ozdobna': M3(70, 205, r => tree(r, { H: 195, R: 64, n: 95, w: 7, bare: 1, blossom: 1, core: [k(-14), k(-6)], leafOf: (p, n) => at(p, n, () => disc({ n: 6, rad: 5.4, rows: 2, dl: r() * 8, er: .5, seg: 2 })) })),
  'jablon-ozdobna': M3(70, 195, r => { const g = leafy(98, 32, 33, 6.5, 3.8, r); tree(r, { H: 185, R: 64, n: 250, w: 7, blossom: 1, core: [C(100, 28, 18), C(98, 28, 24)], leafOf: (p, n, a) => r() < .52 ? at(p, up(n, .2), () => disc({ n: 5, rad: 3.4, dl: r() * 14, er: .5, seg: 2 })) : g(p, n, a) }); }),
  // iglaki
  tuja: M3(28, 165, r => conifer(r, { H: 165, n: 1900, f: t => 27 * min(1, .62 + t * 2) * (1 - t ** 2.1) ** .8, len: 10, wid: 5, el: 1, bend: .2, h: 106, s: 30, l: 28 })),
  cis: M3(32, 105, r => conifer(r, { H: 105, n: 1500, f: t => 30 * min(1, .75 + t) * sqrt(1 - t ** 2.6), len: 8, wid: 1.1, el: .6, h: 116, s: 34, l: 22, shape: 'strap', tuft: 3 })),
  jalowiec: M3(60, 46, r => { for (let i = 0; i < 34; i++) { const a = i * GOLD, q = sqrt((i + .5) / 34), e = stem([0, 0, 2], a, 12 + q * 42, 38 - q * 22, 1.5, WOOD, 1.2, 6); for (let j = 0; j < 34; j++) leaf(e.f(.15 + j * .025), a + (j % 2 ? 1 : -1) * (.3 + r() * .7), .5 + r() * .5, 8 - j * .1, 1.5, { c0: C(168, 16, 24), c1: C(172, 20, 48 + r() * 8), seg: 2, shape: 'strap' }); } }),
  'jalowiec-skalny': M3(24, 150, r => conifer(r, { H: 150, n: 2100, f: t => 21 * min(1, .6 + t * 2) * (1 - t ** 1.9) ** .8, len: 9, wid: 1.5, el: 1.2, bend: .1, h: 178, s: 15, l: 40, shape: 'strap', tuft: 2 })),
  sosna: M3(34, 170, r => conifer(r, { H: 165, n: 620, f: t => 23 * min(1, .55 + t * 2) * (1 - t ** 2.2) ** .8, len: 17, wid: .7, el: .95, bend: -.25, h: 122, s: 24, l: 31, shape: 'strap', tuft: 13 })),
  jodla: M3(40, 135, r => conifer(r, { H: 132, n: 1700, f: t => 37 * (1 - t) ** .9 * (.62 + .38 * abs(Math.cos(t * 19))) + 1, len: 8, wid: 1.5, el: .1, h: 128, s: 30, l: 27, shape: 'strap', tuft: 3 })),
  'tuja-zlota': M3(40, 125, r => conifer(r, { H: 125, n: 1900, f: t => 38 * min(1, .7 + t * 2) * (1 - t ** 1.3) ** .85, len: 10, wid: 5, el: 1, bend: .2, h: 64, s: 56, l: 48 })),
  ostrokrzew: M3(30, 58, r => { twigs(r, 12, 20, 40, 1.2, GREEN); mound(r, 430, 25, 48, 7.5, 4.6, 108, 32, 27, { edge: k(4), cols: [-1, -.6, 0, .6, 1], shape: 'ovate' }); }),
  sloneczniczek: M3(42, 108, r => { bush(r, 34, 84, 560, 11, 5.5, 108, 28, 27); tops(r, 40, 37, 88, (o, n) => at(o, up(n, .9), () => { disc({ n: 13, rad: 5.4, wid: 1.9, el: .12, shape: 'tip', eye: C(34, 80, 40), er: 1.5 }); }), .55); }),
  winorosl: M3(46, 172, r => climber(r, { fl: 0, n: 430, len: 12, wid: 11, h: 92, s: 34, l: 33 }, () => {})),
  swierk: M3(36, 130, r => conifer(r, { H: 130, n: 1900, f: t => 35 * (1 - t) ** .9 + 1, len: 7, wid: 1, el: .25, h: 102, s: 34, l: 30, shape: 'strap', tuft: 3 })),
  kosodrzewina: M3(46, 62, r => { twigs(r, 10, 30, 40, 2); cloud(r, [[0, 0, 22, 32, 22], [-22, -6, 16, 20, 17], [22, -4, 18, 20, 18], [2, 12, 28, 22, 19]], 125, (p, n) => at(p, norm([n[0] * .5, n[1] * .5, abs(n[2]) + .7]), () => { for (let j = 0; j < 22; j++) leaf([0, 0, j * .16], j * GOLD, .5 + j * .035, 7.5, .5, { c0: C(112, 30, 20), c1: C(104, 32, 36), seg: 1, shape: 'strap' }); blob([0, 0, 4], .6, 2.2, C(34, 34, 44)); }), [C(110, 30, 15), C(110, 30, 20)]); }),
  // pnącza na kratce
  'roza-pnaca': M3(46, 172, r => climber(r, { fl: 34, len: 7, wid: 4.2, h: 108 }, (o, n) => at(o, n, () => rosette(r, 4.8, 26)))),
  'powojnik-pozny': M3(46, 172, r => climber(r, { fl: 36, len: 7, wid: 3.8 }, (o, n) => at(o, n, () => disc({ n: 6, rad: 5.6, wid: 4, el: .1, shape: 'ovate', eye: C(54, 40, 70), er: 1 })))),
  'powojnik-wczesny': M3(46, 172, r => climber(r, { fl: 26, len: 7, wid: 4 }, (o, n) => at(o, n, () => disc({ n: 8, rad: 7.6, wid: 4.2, el: .08, shape: 'ovate', eye: C(350, 30, 40), er: 1.3 })))),
  glicynia: M3(48, 175, r => climber(r, { fl: 22, len: 12, wid: 3.6, h: 92, l: 35, low: .42 }, o => at(o, [0, -.12, -1], () => panicle(r, 25, 3.6, 130, { s: 1.5, down: 1 })))),
  'hortensja-pnaca': M3(46, 172, r => climber(r, { fl: 20, len: 9, wid: 7, l: 29 }, (o, n) => at(o, n, () => { umbel(r, 5.5, 70, { dome: .15, s: .7, dl: -8, core: 0 }); for (let j = 0; j < 8; j++) { const a = j / 8 * TAU; floret([cos(a) * 7, sin(a) * 7, .5], [0, 0, 1], 2.2, 4, k(2), k(8)); } }))),
  wiciokrzew: M3(46, 172, r => climber(r, { fl: 30, len: 8, wid: 5 }, (o, n) => at(o, n, () => { for (let j = 0; j < 13; j++) leaf([0, 0, 0], j * GOLD, .15 + j * .08, 5.5, 1.3, { bend: -.9, cup: .9, c0: k(-14, -24), c1: k(16, 8), shape: 'strap' }); }))),
  milin: M3(46, 172, r => climber(r, { fl: 18, len: 9, wid: 4, l: 32 }, (o, n) => at(o, n, () => { for (let j = 0; j < 6; j++) { const a = j / 6 * TAU, d = [cos(a) * .9, sin(a) * .9, .8]; const e = stem([0, 0, 0], a, 4.5, 4.5, 1.8, k(2, 8), 1); at(e.p, d, () => disc({ n: 5, rad: 2.6, el: .5, bend: -.7, eye: k(-22), er: .7 })); } }))),
  winobluszcz: M3(46, 172, r => climber(r, { fl: 0, n: 640, len: 10, wid: 7, c: q => { const b = q(); return { c0: k(-12 + b * 8), c1: k(b * 14, b * 18) }; } }, () => {})),
  // byliny
  kocimietka: M3(26, 42, r => { mound(r, 360, 21, 22, 4.5, 3, 104, 16, 40); stalks(r, 46, { r0: 9, spread: 19, h: 34, drop: 12, c: C(110, 16, 38) }, e => at(e.p, e.d, () => spike(r, 13, 1.2, 10, 5))); }),
  bodziszek: M3(27, 42, r => { mound(r, 420, 23, 28, 6, 5.5, 100, 30, 31); stalks(r, 36, { r0: 10, spread: 18, h: 33, drop: 12, w: .35 }, e => at(e.p, up(e.d, .8), () => disc({ n: 5, rad: 2.9, eye: C(80, 20, 80), er: .4 }))); }),
  zurawka: M3(24, 48, r => { for (let i = 0; i < 110; i++) { const t = i / 110, a = i * GOLD, e = stem([cos(a) * 2, sin(a) * 2, 0], a, 17 * (1 - t) + 2, 7 + t * 13, .4, k(-15)); leaf(e.p, a, .1 + t * .5, 8, 8, { bend: -.7, wave: .5, c0: k(-24, 0, -8), c1: k(-12 + r() * 8, 0, -6), shape: 'heart', rib: 1.4 }); } stalks(r, 18, { r0: 6, spread: 12, h: 43, drop: 7, w: .3, c: k(-10) }, e => at(e.p, e.d, () => spike(r, 13, 1, 12, 3, 'blob', { dl: 18 }))); }),
  floks: M3(26, 82, r => stalks(r, 22, { r0: 9, spread: 13, h: 70, drop: 12, w: .8, leaves: 11, ll: 10, lw: 2.8 }, e => at(e.p, up(e.d, 1.4), () => umbel(r, 5.4, 60, { dome: .9, s: 1.75 })))),
  liliowiec: M3(34, 70, r => { basal(r, 95, 46, 2.3, 88, 34, 33, { el: .8, shape: 'grass', seg: 7, bend: -1.5 }); stalks(r, 14, { r0: 5, spread: 15, h: 64, drop: 13, w: .8 }, (e, i) => at(e.p, up(e.d, .3), () => i % 4 === 3 ? blob([0, 0, 2.5], .9, 3, GREEN, k()) : disc({ n: 6, rad: 7.2, wid: 3.4, el: .95, bend: -1.2, shape: 'ovate', eye: k(8, 14), er: .7, seg: 5 }))); }),
  rozchodnik: M3(25, 46, r => stalks(r, 28, { r0: 9, spread: 14, h: 38, drop: 9, w: 1, c: C(100, 20, 44), leaves: 10, ll: 6.5, lw: 4, lc: [108, 18, 45] }, e => at(e.p, up(e.d, 2), () => umbel(r, 5.2, 85, { dome: .28, s: .75 })))),
  aster: M3(27, 66, r => stalks(r, 54, { r0: 10, spread: 17, h: 60, drop: 22, jit: 14, w: .5, leaves: 13, ll: 5.5, lw: 1.4 }, e => at(e.p, up(e.d, .6), () => disc({ n: 20, rad: 2.8, wid: .62, shape: 'strap', er: .75, seg: 2 })))),
  ciemiernik: M3(24, 38, r => { for (let i = 0; i < 24; i++) { const a = i * GOLD, e = stem([0, 0, 0], a, 12, 14 + r() * 9, .7, GREEN); for (let j = -3; j < 4; j++) leaf(e.p, a + j * .42, .2, 11 - abs(j), 3, { bend: -.9, c0: C(112, 28, 20), c1: C(106, 28, 30) }); } stalks(r, 16, { r0: 5, spread: 14, h: 31, drop: 7, w: .7 }, e => at(e.p, up(e.d, .2), () => disc({ n: 5, rad: 4.2, wid: 4.2, el: .4, shape: 'ovate', eye: C(62, 50, 66), er: 1.1 }))); }),
  irys: M3(20, 70, r => { for (let i = 0; i < 24; i++) leaf([(i % 8 - 3.5) * 2.4, (r() - .5) * 9, 0], i % 2 ? .1 : PI - .1, 1.3 - r() * .15, 42 + r() * 10, 3.3, { bend: -.2, cup: .1, c0: C(112, 18, 30), c1: C(104, 22, 44), shape: 'grass', seg: 5 }); stalks(r, 6, { r0: 7, spread: 5, h: 62, drop: 6, w: 1 }, e => at(e.p, [0, -.15, 1], () => { for (let j = 0; j < 3; j++) { const a = j / 3 * TAU - PI / 2; leaf([0, 0, 0], a, .5, 8.5, 5.6, { bend: -2, cup: -.3, c0: k(16), c1: k(-10), shape: 'petal', seg: 6 }); leaf([0, 0, 0], a + PI / 3, 1, 8, 5.4, { bend: 1.3, cup: .5, c0: k(6), c1: k(16), shape: 'petal', seg: 6 }); leaf([0, 0, .5], a, .5, 3.4, .8, { bend: -1, c0: C(45, 90, 50), c1: C(45, 90, 56) }); } })); }),
  ostrozka: M3(24, 122, r => { mound(r, 230, 20, 46, 9, 5, 100, 30, 31); stalks(r, 8, { r0: 8, spread: 7, h: 112, drop: 16, w: 1.1, leaves: 5 }, e => at(e.p, e.d, () => spike(r, 50, 3.6, 24, 7, 'cup', { taper: .75 }))); }),
  lubin: M3(26, 86, r => { for (let i = 0; i < 42; i++) { const a = i * GOLD, e = stem([0, 0, 0], a, 17 - i * .2, 14 + i * .7, .6, GREEN); for (let j = 0; j < 9; j++) leaf(e.p, j / 9 * TAU, .3, 7, 1.7, { bend: -.7, c0: C(100, 30, 26), c1: C(94, 30, 37), seg: 3 }); } stalks(r, 9, { r0: 6, spread: 11, h: 78, drop: 12, w: 1 }, e => at(e.p, e.d, () => spike(r, 34, 2.7, 24, 8, 'blob', { tip: 14 }))); }),
  naparstnica: M3(22, 108, r => { basal(r, 34, 21, 7.5, 98, 24, 33, { shape: 'ovate' }); stalks(r, 6, { r0: 5, spread: 6, h: 100, drop: 14, w: 1.1, leaves: 5, ll: 11, lw: 4 }, e => at(e.p, e.d, () => spike(r, 46, 4.4, 17, 4, 'bell', { taper: .7 }))); }),
  tawulka: M3(24, 62, r => { mound(r, 520, 20, 30, 5.5, 2.8, 106, 30, 27); stalks(r, 17, { r0: 8, spread: 12, h: 52, drop: 12, w: .5 }, e => at(e.p, e.d, () => { for (let j = 0; j < 44; j++) { const t = j / 44, a = j * GOLD, q = 5.4 * (1 - t) ** .9; leaf([0, 0, -12 + t * 20], a, .75, q + 1.5, 1.6, { c0: k(-10), c1: k(6 + r() * 14), seg: 2, wave: .3 }); blob([cos(a) * q * .7, sin(a) * q * .7, -10 + t * 20 + q * .5], .7, .9, k(-4), k(14)); } })); }),
  krwawnik: M3(25, 62, r => { mound(r, 420, 18, 22, 8, 1.8, 98, 18, 38, { shape: 'lance' }); stalks(r, 20, { r0: 8, spread: 16, h: 56, drop: 14, w: .6, leaves: 5, ll: 7, lw: 1.5, lc: [98, 18, 38] }, e => at(e.p, [e.d[0] * .3, e.d[1] * .3 - .1, 1], () => umbel(r, 5.6, 105, { dome: .14, s: .75 }))); }),
  zawilec: M3(28, 82, r => { mound(r, 280, 23, 34, 9, 6.5, 100, 30, 28); stalks(r, 26, { r0: 8, spread: 18, h: 76, drop: 20, jit: 12, w: .45 }, (e, i) => at(e.p, up(e.d, .3), () => i % 5 === 4 ? blob([0, 0, .5], 1, 1, k(), k(8)) : disc({ n: 6, rad: 3.9, wid: 3.5, er: .95 }))); }),
  brunera: M3(24, 34, r => { for (let i = 0; i < 60; i++) { const t = i / 60, a = i * GOLD, e = stem([0, 0, 0], a, 17 * (1 - t) + 2, 6 + t * 15, .6, GREEN); leaf(e.p, a, .1 + t * .5, 12, 10.5, { bend: -.8, c0: C(112, 16, 48), c1: C(112, 14, 60), edge: C(108, 28, 28), cols: [-1, -.8, -.4, 0, .4, .8, 1], shape: 'heart', rib: .6 }); } stalks(r, 22, { r0: 6, spread: 16, h: 31, drop: 7, w: .3 }, e => { for (let j = 0; j < 12; j++) floret([e.p[0] + (r() - .5) * 7, e.p[1] + (r() - .5) * 7, e.p[2] + (r() - .5) * 4], [r() - .5, -.4, 1], .95, 5, k(14), k(2)); }); }),
  przywrotnik: M3(25, 38, r => { for (let i = 0; i < 80; i++) { const t = i / 80, a = i * GOLD, e = stem([0, 0, 0], a, 18 * (1 - t) + 2, 6 + t * 17, .5, GREEN); leaf(e.p, a, .2 + t * .5, 9.5, 10.5, { bend: -.6, cup: .6, wave: .5, c0: C(98, 24, 32), c1: C(92, 28, 43), shape: 'heart' }); } stalks(r, 24, { r0: 8, spread: 18, h: 32, drop: 9, w: .4, c: C(76, 34, 42) }, e => { for (let j = 0; j < 24; j++) floret([e.p[0] + (r() - .5) * 8, e.p[1] + (r() - .5) * 8, e.p[2] + (r() - .5) * 5], [r() - .5, -.3, 1], .8, 4, k(-6), k(8)); }); }),
  pierwiosnek: M3(14, 20, r => { basal(r, 26, 13, 4.8, 92, 34, 36, { shape: 'ovate', wave: .5, el: .4 }); stalks(r, 15, { r0: 3, spread: 5, h: 14, drop: 4, jit: 3, w: .4 }, e => at(e.p, up(e.d, .5), () => { disc({ n: 5, rad: 2.2, wid: 2.1, eye: C(40, 95, 48), er: .65 }); })); }),
  dzwonek: M3(22, 46, r => { mound(r, 320, 18, 20, 5, 3, 98, 32, 33); stalks(r, 22, { r0: 8, spread: 13, h: 40, drop: 12, w: .5, leaves: 6, ll: 5, lw: 1.5 }, e => { for (let j = 0; j < 5; j++) { const p = e.f(1 - j * .1), a = j * GOLD; at(p, norm([cos(a) * (j ? 1 : .2), sin(a) * (j ? 1 : .2) - .4, .8]), () => disc({ n: 5, rad: 3, wid: 2.4, el: 1.1, bend: -.8, cup: .3, shape: 'tip', eye: C(56, 40, 84), er: .4 })); } }); }),
  bergenia: M3(25, 38, r => { basal(r, 42, 19, 12, 104, 30, 30, { shape: 'ovate', el: .3, bend: -.6 }); stalks(r, 10, { r0: 6, spread: 8, h: 34, drop: 6, w: 1.1, c: C(350, 35, 36) }, e => at(e.p, up(e.d, 1.4), () => umbel(r, 4.6, 34, { dome: .9, s: 1.7, core: 0 }))); }),
  barwinek: M3(18, 15, r => { for (let i = 0; i < 44; i++) { const a = i * GOLD, e = stem([0, 0, 1], a, 5 + r() * 14, 7 + r() * 5, .4, GREEN, .7); for (let j = 0; j < 11; j++) leaf(e.f(.1 + j * .085), a + (j % 2 ? 1.2 : -1.2), .4, 3.8, 1.9, { bend: -.4, c0: C(114, 34, 20), c1: C(108, 34, 32), seg: 2, shape: 'ovate' }); if (FL && i % 2) at([e.p[0], e.p[1], e.p[2] + 2], [0, -.35, 1], () => disc({ n: 5, rad: 2, wid: 1.7, eye: C(60, 30, 84), er: .35 })); } }),
  'floks-plozacy': M3(19, 13, r => { mound(r, 520, 17.5, 9, 2.6, .6, 98, 32, 32, { shape: 'lance' }); tops(r, 230, 18, 10.5, (o, n) => at(o, up(n, .9), () => disc({ n: 5, rad: 1.9, wid: 1.5, eye: k(-28), er: .3, seg: 1 })), .97); }),
  konwalia: M3(12, 23, r => { for (let i = 0; i < 9; i++) leaf([cos(i * GOLD) * 4, sin(i * GOLD) * 4, 0], i * GOLD, 1.15, 20, 7, { bend: -.6, cup: .5, c0: C(106, 32, 26), c1: C(98, 34, 39), seg: 5, shape: 'ovate' }); stalks(r, 5, { r0: 5, spread: 6, h: 20, drop: 3, jit: 2, w: .35 }, e => { for (let j = 0; j < 9; j++) { const p = e.f(.45 + j * .062), a = j * GOLD; blob([p[0] + cos(a) * 1.3, p[1] + sin(a) * 1.3, p[2] - .5], .85, .8, C(80, 22, 84), C(90, 15, 95), 1); } }); }),
  // trawy
  miskant: M3(58, 170, r => { grass(r, { n: 560, len: 125, wid: 1.5, h: 92, s: 28, l: 34, bend: 1, el: 1, r0: 10 }); stalks(r, 24, { r0: 10, z0: 0, spread: 30, h: 160, drop: 24, jit: 14, w: .6, c: C(66, 26, 44), pow: 2 }, e => at(e.p, e.d, () => { for (let j = 0; j < 34; j++) leaf([0, 0, -5 + (j % 12) * .6], j * GOLD, 1.15, 17 + r() * 5, .8, { bend: -.6 - r() * .5, c0: k(-8), c1: k(10 + r() * 10), seg: 4, shape: 'strap' }); })); }),
  trzcinnik: M3(32, 145, r => { grass(r, { n: 420, len: 72, wid: .95, h: 88, s: 30, l: 34, bend: .9, el: 1.05, r0: 8 }); stalks(r, 46, { r0: 9, z0: 0, spread: 11, h: 136, drop: 14, jit: 14, w: .5, c: C(60, 34, 46) }, e => at(e.p, e.d, () => { for (let j = 0; j < 46; j++) { const t = j / 46; leaf([0, 0, -22 + t * 24], j * GOLD, 1.15, 4 * (1 - t * .5), .6, { c0: k(-12), c1: k(8 + r() * 8), seg: 1 }); } })); }),
  kostrzewa: M3(18, 32, r => { grass(r, { n: 620, len: 23, wid: .42, h: 192, s: 18, l: 50, bend: .5, el: .45, r0: 4 }); stalks(r, 14, { r0: 3, spread: 12, h: 31, drop: 7, w: .25, c: C(48, 28, 56) }, e => at(e.p, e.d, () => { for (let j = 0; j < 14; j++) leaf([0, 0, -5 + j * .45], j * GOLD, 1.1, 1.7, .4, { c0: C(44, 30, 50), c1: C(44, 34, 68), seg: 1 }); })); }),
  turzyca: M3(28, 30, r => grass(r, { n: 420, len: 38, wid: 1, h: 70, s: 38, l: 45, bend: 1.9, el: .8, r0: 4 })),
  hakonechloa: M3(32, 32, r => grass(r, { n: 380, len: 38, wid: 1.6, h: 66, s: 46, l: 45, bend: 2, el: .9, r0: 6 })),
  // cebulowe
  narcyz: M3(8, 36, r => { basal(r, 6, 30, 1.6, 108, 24, 35, { el: 1.2, bend: -.5, shape: 'strap' }); stalks(r, 2, { r0: 2, z0: 0, spread: 3, h: 34, drop: 4, w: .7 }, e => at(e.p, [(r() - .5) * .5, -1, .45], () => { disc({ n: 6, rad: 3.9, wid: 2.7, el: .05, bend: -.1, shape: 'ovate', dl: 10, eye: null }); for (let j = 0; j < 8; j++) leaf([cos(j * .785) * .75, sin(j * .785) * .75, 0], j * .785, 1.35, 2.7, 1.1, { bend: -.5, c0: C(38, 95, 44), c1: C(32, 95, 50), shape: 'strap', cup: .5 }); })); }),
  krokus: M3(5, 11, r => { basal(r, 9, 9, .5, 100, 30, 34, { el: .9, shape: 'strap', rib: 1.7 }); stalks(r, 3, { r0: 2.4, z0: 0, spread: 2, h: 6, drop: 1, jit: 1.5, w: .6, c: C(280, 10, 80) }, e => at(e.p, [e.d[0], e.d[1] - .2, 1], () => { for (let j = 0; j < 6; j++) leaf([0, 0, 0], j / 6 * TAU, j % 2 ? 1 : .8, 4.6, 2.3, { bend: .45, cup: .6, c0: k(-10), c1: k(12), shape: 'ovate' }); blob([0, 0, 2], .4, 1.5, C(32, 95, 50)); })); }),
  dalia: M3(28, 82, r => { twigs(r, 8, 14, 60, 1.2, GREEN); mound(r, 320, 24, 60, 10, 5.5, 104, 30, 26); tops(r, 12, 26, 68, (o, n) => at(o, up(n, .7), () => rosette(r, 6.4, 68, { open: 1.45, wid: .36, shape: 'ovate' })), .72); }),
  lilia: M3(14, 92, r => stalks(r, 2, { r0: 4, z0: 0, spread: 4, h: 80, drop: 8, w: 1, leaves: 30, ll: 11, lw: 1.8 }, e => { for (let j = 0; j < 5; j++) { const a = j * 1.26 + .5, s = stem(e.f(1 - j * .035), a, 7, 6 - j, .6, GREEN, 1); at(s.p, norm([cos(a), sin(a) * .7 - .55, .5]), () => { disc({ n: 6, rad: 7.5, wid: 3.6, el: .75, bend: -1.3, shape: 'ovate', eye: null, seg: 5 }); for (let m = 0; m < 6; m++) { const b = m * 1.05; leaf([0, 0, 0], b, 1.1, 5, .25, { c0: C(90, 30, 70), c1: C(90, 30, 70), seg: 1 }); blob([cos(b) * 2.2, sin(b) * 2.2, 4.5], .5, .3, C(16, 70, 26)); } }); } })),
  hiacynt: M3(9, 25, r => { basal(r, 6, 19, 2.7, 104, 34, 34, { el: 1, shape: 'strap', bend: -.5 }); if (!FL) return; const e = stem([0, 0, 0], 0, .5, 22, 1.1, C(98, 28, 42)); at(e.p, e.d, () => spike(r, 13, 2.9, 10, 8, 'cup', { taper: .35 })); }),
  szafirek: M3(5, 17, r => { basal(r, 7, 14, .6, 102, 30, 36, { el: .8, shape: 'strap' }); stalks(r, 2, { r0: 1.5, z0: 0, spread: 2, h: 15, drop: 2, jit: 2, w: .4 }, e => at(e.p, e.d, () => spike(r, 5.5, 1, 8, 7))); }),
  przebisnieg: M3(5, 15, r => { basal(r, 6, 11, .9, 130, 16, 40, { el: 1.1, shape: 'strap', bend: -.4 }); stalks(r, 3, { r0: 2, z0: 0, spread: 3, h: 13, drop: 2, jit: 1.5, w: .35 }, e => at(e.p, [e.d[0] * .5, -.3, -1], () => { blob([0, 0, 0], .5, .7, C(110, 34, 34)); for (let j = 0; j < 3; j++) leaf([0, 0, .4], j / 3 * TAU + .5, 1, 3.2, 1.9, { bend: .35, cup: .6, c0: C(90, 12, 90), c1: C(90, 8, 96), shape: 'ovate' }); })); }),
  zawciag: M3(14, 27, r => { grass(r, { n: 300, len: 12, wid: .55, h: 104, s: 26, l: 34, bend: .5, el: .3, r0: 4 }); stalks(r, 17, { r0: 4, z0: 2, spread: 9, h: 23, drop: 7, jit: 4, w: .35, c: C(92, 18, 42) }, e => at(e.p, up(e.d, .8), () => umbel(r, 1.75, 42, { dome: 1, s: .75 }))); }),
  osteospermum: M3(20, 32, r => { mound(r, 420, 18, 20, 5.5, 1.9, 102, 32, 31, { shape: 'lance' }); stalks(r, 24, { r0: 9, spread: 12, h: 27, drop: 9, jit: 4, w: .5 }, e => at(e.p, up(e.d, .8), () => disc({ n: 17, rad: 3.7, wid: 1.05, shape: 'strap', eye: C(262, 34, 30), er: .85 }))); }),
  orlik: M3(22, 62, r => { for (let i = 0; i < 46; i++) { const t = i / 46, a = i * GOLD, e = stem([0, 0, 0], a, 17 * (1 - t) + 2, 9 + t * 19, .45, C(100, 16, 38)); for (let j = -1; j < 2; j++) leaf(e.p, a + j * 1.15, .15 + t * .4, 6.5, 6.2, { bend: -.6, cup: .3, wave: .8, c0: C(128, 18, 33), c1: C(118, 20, 47), shape: 'heart' }); } stalks(r, 13, { r0: 6, spread: 13, h: 57, drop: 16, jit: 8, w: .5, c: C(20, 16, 36) }, (e, i) => at(e.p, norm([Math.cos(i * 2.4) * .7, -.8, .15]), () => { disc({ n: 5, rad: 3.9, wid: 2.1, el: .25, bend: -.35, shape: 'tip', eye: null }); for (let j = 0; j < 5; j++) { leaf([0, 0, .2], (j + .5) / 5 * TAU, .95, 2.5, 1.9, { bend: .3, cup: .6, c0: k(14), c1: C(60, 30, 93), shape: 'petal', seg: 3 }); leaf([0, 0, 0], (j + .5) / 5 * TAU, -.9, 3.4, .5, { bend: -.6, c0: k(-6), c1: k(-14), shape: 'grass', seg: 3 }); } for (let j = 0; j < 12; j++) blob([(r() - .5) * 1.1, (r() - .5) * 1.1, 2.3 + r() * .5], .16, .25, C(50, 85, 55)); })); }),
  ostnica: M3(30, 58, r => { grass(r, { n: 760, len: 46, wid: .38, h: 82, s: 30, l: 46, bend: 1.1, el: .85, r0: 4 }); stalks(r, 34, { r0: 3, z0: 6, spread: 25, h: 48, drop: 16, jit: 8, w: .22, c: C(60, 26, 56), pow: 2.2 }, e => at(e.p, e.d, () => { for (let j = 0; j < 46; j++) leaf([(r() - .5) * .6, (r() - .5) * .6, -11 + j * .3], j * GOLD, 1.1 + r() * .3, 5 + r() * 4, .16, { bend: -.5, c0: k(-6), c1: k(14 + r() * 8), seg: 2, shape: 'grass', cup: 0 }); })); }),
  perukowiec: M3(46, 128, r => { twigs(r, 14, 40, 92, 1.5); cloud(r, [[0, 0, 74, 34, 44], [20, -6, 60, 25, 34], [-20, -4, 64, 25, 34], [4, 10, 92, 24, 32]], 330, (p, n) => at(p, n, () => leaf([0, 0, 0], r() * TAU, .15 + r() * .7, 8.5, 7.6, { bend: -.5, cup: .2, c0: k(-13 + r() * 5), c1: k(-2 + r() * 13), shape: 'ovate', seg: 3, rib: 1.2 })), [k(-22), k(-16)]); tops(r, 11, 34, 112, o => at(o, [0, 0, 1], () => { for (let j = 0; j < 150; j++) { const t = r(), a = r() * TAU, w = (1 - t * .6) * 6; leaf([Math.cos(a) * w * r(), Math.sin(a) * w * r(), t * 13], a, r() * 1.4, 3 + r() * 2, .16, { c0: k(4, 0, -12), c1: k(24, 6, -16), seg: 1, shape: 'grass', cup: 0 }); } }), .55); }),
  katalpa: M3(48, 235, r => { stem([0, 0, 0], 0, 1, 178, 6, C(30, 18, 34), 1.2, 6); cloud(r, [[0, 0, 192, 44, 36]], 330, leafy(86, 40, 40, 17, 14, r, { shape: 'heart', seg: 4 }), [C(92, 34, 20), C(90, 34, 28)]); }),
  'wierzba-hakuro': M3(36, 138, r => { stem([0, 0, 0], 0, 1, 92, 3, C(36, 20, 34), 1.2, 6); cloud(r, [[0, 0, 105, 25, 24]], 420, (p, n) => at(p, n, () => { const b = r(); leaf([0, 0, 0], r() * TAU, .3 + r() * 1, 8.5, 2.3, { bend: -.5, c0: C(92, 26, 44), c1: b < .25 ? C(350, 46, 86) : b < .6 ? C(72, 34, 86) : C(90, 30, 58), seg: 2 }); }), [C(94, 26, 32), C(90, 26, 42)]); if (LV) for (let i = 0; i < 26; i++) { const a = i * GOLD, e = stem([Math.cos(a) * 10, Math.sin(a) * 10, 108], a, 20, 24 - (i % 4) * 7, .4, C(80, 24, 44), 1.2); for (let j = 0; j < 9; j++) leaf(e.f(.35 + j * .08), j * GOLD, .6, 5.5, 1.7, { bend: -.4, c0: C(86, 28, 60), c1: j > 5 ? C(352, 44, 86) : C(70, 36, 86), seg: 2 }); } }),
  ambrowiec: M3(50, 240, r => { stem([0, 0, 0], 0, 1, 180, 6, C(28, 16, 38), 1.2, 6); cloud(r, [[0, 0, 196, 44, 38]], 420, (p, n) => { const a = r() * TAU, b = r(), t = .1 + r() * .5; at(p, norm([n[0], n[1], n[2] + .3]), () => { for (let j = -2; j < 3; j++) leaf([0, 0, 0], a + j * .72, t, 13 - abs(j) * 1.6, 4.2, { bend: -.5, c0: C(104, 32, 24 + b * 5), c1: C(96, 34, 36 + b * 8), seg: 2, shape: 'lance' }); }); }, [C(104, 32, 17), C(100, 32, 24)]); }),
  pieris: M3(34, 66, r => { bush(r, 28, 52, 620, 8, 2.5, 96, 34, 32, { shape: 'lance', bend: -.4 }); tops(r, 26, 28, 53, (o, n) => at(o, up(n, .5), () => { for (let j = 0; j < 7; j++) leaf([0, 0, 0], j * GOLD, .6 + j * .06, 6.5, 2, { bend: -.4, c0: C(20, 44, 42), c1: C(34, 48, 58), shape: 'lance', seg: 2 }); }), .9); tops(r, 16, 30, 57, (o, n) => { for (let q = 0; q < 4; q++) { const a = Math.atan2(n[1], n[0]) + (q - 1.5) * .7, e = stem(o, a, 7, 1, .35, C(30, 30, 44), 2, 4); for (let j = 0; j < 9; j++) { const p = e.f(.2 + j * .09); blob([p[0], p[1], p[2] - 1], .75, 1.05, k(-6), k(3)); } } }, .7); }),
  skimmia: M3(26, 48, r => { bush(r, 23, 36, 480, 8, 3.1, 112, 30, 26, { shape: 'lance', bend: -.35 }); tops(r, 15, 23, 39, (o, n) => at(o, up(n, 1.4), () => { for (let j = 0; j < 95; j++) { const t = j / 95, a = j * GOLD, q = 3.4 * sqrt(1 - t) * (.7 + r() * .3); blob([cos(a) * q, sin(a) * q, t * 7], .55, .6, k(-10 + r() * 6), k(8 + r() * 14)); } }), .7); }),
  'trzmielina-pien': M3(34, 112, r => { stem([0, 0, 0], 0, 1, 74, 2.4, C(34, 16, 46), 1.2, 6); cloud(r, [[0, 0, 86, 27, 20], [-13, 4, 92, 15, 13], [14, -3, 93, 15, 13]], 210, (p, n) => at(p, n, () => leaf([0, 0, 0], r() * TAU, .3 + r(), 7.5, 3.6, { bend: -.3, c0: C(98, 32, 34), c1: k(r() * 14 - 6), seg: 2 })), [C(88, 34, 34), C(70, 44, 46)]); }),
  perowskia: M3(34, 92, r => { mound(r, 150, 17, 18, 5, 1.8, 112, 10, 52); stalks(r, 34, { r0: 6, spread: 27, h: 68, drop: 14, w: .7, c: C(90, 8, 70), leaves: 5, ll: 6, lw: 1.6, lc: [112, 10, 54] }, e => at(e.p, e.d, () => spike(r, 26, 1.5, 13, 5))); }),
  trzmielina: M3(24, 34, r => { twigs(r, 12, 18, 24, .8, GREEN); mound(r, 620, 21, 27, 5, 2.9, 104, 32, 30, { edge: k(6), cols: [-1, -.55, 0, .55, 1], shape: 'ovate' }); }),
  sadziec: M3(36, 112, r => { stalks(r, 30, { r0: 11, spread: 20, h: 92, drop: 26, w: .9, c: C(330, 14, 24), leaves: 12 }, () => {}); cloud(r, [[0, 0, 52, 31, 44], [-10, -5, 34, 24, 28], [11, -4, 38, 23, 30], [2, 2, 76, 22, 26]], 230, (p, n) => at(p, n, () => { const b = r(), low = p[2] < 70 && b < .5; leaf([0, 0, 0], r() * TAU, .1 + r() * .5, 11, 7, { bend: -.6, cup: .25, c0: low ? C(118, 14, 17) : k(-9), c1: low ? C(112, 16, 26) : k(3 + r() * 6), shape: 'heart', seg: 3, rib: 1.25 }); }), [k(-15), k(-10)]); tops(r, 16, 25, 100, (o, n) => at(o, up(n, 1.2), () => umbel(r, 3.2, 40, { dome: .4, s: .5, dl: 62, core: 0 })), .35); }),
  trzeslica: M3(34, 150, r => { grass(r, { n: 480, len: 50, wid: .8, h: 82, s: 34, l: 38, bend: 1, el: .9, r0: 6 }); stalks(r, 48, { r0: 6, z0: 0, spread: 26, h: 146, drop: 22, jit: 14, w: .34, c: C(52, 34, 52), pow: 1.6 }, e => at(e.p, e.d, () => { for (let j = 0; j < 40; j++) { const t = j / 40; leaf([0, 0, -34 + t * 36], j * GOLD, 1.25, 4.4 * (1 - t * .6), .45, { c0: k(-12), c1: k(4 + r() * 10), seg: 1 }); } })); }),
  proso: M3(32, 160, r => { grass(r, { n: 240, len: 74, wid: 1.4, h: 84, s: 30, l: 38, bend: .9, el: 1.1, r0: 7 }); if (LV) for (let i = 0; i < 26; i++) { const a = i * GOLD, e = stem([cos(a) * 5, sin(a) * 5, 0], a, 9, 122 - (i % 5) * 7, .6, C(72, 28, 42), 1.5, 6); for (let j = 0; j < 6; j++) leaf(e.f(.25 + j * .12), a + j * 2.4, 1.05, 34, 1.4, { bend: -.9, cup: .3, c0: C(86, 28, 30), c1: C(74, 30, 46), seg: 5, shape: 'grass' }); } stalks(r, 24, { r0: 6, z0: 0, spread: 13, h: 146, drop: 18, jit: 12, w: .45, c: C(64, 28, 46) }, e => at(e.p, e.d, () => { for (let j = 0; j < 46; j++) { const t = j / 46, a = j * GOLD, q = (1 - t) * 13 + 2, z = -30 + t * 34; leaf([0, 0, z], a, .7, q, .16, { bend: .3, c0: k(-8), c1: k(6), seg: 2, shape: 'grass', cup: 0 }); blob([cos(a) * q * .75, sin(a) * q * .75, z + q * .7], .38, .6, k(-6), k(10)); } })); }),
  imperata: M3(20, 46, r => { for (let i = 0; i < 210; i++) { const a = i * GOLD + r(), q = sqrt(r()) * 7, b = r(); leaf([cos(a) * q, sin(a) * q, 0], a, 1.05 + r() * .45, 36 + r() * 14, 1.15, { bend: -.35 - r() * .4, cup: .4, c0: C(84, 34, 34), c1: b < .14 ? C(76, 36, 46) : k(-4 + r() * 14), seg: 6, shape: 'grass', rib: 1.2 }); } }),
  drzaczka: M3(22, 48, r => { grass(r, { n: 420, len: 26, wid: .6, h: 90, s: 28, l: 38, bend: .9, el: .6, r0: 5 }); stalks(r, 34, { r0: 5, z0: 0, spread: 16, h: 44, drop: 12, jit: 8, w: .25, c: C(60, 26, 48) }, e => at(e.p, e.d, () => { for (let j = 0; j < 14; j++) { const a = j * GOLD, q = 1 + (14 - j) * .26, z = -9 + j * .75; leaf([0, 0, z], a, .5, q, .12, { bend: -.3, c0: k(-10), c1: k(-4), seg: 1, cup: 0 }); blob([cos(a) * q, sin(a) * q, z + .2], .36, .62, k(-16), k(-2)); } })); }),
  mieczyk: M3(12, 108, r => { for (let i = 0; i < 8; i++) leaf([(i - 3.5) * .9, (r() - .5) * 2, 0], i % 2 ? .1 : PI - .1, 1.42 - i * .03, 62 + r() * 12, 3, { bend: -.15, cup: .1, c0: C(104, 28, 28), c1: C(98, 32, 40), shape: 'grass', seg: 5 }); if (!FL) return; const e = stem([0, 0, 0], 4.6, 4, 102, 1.2, GREEN, 1.6, 8); for (let j = 0; j < 14; j++) { const t = .52 + j * .034, p = e.f(t), s = j > 10 ? .4 : 1 - j * .04, a = -PI / 2 + (j % 2 ? .55 : -.55); at([p[0] + cos(a) * 2, p[1] + sin(a) * 2, p[2]], norm([cos(a), sin(a), .35]), () => disc({ n: 6, rad: 5.4 * s, wid: 3.8 * s, el: .65, bend: -.8, shape: 'ovate', eye: k(22), er: .8 * s })); } }),
});
const SIMILAR = { krzew: 'krzewuszka', roza: 'roza-rabatowa', bylina: 'aster', trawa: 'turzyca', cebulowe: 'tulipan', pnacze: 'powojnik-pozny', drzewo: 'jablon-ozdobna', iglak: 'tuja' };
function hsl(hex) { const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255), x = max(r, g, b), n = min(r, g, b), d = x - n, l = (x + n) / 2; return [d ? 60 * (x === r ? ((g - b) / d + 6) % 6 : x === g ? (b - r) / d + 2 : (r - g) / d + 4) : 0, d ? d / (1 - abs(2 * l - 1)) * 100 : 0, l * 100]; }

/* ---------- Oświetlenie ---------- */
const SS = 2, EL = 40 * PI / 180, SE = sin(EL), CE = cos(EL), SUN = norm([-.62, -.34, 1]);
// Kontekst powstaje przy pierwszym użyciu i odnawia się, gdy telefon go zabierze.
let GPU = null; const gpu = () => { if (!GPU || GPU.gl.isContextLost()) try { GPU = makeGpu(); } catch (e) { console.error(e); GPU = null; } return GPU; };
function makeGpu() {
  const cv = document.createElement('canvas'); cv.width = cv.height = 1400; const gl = cv.getContext('webgl2', { antialias: true, alpha: true, premultipliedAlpha: true, preserveDrawingBuffer: true }); if (!gl) return null;
  const prog = (vs, fs) => { const p = gl.createProgram(); for (const [k, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const h = gl.createShader(k); gl.shaderSource(h, '#version 300 es\nprecision highp float;\n' + s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(h)); gl.attachShader(p, h); } ['p', 'n', 'c'].forEach((a, i) => gl.bindAttribLocation(p, i, a)); gl.linkProgram(p); return { p, u: n => gl.getUniformLocation(p, n) }; };
  const main = prog(`in vec3 p,n,c; uniform mat4 V,L; out vec3 P,N,K; out vec3 Q; void main(){P=p;N=n;K=c;Q=(L*vec4(p+normalize(n)*.18,1.)).xyz*.5+.5;gl_Position=V*vec4(p,1.);}`,
    `in vec3 P,N,K,Q; uniform vec3 sun,eye; uniform vec2 R; uniform highp sampler2DShadow sh; out vec4 o;
    void main(){ vec3 n=normalize(N); if(dot(n,eye)<0.) n=-n; float s=0.; for(int i=-1;i<2;i++) for(int j=-1;j<2;j++) s+=texture(sh,vec3(Q.xy+vec2(i,j)*.0011,Q.z-.0035)); s/=9.;
      float k=length(vec2(length(P.xy)/R.x,P.z/R.y)), ao=mix(.3,1.,smoothstep(.1,.95,k)); float d=dot(n,sun), lit=max(d,0.)*.85+.12*max(d+.4,0.), thru=max(-d,0.)*.5;
      vec3 light=vec3(1.,.95,.84)*2.15*s*lit + vec3(1.02,1.08,.62)*1.5*s*thru + mix(vec3(.26,.24,.17),vec3(.62,.74,.86),n.z*.5+.5)*.82*ao;
      vec3 h=normalize(sun+eye); vec3 c=K*light+vec3(1.,.97,.9)*pow(max(dot(n,h),0.),28.)*.045*s; c=c/(1.+c*.22); o=vec4(pow(c,vec3(1./2.2)),1.); }`);
  const flat = prog(`in vec3 p,n,c; uniform mat4 V; uniform vec3 sun; uniform float drop; void main(){vec3 q=drop>.5?p-sun*(p.z/sun.z):p; gl_Position=V*vec4(q,1.);}`, 'out vec4 o; void main(){o=vec4(0.,0.,0.,1.);}');
  const vb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vb); [0, 1, 2].forEach(i => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 3, gl.FLOAT, false, 36, i * 12); });
  const N = 2048, tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, N, N); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE); for (const f of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, f, gl.LINEAR); for (const f of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, f, gl.CLAMP_TO_EDGE);
  const fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, tex, 0); gl.drawBuffers([gl.NONE]); gl.enable(gl.DEPTH_TEST);
  return { cv, gl, main, flat, fb, N };
}
// Macierz rzutu równoległego: wiersze to osie ekranu, zakresy to okno widoku.
const ortho = (x, y, z, b) => { const row = (a, lo, hi) => { const k = 2 / (hi - lo); return [a[0] * k, a[1] * k, a[2] * k, -(hi + lo) / (hi - lo)]; }, r = [row(x, b[0], b[1]), row(y, b[2], b[3]), row(z, b[4], b[5]), [0, 0, 0, 1]]; return new Float32Array([0, 1, 2, 3].flatMap(i => r.map(q => q[i]))); };
const SX = [1, 0, 0], camera = (el, sun) => { const lx = norm(cross([0, 0, 1], sun)); return { SY: [0, sin(el), cos(el)], EYE: [0, -cos(el), sin(el)], SUN: sun, LX: lx, LY: cross(sun, lx) }; };
// SIDE to widok rabaty 3D. ABOVE to plan: prawie z góry, światło z lewego tylnego rogu.
const SIDE = {}, sideAt = el => SIDE[el] ||= camera(el * PI / 180, SUN), ABOVE = camera(66 * PI / 180, norm([-.6, .42, 1]));
const span = (a, data, f = q => q) => { let lo = 1e9, hi = -1e9; for (let i = 0; i < data.length; i += 9) { const p = f([data[i], data[i + 1], data[i + 2]]), d = p[0] * a[0] + p[1] * a[1] + p[2] * a[2]; if (d < lo) lo = d; if (d > hi) hi = d; } return [lo - .6, hi + .6]; };
const SPR = {};
const modelOf = p => Object.hasOwn(ART, p.species) ? p.species : SIMILAR[p.group] || 'aster';
// Duże rośliny dostają mniejszą rozdzielczość i dwie odmiany zamiast czterech.
const big = id => ART[id].H > 90 || ART[id].R > 44;
// Usuwa obrazki narysowane dla kąta el, gdy rabata została pochylona inaczej.
const forget = el => { for (const k of Object.keys(SPR)) if (SPR[k].el === el) release(k); };
// Zostawia tylko obrazki z podanego zbioru.
const only = set => { for (const k of Object.keys(SPR)) if (!set.has(k)) release(k); };
const release = key => { const s = SPR[key]; if (s) { s.c.width = s.sh.c.width = 0; delete SPR[key]; } };
// above: obrazek na plan, wyśrodkowany, z miękkim cieniem i bez zapisywania w pamięci.
// el: kąt patrzenia w stopniach (zwykle 40). st: 0 kwitnie, 1 same liście, 2 jesień, 3 bez liści.
const autumn = (id, dry) => { const d = id.length * 7 % 5 * 5, woody = !['bylina', 'cebulowe'].includes(CATALOG.find(c => c.id === id).group); return dry ? (h, s, l) => [42 + (h - 90) * .1, s * 1.15 + 6, min(80, l * 1.55)] : woody ? (h, s, l) => [14 + d + (h - 55) * .2, min(80, s * 2.1), l * 1.3] : (h, s, l) => [40 + (h - 90) * .2, s * 1.25, l * 1.2]; };
function sprite(id, v, color, above, el = 40, st = 0) {
  const { SY, EYE, SUN, LX, LY } = above ? ABOVE : sideAt(el);
  if (big(id)) v %= 2; const own = CATALOG.find(c => c.id === id).color, col = /^#[0-9a-f]{6}$/i.test(color || '') ? color.toLowerCase() : own, key = id + v + col + '@' + el + '~' + st; if (!above && SPR[key]) return SPR[key];
  const g = gpu(); if (!g) return null; const S = above ? min(5, 330 / (ART[id].H * .4 + ART[id].R * 2)) : min(4, 640 / (ART[id].H * .8 + ART[id].R)); K = hsl(col); TINT = null;
  if (!ART[id].any && col !== own) { const o = hsl(own); TINT = [K[0] - o[0], min(2, K[1] / max(5, o[1])), K[2] - o[2]]; }
  buf = []; T = ID; 
  const dry = st === 2 && CATALOG.find(c => c.id === id).group === 'trawa'; FL = !st || dry; LV = st !== 3; AUT = st === 2 ? autumn(id, dry) : null;
  if (st === 1 && id === 'winobluszcz') K = [102, 32, 32]; if (st === 2 && (id === 'klon-palmowy' || id === 'berberys')) K = [12, 72, 42];
  try { ART[id].draw(rnd(v * 977 + id.length * 131 + id.charCodeAt(0)), v); } finally { FL = LV = true; AUT = null; } const data = new Float32Array(buf), n = data.length / 9; buf = [];
  const { cv, gl, main, flat, fb, N } = g, back = times(EYE, -1), sunBack = times(SUN, -1), L = ortho(LX, LY, sunBack, [...span(LX, data), ...span(LY, data), ...span(sunBack, data)]);
  gl.bufferData(gl.ARRAY_BUFFER, data, gl.STREAM_DRAW);
  gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.viewport(0, 0, N, N); gl.clear(gl.DEPTH_BUFFER_BIT); gl.useProgram(flat.p); gl.uniformMatrix4fv(flat.u('V'), false, L); gl.uniform1f(flat.u('drop'), 0); gl.drawArrays(gl.TRIANGLES, 0, n); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  const shot = (box, res, blur, draw) => { const w = Math.ceil((box[1] - box[0]) * res), h = Math.ceil((box[3] - box[2]) * res), k = min(SS, cv.width / w, cv.height / h), W2 = Math.round(w * k), H2 = Math.round(h * k), pad = blur * 3; gl.viewport(0, 0, W2, H2); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); draw(ortho(SX, SY, back, box)); const c = document.createElement('canvas'); c.width = w + pad * 2; c.height = h + pad * 2; const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; if (blur) x.filter = `blur(${blur}px)`; x.drawImage(cv, 0, cv.height - H2, W2, H2, pad, pad, w, h); return { c, res, ax: -box[0] * res + pad, ay: box[3] * res + pad }; };
  const z = span(back, data), body = shot([...span(SX, data), ...span(SY, data), ...z], S, 0, V => { gl.useProgram(main.p); gl.uniformMatrix4fv(main.u('V'), false, V); gl.uniformMatrix4fv(main.u('L'), false, L); gl.uniform3fv(main.u('sun'), SUN); gl.uniform3fv(main.u('eye'), EYE); gl.uniform2f(main.u('R'), ART[id].R, ART[id].H); gl.drawArrays(gl.TRIANGLES, 0, n); });
  if (above) { const c = document.createElement('canvas'), q = 9, x = c.getContext('2d'); c.width = body.c.width + q * 2; c.height = body.c.height + q * 2; x.shadowColor = '#140a04b0'; x.shadowBlur = 7; x.shadowOffsetX = 4; x.shadowOffsetY = 5; x.drawImage(body.c, q, q); return { c, w: c.width / S, h: c.height / S }; }
  const drop = p => [p[0] - SUN[0] * p[2] / SUN[2], p[1] - SUN[1] * p[2] / SUN[2], 0];
  body.sh = shot([...span(SX, data, drop), ...span(SY, data, drop), -400, 400], 1.5, 2, V => { gl.useProgram(flat.p); gl.uniformMatrix4fv(flat.u('V'), false, V); gl.uniform3fv(flat.u('sun'), SUN); gl.uniform1f(flat.u('drop'), 1); gl.drawArrays(gl.TRIANGLES, 0, n); }); body.tri = n / 3; body.key = key; body.el = el;
  return SPR[key] = body;
}
const EVER = ['bukszpan', 'rozanecznik', 'wrzos', 'lawenda', 'bergenia', 'barwinek', 'ciemiernik', 'kostrzewa', 'turzyca', 'zurawka', 'floks-plozacy', 'pieris', 'skimmia', 'ostrokrzew', 'trzmielina', 'trzmielina-pien'], blooms = p => p.id ? p.bloom || [] : species(p.species)?.bloom || [];
// Zwraca [wygląd, wzrost]. Wygląd: 0 kwitnie, 1 liście, 2 jesień, 3 bez liści, -1 nie widać nad ziemią.
function season(p, m) {
  if (!m) return [0, 1]; const id = p.species, g = species(id)?.group || p.group, bl = blooms(p); if (bl.includes(m) || g === 'iglak') return [0, 1]; if (EVER.includes(id)) return [1, 1];
  if (EARLY.includes(id)) { const own = species(id).bloom, a = Math.min(...own), b = Math.max(...own); return m === a - 1 ? [1, .6] : m >= a && m <= b + 1 ? [1, 1] : [-1, 1]; }
  if (g === 'cebulowe') return m < 5 || m > 10 ? [-1, 1] : [m === 10 ? 2 : 1, m === 5 ? .45 : m === 6 ? .75 : 1];
  if (g === 'trawa') return m < 3 || m > Math.max(9, ...bl) || bl.length && m > Math.max(...bl) ? [2, 1] : m === 3 ? [-1, 1] : [1, m === 4 ? .4 : m === 5 ? .7 : 1];
  if (['krzew', 'roza', 'pnacze', 'drzewo'].includes(g)) return m > 3 && m < 10 ? [1, 1] : m === 10 ? [2, 1] : [3, 1];
  return m > 3 && m < 10 ? [1, m === 4 ? .5 : m === 5 ? .8 : 1] : m === 10 ? [2, 1] : m === 11 ? [2, .8] : [-1, 1];
}
return { rnd, ART, season, sprite, modelOf, release, forget, only, ready: () => !!gpu() };
})();
