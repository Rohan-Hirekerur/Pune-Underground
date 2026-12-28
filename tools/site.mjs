// What search engines, link previews and assistants read about the game (#104): the tags in the head of index.html (the website) and play.html (the game), the
// page about.html, llms.txt, robots.txt and sitemap.xml. vite.site.js writes them during a build and the dev server hands them out. The front page itself: site/home.mjs. Page and llms.txt are made from one list of facts below, and the
// places come from areas/, the controls from src/game/keys.js, so none of them goes out of date.
import fs from 'node:fs';
import path from 'node:path';
import { KEYS, PAD, THUMBS } from '../src/game/keys.js';
import { CREDITS, SOURCES } from '../src/game/credits.js';
import { logo } from '../src/logo.js';
import { foot, home, lost, soon } from './site/home.mjs';

// The website goes out before the game does: /play says that it is coming (npm run build:soon)
export const SOON = process.env.PUNE_PLAY === 'soon';

// The public address of the website, such as https://host.domain without a slash at the end. PUNE_SITE in the environment takes its place.
// While it is empty, everything that needs a full address is left out: canonical, og:url, og:image, sitemap.xml and the addresses in the structured data.
export const ADDRESS = 'https://puneunderground.com';
export const address = (a = process.env.PUNE_SITE ?? ADDRESS) => {
  if (!a) return '';
  const u = new URL(a);
  if (u.protocol !== 'https:' || u.pathname !== '/' || u.search || u.hash)
    throw Error(`The address of the website has to be https://host and nothing after it, not ${a}`);
  return u.origin;
};
// The files that are not part of the game: not stored on a device (tools/precache.mjs), and always asked from the network (public/sw.js)
export const APART = ['index.html', '404.html', 'about.html', 'llms.txt', 'robots.txt', 'sitemap.xml', 'share.jpg'];
const ROOT = path.join(import.meta.dirname, '..'),
  NAME = 'Pune Underground',
  TITLE = `${NAME}: free night driving game on the real streets of Pune`,
  START = `Play ${NAME}`,
  PAGE = `About ${NAME}: places, controls and questions`,
  SHARE = 'Night streets of Pune from the game Pune Underground',
  // where Cloudflare serves about.html. /about.html leads there too, and is what a link inside the game can use on every server
  ABOUT = '/about',
  PLAY = '/play';

export function places(root = ROOT) {
  const dir = path.join(root, 'areas'),
    read = (f) => JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
  return fs
    .readdirSync(dir)
    .filter((d) => fs.existsSync(path.join(dir, d, 'area.json')))
    .sort()
    .map((id) => {
      const a = read(`${id}/area.json`),
        f = `${id}/sights.json`;
      return {
        title: a.title,
        mr: a.mr,
        ready: a.ready !== false,
        sights: fs.existsSync(path.join(dir, f)) ? read(f).sights.map((s) => ({ en: s.en, mr: s.mr })) : [],
      };
    });
}
const list = (a) => (a.length > 1 ? `${a.slice(0, -1).join(', ')} and ${a.at(-1)}` : (a[0] ?? ''));
const summary = (areas, soon = SOON) =>
  `${soon ? 'Coming soon: a free' : 'Free'} night driving game in your browser on the real streets of Pune, just after rain: ${list(areas.filter((a) => a.ready).map((a) => a.title))}. Nothing to install.`;
// the sentence of the credits, word for word
const NOTICE = /<p>([^<]*Not affiliated with [^<]*)<\/p>/.exec(SOURCES)[1];

