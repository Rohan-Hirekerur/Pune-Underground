// The first screen: a film of the city while its streets are laid (src/roll.js, src/game/reel.js), and one tap that starts everything. Where the film
// cannot play there is a painted picture, with a Puneri notice to read.
// A browser gives full screen and sound only after a tap or a key, so the title asks for that at once and goes on loading in full screen.
import { $, clamp } from './dom.js';
import { TOUCH } from '../quality.js';
import { screenful } from '../screen.js';
import { garage as store } from '../keep.js';
import { label } from './update.js';
import { words } from './reel.js';
import { inside, chrome } from '../inside.js';
// Notices as they hang on Pune's gates. A Marathi reader should check them before a public release.
export const NOTICES = [
  ['घाई असेल तर कालच निघायचे होते.', 'If you are in a hurry, you should have left yesterday.'],
  ['पत्ता विचारू नये. नकाशा दिला आहे.', 'Do not ask for directions. A map is provided.'],
  ['हॉर्न वाजवू नये. सिग्नल बहिरा आहे.', 'Do not honk. The signal is deaf.'],
  ['पार्किंग नाही. कधीच नव्हते.', 'No parking. There never was.'],
  ['रस्ता ओला आहे. चूक तुमचीच असेल.', 'The road is wet. It will be your own fault.'],
  ['हळू चालवा. पुणे कुठेही जात नाही.', 'Drive slowly. Pune is not going anywhere.'],
];
export class Title {
  // pressed(): runs inside the player's first tap, click or key, so sound may start there
  constructor({ pressed = () => {} } = {}) {
    this.el = document.getElementById('boot');
    this.onPress = pressed;
    this.pressed = screenful.installed;
    this.loaded = false;
    document.body.classList.toggle('is-touch', TOUCH);
    const [mr, en] = NOTICES[Math.floor(Math.random() * NOTICES.length)];
    this.art = Object.assign(new Image(), { alt: '', className: 'art' });
    this.art.onload = () => this.art.classList.add('in');
    this.art.src = '/art/title.jpg';
    this.el.prepend(this.art);
    this.el.append($(`<figure class="notice"><b lang="mr">${mr}</b><figcaption>${en}</figcaption></figure>`));
    this.el.append($(`<p class="build">${label()}</p>`));
    this.film = document.getElementById('reel');
    this.scene = $(`<p class="scene"><b lang="mr"></b><span></span></p>`);
    this.film?.addEventListener('timeupdate', () => this.say());
    // Before everything is there a tap only brings the sound and the full screen, and it says so
    this.ask = $(`<p class="ask"><b lang="mr"></b><span></span></p>`);
    this.el.append(this.scene, this.ask);
    this.invite('आवाज सुरू करा', TOUCH ? 'Tap for sound' : 'Press any key for sound');
    this.ask.hidden = this.pressed;
    this.done = () => {};
    this.el.addEventListener('click', () => this.press());
    addEventListener(
      'keydown',
      (e) => {
        if (this.open && this.key(e)) {
          e.preventDefault();
          e.stopImmediatePropagation();
        }
      },
      true,
    );
  }
  // Settles when the game may be fetched: at once in a real browser, and inside another app when the player wants to stay there
  outside(app = inside()) {
    if (!app) return Promise.resolve();
    const android = app.phone === 'android',
      box = $(
        `<div class="outside"><p><b lang="mr">${android ? 'Chrome मध्ये उघडा' : 'Safari मध्ये उघडा'}</b><span></span></p><a class="go" hidden>Open in Chrome</a><button>Play here anyway</button></div>`,
      ),
      [link, stay] = box.querySelectorAll('a, button');
    box.querySelector('span').textContent = android
      ? `${app.app === 'this app' ? 'This app' : app.app} shows the game small and without full screen.`
      : 'Tap the three dots at the top, then “Open in external browser”. Here the game stays small.';
    if (android) link.href = chrome(location.href);
    link.hidden = !android;
    this.ask.hidden = true;
    this.el.classList.add('app');
    this.el.append(box);
    box.addEventListener('click', (e) => e.stopPropagation()); // the title takes a tap as the beginning
    return new Promise((yes) =>
      stay.addEventListener('click', () => {
        box.remove();
        this.el.classList.remove('app');
        this.press();
        yes();
      }),
    );
  }
  get open() {
    return !this.el.hidden;
  }
  invite(mr, en) {
    this.ask.firstElementChild.textContent = mr;
    this.ask.lastElementChild.textContent = en;
  }
  // The words that belong to the scene of now
  say() {
    if (!this.film) return; // its last message comes after it has gone
    const [mr, en, secs] = words(this.film.currentTime);
    // While the shaders are built nothing here runs for seconds, but the film goes on. So the words get their end beforehand, which the browser keeps by itself
    this.fade?.cancel();
    this.fade = this.scene.animate?.([{ opacity: 1 }, { opacity: 0 }], {
      delay: secs * 1000,
      duration: 100,
      fill: 'forwards',
    });
    if (en === this.said) return;
    this.said = en;
    this.scene.firstElementChild.textContent = mr;
    this.scene.lastElementChild.textContent = en;
  }
  // Escape is not a key to begin with: the browser would leave full screen again
  key(e) {
    if (e.metaKey || e.ctrlKey || e.altKey || /^(Escape|Tab|F\d+|Shift|Control|Alt|Meta)/.test(e.code)) return false;
    this.press();
    return true;
  }
  press() {
    if (this.pressed || !this.open || this.failed) return;
    this.pressed = true;
    if (TOUCH || store.get().full !== false) screenful.enter();
    this.onPress();
    this.film?.again?.();
    this.ask.hidden = true;
    this.go();
  }
  progress(f, t) {
    const v = clamp(f, 0, 1);
    this.el.querySelector('#bar i').style.transform = `scaleX(${v})`;
    if (t) this.what = t;
    if (!this.failed)
      this.el.querySelector('#bootmsg').textContent = `${this.what ?? 'Loading Pune'} ${Math.round(v * 100)}%`;
  }
  // Everything is loaded: on to `next` now, or as soon as the player has tapped
  ready(next) {
    if (this.failed) return;
    this.loaded = true;
    this.done = next;
    this.progress(1, 'Ready');
    this.invite('सुरू करा', TOUCH ? 'Tap to start' : 'Press any key to start');
    this.el.classList.add('ready');
    this.go();
  }
  go() {
    if (this.loaded && this.pressed) {
      const d = this.done;
      this.done = () => {};
      d();
    }
  }
  fail(t) {
    this.failed = true;
    this.ask.hidden = true;
    this.el.hidden = false;
    this.el.classList.add('failed');
    this.el.querySelector('#bootmsg').textContent = t;
  }
  enter() {
    this.el.hidden = false;
  }
  leave() {
    this.film?.stop?.();
    this.film = null;
    this.el.hidden = true;
  }
}
