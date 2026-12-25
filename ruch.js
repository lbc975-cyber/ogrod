'use strict';
// Animacje ekranów. Wczytywane przed app.js. Wyłącza je ustawienie telefonu „ogranicz ruch” albo przełącznik w Ustawieniach.
const calm = matchMedia('(prefers-reduced-motion: reduce)'), moving = () => !calm.matches && localStorage.getItem('ruch') !== '0';
const Ruch = (() => {
  const mark = () => document.documentElement.classList.toggle('ruch', moving()); mark(); calm.addEventListener('change', mark);
  const petals = (n, r, w, c, turn, from) => Array.from({ length: n }, (_, i) => `<g transform="rotate(${turn + i * 360 / n} 100 84)"><path class="petal" style="--i:${from + i}" d="M100 84C${100 - w} ${84 - r * .45} ${100 - w * .8} ${84 - r} 100 ${84 - r}C${100 + w * .8} ${84 - r} ${100 + w} ${84 - r * .45} 100 84z" fill="${c}"/></g>`).join('');
  const flower = () => `<svg class="bloom" viewBox="0 0 200 230" aria-hidden="true"><g class="stem"><path d="M100 226C96 180 103 140 100 90" fill="none" stroke="#586b46" stroke-width="6" stroke-linecap="round"/><path d="M99 186C72 186 56 170 50 150c26-2 44 10 49 36zM101 164c24-2 40-16 45-36-24 0-42 12-45 36z" fill="#6f845a"/></g>${petals(8, 66, 30, '#c9694e', 0, 0)}${petals(8, 48, 22, '#dd8a6c', 22.5, 5)}<circle class="heart" cx="100" cy="84" r="13" fill="#e2ab45"/></svg>`;

  // Kwiat przy starcie: raz na uruchomienie, nie zasłania dotyku i sam znika.
  function splash() {
    if (!moving() || sessionStorage.getItem('start') || location.search || !['', '#/dzis'].includes(location.hash) || !localStorage.getItem('dedykacja')) return;
    sessionStorage.setItem('start', '1'); const d = document.createElement('div'); d.id = 'start'; d.setAttribute('aria-hidden', 'true'); d.innerHTML = flower(); document.body.append(d);
    addEventListener('pointerdown', () => d.remove(), { once: true }); setTimeout(() => d.remove(), 2300);
  }

  // Listki po odhaczeniu. Ten plik słucha przed app.js, więc pole jest jeszcze na swoim miejscu.
  let done = '';
  function burst(x, y) {
    for (let i = 0; i < 10; i++) {
      const e = document.createElement('i'), a = -Math.PI * (.03 + .6 * (i + Math.random() * .6) / 10), d = 50 + Math.random() * 45, dx = Math.cos(a) * d, dy = Math.sin(a) * d, turn = (Math.random() - .5) * 540; e.className = 'listek'; e.style.cssText = `left:${x}px;top:${y}px;background:${['#586b46', '#8aa06f', '#c9694e', '#e2ab45'][i % 4]}`; document.body.append(e);
      e.animate([{ transform: 'translate(-50%,-50%) scale(.2)', opacity: 1 }, { transform: `translate(calc(-50% + ${dx}px),calc(-50% + ${dy}px)) rotate(${turn * .6}deg) scale(1)`, opacity: 1, offset: .45, easing: 'ease-in' }, { transform: `translate(calc(-50% + ${dx * 1.25}px),calc(-50% + ${dy + 80}px)) rotate(${turn}deg) scale(.8)`, opacity: 0 }], { duration: 1100 + Math.random() * 300, easing: 'cubic-bezier(.1,.7,.3,1)' }).finished.catch(() => {}).then(() => e.remove());
    }
  }
  document.addEventListener('change', e => {
    const t = e.target; if (t.id === 'ruchsw') { if (t.checked) localStorage.removeItem('ruch'); else localStorage.setItem('ruch', '0'); mark(); return; }
    const k = ['done', 'water', 'got'].find(k => t.dataset[k]); if (!k || !t.checked || !moving()) return; done = `[data-${k}="${CSS.escape(t.dataset[k])}"]`; const r = t.getBoundingClientRect(); burst(r.left + r.width / 2, r.top + r.height / 2);
  });

  // Pogoda w nagłówku ekranu „Dziś”. Po około 20 sekundach się uspokaja.
  const CLOUD = 'M18 42a12 12 0 01-1-24 16 16 0 0131-1 12.500 12.500 0 011 25z', rand = (a, b) => (a + Math.random() * (b - a)).toFixed(2);
  const cloud = (top, size, t, from) => `<svg class="obl" viewBox="0 8 64 36" style="top:${top}px;width:${size}px;--from:${from}%;animation-duration:${t}s"><path d="${CLOUD}"/></svg>`;
  const some = (n, tag, a, b, times) => Array.from({ length: n }, (_, i) => `<${tag} style="left:${((i + Math.random()) / n * 100).toFixed(1)}%;animation-duration:${rand(a, b)}s;animation-delay:${rand(0, b)}s;animation-iteration-count:${times}"></${tag}>`).join('');
  const kind = c => c === 0 ? 'slonce' : c <= 2 ? 'troche' : c === 3 ? 'chmury' : c <= 48 ? 'mgla' : c >= 71 && c <= 77 || c === 85 || c === 86 ? 'snieg' : 'deszcz';
  function sky(r) {
    const el = $('#sky'), c = config(), on = r === 'dzis' && moving() && wx && Number.isFinite(c.lat); if (!on) { el.innerHTML = ''; el.dataset.k = ''; return; }
    const s = sun(c.lat, c.lon), now = Date.now(), night = !!s && (now < s.up || now > s.down), k = kind(wx.code) + (night ? ' noc' : ''); if (el.dataset.k === k) return; el.dataset.k = k;
    const disc = night ? '<svg class="ksiezyc" viewBox="0 0 64 64"><path d="M42 8a25 25 0 100 48 20 24 0 010-48z"/></svg>' : `<svg class="tarcza" viewBox="0 0 100 100"><circle cx="50" cy="50" r="22"/><g>${Array.from({ length: 12 }, (_, i) => `<path d="M50 20V8" transform="rotate(${i * 30} 50 50)"/>`).join('')}</g></svg>`, clouds = cloud(6, 100, 24, 44) + cloud(50, 70, 30, 72);
    el.innerHTML = { slonce: disc, troche: disc + cloud(40, 90, 26, 46), chmury: clouds, mgla: '<u></u><u></u><u></u>', deszcz: clouds + some(22, 'i', .9, 1.4, 16), snieg: clouds + some(20, 'b', 5, 8, 3) }[kind(wx.code)];
  }

  // Po każdym narysowaniu ekranu. focus oznacza wejście na nowy ekran.
  function after(focus, r) {
    $('#view').classList.toggle('enter', !!focus && moving()); sky(r);
    if (done) { document.querySelector(done)?.classList.add('fresh'); done = ''; }
  }

  // Przejście między ekranami; dotknięta rycina powiększa się w kartę, a przy powrocie wraca na miejsce.
  let prev = location.hash; const NAME = 'rycina', card = h => { const p = /^#\/(roslina|gatunek)\//.test(h) && document.querySelector(`#view a[href="${CSS.escape(h)}"] .pic`), r = p && p.getBoundingClientRect(); return r && r.bottom > 0 && r.top < innerHeight ? p : null; };
  function go(draw) {
    const from = prev, to = location.hash; prev = to; if (!moving() || !document.startViewTransition || document.hidden || /\/3d$/.test(from + to) || /\/3d$/.test(from)) { draw(); return Promise.resolve(); }
    const named = [], name = e => { if (e) { e.style.viewTransitionName = NAME; named.push(e); } }, hero = () => $('#title .hero .pic'), into = card(to); name(into || hero());
    const t = document.startViewTransition(() => { named.splice(0).forEach(e => e.style.viewTransitionName = ''); draw(); name(into ? hero() : card(from)); });
    t.ready.catch(() => {}); t.finished.catch(() => {}).then(() => named.forEach(e => e.style.viewTransitionName = '')); return t.updateCallbackDone;
  }
  return { flower, splash, after, go, setting: () => `<div class="card"><h2>Animacje</h2><label class="tick"><input type="checkbox" id="ruchsw" ${localStorage.getItem('ruch') === '0' ? '' : 'checked'}><span>Rozkwitanie, wiatr na rabacie, pogoda i płynne przejścia</span></label>${calm.matches ? '<p class="soft">Teraz animacje są wyłączone, bo urządzenie ma włączone ograniczenie ruchu.</p>' : ''}</div>` };
})();