export function facts(areas = places(), soon = SOON) {
  const sights = areas.reduce((n, a) => n + a.sights.length, 0);
  return {
    summary: summary(areas, soon),
    what: [
      'Pune Underground is a free-roam night driving game that runs in the browser. The streets are those of Pune, seen just after rain: wet asphalt, neon, shop signs and sodium street lamps.',
      'The city is alive around you, with signals and queues, bikes, rickshaws, buses, carts, dogs and parked scooters. Road boards and name plates are in Marathi first. There are two cars, the Maval 4x4 and the Dakkhan 88, two ways to drive (arcade and realistic), and an automatic or a manual gearbox.',
    ],
    intro: `The city has these parts, all joined into one. There are ${sights} famous places to discover: hold a button near one, and a short film shows it.`,
    areas,
    devices: [
      'Computers, Android phones and tablets, in a current version of Chrome or Edge. A phone is held sideways to drive.',
      'The game uses WebGPU. A browser without it uses WebGL 2, with the lighter graphics.',
      'A keyboard, a touch screen or a controller all work. The adaptive triggers of a PS5 controller work in Chrome or Edge on a computer.',
    ],
    made: [
      'The course of the roads and lanes, the outlines of the buildings and many trees come from OpenStreetMap. Terrain and most building heights come from measurements. The famous places and the bridges are modelled after reference photos. House fronts, shop names and adverts are invented.',
      'The game is built with Three.js. The engines, tyres and horns are cut from real recordings. The words of the songs were written for the game, and generative AI sings and plays them.',
    ],
    licences: [
      'Streets, buildings and trees: © OpenStreetMap contributors, ODbL. Building heights: © Google, Open Buildings, CC BY 4.0. Cars, models, textures and sounds are openly licensed.',
      'Everybody whose work is in the game is listed below, and in the game under Settings, About.',
      NOTICE,
    ],
    questions: [
      ...(soon
        ? [['Can I play it already?', 'Not yet, but soon. Everything in the teaser is filmed in the game.']]
        : []),
      ['Is it free?', 'Yes. It runs in the browser, and there is nothing to install.'],
      [
        'Does it work offline?',
        'Yes. The game stores the city on your device and then runs without a network. The whole of it is more than 100 MB; on mobile data it asks before it fetches that.',
      ],
      [
        'Does it run on an iPhone or iPad?',
        'Not yet. On an iPhone 14 Pro the picture stops when the drive begins, and we are working on it. Computers and Android work.',
      ],
      [
        'Are the shops real?',
        'No. Shop names and adverts are invented. Streets, landmarks and other public places keep their real names.',
      ],
      ['Is it affiliated with anybody?', NOTICE],
      ['Is there multiplayer?', 'No. It is a game for one player.'],
    ],
  };
}

