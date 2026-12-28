// The website's front page, as HTML that can be read without a script. src/site/ makes it move. What the page says about the city comes from the game's own lists:
// famous places from areas/, cars from src/vehicle/cars.js, songs from src/game/music.js, so a new part of the city or a new song appears here by itself.
import fs from 'node:fs';
import path from 'node:path';
import { CARS, COLOURS } from '../../src/vehicle/cars.js';
import { TRACKS } from '../../src/game/music.js';
import { SCENES } from '../../src/game/reel.js';
import { LINKS, TEASER, VIDEOS } from '../../src/site/links.js';
import { VIEW } from '../../src/site/view.js';
import { BOARDS } from './boards.mjs';
import { WORDMARK } from './wordmark.mjs';
const ROOT = path.join(import.meta.dirname, '../..'),
  esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]),
  nagari = (n) => Number(n).toLocaleString('mr-IN-u-nu-deva'),
  plain = (n) => Number(n).toLocaleString('en-IN'),
  // Marathi first, English second
  two = ([mr, en], tag = 'p', cls = '') =>
    `<${tag}${cls && ` class="${cls}"`}><span lang="mr">${esc(mr)}</span> <span class="en">${esc(en)}</span></${tag}>`;
export const wordmark = (id = '') =>
  `<svg class="wordmark"${id && ` id="${id}"`} viewBox="0 0 964 380" role="img" aria-label="Pune Underground"><path d="${WORDMARK[0]}" fill="#fff"/><path d="${WORDMARK[1]}" fill="#8dff4f"/></svg>`;
const areas = () => JSON.parse(fs.readFileSync(path.join(ROOT, 'public/areas/index.json'), 'utf8'));

// What the game can do, as the notices that hang on Pune's gates. [style of the board, Marathi, English, what is behind it]
const RULES = [
  ['blue', 'रस्ता ओला आहे. मजा करा.', 'The road is wet. Enjoy it.', 'Drift, nitrous, automatic or manual gears. Drive it like an arcade game or like the real thing.'],
  ['yellow', 'सिग्नल सगळ्यांसाठी आहे. दुचाकी सोडून.', 'The signal is for everybody. Except two-wheelers.', 'Queues, rickshaws, buses, handcarts and dogs. They hear your horn, and they have opinions.'],
  ['white', 'पाट्या आणि दिवे धडकल्यावर पडतात. झाडं नाही.', 'Boards and lamps fall when you hit them. Trees do not.', 'One rule for every car. People and dogs always get away.'],
  ['wood', 'आत बसूनही चालवता येते.', 'You can drive from the inside, too.', 'A cockpit for each car, with hands that steer, shift and find the horn.'],
  ['green', 'बोटं, कीबोर्ड, कंट्रोलर. काहीही चालेल.', 'Fingers, keys, a controller. Anything goes.', 'Or tilt the phone to steer. On a computer, the triggers of a PS5 controller push back.'],
  ['blue', 'नेटवर्क गेलं तरी गेम जात नाही.', 'The network may go. The game stays.', 'After the first visit the city is stored on your device and runs offline.'],
]; // prettier-ignore
const SAYS = {
  'one-to-four': 'Marathi house about the hours in which Pune is closed.',
  'dipper-maar': 'What trucks have painted on their backs, over halgi and dholki.',
  'awaaz-yetoy-ka': 'A deep voice on a call that never quite connects. Then the drop.',
  'parkingcha-powada': 'A ballad for heroes. The heroic deed is finding a parking space.',
  katta: 'Dhol and tasha. This one plays in the menus.',
};

const play = (where) =>
  `<a class="go" href="/play" data-play="${where}"><b lang="mr">सुरू करा</b><span class="en">Play now</span></a>`;
const arrive = (soon) =>
  soon ? `<p class="go wait"><b lang="mr">लवकरच</b><span class="en">Coming soon</span></p>` : play('hero');

