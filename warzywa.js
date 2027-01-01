'use strict';
// ---------- warzywnik ----------
// Grządka: {type: 'vbed', name, w, h} w cm. Uprawa: {type: 'veg', bed, crop, how, date, moved, end}.
// how: siew (prosto na grządkę), sad (sadzonka na grządce), dom (rozsada w domu), plan. moved: kiedy rozsada trafiła na grządkę, end: koniec uprawy.
// Zakończone uprawy zostają, bo z nich liczy się zmianowanie.
const Warzywa = (() => {
  // Półmiesiące od 0 (1-15 stycznia) do 23. dom: siew w domu, gr i gr2: siew do gruntu, sad: sadzenie, zb i zb2: zbiór, dni: najwcześniejszy zbiór po siewie lub posadzeniu,
  // w: boi się przymrozku, co: co ile dni dosiewać, trwa: zostaje na kolejne lata, r: rozstawa. Źródła: podglad/badania (ODR, InHort, PZD, RHS).
  const K = {
    pomidor: { n: 'Pomidor', b: 'pomidory', w: 1, dom: [4, 6], sad: [9, 10], zb: [13, 17], dni: 60, r: '50 cm, rzędy co 80 cm', rodz: 'psiankowate' },
    ogorek: { n: 'Ogórek', b: 'ogórki', w: 1, gr: [9, 10], zb: [12, 16], dni: 50, r: '20 cm, rzędy co 120 cm', rodz: 'dyniowate' },
    papryka: { n: 'Papryka', b: 'paprykę', w: 1, dom: [4, 6], sad: [9, 11], zb: [13, 17], dni: 60, r: '40 cm, rzędy co 50 cm', rodz: 'psiankowate' },
    cukinia: { n: 'Cukinia', b: 'cukinię', w: 1, dom: [7, 7], gr: [9, 11], sad: [9, 11], zb: [12, 17], dni: 50, r: '80 cm, rzędy co 100 cm', rodz: 'dyniowate' },
    dynia: { n: 'Dynia', b: 'dynię', w: 1, dom: [7, 7], gr: [9, 9], sad: [9, 10], zb: [16, 19], dni: 100, r: '100 cm, rzędy co 150 cm', rodz: 'dyniowate' },
    fasola: { n: 'Fasola szparagowa', b: 'fasolę', w: 1, gr: [9, 12], zb: [12, 17], dni: 60, r: '10 cm, rzędy co 40 cm', rodz: 'bobowate', co: 10 },
    groch: { n: 'Groch', b: 'groch', gr: [5, 7], zb: [11, 13], dni: 60, r: '5 cm, rzędy co 40 cm', rodz: 'bobowate' },
    bob: { n: 'Bób', b: 'bób', gr: [5, 7], zb: [12, 14], dni: 80, r: '15 cm, rzędy co 45 cm', rodz: 'bobowate' },
    marchew: { n: 'Marchew', b: 'marchew', gr: [4, 11], zb: [11, 19], dni: 70, r: '5 cm, rzędy co 25 cm', rodz: 'selerowate' },
    pietruszka: { n: 'Pietruszka korzeniowa', b: 'pietruszkę', gr: [5, 7], zb: [18, 21], dni: 150, r: '5 cm, rzędy co 30 cm', rodz: 'selerowate' },
    burak: { n: 'Burak ćwikłowy', b: 'buraki', gr: [7, 11], zb: [11, 19], dni: 90, r: '7 cm, rzędy co 30 cm', rodz: 'szarłatowate' },
    rzodkiewka: { n: 'Rzodkiewka', b: 'rzodkiewkę', gr: [4, 9], gr2: [12, 17], zb: [7, 11], zb2: [13, 19], dni: 25, r: '4 cm, rzędy co 15 cm', rodz: 'kapustowate', co: 10, rada: 'Starsza drewnieje.' },
    salata: { n: 'Sałata', b: 'sałatę', dom: [3, 6], gr: [5, 8], gr2: [12, 15], sad: [6, 9], zb: [8, 19], dni: 40, r: '25 cm, rzędy co 30 cm', rodz: 'astrowate', co: 10 },
    szpinak: { n: 'Szpinak', b: 'szpinak', gr: [4, 7], gr2: [14, 17], zb: [8, 11], zb2: [18, 21], dni: 42, r: '5 cm, rzędy co 20 cm', rodz: 'szarłatowate' },
    cebula: { n: 'Cebula z dymki', b: 'cebulę', sad: [5, 7], zb: [13, 16], dni: 90, r: '8 cm, rzędy co 30 cm', rodz: 'amarylkowate' },
    czosnek: { n: 'Czosnek ozimy', b: 'czosnek', sad: [17, 19], zb: [12, 13], dni: 200, r: '12 cm, rzędy co 30 cm', rodz: 'amarylkowate' },
    por: { n: 'Por', b: 'pory', dom: [4, 5], sad: [9, 11], zb: [16, 21], dni: 90, r: '12 cm, rzędy co 40 cm', rodz: 'amarylkowate' },
    kapusta: { n: 'Kapusta późna', b: 'kapustę', dom: [5, 7], sad: [9, 11], zb: [18, 20], dni: 130, r: '45 cm, rzędy co 60 cm', rodz: 'kapustowate' },
    brokul: { n: 'Brokuł', b: 'brokuły', dom: [4, 7], sad: [6, 12], zb: [12, 19], dni: 50, r: '50 cm w każdą stronę', rodz: 'kapustowate' },
    ziemniak: { n: 'Ziemniak wczesny', b: 'ziemniaki', sad: [7, 8], zb: [11, 14], dni: 60, r: '30 cm, rzędy co 60 cm', rodz: 'psiankowate' },
    koper: { n: 'Koper', b: 'koper', gr: [6, 15], zb: [8, 17], dni: 28, r: '10 cm, rzędy co 30 cm', rodz: 'selerowate', co: 14 },
    bazylia: { n: 'Bazylia', b: 'bazylię', w: 1, dom: [5, 7], sad: [9, 11], zb: [12, 17], dni: 30, r: '20-30 cm w każdą stronę', rodz: '' },
    szczypiorek: { n: 'Szczypiorek', b: 'szczypiorek', dom: [4, 7], gr: [4, 7], gr2: [12, 15], sad: [8, 9], zb: [6, 20], dni: 90, r: '20 cm, rzędy co 25 cm', rodz: 'amarylkowate', trwa: 1 },
    truskawka: { n: 'Truskawka', b: 'truskawki', sad: [14, 16], zb: [10, 12], dni: 250, r: '30 cm, rzędy co 60 cm', rodz: 'różowate', trwa: 1, po: ['pomidor', 'ziemniak', 'ogorek'] },
  };
  // Trzy rodzaje rad. Tradycja nigdy nie ostrzega.
  const RADY = {
    pomidor: [['praktyczny powód', 'Nie sadź obok ziemniaków. Łapią tę samą zarazę.'], ['badania', 'Bazylia obok nie zwiększyła plonu w polskiej próbie z lat 2022-2023. Nie szkodzi, jeśli masz na nią miejsce.']],
    ziemniak: [['praktyczny powód', 'Nie sadź obok pomidorów. Łapią tę samą zarazę.'], ['praktyczny powód', 'Młode pędy marzną już przy około -2°C. Przed przymrozkiem przysyp je ziemią albo okryj.']],
    marchew: [['badania', 'Cebula obok może trochę zniechęcać połyśnicę marchwiankę, ale tylko póki jest młoda.']],
    cebula: [['badania', 'Młoda cebula może trochę chronić marchew przed połyśnicą.'], ['tradycja', 'Mówi się, że nie lubi fasoli i grochu. Nie ma prób, które by to potwierdzały.']],
    cukinia: [['praktyczny powód', 'Po ogórku i dyni zrób około 4 lat przerwy w tym miejscu.']],
    bazylia: [['tradycja', 'Mówi się, że poprawia smak pomidorów. Nie ma na to badań.']],
    salata: [['praktyczny powód', 'Szybko rośnie, więc zmieści się między wolniejszymi warzywami. Latem lubi lekki cień.']],
    rzodkiewka: [['praktyczny powód', 'Zdąży urosnąć, zanim wolniejsze warzywa zajmą miejsce.']],
    truskawka: [['praktyczny powód', 'Co 3-4 lata załóż nową grządkę w innym miejscu.']],
    kapusta: [['praktyczny powód', 'Na jedno miejsce wracaj po co najmniej 4 latach. Chroni to przed kiłą kapusty.']],
  };
  const RYC = {
    'Adolphe Millot, „Nouveau Larousse illustré”': ['File:Adolphe_Millot_legume_et_plante_potageres.jpg', 'ogorek cukinia dynia fasola groch bob marchew rzodkiewka salata szpinak cebula czosnek por kapusta ziemniak'],
    'Hans Simon Holtzbecker, „Gottorfer Codex”': ['File:Gc5_tomatoes.jpg', 'pomidor'],
    'Franz Eugen Köhler, „Medizinal-Pflanzen”': ['File:Illustration_Capsicum_annuum0.jpg', 'papryka'],
    'Stokes Seeds, 1926': ['File:112_superb_varieties_for_market_gardeners_season_of_1926_(Page_7)_BHL42917236.jpg', 'burak'],
    'Otto Wilhelm Thomé, koper': ['File:Illustration_Anethum_graveolens0.jpg', 'koper'],
    'Otto Wilhelm Thomé, pietruszka': ['File:Illustration_Petroselinum_crispum0.jpg', 'pietruszka'],
    'Otto Wilhelm Thomé, szczypiorek': ['File:Illustration_Allium_schoenoprasum0.jpg', 'szczypiorek'],
    'Otto Wilhelm Thomé, poziomka': ['File:Illustration_Fragaria_vesca0.jpg', 'truskawka'],
    'Francisco Manuel Blanco, „Flora de Filipinas”': ['File:Ocimum_basilicum_Blanco2.407-cropped.jpg', 'bazylia'],
  };
  const MG = ['stycznia', 'lutego', 'marca', 'kwietnia', 'maja', 'czerwca', 'lipca', 'sierpnia', 'września', 'października', 'listopada', 'grudnia'];
  const DATE = /^20\d\d-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/, isDate = d => typeof d === 'string' && DATE.test(d) && !Number.isNaN(Date.parse(d)), md = d => d.slice(5), year = d => +d.slice(0, 4);
  const plus = (d, n) => new Date(Date.parse(d) + n * 864e5).toISOString().slice(0, 10), long = d => `${+d.slice(8)} ${MG[+d.slice(5, 7) - 1]}${year(d) === year(today()) ? '' : ' ' + year(d)}`;
  const half = d => (+d.slice(5, 7) - 1) * 2 + (+d.slice(8) > 15 ? 1 : 0), at = (y, h, end) => `${y}-${String((h >> 1) + 1).padStart(2, '0')}-${end ? h % 2 ? new Date(Date.UTC(y, (h >> 1) + 1, 0)).getUTCDate() : 15 : h % 2 ? '16' : '01'}`;
  const from = h => (h % 2 ? 'połowy ' : '') + MG[h >> 1], inside = (h, ...o) => o.some(w => w && h >= w[0] && h <= w[1]), span = o => o && `od ${from(o[0])} do ${o[1] % 2 ? 'końca' : 'połowy'} ${MG[o[1] >> 1]}`;
  // Data, po której zwykle nie ma przymrozków: wybrana ręcznie, a bez wyboru późniejsza na północnym wschodzie.
  const FROST = ['05-10', '05-15', '05-20', '05-25', '05-31', '06-05'], guess = () => { const c = config(); return c.lat >= 53 && c.lon >= 20 ? '05-25' : '05-15'; }, frost = () => FROST.includes(config().frost) ? config().frost : guess();
  const day = m => `${+m.slice(3)} ${MG[+m.slice(0, 2) - 1]}`, early = (k, d) => !!K[k].w && md(d) <= frost();
  // Pora na dworze. Ciepłolubne zaczynają dzień po dacie przymrozków, także gdy jest wcześniejsza niż w tabeli.
  const open1 = (k, d, ...o) => inside(half(d), ...o.map(w => w && K[k].w ? [Math.min(w[0], half(`2001-${frost()}`)), w[1]] : w)) && !early(k, d);

  const vbeds = () => list('vbed').sort(byName), all = () => list('veg').filter(c => Object.hasOwn(K, c.crop)), grown = id => all().filter(c => c.bed === id && !c.end).sort((a, b) => a.date.localeCompare(b.date) || a.updated - b.updated);
  const since = c => c.moved || (c.how === 'dom' ? '' : c.date), outside = c => c.how !== 'plan' && !!since(c) && since(c) <= today();
  // Najbliższy zbiór: [od, do]. Roczne zbiera się w tym samym roku, chyba że sadzi się je jesienią.
  function harvest(c) {
    const k = K[c.crop], s = plus(since(c) || today(), k.dni), y = year(s), now = today();
    const w = [y, y + 1].flatMap(a => [k.zb, k.zb2].filter(Boolean).map(o => [at(a, o[0]), at(a, o[1], 1)]));
    if (k.trwa) { const a = Math.max(y, year(now)); return [a, a + 1].map(b => [at(b, k.zb[0]), at(b, k.zb[1], 1)]).map(([f, t]) => [f < s ? s : f, t]).find(([f, t]) => f <= t && t >= now); }
    const o = w.find(x => x[1] >= s && year(x[0]) === y); return o ? [o[0] < s ? s : o[0], o[1]] : [s, plus(s, 30)];
  }
  function state(c) {
    const k = K[c.crop], t = today();
    if (c.how === 'plan') return ['czeka', `Plan na ${long(c.date)}`, `Zaplanowane na ${long(c.date)}`];
    if (c.how === 'dom' && !c.moved) return ['czeka', `W domu od ${long(c.date)}`, k.w ? md(t) > frost() ? 'Można sadzić na grządkę' : `Na grządkę po ${day(frost())}` : k.sad && half(t) < k.sad[0] ? `Na grządkę od ${from(k.sad[0])}` : 'Można sadzić na grządkę'];
    const now = `${c.moved || c.how === 'sad' ? 'Sadzenie' : 'Siew'} ${long(since(c))}`; if (!outside(c)) return ['czeka', now, `Zaplanowane na ${long(since(c))}`];
    const [f] = harvest(c); if (t >= f) return ['zbior', now, 'Można zbierać'];
    return ['rosnie', now, k.w && md(t) <= frost() ? 'Boi się przymrozku' : `Zbiór od ${from(half(f))}${year(f) === year(t) ? '' : ' ' + year(f)}`];
  }
  const NAMES = { rosnie: 'rośnie', czeka: 'czeka', zbior: 'do zbioru' };

  // Najniższa temperatura nadchodzącej nocy. Rano liczy się jeszcze dzisiejsza, potem już jutrzejsza doba.
  const night = () => { if (!wx || wx.day !== today()) return null; const t = wx.lows?.[new Date().getHours() < 9 ? 0 : 1] ?? wx.min; return Number.isFinite(t) ? t : null; };
  const risky = () => wet() ? all().filter(c => !c.end && outside(c) && (K[c.crop].w || c.crop === 'ziemniak' && plus(since(c), 20) <= today() && state(c)[0] !== 'zbior') && vbeds().some(b => b.id === c.bed)) : [];
  const names = l => [...new Set(l.map(c => K[c.crop].n.toLowerCase()))].join(', ');
  function weatherCard() {
    const l = risky(), t = night(), c = config(); if (!l.length) return '';
    if (t === null) { const m = +today().slice(5, 7); if (md(today()) > '06-10' && m < 9) return '';
      return `<div class="wz-stan"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 8v5M12 16.500v.5M12 3l10 18H2z"/></svg><p><strong>Nie znam prognozy na tę noc.</strong> ${Number.isFinite(c.lat) ? 'Brak połączenia z internetem. Zajrzyj do innej prognozy.' : '<a href="#/ustawienia" data-ust="miejsce">Wybierz miejscowość w ustawieniach.</a>'} Na dworze rośnie już: ${names(l)}.</p></div>`; }
    if (t > 4) return '';
    return `<section class="alert mroz"><svg viewBox="0 0 64 64" aria-hidden="true"><path d="M18 42a12 12 0 01-1-24 16 16 0 0131-1 12.500 12.500 0 011 25z" fill="#fff"/><path d="M20 50v10M15 55h10M34 50v10M29 55h10M48 50v10M43 55h10" stroke="#e8f4ff" stroke-width="2.500"/></svg><div><small>Najbliższa noc</small><h2>${t > 0 ? 'Przy ziemi może być mróz' : 'Będzie mróz'}</h2><p>W prognozie ${Math.round(t)}°C${t > 0 ? ', ale przy gruncie bywa o kilka stopni zimniej' : ''}. Do okrycia: ${names(l)}.</p></div></section>`;
  }

  const bedName = c => items.get(c.bed)?.name || '';
  function jobs() {
    const t = today(), h = half(t), here = new Set(vbeds().map(b => b.id)), live = all().filter(c => !c.end && here.has(c.bed)), n = night(), out = [], seen = new Set();
    if (n !== null && n <= 4) for (const c of risky()) out.push([`v:okryj:${t}:${c.id}`, c.crop, `Okryj ${K[c.crop].b} na noc`, `${bedName(c)}. ${c.crop === 'ziemniak' ? 'Przysyp pędy ziemią albo daj włókninę.' : 'Włóknina albo wiadro.'}`]);
    for (const c of live) {
      const k = K[c.crop], s = state(c);
      if (c.how === 'dom' && !c.moved && (k.w ? md(t) > frost() : c.date <= plus(t, -30)) && open1(c.crop, t, k.sad)) out.push([`v:posadz:${c.id}`, c.crop, `Posadź ${k.b} na grządce`, `${bedName(c)}. Kilka dni wcześniej przyzwyczajaj do dworu.`]);
      else if (s[0] === 'czeka' && c.how !== 'dom' && c.date <= t) out.push([`v:plan:${c.id}`, c.crop, `Zaplanowane: ${k.n.toLowerCase()}`, `${bedName(c)}. Plan na ${long(c.date)}.`]);
      else if (s[0] === 'zbior') out.push([`v:zbierz:${c.id}:${Math.floor(Date.parse(t) / 6048e5)}`, c.crop, `Zbierz ${k.b}`, `${bedName(c)}.${k.rada ? ' ' + k.rada : ''}`]);
    }
    for (const c of [...live].filter(c => K[c.crop].co && c.how === 'siew' && outside(c)).sort((a, b) => b.date.localeCompare(a.date))) {
      if (seen.has(c.crop)) continue; seen.add(c.crop); const k = K[c.crop], d = plus(c.date, k.co);
      if (d <= t && plus(d, 30) > t && open1(c.crop, t, k.gr, k.gr2)) out.push([`v:dosiej:${c.crop}:${c.date}`, c.crop, `Dosiej ${k.b}`, `${bedName(c)}. Ostatni siew ${long(c.date)}.`]);
    }
    if (h < 4) out.push([`v:nasiona:${year(t)}`, 'pomidor', 'Sprawdź zapas nasion', 'Pomidory i paprykę sieje się w domu od marca.']);
    return out.filter(x => !isDone(x[0]) || doneToday(x[0]));
  }

  // Zmianowanie: ta sama rodzina na tej samej grządce przed upływem 4 lat (sałata 2).
  function rotation(bed) {
    const cs = all().filter(c => c.bed === bed.id && c.how !== 'plan' && (c.how !== 'dom' || c.moved)), now = grown(bed.id), out = [];
    for (const c of now) {
      const k = K[c.crop], y = year(since(c) || c.date), gap = k.rodz === 'astrowate' ? 2 : 4; if (!k.rodz) continue;
      const was = cs.filter(o => o.id !== c.id && since(o) && (K[o.crop].rodz === k.rodz || k.po?.includes(o.crop)) && y - year(since(o)) > 0 && y - year(since(o)) < gap && !(K[o.crop].trwa && !o.end)).sort((a, b) => since(b).localeCompare(since(a)))[0];
      if (was) { const ago = y - year(since(was)), p = K[was.crop].n.toLowerCase(); out.push(`${ago === 1 ? 'Rok wcześniej' : `W ${year(since(was))} roku`} rosło tu: ${p}. ${k.n} ${was.crop === c.crop ? 'w tym samym miejscu częściej choruje' : 'może złapać te same choroby'}, lepiej wybierz inną grządkę.`); }
    }
    if (now.some(c => c.crop === 'pomidor') && now.some(c => c.crop === 'ziemniak')) out.push('Pomidory i ziemniaki łapią tę samą zarazę. Lepiej trzymaj je na osobnych grządkach.');
    return [...new Set(out)];
  }

  // ---------- widok ----------
  const plate = k => k === 'brokul' ? '<b class="wz-bez" aria-hidden="true">Brokuł</b>' : `<img src="warzywa/${k}.jpg" alt="" loading="lazy">`, mini = k => `<span class="wz-k scene"><span class="wz-i">${plate(k)}</span></span>`;
  const size = b => `${metres(b.w)} × ${metres(b.h)} m`;
  function bedCard(b) {
    const cs = grown(b.id);
    return `<article class="wz-gr"><header><div><h3>${esc(b.name)}</h3><span class="soft">${size(b)}</span></div><div class="row"><button class="x" data-act="wzbed" data-id="${esc(b.id)}" aria-label="Zmień grządkę: ${esc(b.name)}">Zmień</button><button class="small" data-act="wzadd" data-bed="${esc(b.id)}" aria-label="Dodaj warzywo: ${esc(b.name)}">Dodaj</button></div></header>
      ${cs.length ? `<div class="grid">${cs.map(c => { const s = state(c); return `<button class="plant" data-act="wzcard" data-id="${esc(c.id)}"><div class="pic scene"><div class="sheet">${plate(c.crop)}</div></div><div><h3>${K[c.crop].n}</h3><small>${s[2]}</small><em class="wz-${s[0]}">${NAMES[s[0]]}</em></div></button>`; }).join('')}</div>` : '<p class="wz-pusta">Nic tu teraz nie rośnie.</p>'}${rotation(b).map(t => `<p class="wz-uw">${esc(t)}</p>`).join('')}</article>`;
  }
  function nowCard() {
    const t = today(), h = half(t), ks = Object.keys(K), chips = l => `<div class="wz-siew">${l.map(k => `<button data-act="wzadd" data-crop="${k}">${mini(k)}${K[k].n}</button>`).join('')}</div>`;
    const ground = ks.filter(k => open1(k, t, K[k].gr, K[k].gr2, K[k].sad)), home = ks.filter(k => inside(h, K[k].dom)), wait = ks.filter(k => early(k, t) && h >= 7 && !home.includes(k));
    const out = [ground.length && `<div><h3>Do gruntu już teraz</h3>${chips(ground)}</div>`, home.length && `<div><h3>W domu, na rozsadę</h3>${chips(home)}</div>`, wait.length && `<div><h3>Poczekaj, aż miną przymrozki</h3><p class="soft">U Ciebie zwykle po ${day(frost())}. <button class="x" data-act="wzfrost">Zmień datę</button></p>${chips(wait)}</div>`].filter(Boolean);
    return `<section><h2>Co teraz siać i sadzić</h2><div class="wz-typ">${out.length ? out.join('') : `<p>${h < 4 || h > 20 ? 'Ogród odpoczywa. Pierwsze siewy w domu zaczynają się pod koniec lutego.' : 'Teraz nie ma pilnych siewów.'}</p>`}</div></section>`;
  }
  let opened = false;
  function yearCard() {
    const t = today(), here = new Set(vbeds().map(b => b.id)), l = [...new Set(all().filter(c => !c.end && here.has(c.bed)).map(c => c.crop))], x = ((+t.slice(5, 7) - 1) + (+t.slice(8) - .5) / 31) / 12 * 100;
    const bar = (o, c) => o ? `<u class="${c}" style="left:${o[0] / 24 * 100}%;width:${(o[1] - o[0] + 1) / 24 * 100}%"></u>` : '';
    return `<details class="wz-plan" ${opened || innerWidth >= 820 ? 'open' : ''}><summary>Plan roku</summary>${l.length ? `<div class="wz-leg"><span><b class="d"></b>siew w domu</span><span><b class="s"></b>siew do gruntu</span><span><b class="p"></b>sadzenie</span><span><b class="z"></b>zbiór</span></div><div class="card"><div class="wz-rok"><div class="wz-l m" aria-hidden="true"><span></span><div>${ROMAN.slice(1).map(m => `<span>${m}</span>`).join('')}</div></div>${l.map(k => { const c = K[k];
      return `<div class="wz-l" role="img" aria-label="${c.n}: ${esc([c.dom && 'siew w domu ' + span(c.dom), c.gr && 'siew do gruntu ' + span(c.gr), c.gr2 && 'drugi siew ' + span(c.gr2), c.sad && 'sadzenie ' + span(c.sad), 'zbiór ' + span(c.zb), c.zb2 && 'drugi zbiór ' + span(c.zb2)].filter(Boolean).join(', '))}"><span>${c.n}</span><div>${bar(c.dom, 'd')}${bar(c.gr, 's')}${bar(c.gr2, 's')}${bar(c.sad, 'p')}${bar(c.zb, 'z')}${bar(c.zb2, 'z')}<s style="left:${x}%"></s></div></div>`; }).join('')}</div></div><p class="soft">Czarna kreska to dziś. Terminy dotyczą środkowej Polski i są przybliżone.</p>` : '<p>Plan pokaże się, gdy dodasz pierwsze warzywo.</p>'}</details>`;
  }
  function view() {
    const bs = vbeds(); if (!bs.length) return `<div class="card wz-start">${mini('marchew')}<h2>Załóż pierwszą grządkę</h2><p>Wpisz jej nazwę i wymiary, a potem dodaj warzywa. Aplikacja podpowie, kiedy siać i kiedy zbierać.</p><button class="main" data-act="wzbed">Dodaj grządkę</button></div>${nowCard()}`;
    const js = jobs();
    return `<div class="wz-uklad"><div>${weatherCard()}${js.length ? `<section><h2>Na dziś</h2><div class="card wz-dzis"><ul class="tasks">${js.map(j => `<li><label><input type="checkbox" data-done="${esc(j[0])}" ${isDone(j[0]) ? 'checked' : ''}>${mini(j[1])}<span class="${isDone(j[0]) ? 'done' : ''}"><strong>${esc(j[2])}</strong><small>${esc(j[3])}</small></span></label></li>`).join('')}</ul></div></section>` : ''}
      <section><h2>Grządki</h2>${bs.map(bedCard).join('')}<div><button data-act="wzbed">Dodaj grządkę</button></div></section></div><div>${nowCard()}${yearCard()}</div></div>`;
  }

  // ---------- okienka ----------
  const HOW = { siew: 'Sieję na grządce', dom: 'Sieję w domu, na rozsadę', sad: 'Sadzę na grządce', plan: 'Tylko planuję' };
  function addForm(d) {
    const bs = vbeds(); if (!bs.length) return bedForm();
    open(`<form data-form="veg" class="wz-form"><h2>Dodaj warzywo</h2><div class="wz-wyb" role="radiogroup" aria-label="Warzywo">${Object.entries(K).map(([k, x]) => `<label><input type="radio" name="crop" value="${k}" required ${d.crop === k ? 'checked' : ''}>${mini(k)}${x.n}</label>`).join('')}</div>
      <label class="f">Grządka<select name="bed">${bs.map(b => `<option value="${esc(b.id)}" ${d.bed === b.id ? 'selected' : ''}>${esc(b.name)}</option>`).join('')}</select></label><label class="f">Co robisz<select name="how"></select></label>
      <label class="f">Kiedy<input type="date" name="date" required min="2000-01-01" max="2099-12-31" value="${today()}"></label><p class="warn wz-uwaga" role="status" hidden></p>${buttons('Zapisz')}</form>`);
    hows(true); $('.wz-wyb :checked', dlg)?.closest('label').scrollIntoView({ block: 'nearest', inline: 'center' });
  }
  // Lista czynności zależy od warzywa, a podpowiedź od pory roku.
  function hows(pick) {
    const f = $('.wz-form', dlg); if (!f) return; const k = K[f.crop.value], was = f.how.value;
    if (pick) { const o = Object.keys(HOW).filter(h => h === 'plan' || !k || h === 'siew' && k.gr || h === 'dom' && k.dom || h === 'sad' && k.sad), h = half(today()), best = k && (inside(h, k.dom) && !inside(h, k.gr) && !inside(h, k.sad) ? 'dom' : o.find(x => x !== 'dom' && inside(h, ...(x === 'siew' ? [k.gr, k.gr2] : x === 'sad' ? [k.sad] : [])))); f.how.innerHTML = o.map(x => `<option value="${x}">${HOW[x]}</option>`).join(''); f.how.value = best || (o.includes(was) ? was : o[0]); }
    const d = f.date.value, how = f.how.value, e = $('.wz-uwaga', f); let t = '';
    if (k && isDate(d) && how !== 'plan') {
      const w = how === 'dom' ? [k.dom] : how === 'sad' ? [k.sad] : [k.gr, k.gr2];
      if (how !== 'dom' && early(f.crop.value, d)) t = `${k.n}: za wcześnie na grządkę. Zwykle bezpieczniej po ${day(frost())}. Możesz zapisać mimo to albo wybrać „Tylko planuję”.`;
      else if (!(how === 'dom' ? inside(half(d), ...w) : open1(f.crop.value, d, ...w)) && !(k.trwa && how === 'sad')) t = `${k.n}: nietypowa pora. Zwykle ${how === 'sad' ? 'sadzi' : 'sieje'} się ${w.filter(Boolean).map(span).join(' albo ')}. Możesz zapisać mimo to.`;
    }
    e.textContent = t; e.hidden = !t;
  }
  function bedForm(id) {
    const b = items.get(id);
    open(`<form data-form="vbed" data-id="${esc(id || '')}" class="wz-stos"><h2>${b ? 'Zmień grządkę' : 'Nowa grządka'}</h2><label class="f">Nazwa<input name="name" maxlength="60" required placeholder="np. przy płocie" value="${esc(b?.name)}"></label><div class="wz-para"><label class="f">Szerokość (cm)<input name="w" type="number" inputmode="numeric" min="30" max="5000" required value="${b?.w || 120}"></label><label class="f">Długość (cm)<input name="h" type="number" inputmode="numeric" min="30" max="5000" required value="${b?.h || 300}"></label></div>${buttons('Zapisz')}${b ? `<button type="button" class="danger" data-act="wzdel" data-id="${esc(id)}">Usuń grządkę</button>` : ''}</form>`);
  }
  function cropCard(id) {
    const c = items.get(id); if (!c || c.deleted || !Object.hasOwn(K, c.crop)) return; const k = K[c.crop], s = state(c), a = (act, t) => `<button class="main" data-act="${act}" data-id="${esc(id)}">${t}</button>`;
    open(`<div class="wz-stos"><div class="wz-duza">${mini(c.crop)}<div><h2>${k.n}</h2><span class="soft">${esc(bedName(c))}</span></div></div><dl><dt>Teraz</dt><dd>${s[1]}</dd><dt>Dalej</dt><dd>${s[2]}</dd><dt>Rozstawa</dt><dd>${k.r}</dd>${k.co ? `<dt>Dosiewaj</dt><dd>mniej więcej co ${k.co} dni</dd>` : ''}<dt>Przymrozek</dt><dd>${k.w ? 'Wrażliwa roślina, trzeba okryć' : c.crop === 'ziemniak' ? 'Młode pędy marzną' : 'Znosi lekki'}</dd></dl>${(RADY[c.crop] || []).map(r => `<div class="wz-sas"><small>${r[0]}</small><p>${r[1]}</p></div>`).join('')}
      <div class="row">${outside(c) ? a('wzpick', 'Zapisz zbiór') : c.how === 'dom' || !k.gr ? a('wzput', 'Posadzone') : a('wzput', 'Posiane')}<button data-act="wzend" data-id="${esc(id)}">${outside(c) ? 'Zakończ uprawę' : 'Usuń'}</button></div><div><button data-act="close">Zamknij</button></div></div>`);
  }
  const live = id => { const c = items.get(id); if (!c || c.deleted) { dlg.close(); render(); return null; } return c; }, back = c => async () => { await save(c, true); render(); toast('Cofnięto'); };
  const act = {
    wzadd: addForm, wzbed: d => bedForm(d.id), wzcard: d => cropCard(d.id),
    wzput: async d => { const c = live(d.id); if (!c) return; const t = today(); await save(c.how === 'dom' ? { ...c, moved: t } : { ...c, how: K[c.crop].gr ? 'siew' : 'sad', date: t }); dlg.close(); render(); toast(c.how === 'dom' || !K[c.crop].gr ? 'Zapisano sadzenie' : 'Zapisano siew', back(c)); },
    wzpick: async d => { const c = live(d.id); if (!c) return; const e = await save({ id: uid(), type: 'entry', text: `Zbiór: ${K[c.crop].n}`, date: today(), plant: '', place: bedName(c), photos: [] }); dlg.close(); render(); toast('Zapisano zbiór w dzienniku', async () => { await remove(e.id); render(); toast('Cofnięto'); }); },
    // To, co rosło krócej niż tydzień albo wcale, znika całkiem, żeby pomyłka nie psuła zmianowania.
    wzend: async d => { const c = live(d.id); if (!c) return; if (!outside(c) || since(c) > plus(today(), -7)) await remove(c.id); else await save({ ...c, end: today() }); dlg.close(); render(); toast(`${K[c.crop].n}: ${outside(c) ? 'uprawa zakończona' : 'usunięto'}`, back(c)); },
    wzdel: d => { const b = live(d.id); if (!b) return; const n = list('veg').filter(c => c.bed === b.id).length; open(`<h2>Usunąć grządkę ${esc(b.name)}?</h2><p>${n ? 'Znikną też jej warzywa i historia upraw. ' : ''}Zaraz po usunięciu możesz to jeszcze cofnąć.</p><br><div class="row"><button class="main" data-act="wzdelyes" data-id="${esc(b.id)}">Usuń</button><button data-act="close">Anuluj</button></div>`); },
    wzdelyes: async d => { const gone = []; for (const i of [d.id, ...list('veg').filter(c => c.bed === d.id).map(c => c.id)]) { const g = await remove(i); if (g) gone.push(g); } dlg.close(); render(); toast('Usunięto grządkę', async () => { await giveBack(gone); render(); toast('Przywrócono'); }); },
    wzfrost: () => open(`<form data-form="frost" class="wz-stos"><h2>Kiedy mijają przymrozki?</h2><p>Od tej daty zależy, kiedy aplikacja podpowie sadzenie pomidorów, ogórków i innych ciepłolubnych warzyw. W zagłębieniu terenu wybierz późniejszą.</p><label class="f">Zwykle po<select name="frost"><option value="">${day(guess())} (podpowiedź dla Twojej okolicy)</option>${FROST.map(m => `<option value="${m}" ${config().frost === m ? 'selected' : ''}>${day(m)}</option>`).join('')}</select></label>${buttons('Zapisz')}</form>`),
  };
  const submit = {
    async veg(f, d) {
      const c = { crop: d.get('crop'), bed: d.get('bed'), how: d.get('how'), date: d.get('date') }; if (!Object.hasOwn(K, c.crop) || !Object.hasOwn(HOW, c.how) || !isDate(c.date)) throw new Error('Wybierz warzywo i datę.');
      const b = items.get(c.bed); if (!b || b.deleted) throw new Error('Tej grządki już nie ma.');
      const s = await save({ id: uid(), type: 'veg', ...c }); planTab = 'warzywa'; toast('Dodano: ' + K[c.crop].n, async () => { await remove(s.id); render(); toast('Cofnięto'); });
    },
    async vbed(f, d, id) {
      const name = d.get('name').trim(), old = items.get(id); if (!name) throw new Error('Wpisz nazwę grządki.'); if (id && (!old || old.deleted)) throw new Error('Tej grządki już nie ma.');
      await save({ ...old, id: id || uid(), type: 'vbed', name, w: +d.get('w'), h: +d.get('h') }); toast(id ? 'Zapisano grządkę' : 'Dodano grządkę');
    },
    async frost(f, d) { const { frost, ...c } = config(), v = d.get('frost'); await save(FROST.includes(v) ? { ...c, frost: v } : c); toast('Zapisano datę'); },
  };
  // Dane z kopii i z synchronizacji: tylko znane pola we właściwych granicach.
  function clean(i) {
    if (i.type === 'vbed') { const lim = v => Math.round(Math.max(30, Math.min(5000, v))); return typeof i.name === 'string' && i.name.trim() && Number.isFinite(i.w) && Number.isFinite(i.h) ? { name: i.name.slice(0, 60), w: lim(i.w), h: lim(i.h) } : null; }
    if (typeof i.bed !== 'string' || typeof i.crop !== 'string' || !Object.hasOwn(K, i.crop) || !Object.hasOwn(HOW, i.how) || !isDate(i.date)) return null;
    return { bed: i.bed, crop: i.crop, how: i.how, date: i.date, ...(isDate(i.moved) ? { moved: i.moved } : {}), ...(isDate(i.end) ? { end: i.end } : {}) };
  }
  const sources = () => Object.entries(RYC).map(([who, [file, ks]]) => `<li><a href="https://commons.wikimedia.org/wiki/${esc(file)}" target="_blank" rel="noopener">${esc(ks.split(' ').map(k => K[k].n).join(', '))}</a>: ${esc(who)}</li>`).join('');
  document.addEventListener('change', e => { if (e.target.closest?.('.wz-form')) hows(e.target.name === 'crop'); });
  document.addEventListener('toggle', e => { if (e.target.matches?.('.wz-plan') && innerWidth < 820) opened = e.target.open; }, true);
  return { view, act, submit, clean, sources, jobs, state, rotation, harvest, K, FROST };
})();