// The Marathi half of each section of the page: paragraphs, or [question, answer]
const marathi = (areas, soon = SOON) => ({
  header: [
    'पावसाने नुकत्याच भिजलेल्या पुण्याच्या खऱ्या रस्त्यांवर, रात्री गाडी चालवण्याचा मोफत खेळ. ब्राउझरमध्येच चालतो, काहीही इन्स्टॉल करावं लागत नाही.',
  ],
  what: [
    'पुणे अंडरग्राउंड हा रात्रीच्या पुण्यात मनसोक्त गाडी फिरवण्याचा खेळ आहे. रस्ते पुण्याचेच, आणि पाऊस नुकताच पडून गेलेला: ओलं डांबर, निऑन, दुकानांच्या पाट्या आणि रस्त्यावरचे पिवळे दिवे.',
    'शहर जागंच असतं: सिग्नलच्या रांगा, दुचाकी, रिक्षा, बस, हातगाड्या, कुत्री आणि कडेला लावलेल्या स्कूटर. पाट्या आधी मराठीत. गाड्या दोन: मावळ ४x४ आणि दख्खन ८८. गिअर आपोआप किंवा हाताने, जसं आवडेल तसं.',
  ],
  places: [
    `शहराचे सगळे भाग एकमेकांना जोडलेले आहेत. त्यात ${areas.reduce((n, a) => n + a.sights.length, 0).toLocaleString('mr-IN-u-nu-deva')} प्रसिद्ध ठिकाणं शोधायची आहेत. एखाद्या ठिकाणाजवळ गेल्यावर बटण दाबून धरा, की त्याची छोटी फिल्म दिसते.`,
  ],
  devices: [
    'कॉम्प्युटर, अँड्रॉइड फोन आणि टॅबलेट, Chrome किंवा Edge च्या सध्याच्या आवृत्तीत. फोन आडवा धरून चालवायचा. बोटं, कीबोर्ड किंवा कंट्रोलर, तिन्ही चालतात.',
  ],
  play: ['सगळी बटणं वरच्या तक्त्यांत आहेत. खेळातही ती दिसतात, त्यामुळे पाठ करायची गरज नाही.'],
  made: [
    'रस्ते, गल्ल्या, इमारतींचे आकार आणि बरीचशी झाडं OpenStreetMap वरून घेतली आहेत. प्रसिद्ध ठिकाणं आणि पूल फोटो पाहून घडवले आहेत. दुकानांची नावं आणि जाहिराती मात्र काल्पनिक आहेत.',
  ],
  licences: ['कोणी काय बनवलं याची पूर्ण यादी खाली आहे, आणि खेळात Settings, About इथेही.'],
  questions: [
    ...(soon ? [['आत्ता खेळता येईल का?', 'अजून नाही, पण लवकरच. टीझरमधलं सगळं खेळातच चित्रित केलेलं आहे.']] : []),
    ['हा खेळ मोफत आहे का?', 'हो. ब्राउझरमध्येच चालतो, काही इन्स्टॉल करावं लागत नाही.'],
    [
      'इंटरनेटशिवाय चालतो का?',
      'हो. शहर तुमच्या फोनवर किंवा कॉम्प्युटरवर साठवलं जातं, मग नेटवर्क लागत नाही. पूर्ण खेळ १०० MB पेक्षा मोठा आहे. मोबाइल डेटावर असाल, तर तो आधी विचारतो.',
    ],
    ['आयफोनवर चालतो का?', 'अजून नाही. गाडी निघाली की चित्र थांबतं. दुरुस्ती चालू आहे.'],
    [
      'दुकानं खरी आहेत का?',
      'नाही. दुकानांची नावं आणि जाहिराती काल्पनिक आहेत. रस्ते, प्रसिद्ध ठिकाणं आणि सार्वजनिक जागा यांची नावं मात्र खरी आहेत.',
    ],
  ],
});

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const meta = (attr, name, content) => `<meta ${attr}="${name}" content="${esc(content)}">`;

function tags(site, { title, description, at }) {
  return [
    `<title>${esc(title)}</title>`,
    meta('name', 'description', description),
    meta('name', 'robots', 'index,follow,max-image-preview:large'),
    meta('property', 'og:type', 'website'),
    meta('property', 'og:site_name', NAME),
    meta('property', 'og:title', title),
    meta('property', 'og:description', description),
    meta('property', 'og:locale', 'en_IN'),
    meta('property', 'og:locale:alternate', 'mr_IN'),
    meta('name', 'twitter:card', 'summary_large_image'),
    meta('name', 'twitter:title', title),
    meta('name', 'twitter:description', description),
    ...(site
      ? [
          `<link rel="canonical" href="${site}${at}">`,
          meta('property', 'og:url', `${site}${at}`),
          meta('property', 'og:image', `${site}/share.jpg`),
          meta('property', 'og:image:type', 'image/jpeg'),
          meta('property', 'og:image:width', '1200'),
          meta('property', 'og:image:height', '630'),
          meta('property', 'og:image:alt', SHARE),
          meta('name', 'twitter:image', `${site}/share.jpg`),
          meta('name', 'twitter:image:alt', SHARE),
        ]
      : []),
  ].join('');
}

