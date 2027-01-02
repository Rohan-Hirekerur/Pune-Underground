// The settings page. Each kind of setting has its own tab, and every choice works at once, except graphics, which need a restart.
import { $ } from './dom.js';
import { Lines } from './lines.js';
import { TRAFFIC, CAMERAS, DRIZZLE } from './choices.js';
import { MODES } from '../vehicle/handling.js';
import { STEERS, TILTS } from './tilt.js';
import { STRENGTHS } from './trigger.js';
import { table } from './keys.js';
import { LEVEL, WEBGL, TOUCH, GPU } from '../quality.js';
import { offered } from '../levels.js';
import { screenful } from '../screen.js';
import { CREDITS, SOURCES, credit } from './credits.js';
import { TRACKS } from './music.js';
import { videos } from './videos.js';
import { LINKS } from '../site/links.js';
import { carById } from '../vehicle/cars.js';
import { BUILD, parts, label } from './update.js';
import { fileName, pack, read, join } from './progress.js';
export const LEVELS = offered(TOUCH);
const TABS = [
  ['display', 'चित्र', 'Display'],
  ['game', 'खेळ', 'Game'],
  ['sound', 'आवाज', 'Sound'],
  ['controls', 'नियंत्रण', 'Controls'],
  ['about', 'माहिती', 'About'],
];
const ONOFF = [
  [true, 'On', ''],
  [false, 'Off', ''],
];
const pick = (name, list, now, off = () => false) =>
  `<div class="pick" role="group">${list.map(([k, n]) => `<button tabindex="-1" data-set="${name}" data-v="${k}" aria-pressed="${k === now}" ${off(k) ? 'disabled' : ''}>${n}</button>`).join('')}</div>`;
const line = (name, title) => `data-line="${name}" tabindex="0" role="group" aria-label="${title}"`,
  row = (name, title, text, control) =>
    `<div class="row" ${line(name, title)}><div><h3>${title}</h3><p>${text}</p></div>${control}</div>`;
// A row of ten bars with a button on either side. MIN: the volume of the game ends at 10%, because there is a switch for silence
const MIN = { volume: 0.1, carVolume: 0, menuMusic: 0, driveMusic: 0 },
  steps = (name, title, text, v) =>
    row(
      name,
      title,
      text,
      `<div class="pick steps" role="group"><button tabindex="-1" data-set="${name}" data-v="-" aria-label="${title}: quieter" ${v <= MIN[name] ? 'disabled' : ''}>−</button><output>${Array.from({ length: 10 }, (_, i) => `<i class="${i < Math.round(v * 10) ? 'on' : ''}"></i>`).join('')}<b>${v ? `${Math.round(v * 100)}%` : 'Off'}</b></output><button tabindex="-1" data-set="${name}" data-v="+" aria-label="${title}: louder" ${v >= 1 ? 'disabled' : ''}>+</button></div>`,
    );
const tune = (k) =>
  [TRACKS[k]]
    .flat()
    .map((t) => `<span lang="mr">${t.mr}</span> (${t.en})`)
    .join(', ');
const watchable = () => navigator.onLine !== false;
// A line that leads out of the game, to YouTube (#120)
const film = (id, title, text, href) =>
  row(
    'film-' + id,
    title,
    watchable() ? text : 'Needs the internet',
    `<button tabindex="-1" class="tuning" data-do="watch" data-href="${href}" data-raw ${watchable() ? '' : 'disabled'}>YouTube</button>`,
  );
