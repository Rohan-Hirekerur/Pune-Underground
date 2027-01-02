// The programs the tools need from outside, found on a Mac, on Linux and on Windows: Chrome, adb and ffmpeg. And the browser that the playwright tools work in.
//   CHROME=, ADB=, FFMPEG=     a certain program, before anything that would be found
//   CHROME_AT=http://localhost:9334     do not start a Chrome, work in one that runs already (started with --remote-debugging-port=9334): for Linux in WSL2,
//                              which may not start a Windows program but may talk to it. Only what we opened in it is closed again.
import { spawn } from 'node:child_process';
import { EventEmitter } from 'node:events';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
const ROOT = path.join(import.meta.dirname, '..');

const PROGRAMS = {
  chrome: {
    variable: 'CHROME',
    names: ['google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser', 'chrome'],
    usual: {
      darwin: (home) => ['', home].map((h) => `${h}/Applications/Google Chrome.app/Contents/MacOS/Google Chrome`),
      linux: () => ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/opt/google/chrome/chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser', '/snap/bin/chromium'], // prettier-ignore
      win32: (home, env) =>
        [env.PROGRAMFILES, env['PROGRAMFILES(X86)'], env.LOCALAPPDATA]
          .filter(Boolean)
          .map((d) => `${d}\\Google\\Chrome\\Application\\chrome.exe`),
    },
    missing: 'Google Chrome is not here. Install it (google.com/chrome), or set CHROME to the program, or CHROME_AT to the address of a Chrome that runs already.', // prettier-ignore
  },
  adb: {
    variable: 'ADB',
    names: ['adb'],
    tools: true, // .tools/platform-tools comes first
    usual: {
      darwin: (home) => [`${home}/Library/Android/sdk/platform-tools/adb`, '/opt/homebrew/bin/adb', '/usr/local/bin/adb'], // prettier-ignore
      linux: (home) => [`${home}/Android/Sdk/platform-tools/adb`, '/usr/bin/adb', '/usr/local/bin/adb'],
      win32: (home, env) => (env.LOCALAPPDATA ? [`${env.LOCALAPPDATA}\\Android\\Sdk\\platform-tools\\adb.exe`] : []),
    },
    missing: 'adb, the Android tool for the phone on the cable, is not here. Unpack the "platform-tools" of developer.android.com/tools/releases/platform-tools into .tools/, or set ADB to the program.', // prettier-ignore
  },
  ffmpeg: {
    variable: 'FFMPEG',
    names: ['ffmpeg'],
    usual: {
      darwin: () => ['/opt/homebrew/bin/ffmpeg', '/usr/local/bin/ffmpeg'],
      linux: () => ['/usr/bin/ffmpeg', '/usr/local/bin/ffmpeg'],
      win32: () => [],
    },
    missing: 'ffmpeg is not here. Install it (Mac: brew install ffmpeg, Ubuntu: sudo apt install ffmpeg, Windows: winget install ffmpeg), or set FFMPEG to the program.', // prettier-ignore
  },
};

// How ffmpeg turns a picture into a jpg with the colours of the original: left alone, it drifts a shade towards green
export const JPG =
  'format=gbrp,scale=out_color_matrix=bt601:out_range=pc:flags=accurate_rnd+bitexact,format=yuv444p16le,format=yuvj420p';

// The system the tools run on. A test gives a made-up one
const here = (sys = {}) => ({
  env: process.env,
  platform: process.platform,
  home: os.homedir(),
  root: ROOT,
  exists: (f) => fs.existsSync(f),
  ...sys,
});

// Every place where the program is, the best first
export function places(name, sys) {
  const { env, platform, home, root, exists } = here(sys),
    p = PROGRAMS[name],
    way = platform === 'win32' ? path.win32 : path.posix,
    exe = platform === 'win32' ? '.exe' : '',
    system = platform === 'win32' || platform === 'darwin' ? platform : 'linux';
  const all = [
    ...(p.tools ? [way.join(root, '.tools', 'platform-tools', `adb${exe}`)] : []),
    ...p.usual[system](home, env),
    ...(env.PATH ?? env.Path ?? '')
      .split(way.delimiter)
      .filter(Boolean)
      .flatMap((d) => p.names.map((n) => way.join(d, n + exe))),
  ];
  return [...new Set(all)].filter(exists);
}