// schema.org. No ratings and no reviews: there are none. The credits in the game name no author, so the game stands for itself
export function structured(site, areas = places(), soon = SOON) {
  const own = { '@type': 'Organization', name: NAME, ...(site && { url: `${site}/` }) };
  return {
    '@context': 'https://schema.org',
    '@type': ['VideoGame', 'WebApplication'],
    name: NAME,
    description: summary(areas, soon),
    inLanguage: ['en', 'mr'],
    genre: ['Driving', 'Open world'],
    gamePlatform: ['Web browser', 'Android', 'PC'],
    operatingSystem: 'Any with a current browser',
    browserRequirements: 'WebGPU or WebGL 2',
    applicationCategory: 'GameApplication',
    playMode: 'https://schema.org/SinglePlayer',
    isAccessibleForFree: true,
    // nothing is offered before it can be had
    ...(soon
      ? { creativeWorkStatus: 'Coming soon' }
      : { offers: { '@type': 'Offer', price: 0, priceCurrency: 'INR' } }),
    author: own,
    publisher: own,
    ...(site && { url: `${site}/`, image: `${site}/share.jpg`, mainEntityOfPage: `${site}${ABOUT}` }),
  };
}

// The front page of the website
export const head = (site, areas = places()) =>
  tags(site, { title: TITLE, description: summary(areas), at: '/' }) +
  `<script type="application/ld+json">${JSON.stringify(structured(site, areas)).replace(/</g, '\\u003c')}</script>`;

// The game itself
export const start = (site, areas = places()) =>
  // an iPhone would name the icon on its home screen after the long title
  meta('name', 'apple-mobile-web-app-title', 'Pune UG') +
  tags(site, { title: START, description: summary(areas), at: PLAY });

// a button drawn as a shape in the game is written by its name here
const words = (s) => s.replace(/<svg[^>]*aria-label="([^"]*)"[\s\S]*?<\/svg>/g, '$1');
const table = (title, rows) =>
  `<h3>${title}</h3><table>${rows.map(([k, t]) => `<tr><th scope="row">${esc(words(k))}</th><td>${esc(words(t))}</td></tr>`).join('')}</table>`;
const paras = (a) => a.map((p) => `<p>${esc(p)}</p>`).join('\n');
const STYLE = `@font-face{font-family:Khand;font-weight:700;font-display:swap;src:url(/site/fonts/khand7-devanagari.woff2);unicode-range:U+900-97F,U+200C-200D,U+20B9}@font-face{font-family:Khand;font-weight:700;font-display:swap;src:url(/site/fonts/khand7-latin.woff2);unicode-range:U+0-24F,U+2010-203A,U+2190-2193}@font-face{font-family:Mukta;font-weight:400;font-display:swap;src:url(/site/fonts/mukta-devanagari.woff2);unicode-range:U+900-97F,U+200C-200D,U+20B9}@font-face{font-family:Mukta;font-weight:400;font-display:swap;src:url(/site/fonts/mukta-latin.woff2);unicode-range:U+0-24F,U+2010-203A,U+2190-2193}@font-face{font-family:Mukta;font-weight:600;font-display:swap;src:url(/site/fonts/mukta6-devanagari.woff2);unicode-range:U+900-97F,U+200C-200D,U+20B9}@font-face{font-family:Mukta;font-weight:600;font-display:swap;src:url(/site/fonts/mukta6-latin.woff2);unicode-range:U+0-24F,U+2010-203A,U+2190-2193}*{box-sizing:border-box}html{background:#07080c;color:#d3d6dd;font:1.0625rem/1.65 Mukta,system-ui,sans-serif;color-scheme:dark;scroll-behavior:smooth;-webkit-text-size-adjust:100%}body{margin:0}.top,header,main,.foot{max-width:52rem;margin:0 auto;padding:0 1.25rem}.top{padding-top:1.5rem}.wordmark{display:block;width:9rem;height:auto}h1,h2,h3{font-family:Khand,sans-serif;font-weight:700;line-height:1.1;color:#f3f5f7}h1{margin:2.5rem 0 .75rem;font-size:clamp(2.8rem,8vw,4.5rem)}h2{margin:4rem 0 .75rem;font-size:clamp(1.9rem,4vw,2.6rem);color:#8dff4f}h3{margin:1.75rem 0 .35rem;font-size:1.45rem}p{margin:.5rem 0;max-width:42rem}a{color:#ffb454}a:focus-visible,summary:focus-visible{outline:3px solid #8dff4f;outline-offset:3px}ul{padding-left:1.2rem}li{margin:.25rem 0}table{width:100%;border-collapse:collapse}th,td{text-align:left;vertical-align:top;padding:.45rem .75rem .45rem 0;border-bottom:1px solid #1d2029}th{width:34%;font-weight:600;color:#f3f5f7}div[lang=mr]{margin-top:1.5rem;padding:.9rem 1.2rem;background:#101218;border-radius:6px}div[lang=mr] h3{margin-top:.9rem}summary{cursor:pointer;padding:.6rem 0;font-weight:600;color:#f3f5f7}.credits{font-size:.95rem}.credits li{margin:.6rem 0}.play{display:inline-block;margin:.75rem 0;padding:.6em 1.4em .45em;border-radius:5px;background:#8dff4f;color:#0a1204;font:700 1.35rem/1.1 Khand,sans-serif;text-decoration:none}.foot{display:flex;flex-wrap:wrap;gap:.75rem 2rem;justify-content:space-between;margin-top:5rem;padding-top:1.5rem;padding-bottom:3rem;border-top:1px solid #1a1d25}.foot nav{display:flex;flex-wrap:wrap;gap:.4rem 1.4rem}.foot a{color:inherit}`;