function hero(soon) {
  const [, , mr, en] = SCENES[0];
  return `<section id="boot" class="hero">
<picture><source media="(orientation:portrait)" srcset="/site/hero-tall.webp"><img src="/site/hero.webp" srcset="/site/hero-small.webp 960w,/site/hero.webp 1920w" sizes="100vw" width="1920" height="1080" alt="A white car slides past Karve Putala in Kothrud at night, mirrored in the wet road" fetchpriority="high"></picture>
<video id="reel" muted loop playsinline disablepictureinpicture preload="none" tabindex="-1" aria-hidden="true" data-wide="/site/wide.mp4"></video>
<div class="front">
<h1>${wordmark()}</h1>
${two(['रात्री पुणे आपलं असतं.', 'At night, Pune is ours.'], 'p', 'say')}
<p class="what">A free driving game on the real streets of Pune, just after the rain. It runs in your browser. Nothing to install.</p>
<div class="acts">${arrive(soon)}<a class="see" href="#teaser"><b lang="mr">टीझर बघा</b><span class="en">Watch the teaser</span></a></div>
<p class="fits" id="fits">For computers and Android, in Chrome or Edge.</p>
</div>
<p class="plate" id="plate" aria-hidden="true"><b lang="mr">${esc(mr)}</b><span>${esc(en)}</span></p>
</section>`;
}
const teaser = () => `<section id="teaser" class="teaser">
<div class="wide">
<button class="screen" id="screen" aria-label="Play the teaser, with sound, 48 seconds"><img src="/site/teaser.webp" srcset="/site/teaser-small.webp 960w,/site/teaser.webp 1920w" sizes="(min-width:1200px) 1120px,100vw" width="1920" height="1080" loading="lazy" alt="The Maval 4x4 in front of Bal Gandharva Ranga Mandir"><i class="tri"></i></button>
<div class="beside"><h2><span lang="mr">टीझर</span> <span class="en">The teaser</span></h2>
<p class="count" id="views"><b>${plain(TEASER.views)}</b><span class="en">views ${esc(TEASER.when[1])}</span><span lang="mr">${esc(TEASER.when[0])} ${nagari(TEASER.views)} वेळा पाहिला</span></p>
<p class="en note">Everything in it is filmed in the game. 48 seconds, best with sound.</p></div>
</div></section>`;

