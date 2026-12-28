// The pause menu: what one can do, and in a second tab how much of the city has been discovered (#100). Quests (#84) are to get their place there too.
import { $ } from './dom.js';
import { digits } from './sights.js';
const TABS = [
  ['stop', 'जरा थांबा', 'Paused'],
  ['progress', 'पुणे दर्शन', 'Progress'],
];
export class Pause {
  // icon(name): a drawing for a button. sights: the famous places. tip(): what to write below as a hint, or nothing
  constructor({ icon, sights, tip = () => null }) {
    Object.assign(this, { sights, tip, at: 'stop' });
    const go = (k, name, more = '') => `<button data-go="${k}"${more}>${icon(k)}${name}</button>`;
    this.el = $(
      `<section class="screen pause" aria-label="Paused" hidden><div class="tabs" role="group" aria-label="Pause">${TABS.map(([k, mr, en]) => `<button data-tab="${k}"><span lang="mr">${mr}</span><b>${en}</b></button>`).join('')}</div><div class="acts" data-of="stop">${go('drive', 'Resume', ' class="first"')}${go('map', 'City map')}${go('setup', 'Handling')}${go('garage', 'Garage')}${go('settings', 'Settings')}${go('home', 'Main menu')}</div><div class="board" data-of="stop"><span lang="mr"></span><b></b></div><div class="under" data-of="stop"><p class="did" hidden></p><p class="news" role="status" hidden><span></span><button data-raw hidden></button></p></div><div class="found" data-of="progress"></div></section>`,
    );
    this.list = this.el.querySelector('.found');
    this.did = this.el.querySelector('.did');
    this.el.addEventListener('click', (e) => {
      const k = e.target.closest('[data-tab]')?.dataset.tab;
      if (k) this.show(k);
    });
    this.hints = ['choose', 'tabs', 'map', 'back'];
    this.show('stop');
  }
  get first() {
    return this.at === 'stop' ? this.el.querySelector('.first') : (this.list.querySelector('[tabindex]') ?? this.el.querySelector('[data-tab=progress]')); // prettier-ignore
  }
  show(k) {
    this.at = k;
    for (const b of this.el.querySelectorAll('[data-tab]')) b.setAttribute('aria-pressed', b.dataset.tab === k);
    for (const e of this.el.querySelectorAll('[data-of]')) e.hidden = e.dataset.of !== k;
    if (k === 'progress') this.fill();
  }
  // L1 and R1, Q and E
  tab(n) {
    const i = TABS.findIndex((t) => t[0] === this.at);
    this.show(TABS[(i + n + TABS.length) % TABS.length][0]);
    this.first.focus({ preventScroll: true });
  }
  stick(x, y, dt) {
    if (y) this.list.scrollTop += y * dt * 1100;
  }
  enter() {
    this.el.hidden = false;
    const t = this.tip();
    this.did.innerHTML = t ? `<b lang="mr">${t.fresh ? 'नवीन' : 'माहीत आहे का?'}</b><span lang="mr">${t.mr}</span>${t.text}` : ''; // prettier-ignore
    this.did.classList.toggle('fresh', !!t?.fresh);
    this.did.hidden = !t;
  }
  leave() {
    this.el.hidden = true;
    this.show('stop');
  }
  // Every part of the city with its places. What was found is told, the others are only hinted at
  fill() {
    const S = this.sights,
      all = S.all.length,
      n = S.count,
      card = (s) =>
        S.has(s)
          ? `<li tabindex="0" class="yes"><h4 lang="mr">${s.mr}</h4><b>${s.en}</b><p>${s.say[1]}</p></li>`
          : `<li tabindex="0"><h4 lang="mr">${s.riddle[0]}</h4><p>${s.riddle[1]}</p></li>`;
    this.list.innerHTML = `<header><p class="sum"><b lang="mr">${digits(n)}<i>/${digits(all)}</i></b><span>${n === all ? 'Every famous place found. Now you may give directions.' : `${n} of ${all} famous places found`}</span></p><i class="bar"><i style="width:${all ? (100 * n) / all : 0}%"></i></i></header>${S.areas.map((a) => `<h3><span lang="mr">${a.mr}</span> ${a.en}<small>${a.list.filter((s) => S.has(s)).length} / ${a.list.length}</small></h3><ul>${a.list.map(card).join('')}</ul>`).join('')}`; // prettier-ignore
  }
}
