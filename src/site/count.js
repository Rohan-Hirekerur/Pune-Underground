// Figures that roll into place like those of an old kilometre counter, when they come into view. show(n) lets one roll on to another number, for figures that are live one day.
const calm = matchMedia('(prefers-reduced-motion: reduce)'),
  wheel = (from, to, turns) => {
    // every figure that passes by, from the one that stands there now
    const n = ((to - from + 10) % 10) + turns * 10;
    return Array.from({ length: n + 1 }, (_, i) => (from + i) % 10);
  };
export function counter(el) {
  let now = 0;
  const show = (n, turns = 0) => {
    const text = n.toLocaleString('en-IN'),
      old = now.toLocaleString('en-IN').padStart(text.length, ' ');
    now = n;
    el.setAttribute('aria-label', text);
    el.setAttribute('role', 'img');
    if (calm.matches) return void (el.textContent = text);
    let place = text.replace(/\D/g, '').length;
    const wheels = [];
    el.replaceChildren(
      ...[...text].map((c, i) => {
        const box = document.createElement('i');
        if (!/\d/.test(c)) {
          box.textContent = c;
          return box;
        }
        place--;
        const strip = document.createElement('span'),
          // the last figure is the fastest wheel
          list = wheel(Number(old[i]) || 0, Number(c), turns && turns + Math.max(0, 3 - place));
        strip.append(...list.map((d) => Object.assign(document.createElement('b'), { textContent: d })));
        box.className = 'wheel';
        box.append(strip);
        strip.animate(
          [{ transform: 'none' }, { transform: `translateY(${(-100 * (list.length - 1)) / list.length}%)` }],
          { duration: turns ? 1500 + 350 * i : 900, easing: 'cubic-bezier(.16,.84,.28,1)', fill: 'forwards' },
        );
        wheels.push([box, strip]);
        return box;
      }),
    );
    // A wheel is as wide as its widest figure, which leaves a gap beside a 1. So it is as wide as the figure that it stops at, from the start, or the line would move
    // while it rolls. Wider ones that pass by are cut at both sides. Measured first, all at once
    const em = parseFloat(getComputedStyle(el).fontSize);
    for (const [box, strip, wide, own] of wheels.map(([box, strip]) => {
      strip.lastChild.style.justifySelf = 'center';
      return [box, strip, box.getBoundingClientRect().width / em, strip.lastChild.getBoundingClientRect().width / em];
    })) {
      box.style.width = `${own}em`;
      strip.style.width = `${wide}em`;
      strip.style.marginLeft = `${(own - wide) / 2}em`;
    }
  };
  return { show };
}
export function counters(root = document) {
  for (const el of root.querySelectorAll('[data-count]')) {
    const c = counter(el);
    el.show = c.show;
    new IntersectionObserver(
      ([e], o) => {
        if (!e.isIntersecting) return;
        o.disconnect();
        c.show(Number(el.dataset.count), 1);
      },
      { threshold: 0.6 },
    ).observe(el);
  }
}