function streets() {
  const all = areas().flatMap((a) => a.sights),
    pins = all
      .map((s) => {
        const [x, y] = VIEW.at(s.x, s.z);
        return `<button class="pin" data-id="${esc(s.id)}" style="left:${(x * 100).toFixed(2)}%;top:${(y * 100).toFixed(2)}%" aria-label="Riddle: ${esc(s.riddle[1])}"></button>`;
      })
      .join('');
  return `<section id="streets" class="streets">
<div class="lead"><h2><span lang="mr">खरे रस्ते.</span> <span class="en">Real streets.</span></h2>
<p class="en">Deccan, JM Road, FC Road, Karve Road, Kothrud and the Peths, joined into one city. ${all.length} famous places are hidden in it. The map only gives riddles. How well do you know Pune?</p></div>
<div class="table"><div class="pan" id="pan"><div class="map" id="map" style="aspect-ratio:${VIEW.wide} / ${VIEW.high}"><canvas aria-hidden="true"></canvas>${pins}</div></div>
<img class="nomap" src="/site/patya-map.webp" width="384" height="256" loading="lazy" alt="येथे पत्ता विचारू नये. आम्ही नकाशा नाही. Do not ask for directions here. We are not a map.">
<div class="riddle" id="riddle" aria-live="polite"></div></div>
<p class="source">Streets: © <a href="https://www.openstreetmap.org/copyright" rel="noopener">OpenStreetMap contributors</a>, ODbL</p>
</section>`;
}
function shops() {
  const half = Math.ceil(BOARDS.length / 2),
    // each row twice, so that it can run on without an end
    row = (list, cls) =>
      `<div class="row ${cls}">${[0, 1].map((n) => `<ul${n ? ' aria-hidden="true"' : ''}>${list.map(([name]) => `<li><img src="/site/boards/${name}.webp" width="640" height="152" loading="lazy" alt="${n ? '' : esc(name.replace(/-/g, ' '))}"><img class="wet" src="/site/boards/${name}-wet.webp" width="160" height="76" loading="lazy" alt=""></li>`).join('')}</ul>`).join('')}</div>`;
  return `<section id="shops" class="shops">
<div class="lead"><h2><span lang="mr">खोटी दुकानं.</span> <span class="en">Fake shops.</span></h2>
<p class="en">Where a real shop stands, an invented one of the same kind hangs its board. Any likeness is the sign painter’s fault.</p></div>
<div class="street">${row(BOARDS.slice(0, half), 'left')}${row(BOARDS.slice(half), 'right')}</div>
</section>`;
}
const garage = () => `<section id="garage" class="garage">
<div class="stage" id="stage"><img src="/site/flash.webp" srcset="/site/flash-small.webp 960w,/site/flash.webp 1920w" sizes="100vw" width="1920" height="1080" loading="lazy" alt="The Maval 4x4 at night with its headlamps on"><canvas id="car" aria-label="The car, to turn with a finger or the mouse"></canvas></div>
<div class="lead"><h2><span lang="mr">गाडी निवडा.</span> <span class="en">Pick your car.</span></h2></div>
<div class="bench"><div class="cars" role="group" aria-label="Car">${CARS.map((c, i) => `<button data-car="${c.id}" data-colour="${c.colours[0]}" aria-pressed="${!i}"><b lang="mr">${esc(c.marathi)}</b><span class="en">${esc(c.name)}</span><small class="en">${esc(c.line)}</small></button>`).join('')}</div>
<div class="paints" role="group" aria-label="Paint">${COLOURS.map(([n, c], i) => `<button data-paint="${i}" aria-label="${esc(n)}" title="${esc(n)}" aria-pressed="${i === CARS[0].colours[0]}" style="--c:#${c.toString(16).padStart(6, '0')}"></button>`).join('')}</div>
<button class="dip" id="dip"><b lang="mr">डिपर मार</b><span class="en">Flash the lamps</span></button></div>
</section>`;
const rules = () => `<section id="rules" class="rules">
<div class="lead"><h2><span lang="mr">सूचना.</span> <span class="en">House rules.</span></h2></div>
<ul>${RULES.map(([style, mr, en, more]) => `<li><div class="patya ${style}"><p lang="mr">${esc(mr)}</p><p class="en">${esc(en)}</p></div><p class="more en">${esc(more)}</p></li>`).join('')}</ul>
</section>`;
const songs =
  () => `<section id="songs" class="songs"><img src="/site/cockpit.webp" srcset="/site/cockpit-small.webp 960w,/site/cockpit.webp 1920w" sizes="80vw" width="1920" height="1080" loading="lazy" alt="">
<div class="lead"><h2><span lang="mr">गाणी.</span> <span class="en">The songs.</span></h2>
<p class="en">Written for the game, and played while you drive. Lyric videos with shots from the game are on their way to YouTube.</p></div>
<ol>${[...TRACKS.drive, TRACKS.menu]
    .map((t) => {
      const id = path.basename(t.file, '.mp3'),
        v = VIDEOS[id],
        secs = Math.round(t.loop + (t.intro ?? 0));
      return `<li data-song="${esc(t.file)}"><button class="tap" aria-label="Play ${esc(t.en)}"><i></i></button><p class="name"><b lang="mr">${esc(t.mr)}</b><span class="en">${esc(t.en)}</span></p><p class="about en">${esc(SAYS[id] ?? '')}</p><p class="time en">${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}</p>${v ? `<button class="film" data-video="${esc(v)}"><b lang="mr">व्हिडिओ</b><span class="en">Lyric video</span></button>` : '<p class="film none"><b lang="mr">व्हिडिओ लवकरच</b><span class="en">Video soon</span></p>'}<span class="far" aria-hidden="true"></span></li>`;
    })
    .join('')}</ol>
<div class="video" id="video" hidden></div>
</section>`;
function chai(soon) {
  const outside = (href, cls, mr, en) =>
      href ? `<a class="${cls}" href="${esc(href)}" target="_blank" rel="noopener"><b lang="mr">${mr}</b><span class="en">${en}</span></a>` : '', // prettier-ignore
    social = outside(LINKS.instagram, 'see', 'इन्स्टाग्राम', 'Instagram') + outside(LINKS.youtube, 'see', 'यूट्यूब', 'YouTube'); // prettier-ignore
  return `<section id="chai" class="chai"><img src="/site/rain.webp" srcset="/site/rain-small.webp 960w,/site/rain.webp 1920w" sizes="100vw" width="1920" height="1080" loading="lazy" alt="">
<div class="patya wood"><p lang="mr">खेळ फुकट आहे. चहा नाही.</p><p class="en">The game is free. The tea is not.</p></div>
<div class="tea"><p class="en">The whole game is free. If you like the drive, a cutting chai keeps the lamps on.</p>
<div class="acts">${LINKS.support ? outside(LINKS.support, 'go', 'एक कटिंग', 'Buy a cutting chai') : '<p class="go wait"><b lang="mr">टपरी लवकरच उघडेल</b><span class="en">The tea stall opens soon</span></p>'}${social}</div></div>
${soon ? '' : `<div class="last">${play('foot')}</div>`}
</section>`;
}
const bar = (soon) =>
  `<header class="bar" id="bar"><a class="mark" href="/" aria-label="Pune Underground">${wordmark()}</a><nav aria-label="Page"><a href="#streets">Streets</a><a href="#garage">Garage</a><a href="#songs">Songs</a><a href="/about">About</a></nav>${soon ? '<a class="go small" href="#teaser"><b lang="mr">टीझर</b></a>' : '<a class="go small" href="/play" data-play="bar"><b lang="mr">सुरू करा</b><span class="en">Play</span></a>'}</header>`;
