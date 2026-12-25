'use strict';
// Kod QR z krótkim adresem: tryb bajtowy, korekcja M, wersje 1–6 (do 106 bajtów). Działa bez internetu.
const QR = (() => {
  // [bajty korekcji w bloku, liczba bloków, bajty danych w bloku]
  const SPEC = [[10, 1, 16], [16, 1, 28], [26, 1, 44], [18, 2, 32], [24, 2, 43], [16, 4, 27]];
  const EXP = [], LOG = []; for (let i = 0, x = 1; i < 255; i++) { EXP[i] = x; LOG[x] = i; x <<= 1; if (x > 255) x ^= 0x11d; }
  const mul = (a, b) => a && b ? EXP[(LOG[a] + LOG[b]) % 255] : 0;
  // Reszta z dzielenia Reeda-Solomona.
  function rest(data, n) {
    let g = [1]; for (let i = 0; i < n; i++) { const h = [...g, 0]; g.forEach((c, j) => { h[j + 1] ^= mul(c, EXP[i]); }); g = h; }
    const r = Array(n).fill(0); for (const b of data) { const f = b ^ r.shift(); r.push(0); for (let i = 0; i < n; i++) r[i] ^= mul(g[i + 1], f); } return r;
  }
  const format = mask => { let r = mask; for (let i = 0; i < 10; i++) r = r << 1 ^ (r >> 9) * 0x537; return (mask << 10 | r) ^ 0x5412; };
  const MASK = [(x, y) => (x + y) % 2, (x, y) => y % 2, x => x % 3, (x, y) => (x + y) % 3, (x, y) => ((x / 3 | 0) + (y / 2 | 0)) % 2, (x, y) => x * y % 2 + x * y % 3, (x, y) => (x * y % 2 + x * y % 3) % 2, (x, y) => ((x + y) % 2 + x * y % 3) % 2];
  function words(text) {
    const bytes = [...new TextEncoder().encode(text)], v = SPEC.findIndex(([, n, k]) => n * k >= bytes.length + 2); if (v < 0) throw new Error('Za długi adres');
    const [ec, n, k] = SPEC[v], bits = []; const add = (x, l) => { for (let i = l - 1; i >= 0; i--) bits.push(x >> i & 1); }; add(4, 4); add(bytes.length, 8); bytes.forEach(b => add(b, 8)); add(0, Math.min(4, n * k * 8 - bits.length)); while (bits.length % 8) bits.push(0);
    const d = []; for (let i = 0; i < bits.length; i += 8) d.push(parseInt(bits.slice(i, i + 8).join(''), 2)); for (let p = 0; d.length < n * k; p++) d.push(p % 2 ? 0x11 : 0xec);
    const D = Array.from({ length: n }, (_, i) => d.slice(i * k, i * k + k)), E = D.map(b => rest(b, ec)), out = [];
    for (let i = 0; i < k; i++) for (const b of D) out.push(b[i]); for (let i = 0; i < ec; i++) for (const b of E) out.push(b[i]); return { v: v + 1, out };
  }
  function faults(m) {
    const n = m.length; let s = 0, dark = 0; const T = m[0].map((_, x) => m.map(r => r[x]));
    for (const g of [m, T]) for (const r of g) { let run = 1; for (let i = 1; i <= n; i++) if (r[i] === r[i - 1]) run++; else { if (run > 4) s += run - 2; run = 1; } const t = '0000' + r.join('') + '0000'; for (let i = 0; i + 11 <= t.length; i++) { const w = t.slice(i, i + 11); if (w === '10111010000' || w === '00001011101') s += 40; } }
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { dark += m[y][x]; if (x && y && m[y][x] === m[y - 1][x] && m[y][x] === m[y][x - 1] && m[y][x] === m[y - 1][x - 1]) s += 3; }
    return s + Math.floor(Math.abs(dark / n / n * 20 - 10)) * 10;
  }
  // Tablica wierszy z 0 i 1.
  function make(text) {
    const { v, out } = words(text), n = 17 + 4 * v, base = Array.from({ length: n }, () => Array(n).fill(0)), fix = base.map(r => r.slice());
    const set = (m, x, y, b) => { if (x >= 0 && y >= 0 && x < n && y < n) { m[y][x] = b ? 1 : 0; fix[y][x] = 1; } };
    for (let i = 0; i < n; i++) { set(base, 6, i, i % 2 === 0); set(base, i, 6, i % 2 === 0); }
    for (const [cx, cy] of [[3, 3], [n - 4, 3], [3, n - 4]]) for (let y = -4; y < 5; y++) for (let x = -4; x < 5; x++) { const d = Math.max(Math.abs(x), Math.abs(y)); set(base, cx + x, cy + y, d !== 2 && d !== 4); }
    if (v > 1) for (let y = -2; y < 3; y++) for (let x = -2; x < 3; x++) set(base, n - 7 + x, n - 7 + y, Math.max(Math.abs(x), Math.abs(y)) !== 1);
    const sign = (m, f) => { const b = i => f >> i & 1; for (let i = 0; i < 6; i++) set(m, 8, i, b(i)); set(m, 8, 7, b(6)); set(m, 8, 8, b(7)); set(m, 7, 8, b(8)); for (let i = 9; i < 15; i++) set(m, 14 - i, 8, b(i)); for (let i = 0; i < 8; i++) set(m, n - 1 - i, 8, b(i)); for (let i = 8; i < 15; i++) set(m, 8, n - 15 + i, b(i)); set(m, 8, n - 8, 1); };
    sign(base, 0); let i = 0;
    for (let r = n - 1; r > 0; r -= 2) { if (r === 6) r = 5; for (let k = 0; k < n; k++) for (let j = 0; j < 2; j++) { const x = r - j, y = (r + 1 & 2) === 0 ? n - 1 - k : k; if (!fix[y][x]) { if (i < out.length * 8) base[y][x] = out[i >> 3] >> 7 - (i & 7) & 1; i++; } } }
    let best = null; MASK.forEach((f, k) => { const m = base.map((r, y) => r.map((b, x) => fix[y][x] ? b : b ^ (f(x, y) === 0 ? 1 : 0))); sign(m, format(k)); const s = faults(m); if (!best || s < best.s) best = { s, m }; }); return best.m;
  }
  // Rysunek z wymaganym białym marginesem 4 pól.
  function svg(text) { const m = make(text), n = m.length; let d = ''; m.forEach((r, y) => { for (let x = 0; x < n; x++) if (r[x]) { let w = 1; while (r[x + w]) w++; d += `M${x} ${y}h${w}v1h-${w}z`; x += w; } }); return `<svg class="qr" viewBox="-4 -4 ${n + 8} ${n + 8}" shape-rendering="crispEdges" aria-hidden="true"><path fill="#fff" d="M-4-4h${n + 8}v${n + 8}h-${n + 8}z"/><path fill="#000" d="${d}"/></svg>`; }
  return { make, svg, rest, format };
})();