// Hands the player a file, as a download
const give = (name, text) => {
  const href = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  Object.assign(document.createElement('a'), { href, download: name }).click();
  setTimeout(() => URL.revokeObjectURL(href), 60e3); // a phone may ask first where to put it
};
export class Settings {
  // set(name, value): a choice was made. restart(level): draw at another level, which opens the game again. reload(): open it again with what is in the store
  // triggers: the connection from trigger.js. famous(ids): how many famous places of today are among them
  // tilt: the sensor of a phone or tablet from tilt.js, or null
  constructor({ choices, set, restart, reload, triggers, famous, tilt = null }) {
    this.c = choices;
    this.set = set;
    this.restart = restart;
    this.reload = reload;
    this.famous = famous;
    this.level = LEVEL;
    this.at = 'display';
    this.hints = ['change', 'choose', 'tabs', 'back'];
    const c = choices,
      about = (list, v) => list.find((q) => q[0] === v)?.at(-1) ?? '';
    const pages = {
      display: () =>
        row(
          'gfx',
          'Graphics',
          about(LEVELS, this.level),
          pick('gfx', LEVELS, this.level, (k) => WEBGL && k !== 'light'),
        ) +
        (this.level === LEVEL
          ? ''
          : row(
              'restart',
              'Restart',
              'The game opens again at the spot where you are',
              `<button tabindex="-1" class="go" data-do="restart">Restart with ${LEVELS.find((q) => q[0] === this.level)[1]} graphics</button>`,
            )) +
        (WEBGL
          ? '<p class="fine">This browser has no WebGPU, which Full graphics need. A current version of Chrome has it.</p>'
          : '') +
        (TOUCH || !screenful.can || screenful.installed
          ? ''
          : row(
              'full',
              'Full screen',
              'Press Esc to pause, hold it to leave full screen',
              pick('full', ONOFF, screenful.on),
            )) +
        row('camera', 'Camera', about(CAMERAS, c.camera), pick('camera', CAMERAS, c.camera)) +
        row(
          'head',
          'Head movement',
          'In the cockpit the head leans in bends and nods under braking. Off is calmer for the stomach',
          pick('head', ONOFF, c.head),
        ) +
        row('drizzle', 'Drizzle', about(DRIZZLE, c.drizzle), pick('drizzle', DRIZZLE, c.drizzle)),
      game: () =>
        row('handling', 'Driving', about(MODES, c.handling), pick('handling', MODES, c.handling)) +
        row(
          'setup',
          'Handling',
          'How grippy or loose each car is, its traction control and more. For free roam',
          `<button tabindex="-1" class="tuning" data-go="setup">Set up the ${carById(c.car).name}</button>`,
        ) +
        row('traffic', 'Traffic', about(TRAFFIC, c.traffic), pick('traffic', TRAFFIC, c.traffic)) +
        row(
          'shake',
          'Vibration',
          TOUCH
            ? 'The phone and the controller shake when you hit something'
            : 'The controller shakes when you hit something, slide or use nitrous',
          pick('shake', ONOFF, c.shake),
        ) +
        row(
          'triggers',
          'Adaptive triggers',
          about(STRENGTHS, c.triggers),
          pick('triggers', STRENGTHS, c.triggers, () => triggers.state === 'none'),
        ) +
        `<div class="row more" ${triggers.state === 'none' ? '' : line('connect', 'Connect the controller')} ${c.triggers === 'off' && triggers.state !== 'none' ? 'hidden' : ''}><div><p role="status">${triggers.words}</p></div>${triggers.state === 'none' ? '' : '<button tabindex="-1" class="tuning" data-do="triggers" data-raw>Connect</button>'}</div>`,
      sound: () =>
        row('sound', 'Sound', 'Engine, horns, the city and the music', pick('sound', ONOFF, c.sound)) +
        steps('volume', 'Volume', 'Of the whole game', c.volume) +
        steps('carVolume', 'Your car', 'Engine, tyres, nitrous and bumps', c.carVolume) +
        steps('menuMusic', 'Menu music', tune('menu'), c.menuMusic) +
        steps('driveMusic', 'Driving music', tune('drive'), c.driveMusic) +
        videos()
          .map((v) =>
            film(v.id, v.mr, `${v.en}. The music video opens outside the game`, v.href).replace(
              '<h3>',
              '<h3 lang="mr">',
            ),
          )
          .join(''),
      controls: () =>
        (tilt?.here
          ? row(
              'steer',
              'Steering',
              tilt.refused
                ? '<span role="status">No sensor answers. If the browser asks about motion, allow it, or go on sliding</span>'
                : about(STEERS, c.steer),
              pick('steer', STEERS, c.steer),
            ) + (tilt.on ? row('tilt', 'Tilt strength', about(TILTS, c.tilt), pick('tilt', TILTS, c.tilt)) : '')
          : '') +
        (TOUCH ? [tilt?.on ? 'tilt' : 'touch', 'pad'] : ['keys', 'pad'])
          .map(
            (k) =>
              `<div class="sheet"><h3>${{ touch: 'Thumbs', tilt: 'Hands and thumbs', keys: 'Keyboard and mouse', pad: `Controller${this.kind ? '' : '. Plug one in, or pair it over Bluetooth'}` }[k]}</h3><div class="keys">${table(k === 'pad' ? this.kind || 'sony' : k)}</div></div>`,
          )
          .join(''),
      about: () =>
        row(
          'updates',
          'New versions',
          `${
            parts(BUILD.tag)
              ? 'The main menu asks GitHub for one, and nothing about you is sent beyond what any web request sends'
              : 'This copy has no release number, so it never asks GitHub for one'
          }<br>${label()}`,
          pick('updates', ONOFF, c.updates),
        ) +
        this.progress() +
        film(
          'channel',
          'The channel',
          'Teasers and music videos of the game. It opens outside the game',
          LINKS.youtube,
        ) +
        `<p class="offline" ${line('offline', 'The game on this device')} hidden><i></i><span role="status"></span><button tabindex="-1" data-raw hidden></button></p><div class="credits"><h3>Who made what</h3>${SOURCES}<ul></ul><p class="fine">${[GPU || 'Unknown graphics chip', WEBGL ? 'WebGL 2' : 'WebGPU', `${innerWidth} × ${innerHeight}`].join(', ')}</p></div>`,
    };
    this.pages = pages;
    this.el = $(
      `<section class="screen settings" aria-label="Settings" hidden><header class="top"><button class="back" data-back><i></i>Back</button><div class="tabs" role="group" aria-label="Kinds of settings">${TABS.map(([k, mr, en]) => `<button data-tab="${k}" aria-pressed="false"><span lang="mr">${mr}</span><b>${en}</b></button>`).join('')}</div></header><div class="page"></div></section>`,
    );
    this.page = this.el.querySelector('.page');
    this.lines = new Lines(this.page, () => this.el.querySelector(`[data-tab=${this.at}]`));
    // Kept, or the browser may forget it while the player looks for the file. Other kinds of files are let in because a file that came through a messenger is often called one of them
    this.picker = Object.assign(document.createElement('input'), {
      type: 'file',
      accept: '.json,application/json,text/plain,application/octet-stream',
      onchange: async () => {
        const [f] = this.picker.files;
        if (!f) return;
        this.file = await read(f, choices.places);
        this.picker.value = ''; // the same file may be chosen again
        this.redraw();
      },
    });
    triggers.changed = () => !this.el.hidden && this.at === 'game' && this.fill();
    const again = () => {
      this.redraw('sound');
      this.redraw('about');
    };
    window.addEventListener('offline', again);
    window.addEventListener('online', again);
    this.el.addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      if (b.dataset.tab) this.show(b.dataset.tab);
      else if (b.dataset.do === 'restart') {
        b.disabled = true;
        b.textContent = 'Restarting…';
        this.restart(this.level);
      } else if (b.dataset.do === 'triggers') triggers.ask();
      else if (b.dataset.do in this.does) this.does[b.dataset.do](b);
      else if (b.dataset.set) this.choose(b.dataset.set, b.dataset.v);
    });
  }
  // Two lines in About: save, and load. Once a file was read they ask instead whether to take it
  progress() {
    const { fault, progress, car, found, day } = this.file ?? {};
    if (progress) {
      const n = this.famous(found),
        what = [
          car,
          n ? `${n} famous ${n > 1 ? 'places' : 'place'} found` : 'no famous place found yet',
          day && `saved ${day.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}`,
        ];
      return (
        row(
          'load',
          'Load this one?',
          `<b>${what.filter(Boolean).join(', ')}</b><br>It replaces your car, paints and settings. Places you have found here stay found. The game opens again`,
          '<button tabindex="-1" class="go" data-do="take" data-raw>Load it</button>',
        ) +
        row(
          'leave',
          'Or not',
          'Everything stays as it is',
          '<button tabindex="-1" class="tuning" data-do="drop">Leave it</button>',
        )
      );
    }
    return (
      row(
        'save',
        'Save my progress',
        this.gave
          ? `<span role="status">Look for ${this.gave} in your downloads</span>`
          : 'Your cars, settings and the famous places you found, in a small file. Graphics and full screen stay with this device',
        '<button tabindex="-1" class="tuning" data-do="save" data-raw>Save to a file</button>',
      ) +
      row(
        'load',
        'Load my progress',
        `<span role="status">${fault ?? 'From such a file, also one from another device or an older version'}</span>`,
        '<button tabindex="-1" class="tuning" data-do="load" data-raw>Choose a file</button>',
      )
    );
  }
  does = {
    save: () => {
      this.gave = fileName();
      give(this.gave, pack(this.c.saved.get(), label()));
      this.fill();
    },
    load: () => {
      try {
        this.picker.showPicker();
      } catch {
        // Not every browser takes the button of a controller for a press
        this.file = {
          fault: `This browser opens files only for ${TOUCH ? 'a finger. Tap the button once' : 'the mouse or a key. Click the button, or press Enter'}`,
        };
        this.fill();
      }
    },
    take: (b) => {
      const all = join(this.c.saved.get(), this.file.progress, this.c.places);
      this.c.saved.set(all);
      if (JSON.stringify(this.c.saved.get()) !== JSON.stringify(all)) {
        this.file = { fault: 'This browser does not let the game store anything. Is this a private window?' };
        return this.fill();
      }
      b.disabled = true;
      b.textContent = 'Opening…';
      this.reload();
    },
    drop: () => {
      this.file = null;
      this.fill();
    },
    watch: (b) => {
      const win = window.open(b.dataset.href, '_blank');
      if (!win) {
        b.closest('.row').querySelector('p').textContent = `This browser opens videos only for ${
          TOUCH ? 'a finger. Tap the button once' : 'the mouse or a key. Click the button, or press Enter'
        }`;
      } else {
        win.opener = null;
      }
    },
  };
  choose(name, v) {
    if (name === 'gfx') this.level = v;
    else
      this.set(
        name,
        v === 'true'
          ? true
          : v === 'false'
            ? false
            : name in MIN
              ? Math.round(Math.max(MIN[name], Math.min(1, this.c[name] + (v === '+' ? 0.1 : -0.1))) * 10) / 10
              : v,
      );
    this.fill();
  }
  show(tab = this.at, focus = false) {
    if (tab !== this.at) this.lines.name = null;
    this.at = tab;
    for (const b of this.el.querySelectorAll('[data-tab]')) {
      const on = b.dataset.tab === tab;
      b.setAttribute('aria-pressed', on);
      if (on) b.scrollIntoView?.({ block: 'nearest', inline: 'nearest' });
    }
    this.fill();
    this.page.scrollTop = 0;
    if (focus) this.lines.focus(this.first);
  }
  // The same, if this page is what the player still looks at
  redraw(page = 'about') {
    if (!this.el.hidden && this.at === page) this.fill();
  }
  // Draws the page again, also when something was changed from elsewhere, such as M for the sound
  fill() {
    this.lines.redraw(() => {
      this.page.innerHTML = this.pages[this.at]();
      this.page.dataset.page = this.at;
      if (this.at === 'about') {
        this.page.querySelector('ul').replaceChildren(...CREDITS.map(credit));
        this.offline();
      }
    });
  }
  get first() {
    return this.lines.first;
  }
  enter() {
    this.level = LEVEL;
    this.file = this.gave = null;
    this.el.hidden = false;
    this.show(this.at);
  }
  leave() {
    this.el.hidden = true;
  }
  tab(n) {
    const i = TABS.findIndex((t) => t[0] === this.at);
    this.show(TABS[(i + n + TABS.length) % TABS.length][0], true);
  }
  // Above the lines are the tabs: there left and right change the tab
  move(d) {
    if (!document.activeElement?.dataset.tab || d === 'down') return this.lines.move(d);
    if (d === 'up') return false;
    this.tab(d === 'left' ? -1 : 1);
    this.el.querySelector(`[data-tab=${this.at}]`).focus({ preventScroll: true });
    return true;
  }
  press() {
    return this.lines.press();
  }
  stick(x, y, dt) {
    if (y) this.page.scrollTop += y * dt * 1100;
  }
  // state: what src/offline.js reported last, in words
  offline(state = this.off) {
    this.off = state;
    const p = this.page.querySelector('.offline');
    if (!p || !state) return;
    const b = p.querySelector('button');
    p.hidden = !state.text && !state.act;
    p.tabIndex = state.act ? 0 : -1;
    p.dataset.state = state.kind;
    p.querySelector('i').hidden = !state.text;
    p.querySelector('span').textContent = state.text;
    b.hidden = !state.act;
    b.textContent = state.label ?? '';
    b.onclick = state.act ?? null;
  }
}
