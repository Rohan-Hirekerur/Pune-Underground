// Famous places, each filmed along the path that the game's own film of it takes. On a wide screen one stands open and the others are slices beside it, on a phone they are cards to swipe.
// Only the one that is looked at plays, and nothing is fetched before.
import { play } from './sound.js';
const calm = matchMedia('(prefers-reduced-motion: reduce)'),
  cards = matchMedia('(max-width: 800px)'); // as in site.css
export function sights() {
  const box = document.getElementById('reels'),
    all = [...box.querySelectorAll('.reel')],
    still = calm.matches || navigator.connection?.saveData;
  let on = all[0],
    seen = false,
    mine = false; // somebody has chosen one, so they no longer change by themselves
  const film = (el) => el.querySelector('video'),
    run = () => {
      for (const el of all) if (el !== on || !seen) film(el).pause();
      if (still || !seen) return;
      const v = film(on);
      v.loop = cards.matches || mine;
      play(v, `/site/sights/${on.dataset.id}${cards.matches ? '-tall' : ''}.mp4`);
    },
    open = (el) => {
      if (el === on) return;
      on = el;
      for (const o of all) {
        o.classList.toggle('on', o === el);
        o.querySelector('button').setAttribute('aria-expanded', o === el);
      }
      film(el).currentTime = 0;
      run();
    };
  for (const el of all) {
    const v = film(el);
    v.addEventListener('playing', () => el.classList.add('live'));
    v.addEventListener('ended', () => seen && !mine && open(all[(all.indexOf(el) + 1) % all.length]));
    el.querySelector('button').addEventListener('click', () => {
      if (cards.matches) return el.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' });
      mine = true;
      open(el);
    });
  }
  new IntersectionObserver(
    ([e]) => {
      seen = e.isIntersecting;
      run();
    },
    { threshold: 0.25 },
  ).observe(box);
  // on a phone: the card in the middle
  const middle = new IntersectionObserver(
    (l) => {
      if (cards.matches) for (const e of l) if (e.isIntersecting) open(e.target);
    },
    { root: box, threshold: 0.7 },
  );
  for (const el of all) middle.observe(el);
  cards.addEventListener('change', run);
}