// 'name — author — licence — address — what was changed', as in src/game/credits.js
const credit = (line) => {
  const [name, by, licence, url, change] = line.split(/\s+—\s+/);
  return `<li>${/^https?:\/\//.test(url ?? '') ? `<a href="${esc(url.split(',')[0])}" rel="noopener">${esc(name)}</a> by ${esc(by)}, ${esc(licence)}${change ? `. ${esc(change)}` : ''}` : esc(line)}</li>`;
};

// Plain HTML, no script. Every section ends with its Marathi half
export function page(site, areas = places(), soon = SOON) {
  const f = facts(areas, soon),
    M = marathi(areas, soon),
    half = (id) =>
      `<div lang="mr">${M[id].map((p) => (Array.isArray(p) ? `<h3>${esc(p[0])}</h3><p>${esc(p[1])}</p>` : `<p>${esc(p)}</p>`)).join('\n')}</div>`,
    section = (id, title, body) => `<section id="${id}">\n<h2>${title}</h2>\n${body}\n${half(id)}\n</section>`;
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="theme-color" content="#05060a">
<link rel="icon" href="/icons/icon.svg" type="image/svg+xml">
${tags(site, { title: PAGE, description: f.summary, at: ABOUT })}
<style>${STYLE}</style>
</head>
<body>
<nav class="top"><a href="/" aria-label="${NAME}, home">${logo()}</a></nav>
<header>
<h1>About the game</h1>
<p>${esc(f.summary)}</p>
${half('header')}
<p>${soon ? '<a class="play" href="/#teaser">Watch the teaser</a>' : `<a class="play" href="${PLAY}">Play the game</a>`}</p>
</header>
<main>
${section('what', 'What it is', paras(f.what))}
${section(
  'places',
  'Places of Pune in it',
  `<p>${esc(f.intro)}</p>\n` +
    f.areas
      .map(
        (a) =>
          `<h3>${esc(a.title)} · <span lang="mr">${esc(a.mr)}</span></h3>` +
          (a.ready ? '' : '<p>A first draft, still being built.</p>') +
          `<ul>${a.sights.map((s) => `<li>${esc(s.en)} · <span lang="mr">${esc(s.mr)}</span></li>`).join('')}</ul>`,
      )
      .join('\n'),
)}
${section('devices', 'Devices and browsers', paras(f.devices))}
${section(
  'play',
  'How to play',
  table('With fingers', THUMBS) +
    '\n' +
    table('With keys', KEYS) +
    '\n' +
    table(
      'With a controller (PlayStation names, others in brackets)',
      PAD.map(([a, b, t]) => [b && a !== b ? `${a} (${b})` : a, t]),
    ),
)}
${section('made', 'How it was made', paras(f.made))}
${section('licences', 'Credits and licences', paras(f.licences) + `\n<p><a href="/licences.txt">Licence texts</a></p>\n<details><summary>All ${CREDITS.length} credits</summary>\n${SOURCES}\n<ul class="credits">${CREDITS.map(credit).join('')}</ul></details>`)}
${section('questions', 'Questions and answers', f.questions.map(([q, a]) => `<h3>${esc(q)}</h3>\n<p>${esc(a)}</p>`).join('\n'))}
</main>
${foot(soon)}
</body>
</html>
`;
}

export function llms(site, areas = places(), soon = SOON) {
  const f = facts(areas, soon);
  return [
    `# ${NAME}`,
    `> ${f.summary}`,
    marathi(areas, soon).header[0],
    f.what.join('\n\n'),
    '## Places',
    f.intro,
    f.areas
      .map((a) => `- ${a.title} (${a.mr})${a.ready ? '' : ', first draft'}: ${a.sights.map((s) => s.en).join('; ')}`)
      .join('\n'),
    '## Devices',
    f.devices.join('\n'),
    '## Questions',
    f.questions.map(([q, a]) => `- ${q} ${a}`).join('\n'),
    '## Links',
    `- [Website](${site}/)\n${soon ? '' : `- [Play](${site}${PLAY})\n`}- [About the game](${site}${ABOUT}): controls, how it was made, licences`,
  ]
    .join('\n\n')
    .concat('\n');
}

