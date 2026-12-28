// Finding Chrome, adb and ffmpeg on a Mac, on Linux and on Windows, and opening or borrowing the browser. Every system here is made up, and no program is started.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { browse, command, find, graphics, launch, launchKept, places } from '../tools/programs.mjs';

const MAC = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  WIN = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const system = (platform, files = [], env = {}) => ({
  platform,
  env,
  home: platform === 'win32' ? 'C:\\Users\\a' : '/home/a',
  root: platform === 'win32' ? 'C:\\game' : '/game',
  exists: (f) => files.includes(f),
});
// playwright, as far as it is used here: it writes down what was asked of it
function playwright({ fails = false, stuck = false } = {}) {
  const log = [],
    thing = (name, more = {}) => ({
      ...more,
      async close() {
        log.push(`close ${name}`);
        if (stuck && name === 'page1') throw Error('it is gone already');
      },
    });
  let n = 0;
  const browser = thing('connection', {
    newPage: async () => thing(`page${++n}`, { goto: async (u) => log.push(`goto ${u}`) }),
    newContext: async () => thing('context', { newPage: async () => thing('inside') }),
  });
  return {
    log,
    chromium: {
      launch: async (o) => (log.push(['launch', o]), browser),
      launchPersistentContext: async (dir, o) => (log.push(['kept', dir, o]), browser),
      connectOverCDP: async (at) => {
        if (fails) throw Error('connect ECONNREFUSED\nand a long story');
        log.push(`connect ${at}`);
        return browser;
      },
    },
  };
}
const asked = async (sys, options) => {
  const p = playwright();
  await launch(options, { ...sys, chromium: p.chromium });
  return p.log[0][1];
};

test('each system has its own places', () => {
  assert.equal(find('chrome', system('darwin', [MAC])), MAC);
  assert.equal(find('chrome', system('linux', ['/usr/bin/chromium'])), '/usr/bin/chromium');
  assert.equal(find('chrome', system('win32', [WIN], { PROGRAMFILES: 'C:\\Program Files' })), WIN);
  assert.equal(find('ffmpeg', system('linux', ['/opt/x/ffmpeg'], { PATH: '/bin:/opt/x' })), '/opt/x/ffmpeg');
  assert.equal(find('ffmpeg', system('win32', ['C:\\f\\ffmpeg.exe'], { Path: 'C:\\w;C:\\f' })), 'C:\\f\\ffmpeg.exe');
});

test('.tools/ comes before the usual places, and those before the path; on Windows it is adb.exe', () => {
  const files = ['/game/.tools/platform-tools/adb', '/usr/bin/adb', '/p/adb'];
  assert.deepEqual(places('adb', system('linux', files, { PATH: '/p' })), files);
  const exe = 'C:\\game\\.tools\\platform-tools\\adb.exe';
  assert.equal(find('adb', system('win32', [exe])), exe);
});

test('the variable wins over everything that is there', () => {
  for (const [name, variable] of [
    ['chrome', 'CHROME'],
    ['adb', 'ADB'],
    ['ffmpeg', 'FFMPEG'],
  ])
    // prettier-ignore
    assert.equal(find(name, system('linux', ['/mine/it', `/usr/bin/${name}`], { [variable]: '/mine/it' })), '/mine/it');
  assert.equal(find('adb', system('linux', [], { ADB: 'adb-of-mine' })), 'adb-of-mine', 'a name, for the path');
});

test('a variable that points at nothing is said, and nothing else is taken instead', () => {
  assert.throws(
    () => find('chrome', system('darwin', [MAC], { CHROME: '/no/chrome' })),
    /CHROME is set to \/no\/chrome/,
  );
  assert.throws(() => find('adb', system('win32', [], { ADB: 'C:\\no\\adb.exe' })), /ADB is set to/);
});

test('when nothing is found, one sentence says what to install', () => {
  for (const platform of ['darwin', 'linux', 'win32']) {
    assert.throws(() => find('chrome', system(platform)), /Chrome is not here\. Install it.*CHROME_AT/);
    assert.throws(() => find('adb', system(platform)), /platform-tools.*ADB/);
    assert.throws(() => find('ffmpeg', system(platform)), /ffmpeg is not here\. Install it/);
  }
});

test('the programs of another system are not taken', () => {
  assert.throws(() => find('chrome', system('linux', [MAC, WIN])), /not here/);
  assert.throws(() => find('chrome', system('darwin', ['/usr/bin/chromium'])), /not here/);
  assert.throws(() => find('adb', system('win32', ['C:\\game\\.tools\\platform-tools\\adb'])), /not here/);
});

test('the graphics switch is for the Mac only', async () => {
  assert.deepEqual(graphics('darwin'), ['--use-angle=metal']);
  assert.deepEqual([...graphics('linux'), ...graphics('win32')], []);
  const mac = await asked(system('darwin', [MAC]), { gpu: true, args: ['--mute-audio'] });
  assert.deepEqual(mac, { channel: 'chrome', args: ['--mute-audio', '--use-angle=metal'] });
  const linux = await asked(system('linux', ['/usr/bin/google-chrome']), { gpu: true, args: ['--mute-audio'] });
  assert.deepEqual(linux, { channel: 'chrome', args: ['--mute-audio'] });
  assert.deepEqual(await asked(system('darwin', [MAC]), {}), { channel: 'chrome' }, 'not asked for, not given');
});