export function find(name, sys) {
  const s = here(sys),
    p = PROGRAMS[name],
    said = s.env[p.variable];
  if (said) {
    // a bare name is looked for on the path when it is started
    if (/[\\/]/.test(said) && !s.exists(said)) throw Error(`${p.variable} is set to ${said}, but nothing is there.`);
    return said;
  }
  const [first] = places(name, s);
  if (!first) throw Error(p.missing);
  return first;
}

// On a Mac, a browser without a window draws with the real graphics chip only when told so. Elsewhere Chrome chooses well by itself
export const graphics = (platform = process.platform) => (platform === 'darwin' ? ['--use-angle=metal'] : []);

// Google Chrome where its installer puts it: playwright finds that one by itself
const INSTALLED = /^(\/Applications\/Google Chrome\.app|\/opt\/google\/chrome\/|\/usr\/bin\/google-chrome|[A-Z]:\\Program Files.*\\Google\\Chrome\\)/i; // prettier-ignore

function how({ gpu, args = [], ...options }, s) {
  const file = find('chrome', s),
    all = [...args, ...(gpu ? graphics(s.platform) : [])];
  return {
    ...(!s.env.CHROME && INSTALLED.test(file) ? { channel: 'chrome' } : { executablePath: file }),
    ...options,
    ...(all.length ? { args: all } : {}),
  };
}

async function borrow(s) {
  const chromium = s.chromium ?? (await import('playwright-core')).chromium;
  try {
    return await chromium.connectOverCDP(s.env.CHROME_AT, { timeout: 8000 }); // WSL2 does not refuse a closed port, it says nothing
  } catch (e) {
    throw Error(`No Chrome answers at CHROME_AT=${s.env.CHROME_AT}. Start it with --remote-debugging-port and that number. (${e.message.split('\n')[0]})`); // prettier-ignore
  }
}

// What the tools see of a borrowed Chrome: what they open is noted, and closing takes only that away and hangs up
function guest(real) {
  const ours = [],
    note = async (made) => {
      const it = await made;
      ours.push(it);
      return it;
    };
  return {
    newPage: (o) => note(real.newPage(o)),
    newContext: (o) => note(real.newContext(o)),
    async close() {
      for (const it of ours.splice(0)) await it.close().catch(() => {});
      await real.close(); // for a browser that was connected to, this only disconnects
    },
  };
}

// A browser for playwright: newPage and close. gpu: it has to draw as fast and as well as it can
export async function launch(options = {}, sys) {
  const s = here(sys);
  if (s.env.CHROME_AT) return guest(await borrow(s));
  const chromium = s.chromium ?? (await import('playwright-core')).chromium;
  return chromium.launch(how(options, s));
}

// The same with a profile of its own in `dir`, so that a service worker and what it stored last. A borrowed Chrome gives a fresh, separate one instead
export async function launchKept(dir, options = {}, sys) {
  const s = here(sys);
  if (!s.env.CHROME_AT) {
    const chromium = s.chromium ?? (await import('playwright-core')).chromium;
    return chromium.launchPersistentContext(dir, how(options, s));
  }
  const b = guest(await borrow(s)),
    context = await b.newContext({ viewport: options.viewport });
  return { newPage: () => context.newPage(), close: () => b.close() };
}

// Chrome without a window on one page, for the tools that need no playwright. Gives what spawn would: kill(), and 'exit' when it is gone
export function browse(url, flags = [], sys) {
  const s = here(sys);
  if (!s.env.CHROME_AT) return (s.spawn ?? spawn)(find('chrome', s), [...flags, url], { stdio: 'ignore' });
  const handle = new EventEmitter(),
    open = launch({}, s).then(async (b) => {
      const page = await b.newPage();
      await page.goto(url);
      return b;
    });
  open.catch((e) => handle.emit('error', e));
  handle.kill = () =>
    open
      .then((b) => b.close())
      .catch(() => {})
      .then(() => handle.emit('exit'));
  return handle;
}

// npm and npx are scripts on Windows, which cannot be started without a shell: there node runs their own file
export function command(cmd, args, sys) {
  const s = here(sys);
  if (s.platform !== 'win32' || !['npm', 'npx'].includes(cmd)) return [cmd, args];
  const node = s.node ?? process.execPath,
    npm = s.env.npm_execpath ?? path.win32.join(path.win32.dirname(node), 'node_modules', 'npm', 'bin', 'npm-cli.js'); // prettier-ignore
  return [node, [cmd === 'npm' ? npm : npm.replace(/npm-cli\.js$/, 'npx-cli.js'), ...args]];
}
