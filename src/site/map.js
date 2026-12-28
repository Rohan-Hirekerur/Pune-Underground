// The map of the website: the streets of the game (public/areas/index.json), drawn as they look from high above at night, with lamps of cars that move along them.
// The famous places are only riddles until somebody gives up. Who has found one in the game sees it lit here, because both live at the same address.
import { VIEW } from './view.js';
const calm = matchMedia('(prefers-reduced-motion: reduce)'),
  el = (tag, text, attrs = {}) => Object.assign(document.createElement(tag), { textContent: text }, attrs),
  // [width in metres, colour] by importance, the main roads first
  ROADS = [
    [15, '#ffc27a'],
    [12, '#e59a4c'],
    [7, '#8a5a34'],
    [4.5, '#4d3a30'],
  ],
  CARS = 150;
function found() {
  try {
    return new Set(JSON.parse(localStorage.getItem('garage'))?.found ?? []);
  } catch {
    return new Set();
  }
}
export async function map() {
  const box = document.getElementById('map'),
    pan = document.getElementById('pan'),
    card = document.getElementById('riddle'),
    canvas = box.querySelector('canvas'),
    areas = await (await fetch('/areas/index.json')).json(),
    sights = new Map(areas.flatMap((a) => a.sights.map((s) => [s.id, s]))),
    mine = found(),
    // [importance, x, y, x, y, …] in shares of the picture
    roads = areas.flatMap(
      (a) =>
      a.roads.map(([k, ...p]) => ({ k: Math.min(3, Math.max(0, k)), p: p.reduce((o, _, i) => (i % 2 ? o : [...o, VIEW.at(p[i], p[i + 1])]), []) })), // prettier-ignore
    );
  let W = 0,
    H = 0,
    still = null;
  const trace = (g, r) => r.p.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x * W, y * H));
  // the streets do not change, so they are drawn once
  const lay = () => {
    const k = Math.min(devicePixelRatio, 2);
    W = box.clientWidth * k;
    H = box.clientHeight * k;
    canvas.width = W;
    canvas.height = H;
    still = new OffscreenCanvas(W, H);
    const g = still.getContext('2d'),
      metre = W / VIEW.wide;
    g.lineCap = g.lineJoin = 'round';
    // the glow is laid on in thin coats, because not every browser can blur a drawing
    for (const [soft, alpha] of [
      [13, 0.025],
      [10.5, 0.03],
      [8.4, 0.035],
      [6.6, 0.045],
      [5, 0.06],
      [3.7, 0.08],
      [2.6, 0.13],
      [1.7, 0.25],
      [1, 1],
    ])
      for (let c = 3; c >= 0; c--) {
        if (soft > 1 && c > 1) continue; // only main roads glow
        g.globalAlpha = alpha;
        g.strokeStyle = ROADS[c][1];
        g.lineWidth = Math.max(c < 2 ? 1.3 * k : 0.7 * k, ROADS[c][0] * metre) * soft;
        g.beginPath();
        for (const r of roads) if (r.k === c) trace(g, r);
        g.stroke();
      }
  };
  // cars: each on a main road, from one end to the other, then on the next road that begins there
  const ends = new Map(),
    key = ([x, y]) => `${Math.round(x * 2000)},${Math.round(y * 2000)}`,
    main = roads.filter((r) => r.k < 3 && r.p.length > 1);
  for (const r of main) {
    r.long = r.p.slice(1).map(([x, y], i) => Math.hypot((x - r.p[i][0]) * VIEW.wide, (y - r.p[i][1]) * VIEW.high));
    r.sum = r.long.reduce((a, b) => a + b, 0);
    for (const way of [1, -1]) {
      const k = key(r.p.at(way > 0 ? 0 : -1));
      ends.set(k, [...(ends.get(k) ?? []), { r, way }]);
    }
  }
  const total = main.reduce((n, r) => n + r.sum, 0),
    somewhere = () => {
      let d = Math.random() * total;
      const r = main.find((q) => (d -= q.sum) < 0) ?? main[0];
      return { r, way: Math.random() < 0.5 ? 1 : -1, s: Math.random() * r.sum, v: 45 + Math.random() * 60 };
    },
    cars = Array.from({ length: CARS }, somewhere);
  const step = (dt) => {
    for (const c of cars) {
      c.s += c.v * dt;
      if (c.s < c.r.sum) continue;
      const next = (ends.get(key(c.r.p.at(c.way > 0 ? -1 : 0))) ?? []).filter((o) => o.r !== c.r);
      if (next.length) Object.assign(c, next[(Math.random() * next.length) | 0], { s: 0 });
      else Object.assign(c, { way: -c.way, s: 0 });
    }
  };
  const draw = () => {
    const g = canvas.getContext('2d'),
      k = Math.min(devicePixelRatio, 2);
    g.globalCompositeOperation = 'copy';
    g.drawImage(still, 0, 0);
    g.globalCompositeOperation = 'lighter';
    for (const c of cars) {
      let d = c.way > 0 ? c.s : c.r.sum - c.s,
        i = 0;
      while (i < c.r.long.length - 1 && d > c.r.long[i]) d -= c.r.long[i++];
      const [a, b] = [c.r.p[i], c.r.p[i + 1]],
        t = Math.min(1, Math.max(0, d / (c.r.long[i] || 1))),
        dx = (b[0] - a[0]) * W * c.way,
        dy = (b[1] - a[1]) * H * c.way,
        l = Math.hypot(dx, dy) || 1,
        // on the left, as in India
        x = (a[0] + (b[0] - a[0]) * t) * W + (dy / l) * 1.6 * k,
        y = (a[1] + (b[1] - a[1]) * t) * H - (dx / l) * 1.6 * k;
      g.lineCap = 'round';
      g.lineWidth = 1.7 * k;
      for (const [colour, from, to] of [
        ['#ff2a1f', -3.2, -0.6],
        ['#fff4dc', 0.6, 3.6],
      ]) {
        g.strokeStyle = colour;
        g.beginPath();
        g.moveTo(x + (dx / l) * from * k, y + (dy / l) * from * k);
        g.lineTo(x + (dx / l) * to * k, y + (dy / l) * to * k);
        g.stroke();
      }
    }
  };
  let seen = false,
    last = 0;
  const run = (t) => {
    if (!seen || calm.matches) return;
    if (t - last > 30) {
      step(Math.min(0.1, (t - last) / 1000));
      draw();
      last = t;
    }
    requestAnimationFrame(run);
  };
  new ResizeObserver(() => {
    lay();
    draw();
  }).observe(box);
  new IntersectionObserver(([e]) => {
    if (seen === e.isIntersecting) return;
    seen = e.isIntersecting;
    if (seen) requestAnimationFrame(run);
  }).observe(box);

  // --- the riddles
  const pins = [...box.querySelectorAll('.pin')],
    two = (tag, [mr, en], cls = '') => {
      const e = el(tag, '', { className: cls });
      e.append(el('span', mr, { lang: 'mr' }), ' ', el('span', en, { className: 'en' }));
      return e;
    },
    told = new Set(mine),
    show = (id, tell = told.has(id)) => {
      const s = sights.get(id);
      for (const p of pins) p.classList.toggle('on', p.dataset.id === id);
      const all = [two('p', s.riddle, 'ask')];
      if (tell) {
        told.add(id);
        pins.find((p) => p.dataset.id === id).classList.add('told');
        all.push(two('h3', [s.mr, s.en]), two('p', s.say, 'say'));
      } else {
        const b = two('button', ['हरलो. सांगा.', 'I give up. Tell me.'], 'see');
        b.addEventListener('click', () => show(id, true));
        all.push(b);
      }
      const next = two('button', ['पुढचं कोडं', 'Next riddle'], 'next');
      next.addEventListener('click', () => {
        const to = pins[(pins.findIndex((p) => p.dataset.id === id) + 1) % pins.length];
        show(to.dataset.id);
        pan.scrollTo({ left: to.offsetLeft - pan.clientWidth / 2, behavior: calm.matches ? 'auto' : 'smooth' });
      });
      all.push(next);
      if (mine.size) all.push(two('p', [`खेळात सापडलेली: ${mine.size.toLocaleString('mr-IN-u-nu-deva')}`, `Found in the game: ${mine.size} of ${pins.length}`], 'mine')); // prettier-ignore
      card.replaceChildren(...all);
    };
  for (const p of pins) {
    p.classList.toggle('told', mine.has(p.dataset.id));
    p.addEventListener('click', () => show(p.dataset.id));
  }
  const first = pins.find((p) => p.dataset.id === 'tanpura') ?? pins[0];
  show(first.dataset.id);
  pan.scrollLeft = first.offsetLeft - pan.clientWidth * 0.6;
}
