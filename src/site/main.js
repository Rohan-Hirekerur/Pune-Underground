// What moves on the website (tools/site/home.mjs wrote the page itself): the film at the top, figures, famous places, songs, and, once they are near, the map and the garage.
import { roll } from '../roll.js';
import { words } from '../game/reel.js';
import { inside, chrome } from '../inside.js';
import { counters } from './count.js';
import { sights } from './sights.js';
import { play } from './sound.js';
const $ = (id) => document.getElementById(id),
  // The game was at this address until 28 December 2026. A link or bookmark with one of its options goes on to it
  old = /[?&](app|area|at|gfx|gl|hold)\b/.test(location.search);
if (old) location.replace(`/play${location.search}`);

// --- the first screen: the film that the game shows while it loads, and the name of what can be seen
roll(window);
const film = $('reel'),
  plate = $('plate'),
  hero = $('boot');
if (film?.isConnected) {
  let said = '';
  const name = () => {
    if (film.paused || !film.currentTime) return;
    const [mr, en] = words(film.currentTime);
    if (en === said) return;
    said = en;
    plate.children[0].textContent = mr;
    plate.children[1].textContent = en;
    plate.classList.remove('new');
    void plate.offsetWidth; // begins its small movement again
    plate.classList.add('new');
  };
  setInterval(name, 100);
}
new IntersectionObserver(([e]) => {
  $('bar').classList.toggle('in', !e.isIntersecting);
  if (!film?.isConnected) return;
  if (e.isIntersecting) film.again?.();
  else film.pause();
}).observe(hero);

// --- the way into the game: out of the small browser of another app, and an honest word on an iPhone (#112)
const app = inside(navigator.userAgent),
  apple = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1); // prettier-ignore
if (app?.phone === 'android')
  for (const a of document.querySelectorAll('[data-play]')) a.href = chrome(new URL('/play', location.href).href);
if (apple) {
  const fits = $('fits');
  fits.classList.add('warn');
  fits.innerHTML =
    '<b lang="mr">आयफोनवर अजून नीट चालत नाही.</b> <span class="en">On an iPhone or iPad the picture can still freeze. We are on it. A computer or an Android phone works.</span>';
}

// --- figures roll into place
counters();

// --- the teaser, as long as it is not on YouTube (links.js)
$('screen')?.addEventListener('click', () => {
  const tall = matchMedia('(orientation:portrait) and (max-width:700px)').matches,
    video = Object.assign(document.createElement('video'), { controls: true, playsInline: true, poster: '/site/teaser.webp' }); // prettier-ignore
  video.className = tall ? 'screen tall' : 'screen';
  $('screen').replaceWith(video);
  video.focus();
  play(video, tall ? '/site/teaser-tall.mp4' : '/site/teaser.mp4');
});

// --- the songs: the list, and the video of the chosen one beside it. It is YouTube's own player, and nothing is asked of YouTube before somebody has chosen
const list = [...document.querySelectorAll('[data-song]')];
function show(cover) {
  if (!cover) return;
  const frame = Object.assign(document.createElement('iframe'), {
    src: `https://www.youtube-nocookie.com/embed/${encodeURIComponent(cover.dataset.video)}?autoplay=1&rel=0`,
    title: cover.getAttribute('aria-label'),
    allow: 'autoplay; encrypted-media; fullscreen; picture-in-picture',
  });
  frame.was = cover;
  cover.replaceWith(frame);
}
for (const b of list)
  b.addEventListener('click', () => {
    for (const frame of document.querySelectorAll('.tv iframe')) frame.replaceWith(frame.was); // the one before stops
    for (const o of list) {
      o.setAttribute('aria-pressed', o === b);
      $(`tv-${o.dataset.song}`).hidden = o !== b;
    }
    const tv = $(`tv-${b.dataset.song}`);
    show(tv.querySelector('[data-video]'));
    if ($('show').getBoundingClientRect().top < 0) $('show').scrollIntoView({ block: 'start' }); // on a phone it stands above the list
  });
for (const cover of document.querySelectorAll('.tv [data-video]'))
  cover.addEventListener('click', (e) => {
    if (e.metaKey || e.ctrlKey) return;
    e.preventDefault();
    show(cover);
  });

// --- what is large is fetched when it is nearly on the screen
const near = (id, load, margin = '60%') =>
  new IntersectionObserver(
    ([e], o) => {
      if (!e.isIntersecting) return;
      o.disconnect();
      load().catch((err) => console.warn(id, err)); // the page is whole without it: a picture stands in its place
    },
    { rootMargin: `${margin} 0px` },
  ).observe($(id));
if (!old) {
  sights();
  near('streets', async () => (await import('./map.js')).map());
  if (!navigator.connection?.saveData)
    near('garage', async () => (await import('./garage.js')).garage({ apple }), '5%'); // some megabytes: only for who gets there
}