test('a Chrome that playwright would not find by itself is named to it', async () => {
  const chromium = await asked(system('linux', ['/usr/bin/chromium']));
  assert.deepEqual(chromium, { executablePath: '/usr/bin/chromium' });
  const own = await asked(system('darwin', [MAC, '/my/chrome'], { CHROME: '/my/chrome' }));
  assert.deepEqual(own, { executablePath: '/my/chrome' });
});

test('without a Chrome nothing is started', async () => {
  const p = playwright();
  await assert.rejects(launch({}, { ...system('linux'), chromium: p.chromium }), /Chrome is not here/);
  assert.deepEqual(p.log, []);
});

const AT = 'http://localhost:9333';

test('with CHROME_AT nothing is started, and closing takes only our own pages away', async () => {
  const p = playwright(),
    b = await launch({ gpu: true }, { ...system('linux', [], { CHROME_AT: AT }), chromium: p.chromium });
  await b.newPage();
  await b.newPage();
  await b.close();
  // the last is only hanging up: playwright does not end a browser that it was connected to
  assert.deepEqual(p.log, [`connect ${AT}`, 'close page1', 'close page2', 'close connection']);
});

test('a page that cannot be closed does not keep the others open', async () => {
  const p = playwright({ stuck: true }),
    b = await launch({}, { ...system('linux', [], { CHROME_AT: AT }), chromium: p.chromium });
  await b.newPage();
  await b.newPage();
  await b.close();
  assert.ok(p.log.includes('close page2'));
});

test('nobody answering at CHROME_AT is said in one sentence, and no Chrome is started instead', async () => {
  const p = playwright({ fails: true }),
    sys = { ...system('darwin', [MAC], { CHROME_AT: AT }), chromium: p.chromium };
  await assert.rejects(launch({}, sys), (e) => /No Chrome answers at CHROME_AT=.*ECONNREFUSED/.test(e.message) && !e.message.includes('\n')); // prettier-ignore
  await assert.rejects(launchKept('/tmp/x', {}, sys), /No Chrome answers/);
  assert.deepEqual(p.log, []);
});

test('a kept profile is a separate context in a borrowed Chrome, closed with it', async () => {
  const p = playwright(),
    k = await launchKept('/tmp/x', {}, { ...system('linux', [], { CHROME_AT: AT }), chromium: p.chromium });
  await k.newPage();
  await k.close();
  assert.deepEqual(p.log, [`connect ${AT}`, 'close context', 'close connection']);
});

test('a page without playwright: started as a program, or opened in the borrowed Chrome', async () => {
  const started = [];
  browse('http://a/', ['--mute-audio'], { ...system('darwin', [MAC]), spawn: (...a) => started.push(a) });
  assert.deepEqual(started[0].slice(0, 2), [MAC, ['--mute-audio', 'http://a/']]);
  const p = playwright(),
    b = browse('http://a/', ['--mute-audio'], { ...system('linux', [], { CHROME_AT: AT }), chromium: p.chromium, spawn: () => assert.fail('started') }); // prettier-ignore
  await new Promise((done) => {
    b.once('exit', done);
    b.kill();
  });
  assert.deepEqual(p.log, [`connect ${AT}`, 'goto http://a/', 'close page1', 'close connection']);
});

test('a page that cannot be opened is an error, not silence', async () => {
  const p = playwright({ fails: true }),
    b = browse('http://a/', [], { ...system('linux', [], { CHROME_AT: AT }), chromium: p.chromium });
  assert.match((await new Promise((r) => b.once('error', r))).message, /No Chrome answers/);
  assert.throws(() => browse('http://a/', [], system('linux')), /Chrome is not here/);
});

test('npm and npx run through node on Windows, and other commands stay as they are', () => {
  const win = { ...system('win32'), node: 'C:\\n\\node.exe' };
  assert.deepEqual(command('npm', ['run', 'build'], win), ['C:\\n\\node.exe', ['C:\\n\\node_modules\\npm\\bin\\npm-cli.js', 'run', 'build']]); // prettier-ignore
  assert.deepEqual(command('npx', ['x'], win)[1], ['C:\\n\\node_modules\\npm\\bin\\npx-cli.js', 'x']);
  assert.deepEqual(command('git', ['status'], win), ['git', ['status']]);
  assert.deepEqual(command('npm', ['test'], system('linux')), ['npm', ['test']]);
});

// What once tied the tools to the Mac, and how to do it instead. New tools copy from old ones, so it would come back
test('no tool goes its own way to a program or a path', () => {
  const slips = [
      [/['"`]sips['"`]/, 'sips is only on a Mac: ffmpeg does the same'],
      [/\/Applications\/|use-angle=metal/, 'ask tools/programs.mjs for Chrome and its switches'],
      [/chromium\.launch/, 'use launch() of tools/programs.mjs, which can also borrow a Chrome'],
      [/import\.meta\.url\)*\.pathname/, 'use fileURLToPath: this is no path on Windows, and has %20 in it here'],
      [/(spawn|execFile)(Sync)?\(\s*['"]np[mx]['"]/, 'npm and npx do not start like this on Windows: command() of tools/programs.mjs'], // prettier-ignore
    ],
    root = path.join(import.meta.dirname, '..'),
    files = fs.globSync('tools/**/*.mjs', { cwd: root }).filter((f) => path.basename(f) !== 'programs.mjs'),
    found = files.flatMap((f) => {
      const code = fs.readFileSync(path.join(root, f), 'utf8');
      return slips.filter(([what]) => what.test(code)).map(([, why]) => `${f}: ${why}`);
    });
  assert.ok(files.length > 60, `only ${files.length} tools were looked at`);
  assert.deepEqual(found, []);
});
