'use strict';
// Mapa całego ogrodu (Plan, zakładka „Mapa”). Wczytywana przed app.js.
// Jeden wpis w bazie: id „mapa”, wymiary w cm, beds: położenie rabat, things: dom, ścieżki, drzewa i rośliny spoza rabat. x i y to środek.
const Mapa = (() => {
  const KINDS = { sciezka: ['Ścieżka', 0, 100, 0], taras: ['Taras', 1, 400, 300], oczko: ['Oczko wodne', 2, 250, 180], lawka: ['Ławka', 4, 150, 50], zywoplot: ['Żywopłot', 5, 500, 80], roslina: ['Roślina', 6, 0, 0], dom: ['Dom', 7, 1000, 800], altana: ['Altana', 7, 300, 300], pergola: ['Pergola', 7, 400, 350], mur: ['Mur', 4, 600, 30], plot: ['Płot', 4, 600, 12], drzewo: ['Drzewo', 8, 400, 400] };
  // Odmiany wyglądu. Pierwsza jest domyślna.
  const LOOKS = { dom: [['grafit', 'Dach grafitowy'], ['ceglasty', 'Dach ceglasty'], ['braz', 'Dach brązowy']], taras: [['deska', 'Deski'], ['kostka', 'Kostka'], ['plyty', 'Płyty kamienne'], ['zwir', 'Żwir']], altana: [['altana', 'Altana'], ['schowek', 'Schowek na narzędzia'], ['drewutnia', 'Drewutnia']], pergola: [['belki', 'Pergola z belek'], ['luk', 'Łuk z kratką']], sciezka: [['zwir', 'Żwir'], ['piasek', 'Piasek'], ['kostka', 'Kostka'], ['plyty', 'Płyty kamienne']], drzewo: [['lisciaste', 'Liściaste'], ['klon', 'Klon czerwony'], ['sosna', 'Sosna'], ['kolumna', 'Kolumnowe'], ['formowane', 'Formowane'], ['krzew', 'Krzew'], ['kula', 'Kula na pniu'], ['purpurowy', 'Krzew purpurowy']], mur: [['tynk', 'Biały tynk'], ['gabion', 'Gabion'], ['pnacze', 'Gabion z pnączem'], ['ceglany', 'Czerwona cegła'], ['kamien', 'Kamień']], plot: [['sztachety', 'Drewniany'], ['metal', 'Metalowy'], ['lamele', 'Pełny z brązowych lameli']] };
  let d3 = ''; // '' nie wczytano, 'load' trwa, 'ok' działa, 'no' brak WebGL i zostaje prosty rysunek
  const ZOOM = [1, 1.6, 2.4, 3.6]; let edit = false, sel = '', zoom = 0, past = [], pen = null, hold = null, seat = [0, 0], one = '', tu = '', homed = false, flight = 0, month = 0, night = false, wheel = false, turning = 0;
  const map = () => { const m = items.get('mapa'); return m && !m.deleted ? m : null; }, lim = (v, a, b) => Math.max(a, Math.min(b, v)), n1 = v => (+v).toFixed(1);
  const bedOf = p => { const b = items.get(p.id); return b && !b.deleted && b.type === 'bed' ? b : null; }, plantOf = t => { const p = items.get(t.plant); return p && !p.deleted && p.type === 'plant' ? p : null; };
  const live = m => m.things.filter(t => t.kind !== 'roslina' || plantOf(t)), placed = m => m.beds.filter(bedOf), unplaced = m => beds().filter(b => !m.beds.some(p => p.id === b.id));
  const find = (m, id) => m.beds.find(p => p.id === id && bedOf(p)) || live(m).find(t => t.id === id);
  const nameOf = t => t.kind ? t.kind === 'roslina' ? plantOf(t).name : KINDS[t.kind][0] : bedOf(t).name;
  // Szerokość i wysokość po obrocie.
  const boxed = t => { const b = t.kind ? null : bedOf(t); let w = b ? b.w + 20 : t.w, h = b ? b.h + 20 : t.h; if (t.kind === 'drzewo') h = w; if (t.kind === 'roslina') w = h = Math.max(60, gapOf(plantOf(t))); if (t.kind === 'sciezka') { const o = boxOf(t.pts); w = o.w + t.w; h = o.h + t.w; } const a = (t.r || 0) * Math.PI / 180, c = Math.abs(Math.cos(a)), s = Math.abs(Math.sin(a)); return { w: w * c + h * s, h: w * s + h * c, w0: w, h0: h }; };

  /* ---------- Rysunek ---------- */
  const track = pts => pts.length < 3 ? 'M' + pts.map(p => p.map(n1).join(' ')).join('L') : `M${pts[0].map(n1).join(' ')}` + pts.slice(1, -1).map((p, i) => { const q = pts[i + 2], e = i === pts.length - 3 ? q : [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]; return `Q${p.map(n1).join(' ')} ${e.map(n1).join(' ')}`; }).join('');
  function look2(t) {
    const w = t.w, h = t.h, x = -w / 2, y = -h / 2, r = `x="${x}" y="${y}" width="${w}" height="${h}"`;
    if (t.kind === 'dom') { const k = Math.min(w, h) / 2, a = w >= h ? [[x + k, 0], [-x - k, 0]] : [[0, y + k], [0, -y - k]], P = (...p) => p.map(q => q.map(n1).join(' ')).join('L'), [L, R] = a, A = [x, y], B = [-x, y], C = [-x, -y], D = [x, -y]; return `<rect ${r} fill="#2a201a" opacity=".25" transform="translate(14 20)"/>` + (w >= h ? [[P(A, B, R, L), '#c26a4d'], [P(B, C, R), '#a95339'], [P(C, D, L, R), '#94452e'], [P(D, A, L), '#b65f44']] : [[P(A, B, L), '#c26a4d'], [P(B, C, R, L), '#a95339'], [P(C, D, R), '#94452e'], [P(D, A, L, R), '#b65f44']]).map(([d, c]) => `<path d="M${d}Z" fill="${c}" stroke="#7d3a27" stroke-width="4" stroke-linejoin="round"/>`).join('') + `<rect x="${n1(-w * .28)}" y="${n1(-h * .2)}" width="70" height="60" fill="#e6d3bd" stroke="#7d3a27" stroke-width="4"/>`; }
    if (t.kind === 'altana') return `<rect ${r} fill="#2a201a" opacity=".22" transform="translate(10 14)"/>` + [[x, y, -x, y, '#8d9a86'], [-x, y, -x, -y, '#74826e'], [-x, -y, x, -y, '#65735f'], [x, -y, x, y, '#818e7a']].map(([a, b, c, d, f]) => `<path d="M${a} ${b}L${c} ${d}L0 0Z" fill="${f}" stroke="#4f5b4a" stroke-width="3"/>`).join('');
    if (t.kind === 'taras') { let l = ''; for (let a = x + 60; a < -x; a += 60) l += `M${a} ${y}V${-y}`; for (let a = y + 60; a < -y; a += 60) l += `M${x} ${a}H${-x}`; return `<rect ${r} fill="#dcc7a6" stroke="#b79d78" stroke-width="6"/><path d="${l}" stroke="#c4ab86" stroke-width="3"/>`; }
    if (t.kind === 'oczko') return `<ellipse rx="${w / 2}" ry="${h / 2}" fill="#9a9486"/><ellipse rx="${w / 2 - 14}" ry="${h / 2 - 14}" fill="#6fa3b5"/><ellipse cx="${-w * .1}" cy="${-h * .12}" rx="${w * .22}" ry="${h * .14}" fill="#a5cad5" opacity=".7"/><circle cx="${w * .18}" cy="${h * .12}" r="13" fill="#6f9455"/><circle cx="${w * .06}" cy="${h * .22}" r="10" fill="#7fa362"/>`;
    if (t.kind === 'lawka') return `<rect ${r} rx="4" fill="#2a201a" opacity=".25" transform="translate(5 7)"/><rect ${r} rx="4" fill="#b07a48"/><path d="M${x} ${y / 3}H${-x}M${x} ${-y / 3}H${-x}" stroke="#7c5230" stroke-width="4"/>`;
    if (t.kind === 'zywoplot') { const k = Math.min(w, h) / 2, wide = w >= h, n = Math.max(1, Math.round(Math.max(w, h) / (k * 1.5))); return `<rect ${r} rx="${k * .6}" fill="#2a201a" opacity=".22" transform="translate(7 10)"/><rect ${r} rx="${k * .6}" fill="#4d6b3f"/>` + Array.from({ length: n }, (_, i) => { const q = (i + .5) / n; return `<circle cx="${n1(wide ? x + w * q : -k * .12)}" cy="${n1(wide ? -k * .12 : y + h * q)}" r="${n1(k * .72)}" fill="${i % 2 ? '#64854f' : '#5a7a48'}"/>`; }).join(''); }
    if (t.kind === 'drzewo') { const k = w / 2; return `<circle r="${k}" fill="#2a201a" opacity=".2" transform="translate(${n1(k * .14)} ${n1(k * .2)})"/>` + [[0, 0, .82, '#4c6e40'], [-.38, -.3, .5, '#5b8049'], [.36, -.32, .48, '#618850'], [.42, .28, .46, '#54784a'], [-.34, .36, .48, '#507345'], [-.1, -.12, .5, '#6d9559'], [-.2, -.3, .22, '#83aa6c']].map(([a, b, c, f]) => `<circle cx="${n1(a * k)}" cy="${n1(b * k)}" r="${n1(c * k)}" fill="${f}"/>`).join(''); }
    if (t.kind === 'sciezka') { const d = track(t.pts); return `<g fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="${d}" stroke="#c7b48f" stroke-width="${w}"/><path d="${d}" stroke="#e4d6b6" stroke-width="${w * .84}"/></g>`; }
    if (t.kind === 'pergola') { let l = ''; for (let a = x + 20; a < -x; a += 50) l += `M${a} ${y}V${-y}`; return `<path d="${l}M${x} ${y + 15}H${-x}M${x} ${-y - 15}H${-x}" stroke="#b0793f" stroke-width="10"/>`; }
    if (t.kind === 'mur' || t.kind === 'plot') return `<rect ${r} fill="${t.kind === 'plot' ? '#8f6034' : '#d9d4ca'}" stroke="#5d5a55" stroke-width="4"/>`;
    return flower(plantOf(t), 0, 0, 1, 1);
  }
  const flower = (p, x, y, k, v) => { const m = fromTop(p, v), r = gapOf(p) * k * .45; return m ? `<image href="${m.url}" x="${n1(x - m.w * k / 2)}" y="${n1(y - m.h * k / 2)}" width="${n1(m.w * k)}" height="${n1(m.h * k)}"/>` : `<circle cx="${n1(x)}" cy="${n1(y)}" r="${n1(r)}" fill="${esc(p.color)}"/>`; };
  function bedLook(b) {
    const d = pathOf(outline(b)), real = d3 === 'ok', ss = spotsOf(b).sort((a, c) => sizeOf(c) - sizeOf(a)), rich = ss.length <= 90;
    return `<g transform="translate(${-b.w / 2} ${-b.h / 2})">${real ? '' : `<path d="${d}" fill="#2a201a" stroke="#2a201a" stroke-width="20" opacity=".22" transform="translate(6 9)"/><path d="${d}" fill="#553c2d" stroke="#b9814f" stroke-width="20" stroke-linejoin="round" paint-order="stroke"/>`}${ss.map(s => { const p = who(s), k = growOf(s), n = rich ? Math.min(s.n, 7) : 1, r = sizeOf(s) / 2 - gapAt(s) / 2; return Array.from({ length: n }, (_, i) => { const a = i * 2.39996, q = n < 2 ? 0 : r * Math.sqrt((i + .5) / n); return rich ? flower(p, s.x + Math.cos(a) * q, s.y + Math.sin(a) * q, k, i % 2) : `<circle cx="${s.x}" cy="${s.y}" r="${n1(sizeOf(s) * .42)}" fill="${esc(p.color)}"/>`; }).join(''); }).join('')}</g>`;
  }
  // Szerokość rysunku w pikselach: przy powiększeniu 1 cały ogród mieści się na ekranie.
  const wide = m => Math.round(Math.min(innerWidth - 38, 1036, innerHeight * .64 * m.w / m.h) * ZOOM[zoom]);
  function draw(m, spots = places(m)) {
    const u = m.w / wide(m), all = [...m.beds.filter(bedOf).map(p => [3, p]), ...live(m).map(t => [KINDS[t.kind][1], t])].sort((a, b) => a[0] - b[0]);
    const one = ([, t]) => {
      const o = boxed(t), hw = Math.max(o.w0, 44 * u), hh = Math.max(o.h0, 44 * u), c = t.pts ? boxOf(t.pts) : null, cx = c ? c.x + c.w / 2 : 0, cy = c ? c.y + c.h / 2 : 0, zone = t.pts ? `<path class="hit" d="${track(t.pts)}" fill="none" stroke="#0000" stroke-width="${Math.max(t.w, 40 * u)}"/>` : !t.kind && bedOf(t).shape === 'free' ? `<path class="hit" transform="translate(${-bedOf(t).w / 2} ${-bedOf(t).h / 2})" d="${pathOf(outline(bedOf(t)))}" fill="#0000" stroke="#0000" stroke-width="${n1(16 * u)}"/>` : `<rect class="hit" x="${n1(-hw / 2)}" y="${n1(-hh / 2)}" width="${n1(hw)}" height="${n1(hh)}" fill="#0000"/>`;
      const inside = (t.kind ? d3 === 'ok' && t.kind !== 'roslina' ? '' : look2(t) : bedLook(bedOf(t))) + zone + (edit && sel === t.id ? `<rect class="ram" x="${n1(cx - o.w0 / 2 - 8 * u)}" y="${n1(cy - o.h0 / 2 - 8 * u)}" width="${n1(o.w0 + 16 * u)}" height="${n1(o.h0 + 16 * u)}" rx="${n1(8 * u)}"/>` : ''), at = `transform="translate(${n1(t.x)} ${n1(t.y)}) rotate(${t.r || 0})"`, nm = esc(nameOf(t));
      if (edit) return `<g class="mt" data-mt="${esc(t.id)}" tabindex="0" role="button" aria-pressed="${sel === t.id}" aria-label="${nm}. Przesuwają strzałki." ${at}>${inside}</g>`;
      const to = !t.kind ? '#/rabata/' + t.id : t.kind === 'roslina' ? '#/roslina/' + t.plant : ''; return to ? `<a href="${esc(to)}" aria-label="${nm}"><g ${at}>${inside}</g></a>` : `<g ${at}>${t.kind ? look2(t) : ''}</g>`;
    };
    const tags = placed(m).map(p => { const s = nameOf(p), tw = s.length * 6.6 * u, o = boxed(p); return `<text transform="translate(${n1(tw + 12 * u > m.w ? m.w / 2 : lim(p.x, tw / 2 + 6 * u, m.w - tw / 2 - 6 * u))} ${n1(Math.min(m.h - 6 * u, p.y + o.h / 2 + 15 * u))}) scale(${u})" text-anchor="middle">${esc(s)}</text>`; }).join('');
    const pins = edit ? '' : spots.map((s, i) => { const o = boxed(s.t); return `<g class="pin ${s.left ? '' : 'ok'}" transform="translate(${n1(lim(s.t.x + o.w / 2, 14 * u, m.w - 14 * u))} ${n1(lim(s.t.y - o.h / 2, 14 * u, m.h - 14 * u))}) scale(${u})"><circle r="12"/><text text-anchor="middle" dy="4.500">${s.left ? i + 1 : '✓'}</text></g>`; }).join('');
    const five = [100, 200, 500, 1000, 2000, 5000].find(v => v / u > 42) || 10000;
    return `<svg class="ogrod ${edit ? 'uklad' : ''} ${pen ? 'pisze' : ''}" id="mapa" viewBox="0 0 ${m.w} ${m.h}" style="width:${wide(m)}px;aspect-ratio:${m.w}/${m.h}" role="group" aria-label="Mapa ogrodu"><defs><pattern id="trawa" width="120" height="120" patternUnits="userSpaceOnUse"><path d="M20 30l6-14 5 14M80 22l5-12 6 12M50 84l6-14 5 14M104 92l5-12 5 12M12 104l5-12 5 12" fill="none" stroke="#a5bb88" stroke-width="3"/></pattern></defs>${d3 === 'ok' ? '' : `<rect width="${m.w}" height="${m.h}" fill="#b7cb9d"/><rect width="${m.w}" height="${m.h}" fill="url(#trawa)"/>`}${all.map(one).join('')}<g class="opis">${tags}${pins}<g transform="translate(${10 * u} ${m.h - 10 * u}) scale(${u})"><rect x="-6" y="-20" width="${n1(five / u + 12)}" height="26" rx="7" fill="#eef4e2" opacity=".85"/><path class="skala" d="M0 -5V0H${n1(five / u)}V-5"/><text x="${n1(five / u / 2)}" y="-6" text-anchor="middle">${five / 100} m</text></g></g><path id="slad"/></svg>`;
  }

  /* ---------- Scena 3D ---------- */
  // Punkty ścieżki po wygładzeniu: te same łuki co w track().
  const along = pts => { if (pts.length < 3) return pts; const o = [pts[0]]; let a = pts[0]; pts.slice(1, -1).forEach((p, i) => { const q = pts[i + 2], e = i === pts.length - 3 ? q : [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]; for (let k = 1; k <= 8; k++) { const f = k / 8; o.push([0, 1].map(j => (1 - f) ** 2 * a[j] + 2 * f * (1 - f) * p[j] + f * f * e[j])); } a = e; }); return o; };
  const nowMonth = () => new Date().getMonth() + 1, shown = () => month || nowMonth();
  // Czy jest po zachodzie słońca. Bez lokalizacji liczymy dla środka Polski.
  const dark = () => { const c = config(), has = Number.isFinite(c.lat) && Number.isFinite(c.lon), s = sun(has ? c.lat : 52, has ? c.lon : 19), t = Date.now(); return !!s && (t < s.up || t > s.down); };
  const slim = (p, st, snow) => ({ species: p.species, group: p.group, color: p.color, ...(st ? { st } : {}), ...(snow ? { sn: 1 } : {}) });
  // mo: miesiąc, w jakim pokazać ogród; 0 to lato, gdy wszystko kwitnie.
  function models(m, mo = 0) {
    const snow = [12, 1, 2].includes(mo), leafless = [11, 12, 1, 2, 3].includes(mo) ? 3 : mo === 10 ? 2 : 0;
    let left = 700; const flat = edit, one = t => {
      if (t.kind === 'roslina') { const p = plantOf(t), [st, up] = ROSLINY3D.season(p, mo); return { id: t.id, kind: 'roslina', x: t.x, y: t.y, r: 0, spots: flat || st < 0 ? [] : [{ p: slim(p, st, snow), v: 1, x: 0, z: 0, k: up, r: gapOf(p) / 220 }] }; }
      if (t.kind) return { id: t.id, kind: t.kind, x: t.x, y: t.y, r: t.r, w: t.w, h: t.h, m: t.m, ...(t.kind === 'drzewo' && leafless ? { f: leafless } : {}), ...(t.plan ? { plan: t.plan } : {}), ...(t.pts ? { line: along(t.pts) } : {}) };
      const b = bedOf(t), spots = []; if (!flat) for (const s of spotsOf(b)) { const p = who(s), [st, up] = ROSLINY3D.season(p, mo), k = growOf(s) * up, n = Math.min(s.n, 9, Math.max(1, left)), r = Math.max(0, sizeOf(s) / 2 - gapAt(s) / 2); left -= n; if (left < -200) break; if (st < 0) continue; for (let i = 0; i < n; i++) { const a = i * 2.39996, q = n < 2 ? 0 : r * Math.sqrt((i + .5) / n); spots.push({ p: slim(p, st, snow), v: i % 2, x: (s.x + Math.cos(a) * q - b.w / 2) / 100, z: (s.y + Math.sin(a) * q - b.h / 2) / 100, k, r: gapAt(s) / 220 }); } }
      return { id: t.id, kind: 'rabata', edge: b.edge || '', x: t.x, y: t.y, r: t.r, line: outline(b).map(p => [p[0] - b.w / 2, p[1] - b.h / 2]), spots };
    };
    return [...placed(m), ...live(m)].map(one);
  }
  async function begin() {
    d3 = 'load'; const add = src => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => { s.remove(); no(new Error('Nie wczytano ' + src)); }; document.head.append(s); });
    try { if (!document.createElement('canvas').getContext('webgl2')) throw new Error('Brak WebGL2'); if (typeof THREE !== 'object') await add('three.min.js'); if (typeof ROSLINY3D !== 'object') await script('rosliny3d.js'); if (typeof Mapa3d !== 'object') await add('mapa3d.js'); d3 = 'ok'; } catch (e) { console.warn(e); d3 = 'no'; }
    if (document.querySelector('.mapload')) render(); else if (d3 === 'ok' && document.querySelector('.pole3')) stage(); else if (document.querySelector('.spacer')) render();
  }
  /* ---------- Ogród na ekranie startowym ---------- */
  // Obraz z poprzedniego razu widać od razu, a model wczytuje się w wolnej chwili i raz się powoli porusza.
  const CAM = { yaw: -.5, tilt: .6, zoom: 1.3, x: 0, z: 0, lift: 0 }; let swayed = false;
  const front = () => { if (!map()) return ''; let pic = ''; const n = dark(); try { const [k, v] = (localStorage.getItem(n ? 'ogrod-noc' : 'ogrod-obraz') || '').split(' '); if (+k === nowMonth()) pic = v || ''; } catch { /* bez obrazu */ } if (!/^data:image\/(webp|png);base64,[\w+/=]+$/.test(pic)) pic = ''; if (d3 === 'no' && !pic) return ''; return `<a class="pole3 ${n ? 'noc' : ''}" href="#/plan" data-act="mapshow" aria-label="Otwórz mapę ogrodu">${pic ? `<img src="${pic}" alt="">` : ''}</a>`; };
  function greet(el) {
    const ready = () => { if (!el.isConnected || el.classList.contains('jest') || Mapa3d.stats().jobs) return; el.classList.add('jest'); if (swayed) return; swayed = true; try { const u = Mapa3d.photo(); if (u.length < 9e5) localStorage.setItem(el.classList.contains('noc') ? 'ogrod-noc' : 'ogrod-obraz', nowMonth() + ' ' + u); } catch (e) { console.warn(e); } if (!moving()) return;
      const t0 = performance.now() + 1300, step = t => { const f = lim((t - t0) / 14000, 0, 1), e = document.querySelector('.pole3'); CAM.yaw = -.5 + .55 * Math.sin(2 * Math.PI * f) * Math.sin(Math.PI * f); if (!e || f === 1 || !moving()) { CAM.yaw = -.5; return; } Mapa3d.draw(); requestAnimationFrame(step); }; requestAnimationFrame(step); };
    if (swayed) el.classList.add('jest'); const im = el.querySelector('img'); if (im?.naturalWidth && Math.abs(im.naturalWidth / im.naturalHeight / (el.clientWidth / el.clientHeight) - 1) > .05) im.remove(); Mapa3d.mount(el, false, ready, CAM);
  }
  // Podpisy rabat i roślin nad sceną. Są zwykłymi odnośnikami, więc działają też z klawiatury.
  const mid = t => { const b = !t.kind && bedOf(t); if (!b || b.shape !== 'free') return t; const o = outline(b); let q = { d: near(o, b.w / 2, b.h / 2).d, x: b.w / 2, y: b.h / 2 }; if (q.d > 0) return t; for (let i = 1; i < 24; i++) for (let j = 1; j < 24; j++) { const x = b.w * i / 24, y = b.h * j / 24, d = near(o, x, y).d; if (d > q.d) q = { d, x, y }; } const a = (t.r || 0) * Math.PI / 180, x = q.x - b.w / 2, y = q.y - b.h / 2; return { x: Math.round(t.x + x * Math.cos(a) - y * Math.sin(a)), y: Math.round(t.y + x * Math.sin(a) + y * Math.cos(a)) }; };
  function marks(m, spots) {
    const num = new Map(spots.map((s, i) => [s.t.id, s.left ? [i + 1, ''] : ['✓', 'ok']])), tag = t => { const n = num.get(t.id), b = n ? `<b class="${n[1]}">${n[0]}</b>` : '', nm = esc(nameOf(t)), a = t.kind && !n; return `<${a ? 'a' : 'button'} class="mlab ${t.kind ? 'solo' : n ? 'numer ciasno' : ''}" data-x="${mid(t).x}" data-y="${mid(t).y}" data-up="${t.kind ? .1 : .15}" ${a ? `href="#/roslina/${esc(t.plant)}"` : t.kind ? `data-act="maptu" data-tu="${esc(t.id)}" aria-pressed="${t.id === tu}"` : `data-act="mapgo" data-id="${esc(t.id)}" aria-pressed="${t.id === one}"`} aria-label="${n ? `${n[1] ? 'Zrobione' : n[0]}. ` : ''}${nm}">${b}${b ? '' : '<i></i>'}${t.kind ? '' : `<span>${nm}</span>`}</${a ? 'a' : 'button'}>`; };
    return [...live(m).filter(t => t.kind === 'roslina'), ...placed(m)].map(tag).join('');
  }
  // Miejsca z pracami mają sam numer. Podpis rabaty bez prac staje pod jej środkiem, a gdy tam jest już numer albo inny podpis, nad nim. Gdy nie ma miejsca, zostaje sama kropka.
  const settle = () => {
    const w = document.querySelector('.mapa3'); if (!w) return; const W = w.clientWidth, H = w.clientHeight, [top, low] = bands(w), used = [[0, 0, W, top], [0, H - low, W, H]], pin = a => a.classList.contains('solo') || a.classList.contains('numer'), rank = a => pin(a) ? 0 : a.dataset.id === one ? 1 : 2;
    for (const a of [...w.querySelectorAll('.mlab')].sort((a, b) => rank(a) - rank(b))) {
      const X = +a.dataset.x, Y = +a.dataset.y, up = +a.dataset.up, [x, y] = Mapa3d.project(X, Y, up), put = (px, py) => { a.style.transform = `translate(${px.toFixed(1)}px, ${py.toFixed(1)}px)`; };
      a.hidden = x < -20 || y < -10 || x > W + 20 || y > H + 10 || Mapa3d.covered(X, Y, up); if (a.hidden) continue; if (pin(a)) { used.push([x - 14, y - 14, x + 14, y + 14]); put(x - 22, y - 22); continue; }
      if (!a.wide) { a.classList.remove('ciasno'); a.wide = a.offsetWidth; } const l = lim(x - a.wide / 2, 4, Math.max(4, W - a.wide - 4)), t = [y + 10, y - 44, y - 17].find(t => used.every(u => l > u[2] + 3 || l + a.wide < u[0] - 3 || t > u[3] + 3 || t + 34 < u[1] - 3));
      const dot = t === undefined || a.dataset.id === one; a.classList.toggle('ciasno', dot); if (dot) put(x - 22, y - 22); else { used.push([l, t, l + a.wide, t + 34]); put(l, t); }
    }
  };
  // Ile pikseli mapy zasłaniają przyciski u góry i panel na dole.
  const bands = w => { const b = w.parentNode.querySelector('.mbar'), d = w.parentNode.querySelector('.mdol'); return [b ? b.offsetTop + b.offsetHeight + 6 : 0, d ? w.clientHeight - d.offsetTop + 6 : 0]; };
  function stage() {
    const m = map(), v = document.querySelector('.mapa3'), e = document.querySelector('.warstwy3'), s = document.querySelector('.pole3'), g = document.querySelector('.spacer3'); if (m && g) { Mapa3d.sync(m.w, m.h, models(m, nowMonth()), nowMonth(), false); return Mapa3d.mount(g, true, null); } if (!m || !v && !e && !s) return; const start = !v && !e, mo = e ? 0 : start ? nowMonth() : shown(), n = e ? false : start ? dark() : night; Mapa3d.sync(m.w, m.h, models(m, mo), mo, n); (v || s)?.classList.toggle('noc', n); if (start) return greet(s); if (v && !homed) { homed = true; Object.assign(Mapa3d.eye, home()); } Mapa3d.mount(v || e, !v, v ? settle : null);
  }
  /* ---------- Jedna rabata o różnych porach ---------- */
  // Obrazek samej rabaty na kawałku trawnika w wybranym miesiącu. Obrazki powstają po kolei, tylko gdy ekran pór jest otwarty.
  const shots = new Map(); let studio = Promise.resolve(); const nap = ms => new Promise(ok => setTimeout(ok, ms));
  const shotKey = (b, mo) => [b.id, b.updated, mo, ...spotsOf(b).map(s => items.get(s.plant)?.updated || 0)].join(' ');
  // Przycina puste brzegi, żeby rabata wypełniała obrazek.
  async function trim(u) {
    const im = new Image(); im.src = u; await im.decode(); const W = im.naturalWidth, H = im.naturalHeight, c = document.createElement('canvas'), q = c.getContext('2d', { willReadFrequently: true }); c.width = W; c.height = H; q.drawImage(im, 0, 0); const d = q.getImageData(0, 0, W, H).data; let l = W, t = H, e = 0, f = 0;
    for (let y = 0; y < H; y += 2) for (let x = 0; x < W; x += 2) if (d[(y * W + x) * 4 + 3] > 20) { l = Math.min(l, x); e = Math.max(e, x); t = Math.min(t, y); f = Math.max(f, y); } if (e <= l || f <= t) return u;
    l = Math.max(0, l - 4); t = Math.max(0, t - 4); const w = Math.min(W, e + 6) - l, h = Math.min(H, f + 6) - t; c.width = w; c.height = h; q.drawImage(im, l, t, w, h, 0, 0, w, h); return c.toDataURL('image/webp', .88);
  }
  function portrait(id, mo) {
    const b0 = items.get(id), k0 = shotKey(b0, mo), here = () => location.hash === '#/pory/' + id; if (shots.has(k0)) return Promise.resolve(shots.get(k0));
    return studio = studio.then(async () => {
      if (!here()) return ''; if (!d3) await begin(); while (d3 === 'load') await nap(100); const b = items.get(id); if (d3 !== 'ok' || !here() || !b || b.deleted) return ''; const k = shotKey(b, mo); if (shots.has(k)) return shots.get(k);
      const host = document.createElement('div'); host.className = 'studio'; host.setAttribute('aria-hidden', 'true'); document.body.append(host); const w = b.w + 80, h = b.h + 80, long = b.h > b.w * 1.15;
      try {
        Mapa3d.sync(w, h, models({ w, h, beds: [{ id, x: w / 2, y: h / 2, r: 0 }], things: [] }, mo), mo, false); Mapa3d.mount(host, false, null, { yaw: long ? Math.PI / 2 - .25 : -.25, tilt: .82, zoom: 1, x: 0, z: 0, lift: 0 });
        const t = Date.now(); do { await nap(60); if (!here()) return ''; Mapa3d.draw(); } while (Mapa3d.stats().jobs && Date.now() - t < 20000); await nap(60); if (!here()) return '';
        const u = await trim(Mapa3d.photo()); if (shots.size > 40) shots.clear(); shots.set(k, u); return u;
      } finally { host.remove(); }
    }).catch(e => { console.warn(e); return ''; });
  }
  const eye = f => { f(Mapa3d.eye); Mapa3d.eye.tilt = lim(Mapa3d.eye.tilt, .3, 1.5); Mapa3d.eye.zoom = lim(Mapa3d.eye.zoom, 1, 6); if (Mapa3d.eye.zoom === 1) Mapa3d.eye.x = Mapa3d.eye.z = 0; Mapa3d.draw(); };
  // Widok całego ogrodu. Na wąskim ekranie kamera patrzy bardziej z góry, żeby działka zajęła więcej miejsca.
  function home() { const w = document.querySelector('.mapa3'), tall = w && w.clientWidth < w.clientHeight * .9, [a, b] = w ? bands(w) : [0, 0]; return { yaw: tall ? -.3 : -.5, tilt: tall ? 1.05 : .78, zoom: tall ? 1.12 : 1, x: 0, z: 0, lift: w ? (b - a) / 2 / w.clientHeight : 0 }; }
  function fly(q) {
    const e = Mapa3d.eye, a = { ...e }, turn = ((q.yaw - a.yaw + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI, my = ++flight, t0 = performance.now(), tall = document.querySelector('[data-act=maptop]'); if (tall) tall.textContent = q.tilt > 1.2 ? 'Z ukosa' : 'Z góry';
    const step = t => { if (my !== flight) return; const f = moving() ? lim((t - t0) / 800, 0, 1) : 1, k = f * f * (3 - 2 * f); for (const n of ['x', 'z', 'tilt', 'lift']) e[n] = a[n] + (q[n] - a[n]) * k; e.yaw = a.yaw + turn * k; e.zoom = a.zoom * (q.zoom / a.zoom) ** k; Mapa3d.draw(); if (f < 1) requestAnimationFrame(step); }; step(t0);
  }
  const shut = () => { wheel = false; document.querySelector('[data-act=mapmonth][aria-pressed]')?.setAttribute('aria-pressed', false); };
  // Przybliża rabatę i pokazuje jej panel; pusty id wraca do całego ogrodu.
  // Pasek roślin w panelu rabaty przesuwa się o całe zdjęcia. Strzałki znikają, gdy wszystko widać.
  function rail() {
    const e = document.querySelector('.szyna'), b = document.querySelectorAll('[data-act=mapszyna]'); if (!e || !b.length) return; e.parentNode.classList.remove('caly'); const few = e.scrollWidth - e.clientWidth < 4; e.parentNode.classList.toggle('caly', few); const max = e.scrollWidth - e.clientWidth; b[0].disabled = e.scrollLeft < 4; b[1].disabled = e.scrollLeft > max - 4;
  }
  document.addEventListener('scroll', e => { if (e.target.classList?.contains('szyna')) rail(); }, { capture: true, passive: true }); addEventListener('resize', rail);
  function show(id) {
    const m = map(), d = document.querySelector('.mdol'), w = document.querySelector('.mapa3'), t = id && m && placed(m).find(p => p.id === id); one = t ? id : ''; tu = ''; if (t) shut(); if (!d || !w) return; d.outerHTML = foot(m, places(m)); const n = document.querySelector('.mdol'); hydrate(n); rail(); w.querySelectorAll('.mlab[data-id]').forEach(a => a.setAttribute('aria-pressed', a.dataset.id === one)); press(); n.querySelector(t ? 'h2' : 'button')?.focus({ preventScroll: true });
    if (!t) return fly(home()); const b = bedOf(t), o = outline(b), a = (t.r || 0) * Math.PI / 180, k = Math.max(1, Math.floor(o.length / 14)), pts = o.filter((_, i) => i % k === 0).map(p => { const x = p[0] - b.w / 2, y = p[1] - b.h / 2; return [t.x + x * Math.cos(a) - y * Math.sin(a), t.y + x * Math.sin(a) + y * Math.cos(a)]; }), [hi, lo] = bands(w), H = w.clientHeight;
    fly(Mapa3d.frame(pts, .85, (lo - hi) / 2 / H, .86, Math.max(.25, (H - hi - lo) / H * .9)));
  }
  // Wejście na plan z menu, linku albo zakładki zaczyna od całego ogrodu. Karta ostatniej rabaty wraca tylko przyciskiem Wstecz.
  document.addEventListener('click', e => { if (!e.target.closest?.('a[href="#/plan"], [data-act=ptab]')) return; const was = one || tu || wheel; one = tu = ''; shut(); homed = false; if (was && location.hash === '#/plan' && document.querySelector('.mscena')) show(''); }, true);
  // Numer przy pojedynczej roślinie otwiera jej nazwę i prace na dole mapy; widok ogrodu zostaje na miejscu.
  const press = () => document.querySelectorAll('.mlab[data-tu]').forEach(a => a.setAttribute('aria-pressed', a.dataset.tu === tu));
  function here(id) {
    const was = tu, back = one; tu = id === tu ? '' : id; one = ''; wheel = false; shut(); const m = map(), d = document.querySelector('.mdol'); if (!m || !d) return; d.outerHTML = foot(m, places(m)); hydrate(document.querySelector('.mdol')); press(); document.querySelectorAll('.mlab[data-id]').forEach(a => a.setAttribute('aria-pressed', false)); if (back) fly(home());
    (tu ? document.querySelector('.mdol h2') : [...document.querySelectorAll('.mlab[data-tu]')].find(a => a.dataset.tu === was))?.focus({ preventScroll: true });
  }
  // Jeden palec obraca, dwa przybliżają i przesuwają. Myszą: lewy przycisk obraca, prawy przesuwa.
  const tips = new Map(); let tap = null;
  document.addEventListener('pointerdown', e => { const s = e.target.closest?.('.mapa3'); if (!s || e.target.closest('.mlab') && e.pointerType === 'mouse') return; if (!s.contains(e.target)) return; flight++; tips.set(e.pointerId, [e.clientX, e.clientY]); tap = tips.size === 1 && !e.button && !e.target.closest('.mlab') ? [e.clientX, e.clientY] : null; if (!e.target.closest('.mlab')) s.setPointerCapture(e.pointerId); });
  document.addEventListener('pointermove', e => {
    const p = tips.get(e.pointerId); if (!p) return; const was = [...tips.values()].map(q => [...q]), dx = e.clientX - p[0], dy = e.clientY - p[1]; if (tap && Math.hypot(e.clientX - tap[0], e.clientY - tap[1]) > 8) tap = null; if (tap) return; tips.set(e.pointerId, [e.clientX, e.clientY]); const now = [...tips.values()];
    if (now.length === 1) return eye(v => { if (e.buttons & 2 || e.shiftKey) return Mapa3d.slide(dx, dy); v.yaw -= dx * .007; if (e.pointerType === 'mouse') v.tilt += dy * .006; });
    if (now.length === 2) { const d = q => Math.hypot(q[0][0] - q[1][0], q[0][1] - q[1][1]) || 1; eye(v => { v.zoom *= d(now) / d(was); Mapa3d.slide(dx / 2, dy / 2); }); }
  });
  for (const k of ['pointerup', 'pointercancel']) document.addEventListener(k, e => { if (!tips.delete(e.pointerId)) return; const t = tap; tap = null; if (!t || k !== 'pointerup') return; const m = map(), p = m && Mapa3d.hit(e.clientX, e.clientY); if (!p) return one ? show('') : undefined; const near = Mapa3d.eye.zoom > 2 ? 30 : 60, b = placed(m).find(q => { const o = boxed(q), a = -(q.r || 0) * Math.PI / 180, x = p.x - q.x, y = p.y - q.y; return Math.abs(x * Math.cos(a) - y * Math.sin(a)) < o.w0 / 2 + near / 2 && Math.abs(x * Math.sin(a) + y * Math.cos(a)) < o.h0 / 2 + near / 2; }), r = live(m).filter(q => q.kind === 'roslina').map(q => [Math.hypot(q.x - p.x, q.y - p.y), q]).sort((a, c) => a[0] - c[0])[0]; if (r && r[0] < Math.max(near, boxed(r[1]).w / 2) && !b) location.hash = '#/roslina/' + r[1].plant; else if (b) show(b.id); else if (one) show(''); });
  document.addEventListener('contextmenu', e => { if (e.target.closest?.('.mapa3')) e.preventDefault(); });

  /* ---------- Prace na mapie ---------- */
  function places(m) {
    const now = new Date().getMonth() + 1, tasks = tasksFor(now, yearOf(now)), dry = thirsty(), all = plants();
    return [...placed(m).map(t => { const b = bedOf(t); return { t, ps: all.filter(p => p.place === b.name || b.spots.some(s => s.plant === p.id)) }; }), ...live(m).filter(t => t.kind === 'roslina').map(t => ({ t, ps: [plantOf(t)] }))]
      .map(s => { const ids = new Set(s.ps.map(p => p.id)), kinds = new Set(s.ps.filter(p => !p.quiet).map(p => p.species)), ts = tasks.filter(t => t.own ? t.p && ids.has(t.p.id) : kinds.has(t.p.species)), water = dry.filter(p => ids.has(p.id)); return { ...s, ts, water, left: ts.filter(t => !isDone(t.key)).length + (water.some(p => p.watered !== today()) ? 1 : 0) }; })
      .filter(s => s.ts.length + s.water.length).sort((a, b) => a.t.y - b.t.y);
  }
  // Rabaty i rośliny z mapy jako przystanki spaceru: x i y to punkt wewnątrz rabaty.
  const stops = () => { const m = map(); return !m ? [] : [...placed(m).map(t => { const b = bedOf(t); return { t, ps: plants().filter(p => p.place === b.name || b.spots?.some(s => s.plant === p.id)) }; }), ...live(m).filter(t => t.kind === 'roslina' && !placed(m).some(q => bedOf(q).name === plantOf(t).place)).map(t => ({ t, ps: [plantOf(t)] }))].map(({ t, ps }) => ({ id: t.id, name: nameOf(t), ps, x: mid(t).x, y: mid(t).y, w: m.w, h: m.h })); };
  // Siatka ogrodu z kosztem przejścia. Dom i woda są praktycznie nie do przejścia, mur i płot bardzo drogie, po rabacie idzie się niechętnie.
  let grid = null, paths = new Map();
  function terrain(m) {
    const key = m.updated + ' ' + placed(m).map(t => bedOf(t).updated).join(); if (grid?.key === key) return grid; paths = new Map();
    const q = Math.max(35, Math.max(m.w, m.h) / 70), W = Math.ceil(m.w / q), H = Math.ceil(m.h / q), c = new Float32Array(W * H).fill(1), RULE = { dom: [400, 55], oczko: [400, 30], altana: [400, 25], mur: [90, 12], plot: [90, 12], zywoplot: [90, 5], drzewo: [3, 0], lawka: [6, 10] };
    const put = (t, w, h, cost, pad, test) => { const a = -(t.r || 0) * Math.PI / 180, C = Math.cos(a), S = Math.sin(a), R = Math.hypot(w, h) / 2 + pad; for (let j = Math.max(0, Math.floor((t.y - R) / q)); j < H && j * q <= t.y + R; j++) for (let i = Math.max(0, Math.floor((t.x - R) / q)); i < W && i * q <= t.x + R; i++) { const x = (i + .5) * q - t.x, y = (j + .5) * q - t.y, X = x * C - y * S, Y = x * S + y * C; if (Math.abs(X) < w / 2 + pad && Math.abs(Y) < h / 2 + pad && (!test || test(X, Y))) c[j * W + i] = Math.max(c[j * W + i], cost); } };
    for (const t of live(m)) { const u = RULE[t.kind]; if (u) { const thin = ['mur', 'plot', 'zywoplot'].includes(t.kind); put(t, thin ? Math.max(t.w, q) : t.w, t.kind === 'drzewo' ? t.w : thin ? Math.max(t.h, q) : t.h, ...u); } }
    for (const t of placed(m)) { const b = bedOf(t), o = outline(b); put(t, b.w, b.h, 7, 10, (x, y) => near(o, x + b.w / 2, y + b.h / 2).d > -10); }
    return grid = { key, q, W, H, c };
  }
  // Najtańsze drogi z jednego punktu do wszystkich pól (Dijkstra na kopcu).
  function reach(g, from) {
    const { q, W, H, c } = g, D = new Float64Array(W * H).fill(Infinity), P = new Int32Array(W * H).fill(-1), s = cellOf(g, from), heap = [[0, s]]; D[s] = 0;
    const push = e => { let i = heap.push(e) - 1; while (i) { const p = i - 1 >> 1; if (heap[p][0] <= e[0]) break; heap[i] = heap[p]; i = p; } heap[i] = e; }, pop = () => { const r = heap[0], e = heap.pop(); if (heap.length) { let i = 0; for (;;) { let k = 2 * i + 1; if (k >= heap.length) break; if (k + 1 < heap.length && heap[k + 1][0] < heap[k][0]) k++; if (heap[k][0] >= e[0]) break; heap[i] = heap[k]; i = k; } heap[i] = e; } return r; };
    while (heap.length) { const [d, a] = pop(); if (d > D[a]) continue; const x = a % W, y = (a - x) / W; for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { if (!i && !j || x + i < 0 || y + j < 0 || x + i >= W || y + j >= H) continue; const b = (y + j) * W + x + i, n = d + (c[a] + c[b]) / 2 * Math.hypot(i, j) * q; if (n < D[b]) { D[b] = n; P[b] = a; push([n, b]); } } }
    return { D, P, s };
  }
  const cellOf = (g, p) => lim(Math.floor(p.y / g.q), 0, g.H - 1) * g.W + lim(Math.floor(p.x / g.q), 0, g.W - 1), reachOf = (g, p) => { const k = p.x + ' ' + p.y; if (!paths.has(k)) paths.set(k, reach(g, p)); return paths.get(k); };
  // Kolejność przystanków: najkrótsza trasa bez powrotu, zaczynana od końca bliżej ulicy, czyli dołu mapy.
  function route(all) {
    const m = map(), on = all.filter(s => s.x !== undefined), off = all.filter(s => s.x === undefined); if (!m || on.length < 2) return [...on, ...off].map(s => s.id);
    const g = terrain(m), d = on.map(a => { const e = reachOf(g, a); return on.map(b => e.D[cellOf(g, b)]); }), len = o => o.reduce((a, x, i) => i ? a + d[o[i - 1]][x] : 0, 0); let best = null;
    for (let s = 0; s < on.length; s++) {
      let o = [s]; while (o.length < on.length) { const at = o.at(-1); o.push(on.map((_, i) => i).filter(i => !o.includes(i)).sort((a, b) => d[at][a] - d[at][b])[0]); }
      for (let go = true; go;) { go = false; for (let i = 0; i < o.length - 1; i++) for (let j = i + 1; j < o.length; j++) { const n = [...o.slice(0, i), ...o.slice(i, j + 1).reverse(), ...o.slice(j + 1)]; if (len(n) < len(o) - 1) { o = n; go = true; } } }
      if (!best || len(o) < len(best) - 1) best = o;
    }
    if (on[best[0]].y < on[best.at(-1)].y) best.reverse(); return [...best.map(i => on[i]), ...off].map(s => s.id);
  }
  // Droga między dwoma przystankami jako kilka punktów: prosto, gdzie się da, i bez wchodzenia w ściany.
  function between(a, b) {
    const g = terrain(map()), e = reachOf(g, a), l = [], at = i => [(i % g.W + .5) * g.q, (Math.floor(i / g.W) + .5) * g.q]; for (let i = cellOf(g, b); i >= 0; i = e.P[i]) l.unshift(i); const P = l.map(at); P[0] = [a.x, a.y]; P[P.length - 1] = [b.x, b.y];
    const cost = (p, q) => { const n = Math.max(1, Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / (g.q / 3))); let s = 0; for (let i = 0; i < n; i++) { const f = (i + .5) / n; s += g.c[cellOf(g, { x: p[0] + (q[0] - p[0]) * f, y: p[1] + (q[1] - p[1]) * f })]; } return s / n * Math.hypot(q[0] - p[0], q[1] - p[1]); }, sum = [0]; for (let i = 1; i < P.length; i++) sum.push(sum[i - 1] + cost(P[i - 1], P[i]));
    const o = [P[0]]; let i = 0; while (i < P.length - 1) { let j = P.length - 1; while (j > i + 1 && cost(P[i], P[j]) > (sum[j] - sum[i]) * 1.03) j--; o.push(P[j]); i = j; } return o;
  }
  const pathLine = pts => 'M' + along(pts).map(p => p.map(n1).join(' ')).join('L');
  // Widok z góry z trasą i numerkami. Bez 3D pod spodem zostaje prosty rysunek.
  function ground(l, i, pins) {
    const m = map(); if (!m || !l.length) return ''; const legs = l.slice(1).map((s, k) => `<path class="${k < i ? 'za' : ''}" d="${pathLine(between(l[k], s))}"/>`).join('');
    return `<div class="trasa" style="--k:${(m.w / m.h).toFixed(4)}">${d3 === 'no' ? draw(m, []) : '<div class="spacer3"></div>'}<svg class="slad" viewBox="0 0 ${m.w} ${m.h}" aria-hidden="true"><g class="tlo">${legs}</g><g class="kropki">${legs}</g></svg>${pins}</div>`;
  }
  const wetRow = p => `<li><label><input type="checkbox" data-water="${esc(p.id)}" ${p.watered === today() ? 'checked' : ''}>${ava(p)}<span class="${p.watered === today() ? 'done' : ''}"><strong>${esc(p.name)}</strong>Podlej</span></label></li>`;

  /* ---------- Ekran ---------- */
  // Długie słowo, które nie mieści się pod zdjęciem, dzieli się po sylabie i z łącznikiem.
  const SYL = /([aeiouyąęó][jlłmnńr]?)(?=(?:ch|cz|rz|sz|dz|dź|dż|[bcćdfghjklłmnńprsśtwzźż])[bcćdfghjklłmnńprsśtwzźż]?[aeiouyąęó])/gi;
  const hyph = t => esc(t).split(' ').map(w => w.length < 9 || /[&;]/.test(w) ? w : `<b class="dlugie">${w.replace(SYL, (m, s, i) => i + s.length > 2 && w.length - i - s.length > 2 ? s + '\u00ad' : m)}</b>`).join(' ');
  // Panel na dole mapy: lista rabat albo wybrana rabata z jej roślinami.
  const seasonNote = mo => { const l = [...new Set(plants().filter(p => (p.bloom || []).includes(mo)).map(p => p.name))]; return (l.length ? `${l.length === 1 ? 'Kwitnie' : 'Kwitną'}: ${andList(l)}.` : 'Nic nie kwitnie.') + (mo === 10 ? ' Liście się przebarwiają.' : [12, 1, 2].includes(mo) ? ' Leży śnieg.' : ''); };
  const nameMonth = mo => M[mo][0].toUpperCase() + M[mo].slice(1);
  function turn(mo) { month = mo === nowMonth() ? 0 : mo; const p = document.querySelector('.pora'); if (p) { p.querySelector('h2').textContent = nameMonth(mo); p.querySelector('p').textContent = seasonNote(mo); const r = p.querySelector('input'); r.value = mo; r.setAttribute('aria-valuetext', nameMonth(mo)); p.querySelector('[data-act=mapnow]').disabled = !month; } clearTimeout(turning); turning = setTimeout(() => { if (document.querySelector('.mapa3')) stage(); }, 160); }
  document.addEventListener('input', e => { if (e.target.dataset && 'pora' in e.target.dataset) turn(+e.target.value); });
  function foot(m, spots) {
    if (wheel) { const mo = shown(); return `<section class="mdol karta pora"><header><div><h2 tabindex="-1">${nameMonth(mo)}</h2><p class="soft" aria-live="polite">${esc(seasonNote(mo))}</p></div><button class="small" data-act="mapnow" ${month ? '' : 'disabled'} aria-label="Wróć do bieżącego miesiąca">Teraz</button><button class="round" data-act="mapmonth" aria-label="Zamknij porę roku">×</button></header><input type="range" data-pora min="1" max="12" step="1" value="${mo}" aria-label="Miesiąc" aria-valuetext="${nameMonth(mo)}"><div class="osie" aria-hidden="true">${ALL.map(i => `<span>${MS[i]}</span>`).join('')}</div></section>`; }
    const t = one && placed(m).find(p => p.id === one), left = id => spots.filter(s => s.t.id === id).reduce((a, s) => a + s.left, 0), busy = spots.filter(s => s.left).length, s1 = tu && spots.find(s => s.t.id === tu), jobs = n => n ? `<button class="small" data-act="mapjobs">Do zrobienia: ${n}</button>` : '';
    if (s1) { const txt = [...(s1.water.some(p => p.watered !== today()) ? ['Podlej, jeśli ziemia jest sucha.'] : []), ...s1.ts.filter(x => !isDone(x.key)).map(x => x.text)].join(' '); return `<section class="mdol karta"><header><div><h2 tabindex="-1">${esc(nameOf(s1.t))}</h2><p class="soft skrot">${s1.left ? esc(txt) : 'Wszystko zrobione.'}</p></div><button class="round" data-act="maptu" data-tu="${esc(tu)}" aria-label="Zamknij">×</button></header><div class="row"><a class="btn small" href="#/roslina/${esc(s1.t.plant)}">Karta rośliny</a>${jobs(s1.left)}</div></section>`; }
    if (!t) return `<div class="mdol"><div class="rzad" role="group" aria-label="Rabaty na mapie">${placed(m).map(p => `<button class="small" data-act="mapgo" data-id="${esc(p.id)}">${esc(nameOf(p))}</button>`).join('')}${busy ? `<button class="small" data-act="mapjobs">${busy} ${plural(busy, 'miejsce', 'miejsca', 'miejsc')} z pracami</button>` : ''}</div></div>`;
    const b = bedOf(t), ids = new Set(b.spots.map(s => s.plant)), ps = plants().filter(p => ids.has(p.id) || p.place === b.name), n = spotsOf(b).reduce((a, s) => a + s.n, 0);
    return `<section class="mdol karta"><header><div><h2 tabindex="-1">${esc(b.name)}</h2><p class="soft">${metres(b.w)} × ${metres(b.h)} m, ${n ? pieces(n) : 'jeszcze pusta'}</p></div><button class="round" data-act="mapall" aria-label="Pokaż cały ogród">×</button></header>${ps.length ? `<div class="tor"><button class="zo" data-act="mapszyna" data-k="-1" aria-label="Poprzednie rośliny">‹</button><div class="rzad szyna">${ps.map(p => `<a class="mros" href="#/roslina/${esc(p.id)}">${ava(p)}<span>${hyph(p.name)}</span></a>`).join('')}</div><button class="zo" data-act="mapszyna" data-k="1" aria-label="Następne rośliny">›</button></div>` : ''}<div class="row"><a class="btn main small" href="#/rabata/${esc(b.id)}">Otwórz rabatę</a>${jobs(left(b.id))}</div></section>`;
  }
  function view() {
    if (map() && !d3) begin();
    const m = map(); if (!m) return empty('Narysuj mapę ogrodu', 'Ustaw dom, ścieżki, drzewa i swoje rabaty. Numerki pokażą, gdzie jest coś do zrobienia.', '<button class="main" data-act="mapform">Zacznij mapę</button>');
    const real = d3 === 'ok', spots = edit ? [] : places(m); if (one && !placed(m).some(p => p.id === one)) { one = ''; homed = false; } const t = edit && sel ? find(m, sel) : null, out = unplaced(m);
    const bar = `<div class="mbar">${edit ? `<button class="main small" data-act="mapedit">Gotowe</button><button class="small" data-act="mapadd">Dodaj</button><button class="small zo" data-act="mapundo" aria-label="Cofnij" ${past.length ? '' : 'disabled'}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5 4 10l5 5M4 10h10a6 6 0 0 1 0 12h-3"/></svg></button>` : `<button class="small" data-act="mapedit">Układaj</button>${real ? '<button class="small" data-act="maptop">' + (Mapa3d.eye.tilt > 1.2 ? 'Z ukosa' : 'Z góry') + '</button>' : ''}`}<span></span>${real && !edit ? `<button class="small zo" data-act="mapmonth" aria-label="Pora roku" aria-pressed="${wheel}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 19c0-9 5-14 14-14 0 9-5 14-14 14zM5 19l8-8"/></svg></button><button class="small zo" data-act="mapnight" aria-label="Ogród wieczorem" aria-pressed="${night}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 14.500A8.500 8.500 0 119.500 4a7 7 0 0010.500 10.500z"/></svg></button>` : ''}<div class="zum"><button class="small zo" data-act="mapzoom" data-k="-1" aria-label="Pomniejsz" ${zoom || real && !edit ? '' : 'disabled'}>−</button><button class="small zo" data-act="mapzoom" data-k="1" aria-label="Powiększ" ${zoom < ZOOM.length - 1 || real && !edit ? '' : 'disabled'}>+</button></div></div>`;
    const note = pen ? 'Narysuj ścieżkę palcem, jednym ruchem.' : t ? '' : edit ? 'Przeciągnij element, żeby go przesunąć. Dotknij go, żeby zmienić wielkość albo obrócić.' : '';
    return `${!edit && (real || d3 === 'load') ? `<div class="mscena">${real ? `<div class="mapa3" id="mapa3">${marks(m, spots)}</div>${bar}${foot(m, spots)}` : '<div class="mapload" role="status">Wczytuję model ogrodu…</div>'}</div><p class="soft">Dotknij rabaty, żeby ją przybliżyć. Przeciągnij w bok, żeby obrócić ogród. Dwoma palcami przybliżysz i przesuniesz widok.</p>` : bar + (d3 === 'load' ? '<div class="mapload" role="status">Wczytuję model ogrodu…</div>' : `<div class="mapwrap">${real ? '<div class="warstwy3">' : ''}${draw(m, spots)}${real ? '</div>' : ''}</div>`)}${note ? `<p class="say" role="status">${note}</p>` : ''}${pen ? '<div><button data-act="mappen">Anuluj rysowanie</button></div>' : ''}
    ${t ? panel(t) : ''}${out.length ? `<div class="chips">${out.map(b => `<button class="small" data-act="mapbed" data-id="${esc(b.id)}">Wstaw na mapę: ${esc(b.name)}</button>`).join('')}</div>` : ''}
    ${edit ? (t || pen ? '' : `<div class="row"><button class="small" data-act="mapform">Zmień wielkość ogrodu</button><button class="small danger" data-act="del" data-id="mapa" data-what="mapę ogrodu">Usuń mapę</button></div><p class="soft">Usunięcie mapy nie usuwa rabat ani roślin.</p>`)
      : spots.length ? `<section class="todo mapa"><header><h2>Do zrobienia na mapie</h2>${((n, k) => n ? `<p class="soft">${n} ${plural(n, 'praca', 'prace', 'prac')} w ${k} ${k === 1 ? 'miejscu' : 'miejscach'}</p>` : '')(spots.reduce((a, s) => a + s.left, 0), spots.filter(s => s.left).length)}</header>${spots.map((s, i) => `<h3 data-place="${esc(s.t.id)}"><b class="${s.left ? '' : 'ok'}">${s.left ? i + 1 : '✓'}</b>${esc(nameOf(s.t))}</h3><ul class="tasks">${s.water.map(wetRow).join('')}${s.ts.map(taskRow).join('')}</ul>`).join('')}</section>`
      : `<p class="say">${placed(m).length || live(m).some(t => t.kind === 'roslina') ? 'W tym miesiącu przy roślinach z mapy nie ma prac.' : 'Dotknij „Układaj”, żeby wstawić rabaty i rośliny.'}</p>`}`;
  }
  function panel(t) {
    const num = (k, l, v, a, b) => `<label class="f">${l}<input type="number" inputmode="decimal" data-ms="${k}" min="${a}" max="${b}" step="0.1" value="${v / 100}"></label>`, own = t.kind && t.kind !== 'roslina', looks = LOOKS[t.kind];
    return `<section class="card" id="mpanel"><h2>${esc(nameOf(t))}</h2>${!own ? '' : t.kind === 'drzewo' ? `<div class="two">${num('w', 'Szerokość korony, m', t.w, .5, 20)}</div>` : t.kind === 'sciezka' ? `<div class="two">${num('w', 'Szerokość, m', t.w, .3, 6)}</div>` : `<div class="two">${num('w', 'Długość, m', t.w, .3, 50)}${num('h', 'Szerokość, m', t.h, .3, 50)}</div>`}
    ${looks ? `<label class="f">${t.kind === 'drzewo' ? 'Rodzaj' : t.kind === 'dom' ? 'Dach' : 'Materiał'}<select data-mk>${looks.map(([k, n]) => `<option value="${k}" ${(t.m || looks[0][0]) === k ? 'selected' : ''}>${n}</option>`).join('')}</select></label>` : ''}
    <div class="row">${['drzewo', 'roslina'].includes(t.kind) ? '' : '<button class="small" data-act="mapturn" data-k="-15">Obróć w lewo</button><button class="small" data-act="mapturn" data-k="15">Obróć w prawo</button>'}${own ? '<button class="small" data-act="mapcopy">Powiel</button>' : ''}<button class="small danger" data-act="mapdrop">Zdejmij z mapy</button></div></section>`;
  }
  // Zapamiętuje przewinięcie powiększonej mapy między kolejnymi rysowaniami.
  document.addEventListener('scroll', e => { if (e.target.classList?.contains('mapwrap')) seat = [e.target.scrollLeft, e.target.scrollTop]; }, { capture: true, passive: true });
  function after() { rail(); document.body.classList.toggle('mapa-on', !!document.querySelector('.mscena')); if (d3 === 'ok') stage(); else if (!d3 && document.querySelector('.spacer3')) begin(); else if (!d3 && document.querySelector('.pole3')) { const go = () => { if (d3 || !document.querySelector('.pole3')) return; if (document.getElementById('start') || dlg.open) return setTimeout(go, 400); begin(); }; setTimeout(() => window.requestIdleCallback ? requestIdleCallback(go, { timeout: 1500 }) : go(), 500); } const w = document.querySelector('.mapwrap'); if (w) { [w.scrollLeft, w.scrollTop] = seat; w.addEventListener('touchstart', e => { if (edit && (pen || e.target.closest('[data-mt]'))) e.preventDefault(); }, { passive: false }); } else if (!location.hash.startsWith('#/plan')) { edit = false; sel = ''; pen = null; past = []; } }
  function fresh() { const s = document.getElementById('mapa'), m = map(); if (d3 !== 'ok' || edit) if (s && m && !hold) s.outerHTML = draw(m); }

  /* ---------- Zmiany ---------- */
  let queue = Promise.resolve();
  function change(fn) {
    return queue = queue.catch(() => {}).then(async () => { const was = map(); if (!was) return; const m = structuredClone(was); delete m.demo; if (fn(m) === false) return; past.push(was); if (past.length > 30) past.shift(); await save(m); render(); });
  }
  const bound = (m, t) => { t.x = Math.round(lim(t.x, 0, m.w)); t.y = Math.round(lim(t.y, 0, m.h)); return t; };
  // Wolne miejsce na mapie dla nowej rabaty, a gdy go brak, środek.
  function nestle(m, t) {
    const o = boxed(t), busy = [...placed(m), ...live(m)].filter(x => x !== t && x.id !== t.id && x.kind !== 'sciezka').map(x => [x, boxed(x)]);
    for (let y = o.h / 2 + 60; y <= m.h - o.h / 2; y += 50) for (let x = o.w / 2 + 60; x <= m.w - o.w / 2; x += 50) if (busy.every(([q, b]) => Math.abs(q.x - x) > (b.w + o.w) / 2 + 50 || Math.abs(q.y - y) > (b.h + o.h) / 2 + 90)) return bound(m, Object.assign(t, { x, y }));
    return bound(m, Object.assign(t, middle(m)));
  }
  function middle(m) { const w = document.querySelector('.mapwrap'); if (!w || !zoom) return { x: m.w / 2, y: m.h / 2 }; const u = m.w / wide(m); return { x: (w.scrollLeft + w.clientWidth / 2) * u, y: (w.scrollTop + w.clientHeight / 2) * u }; }
  const act = {
    mapszyna: d => { const e = document.querySelector('.szyna'); e.scrollBy({ left: +d.k * (e.clientWidth + 8), behavior: moving() ? 'smooth' : 'auto' }); },
    mapshow: () => { planTab = 'mapa'; edit = false; }, mapgo: d => show(d.id), maptu: d => here(d.tu), mapnow: () => { turn(nowMonth()); document.querySelector('.pora h2')?.focus({ preventScroll: true }); },
    mapmonth: () => { const on = !wheel; if (on) one = tu = ''; wheel = on; const m = map(); document.querySelector('.mdol').outerHTML = foot(m, places(m)); const b = document.querySelector('.mbar [data-act=mapmonth]'); b.setAttribute('aria-pressed', on); hydrate(document.querySelector('.mdol')); document.querySelectorAll('.mlab[data-id]').forEach(a => a.setAttribute('aria-pressed', false)); press(); (on ? document.querySelector('[data-pora]') : b).focus({ preventScroll: true }); fly(home()); },
    mapnight: () => { night = !night; document.querySelector('[data-act=mapnight]').setAttribute('aria-pressed', night); stage(); }, mapall: () => show(''),
    mapjobs: () => ((one || tu) && document.querySelector(`.todo.mapa h3[data-place="${CSS.escape(one || tu)}"]`) || document.querySelector('.todo.mapa'))?.scrollIntoView({ block: 'start', behavior: moving() ? 'smooth' : 'auto' }),
    mapedit: () => { edit = !edit; sel = tu = ''; pen = null; past = []; render(); $('[data-act=mapedit]').focus({ preventScroll: true }); },
    maptop: () => fly({ ...Mapa3d.eye, tilt: Mapa3d.eye.tilt <= 1.2 ? 1.5 : .78 }),
    mapzoom: d => { flight++; if (d3 === 'ok' && !edit) return eye(v => { v.zoom *= d.k > 0 ? 1.4 : 1 / 1.4; if (v.zoom < 1.05) v.zoom = 1; }); const m = map(), w = document.querySelector('.mapwrap'), a = ZOOM[zoom], c = [w.scrollLeft + w.clientWidth / 2, w.scrollTop + w.clientHeight / 2]; zoom = lim(zoom + Number(d.k), 0, ZOOM.length - 1); const k = ZOOM[zoom] / a; render(); const v = document.querySelector('.mapwrap'); v.scrollLeft = c[0] * k - v.clientWidth / 2; v.scrollTop = c[1] * k - v.clientHeight / 2; $(`[data-act=mapzoom][data-k="${d.k}"]`)?.focus({ preventScroll: true }); },
    mapform: () => { const m = map() || { w: 2000, h: 2500 }, is = !!map(); open(`<form data-form="mapa"><h2>${is ? 'Wielkość ogrodu' : 'Mapa ogrodu'}</h2><p>Podaj wymiary całej działki. Mogą być przybliżone.</p><div class="two"><label class="f">Szerokość, m<input type="number" name="w" required min="3" max="200" step="any" value="${m.w / 100}"></label><label class="f">Długość, m<input type="number" name="h" required min="3" max="200" step="any" value="${m.h / 100}"></label></div>${is ? '' : '<label class="tick"><input type="checkbox" name="dom" checked><span>Wstaw od razu dom</span></label>'}${buttons(is ? 'Zapisz' : 'Utwórz mapę')}</form>`); },
    mapadd: () => { const m = map(), box = k => { const t = { kind: k, x: 0, y: 0, w: KINDS[k][2], h: KINDS[k][3], pts: [[-90, 60], [-30, 10], [30, -10], [90, -60]] }, s = k === 'sciezka' ? 150 : Math.max(t.w, t.h) / 2 * 1.2; if (d3 === 'ok') { Object.assign(t, { id: 'ikona', r: 0 }, k === 'dom' ? { w: 900, h: 700 } : k === 'mur' || k === 'plot' ? { w: 250 } : k === 'zywoplot' ? { w: 220 } : k === 'sciezka' ? { line: along([[-150, 80], [-50, 60], [40, -50], [150, -80]]), w: 80 } : {}); return `<img src="${Mapa3d.icon(t)}" alt="">`; } if (k === 'sciezka') t.w = 50; return `<svg viewBox="${-s} ${-s} ${2 * s} ${2 * s}" aria-hidden="true">${look2(t)}</svg>`; }; open(`<div class="menu mapmenu"><h2>Co dodać?</h2><div class="kafle">${['dom', 'taras', 'sciezka', 'altana', 'pergola', 'oczko', 'drzewo', 'zywoplot', 'mur', 'plot', 'lawka'].map(k => `<button data-act="mapput" data-k="${k}">${box(k)}${KINDS[k][0]}</button>`).join('')}</div>${loose(m).length ? '<button data-act="mapplants">Moja roślina spoza rabat</button>' : ''}<button data-act="bed">Nowa rabata</button><button class="close" data-act="close">Anuluj</button></div>`); },
    mapplants: () => open(`<div class="put"><h2>Która roślina?</h2><div class="legend">${loose(map()).map(p => `<button data-act="mapput" data-k="roslina" data-id="${esc(p.id)}">${ava(p)}<span><strong>${esc(p.name)}</strong><small>${esc(p.place || '')}</small></span></button>`).join('')}</div><button class="x" data-act="close">Anuluj</button></div>`),
    mapput: d => { dlg.close(); if (d.k === 'sciezka') { pen = []; sel = ''; render(); return; } return change(m => { if (m.things.length >= 300) { toast('Na mapie jest już najwięcej elementów'); return false; } const t = { id: uid(), kind: d.k, w: KINDS[d.k][2], h: KINDS[d.k][3], r: 0, ...middle(m), ...(d.id ? { plant: d.id } : {}) }; m.things.push(d.k === 'dom' || d.k === 'roslina' ? nestle(m, t) : bound(m, t)); sel = t.id; }); },
    mapbed: d => change(m => { m.beds = m.beds.filter(p => p.id !== d.id); const t = nestle(m, { id: d.id, x: 0, y: 0, r: 0 }); m.beds.push(t); if (edit) sel = d.id; }),
    mapturn: async d => { await change(m => { const t = find(m, sel); if (!t) return false; if (t.pts) { const a = d.k * Math.PI / 180, c = Math.cos(a), s = Math.sin(a); t.pts = t.pts.map(([x, y]) => [Math.round(x * c - y * s), Math.round(x * s + y * c)]); } else t.r = ((t.r || 0) + Number(d.k) + 360) % 360; }); $(`[data-act=mapturn][data-k="${d.k}"]`)?.focus({ preventScroll: true }); },
    mapcopy: () => change(m => { const t = find(m, sel); if (!t || m.things.length >= 300) return false; const n = bound(m, { ...structuredClone(t), id: uid(), x: t.x + 80, y: t.y + 80 }); m.things.push(n); sel = n.id; }),
    mapdrop: () => change(m => { m.things = m.things.filter(t => t.id !== sel); m.beds = m.beds.filter(t => t.id !== sel); sel = ''; }),
    mapundo: () => queue = queue.then(async () => { const was = past.pop(); if (was) { sel = ''; await save(was, was.demo); render(); } }), mappen: () => { pen = null; render(); },
  };
  const loose = m => plants().filter(p => p.group !== 'trawnik' && !m.things.some(t => t.plant === p.id) && !beds().some(b => b.spots.some(s => s.plant === p.id)));
  async function submit(f, d) {
    const cm = k => Math.round(Number(d.get(k)) * 100), w = cm('w'), h = cm('h'); if (!(w >= 300 && h >= 300 && w <= 20000 && h <= 20000)) throw new Error('Podaj wymiary od 3 do 200 metrów.');
    const was = map(); if (was) { const m = structuredClone(was); delete m.demo; m.w = w; m.h = h; [...m.beds, ...m.things].forEach(t => bound(m, t)); past.push(was); await save(m); return; }
    const m = { id: 'mapa', type: 'map', w, h, beds: [], things: [] }; if (d.get('dom')) m.things.push({ id: uid(), kind: 'dom', w: Math.min(1000, Math.round(w * .5)), h: Math.min(800, Math.round(h * .28)), r: 180, x: Math.round(w / 2), y: Math.round(Math.min(800, h * .28) / 2 + 60) });
    for (const b of beds()) m.beds.push(nestle(m, { id: b.id, x: 0, y: 0, r: 0 })); await save(m); planTab = 'mapa'; edit = true; sel = ''; past = []; zoom = 0;
  }
  document.addEventListener('change', e => { if (e.target.dataset && 'mk' in e.target.dataset) { const v = e.target.value; change(m => { const t = find(m, sel); if (!t) return false; t.m = v; }).then(() => $('[data-mk]')?.focus({ preventScroll: true })).catch(fail); return; }
    const k = e.target.dataset?.ms; if (!k) return; const i = e.target, v = Math.round(Number(i.value) * 100); if (!i.value || !Number.isFinite(v)) return render();
    change(m => { const t = find(m, sel); if (!t) return false; t[k] = lim(v, i.min * 100, i.max * 100); if (t.kind === 'drzewo') t.h = t.w; }).then(() => $(`[data-ms=${k}]`)?.focus({ preventScroll: true })).catch(fail);
  });

  /* ---------- Palec i mysz ---------- */
  document.addEventListener('pointerdown', e => {
    const s = e.target.closest?.('#mapa'); if (!s || !edit || hold || e.button) return; const m = map(), p = at(s, e);
    if (pen) { hold = { id: e.pointerId, s, trace: [[p.x, p.y]] }; s.setPointerCapture(e.pointerId); e.preventDefault(); return; }
    const g = e.target.closest('[data-mt]'); if (!g) { hold = { id: e.pointerId, s, off: true, x0: e.clientX, y0: e.clientY }; return; }
    const t = { ...find(m, g.dataset.mt) }; hold = { id: e.pointerId, s, g, t, dx: t.x - p.x, dy: t.y - p.y, x0: e.clientX, y0: e.clientY }; s.setPointerCapture(e.pointerId); e.preventDefault();
  });
  document.addEventListener('pointermove', e => {
    if (!hold || e.pointerId !== hold.id || hold.off) return; const p = at(hold.s, e), m = map();
    if (hold.trace) { const l = hold.trace.at(-1); if (Math.hypot(p.x - l[0], p.y - l[1]) > m.w / wide(m) * 4) { hold.trace.push([lim(p.x, 0, m.w), lim(p.y, 0, m.h)]); const d = hold.s.querySelector('#slad'); d.setAttribute('d', track(hold.trace)); d.setAttribute('stroke-width', 100); } return; }
    if (!hold.moved && Math.hypot(e.clientX - hold.x0, e.clientY - hold.y0) < 6) return; hold.moved = true; hold.s.classList.add('rusza'); Object.assign(hold.t, { x: p.x + hold.dx, y: p.y + hold.dy }); bound(m, hold.t); hold.g.setAttribute('transform', `translate(${hold.t.x} ${hold.t.y}) rotate(${hold.t.r || 0})`); if (d3 === 'ok') Mapa3d.move(hold.t);
  });
  function lift(e) {
    if (!hold || e.pointerId !== hold.id) return; const h = hold; hold = null; const ok = e.type === 'pointerup';
    if (h.off) { if (ok && sel && Math.hypot(e.clientX - h.x0, e.clientY - h.y0) < 6) { sel = ''; render(); } return; }
    if (h.trace) { const pts = ok && smooth(h.trace); if (!pts) { if (ok) toast('Ścieżka jest za krótka. Narysuj ją jeszcze raz.'); return render(); } pen = null; return change(m => { const b = boxOf(pts), x = Math.round(b.x + b.w / 2), y = Math.round(b.y + b.h / 2), t = { id: uid(), kind: 'sciezka', w: 100, h: 0, r: 0, x, y, pts: pts.map(q => [Math.round(q[0] - x), Math.round(q[1] - y)]) }; m.things.push(t); sel = t.id; }).catch(fail); }
    if (!ok) return render(); sel = h.t.id; if (!h.moved) return render(); change(m => { Object.assign(find(m, h.t.id), { x: h.t.x, y: h.t.y }); }).catch(fail);
  }
  document.addEventListener('pointerup', lift); document.addEventListener('pointercancel', lift);
  function smooth(t) {
    const at = [0]; for (let i = 1; i < t.length; i++) at.push(at[i - 1] + Math.hypot(t[i][0] - t[i - 1][0], t[i][1] - t[i - 1][1])); const len = at.at(-1); if (t.length < 3 || len < 80) return null;
    const n = lim(Math.round(len / 90), 4, 28); let i = 1, o = Array.from({ length: n }, (_, k) => { const q = len * k / (n - 1); while (i < t.length - 1 && at[i] < q) i++; const f = lim((q - at[i - 1]) / (at[i] - at[i - 1] || 1), 0, 1); return [t[i - 1][0] + (t[i][0] - t[i - 1][0]) * f, t[i - 1][1] + (t[i][1] - t[i - 1][1]) * f]; });
    return o.map((p, k) => k && k < n - 1 ? [(o[k - 1][0] + 2 * p[0] + o[k + 1][0]) / 4, (o[k - 1][1] + 2 * p[1] + o[k + 1][1]) / 4] : p);
  }
  document.addEventListener('keydown', e => {
    const g = e.target.closest?.('[data-mt]'); if (!g) return; const id = g.dataset.mt, d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key], back = () => $(`[data-mt="${CSS.escape(id)}"]`)?.focus({ preventScroll: true });
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); sel = id; render(); back(); } else if (d) { e.preventDefault(); sel = id; const k = e.shiftKey ? 100 : 20; change(m => { const t = find(m, id); t.x += d[0] * k; t.y += d[1] * k; bound(m, t); }).then(back).catch(fail); }
  });

  /* ---------- Kopia i przykład ---------- */
  // Dokładny opis domu z pliku: same liczby w rozsądnych granicach i znane materiały.
  function cleanPlan(p) {
    const num = (v, a, b) => Number.isFinite(v) && v >= a && v <= b, row = (r, n) => Array.isArray(r) && r.length === n && r.every(v => num(v, -60, 60)); if (!p || typeof p !== 'object' || !num(p.w, 2, 60) || !num(p.h, 2, 60) || !num(p.szczyt, 2, 30) || !num(p.tan, 0, 3) || !num(p.gr, .05, 1) || !num(p.wysun, 0, 2) || !Array.isArray(p.bx) || !Array.isArray(p.od)) return null;
    return { w: p.w, h: p.h, szczyt: p.szczyt, tan: p.tan, gr: p.gr, wysun: p.wysun, bx: p.bx.filter(r => Array.isArray(r) && /^(bialy|grafit|drzwi|rowek|szyba|cokol|lampa|cegla|kamien|deska|kostka|plyty)$/.test(r[0]) && row(r.slice(1), 6)).slice(0, 300), od: p.od.filter(r => row(r, 5)).slice(0, 40) };
  }
  function clean(i) {
    if (!Number.isFinite(i.w) || !Number.isFinite(i.h)) return null; const w = Math.round(lim(i.w, 300, 20000)), h = Math.round(lim(i.h, 300, 20000)), ok = t => t && typeof t.id === 'string' && Number.isFinite(t.x) && Number.isFinite(t.y), r = t => Number.isFinite(t.r) ? ((Math.round(t.r) % 360) + 360) % 360 : 0, arr = a => Array.isArray(a) ? a : [];
    return { w, h, beds: arr(i.beds).filter(ok).slice(0, 200).map(t => bound({ w, h }, { id: t.id, x: t.x, y: t.y, r: r(t) })), things: arr(i.things).filter(t => ok(t) && Object.hasOwn(KINDS, t.kind)).slice(0, 300).map(t => {
      const o = bound({ w, h }, { id: t.id, kind: t.kind, x: t.x, y: t.y, r: r(t), w: Math.round(lim(Number(t.w) || KINDS[t.kind][2], 30, 5000)), h: ['sciezka', 'roslina'].includes(t.kind) ? 0 : Math.round(lim(Number(t.h) || KINDS[t.kind][3], 30, 5000)) }); if (t.kind === 'roslina') o.w = 0; if (LOOKS[t.kind]?.some(q => q[0] === t.m)) o.m = t.m; if (t.kind === 'dom' && t.plan) { const p = cleanPlan(t.plan); if (p) o.plan = p; }
      if (t.kind === 'roslina') { if (typeof t.plant !== 'string') return null; o.plant = t.plant; } if (t.kind === 'sciezka') { const p = arr(t.pts).filter(q => Array.isArray(q) && Number.isFinite(q[0]) && Number.isFinite(q[1])).slice(0, 40).map(q => [lim(q[0], -20000, 20000), lim(q[1], -20000, 20000)]); if (p.length < 2) return null; o.pts = p; } return o; }).filter(Boolean) };
  }
  async function demo() {
    if (map()) return; const by = n => plants().find(p => p.demo && p.species === n), b = beds()[0], T = (kind, x, y, w, h, more) => ({ id: uid(), kind, x, y, w, h, r: 0, ...more });
    await save({ id: 'mapa', type: 'map', demo: true, w: 1800, h: 2000, beds: b ? [{ id: b.id, x: 1230, y: 900, r: 0 }] : [], things: [T('dom', 720, 400, 1120, 640, { r: 180 }), T('taras', 1480, 500, 380, 420), T('pergola', 1480, 500, 360, 380), T('sciezka', 640, 1360, 110, 0, { pts: [[80, -650], [40, -420], [-70, -160], [-40, 120], [60, 340], [40, 640]] }), T('oczko', 1150, 1480, 340, 230), T('zywoplot', 900, 1945, 1700, 70), T('altana', 1540, 1700, 270, 270), T('lawka', 850, 1520, 150, 50), T('drzewo', 230, 1600, 400, 400), T('drzewo', 1690, 960, 90, 90, { m: 'kolumna' }), T('drzewo', 1690, 1090, 90, 90, { m: 'kolumna' }), T('drzewo', 1000, 1740, 260, 260, { m: 'klon' }),
      ...[['lilak', 260, 1150], ['magnolia', 330, 860], ['klon-palmowy', 1580, 1290], ['wrzos', 500, 860], ['hortensja-bukietowa', 900, 1780], ['roza-rabatowa', 780, 880]].filter(x => by(x[0])).map(([s, x, y]) => T('roslina', x, y, 0, 0, { plant: by(s).id }))] }, true);
  }
  return { portrait, stops, route, ground, view, front, after, fresh, act, submit, clean, demo, is: () => !!map() };
})();