export const robots = (site) => `User-agent: *\nAllow: /\n${site ? `\nSitemap: ${site}/sitemap.xml\n` : ''}`;
export const sitemap = (site, soon = SOON) =>
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${['/', ...(soon ? [] : [PLAY]), ABOUT].map((p) => `<url><loc>${site}${p}</loc></url>\n`).join('')}</urlset>\n`;

// name -> text of every file that the build adds
export function files(site, areas = places(), soon = SOON) {
  return {
    'about.html': page(site, areas, soon),
    '404.html': lost(),
    'llms.txt': llms(site, areas, soon),
    'robots.txt': robots(site),
    ...(site && { 'sitemap.xml': sitemap(site, soon) }),
  };
}

const TYPE = { html: 'text/html', play: 'text/html', txt: 'text/plain', xml: 'application/xml' };
// emit: during a build, the files of `files` too
export const found = ({ site = address(), emit = false } = {}) => ({
  name: 'found',
  transformIndexHtml: {
    order: 'pre',
    handler: (html, { filename = '' } = {}) =>
      html
        .replace('<!--found-->', () => (filename.endsWith('play.html') ? start(site) : head(site)))
        .replace('<!--home-->', () => home(SOON)),
  },
  generateBundle() {
    if (!emit) return;
    for (const [fileName, source] of Object.entries(files(site))) this.emitFile({ type: 'asset', fileName, source });
    if (!site)
      console.log(
        'No public address yet (tools/site.mjs): no canonical link, og:url, og:image, sitemap.xml or address in the structured data.',
      );
  },
  configureServer(server) {
    server.middlewares.use((req, res, next) => {
      let name = req.url.split('?')[0].slice(1);
      if (name === ABOUT.slice(1)) name = 'about.html';
      const text = SOON && name === 'play' ? soon() : APART.includes(name) ? files(site)[name] : undefined;
      if (text === undefined) return next();
      res.setHeader('content-type', `${TYPE[name.split('.').at(-1)]}; charset=utf-8`);
      res.end(text);
    });
  },
});
