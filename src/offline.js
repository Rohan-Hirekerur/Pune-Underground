// Stores the whole game on the device through public/sw.js, so it later opens with no network. No interface here: the menu shows what onState reports.
// onState({ state, why, done, total, bytes, size, updating, installable, installed, kept, install, update }):
//   unavailable  why: 'development' | 'address' (page is not secure) | 'browser' | 'certificate' | 'file' (the whole game is this one file)
//   saving       done of total files, bytes of size; updating = true when an older version already works offline
//   waiting      nothing is stored yet, because the player is on mobile data; store() does it anyway. Starts by itself on Wi-Fi
//   ready        everything is stored; kept = the browser promised not to clear it by itself
//   update       a newer version is stored; it starts the next time the game opens, or at once with update()
//   error        first download failed, why: 'network' | 'space', message; tries again by itself and carries on from the files it has
const nav = globalThis.navigator,
  sw = nav?.serviceWorker,
  line = nav?.connection,
  WAIT = [5, 20, 60, 300]; // seconds between tries
// The whole city is more than twice what the start needs. Nobody should pay for that without being asked. An iPhone does not tell, so there it is stored.
// What comes over a cable (npm run phone:install) costs nothing, although the phone may be on mobile data at that moment
export const costly = (c = line, host = globalThis.location?.hostname) =>
  !!c && !/^(localhost|127\.|\[::1\])/.test(host ?? '') && (c.saveData === true || c.type === 'cellular');
let prompt = null,
  installed = false,
  emit = () => {};
try {
  installed = matchMedia('(display-mode: fullscreen), (display-mode: standalone)').matches;
} catch {
  /* very old browser */
}
// The browser may offer this before the menu exists, so listen as soon as the file loads.
addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  prompt = e;
  emit();
});
addEventListener('appinstalled', () => {
  prompt = null;
  installed = true;
  keep();
  emit();
});

let kept = false;
const keep = async () => {
  try {
    kept = (await nav.storage.persisted()) || ('onbeforeinstallprompt' in window && (await nav.storage.persist()));
  } catch {
    kept = false;
  }
  emit();
}; // Firefox would interrupt with a question, so it is not asked there

export function setupOffline(onState = () => {}) {
  let s = { state: '', done: 0, total: 0, bytes: 0, size: 0 },
    reg = null,
    tries = 0,
    timer = 0,
    switching = false,
    wanted = false; // the player asked for it, whatever the line costs
  const set = (o) => {
      s = { ...s, why: undefined, ...o };
      emit();
    },
    view = () => ({
      ...s,
      installable:
        !!prompt &&
        s.state !== 'unavailable' /* a shortcut to a page that is not stored, or to a file, leads nowhere */,
      installed,
      kept,
      install: api.install,
      update: api.update,
      store: api.store,
    });
  emit = () => s.state && onState(view()); // silent until the first answer is known
  const api = {
    // Must be called from a tap. Resolves to true when the player accepts.
    install: async () => {
      const p = prompt;
      if (!p) return false;
      prompt = null;
      try {
        await p.prompt();
        return (await p.userChoice).outcome === 'accepted';
      } catch {
        return false;
      } finally {
        emit();
      }
    },
    // Starts the stored newer version now. Reloads the page.
    update: () => {
      if (!reg?.waiting) return false;
      switching = true;
      reg.waiting.postMessage({ t: 'skip' });
      return true;
    },
    // Stores the game although the line may cost money
    store: () => {
      wanted = true;
      start();
    },
    get state() {
      return view();
    },
  };
  const no = (why) => (set({ state: 'unavailable', why }), api);
  if (globalThis.PUNE_FILE) return no('file'); // tools/single-file.mjs: everything is already in the page
  if (!import.meta.env.PROD) return no('development');
  if (!globalThis.isSecureContext) return no('address');
  if (!sw) return no('browser');

  const ask = (w) => w?.postMessage({ t: 'status' }),
    settled = () => {
      if (reg.waiting) {
        set({ state: 'update', updating: false });
        ask(reg.waiting);
      } else if (reg.active) {
        set({ state: 'ready', updating: false });
        ask(reg.active);
        keep();
      }
    };
  const again = (why, message) => {
    clearTimeout(timer);
    if (reg?.active) settled();
    else set({ state: 'error', why, message });
    /* a failed update is no problem: the older version still works */ timer = setTimeout(
      start,
      WAIT[Math.min(tries++, WAIT.length - 1)] * 1000,
    );
  };
  const follow = (w) => {
    // one download, from start to finish
    const updating = !!reg.active;
    let from = -1,
      whole = false;
    set({ state: 'saving', updating, message: undefined, done: 0, bytes: 0 });
    ask(w);
    w.onstatechange = () => {
      if (w.state === 'installed') whole = true;
      if (w.state === 'installed' ? updating : w.state === 'activated') settled();
      else if (w.state === 'redundant' && !whole) again(s.why ?? 'network', s.message);
    };
    follow.progress = (done) => {
      if (from < 0) from = done;
      else if (done > from) tries = 0;
    }; // it is getting somewhere, so the next try can come soon
  };
  sw.addEventListener('message', ({ data: m }) => {
    if (m?.t !== 'offline') return;
    const n = { done: m.done, total: m.total, bytes: m.bytes, size: m.size };
    if (m.state === 'saving') {
      follow.progress?.(m.done);
      set({ state: 'saving', updating: s.updating, ...n });
    } else if (m.state === 'error') {
      set({ ...s, why: m.why, message: m.message });
    } else if (m.state === 'stored' && s.state !== 'saving') set({ ...s, ...n });
  });
  sw.startMessages?.();
  sw.addEventListener('controllerchange', () => {
    if (switching) location.reload();
  });
  addEventListener('online', () => {
    if (timer) start();
  });
  line?.addEventListener?.('change', () => {
    if (s.state === 'waiting' && !costly()) start();
  });
  async function start() {
    clearTimeout(timer);
    timer = 0;
    try {
      if (!wanted && !reg && costly() && !(await sw.getRegistration())) return void set({ state: 'waiting' });
      if (reg?.active) await reg.update();
      else {
        reg = await sw.register(`${import.meta.env.BASE_URL}sw.js`, { updateViaCache: 'none' });
        reg.addEventListener('updatefound', () => reg.installing && follow(reg.installing));
      }
      if (reg.installing) {
        if (s.state !== 'saving') follow(reg.installing);
      } else settled();
    } catch (e) {
      if (e.name === 'SecurityError') no(location.protocol === 'https:' ? 'certificate' : 'browser');
      else if (reg?.active) settled();
      else again('network', String(e.message ?? e));
    }
  }
  start();
  return api;
}