export const foot = () =>
  `<footer class="foot"><p class="en">Streets, landmarks and jams are real. Shops are not.</p><nav aria-label="More"><a href="/about">About the game</a><a href="/about#play">Controls</a><a href="/about#licences">Credits</a>${LINKS.instagram ? `<a href="${esc(LINKS.instagram)}" rel="noopener">Instagram</a>` : ''}${LINKS.youtube ? `<a href="${esc(LINKS.youtube)}" rel="noopener">YouTube</a>` : ''}<a href="${LINKS.code}" rel="noopener">Code on GitHub</a></nav></footer>`;
export const home = (soon) =>
  [bar(soon), '<main>', hero(soon), teaser(), streets(), shops(), garage(), rules(), songs(), chai(soon), '</main>', foot()].join('\n'); // prettier-ignore

// What stands at /play until the game is public, and at addresses that do not exist: one notice each, nothing to load but a picture
const notice = (title, board, lines, picture) => `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="theme-color" content="#07080c"><meta name="robots" content="noindex"><title>${esc(title)}</title><link rel="icon" href="/icons/icon.svg" type="image/svg+xml">
<style>@font-face{font-family:Khand;font-weight:700;font-display:swap;src:url(/site/fonts/khand7-devanagari.woff2);unicode-range:U+900-97F,U+200C-200D,U+20B9}@font-face{font-family:Khand;font-weight:700;font-display:swap;src:url(/site/fonts/khand7-latin.woff2)}*{box-sizing:border-box}html{background:#07080c;color:#f3f5f7;font:700 1.25rem/1.35 Khand,sans-serif;color-scheme:dark}body{margin:0;min-height:100svh;display:grid;align-content:end;padding:clamp(1.25rem,5vw,4rem);background:linear-gradient(0deg,#07080c 12%,#07080c99 40%,#07080c22 70%),url(${picture}) 50% 30%/cover}h1{margin:0;font-size:clamp(3rem,11vw,7rem);line-height:.95}p{margin:.35em 0 0}.en{color:#8dff4f}a{display:inline-block;margin-top:1.4rem;padding:.55em 1.3em .45em;background:#8dff4f;color:#0a1204;text-decoration:none;font-size:1.35rem;border-radius:4px}a:focus-visible{outline:3px solid #fff;outline-offset:3px}</style></head>
<body><main><h1 lang="mr">${esc(board)}</h1>${lines.map(([mr, en]) => `<p lang="mr">${esc(mr)}</p><p class="en">${esc(en)}</p>`).join('')}<a href="/"><span lang="mr">मुख्य पान</span> · Home</a></main></body></html>
`;
export const soon = () =>
  notice('Pune Underground: coming soon', 'लवकरच.', [['तोपर्यंत झोपमोड करू नये.', 'Coming soon. Until then, do not disturb.']], '/site/asleep.webp'); // prettier-ignore
export const lost = () =>
  notice('This road is closed', 'रस्ता बंद आहे.', [['हा पत्ता सापडला नाही. आम्ही नकाशा नाही.', 'This address does not exist. We are not a map.']], '/site/jam.webp'); // prettier-ignore
