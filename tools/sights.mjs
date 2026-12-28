// Films the famous places of areas/<id>/sights.json on the phone, a few moments of each, and joins them into sheets. For every new place, and for each one whose surroundings changed (#100).
// node tools/sights.mjs <out folder> [id,id,...] [0.03,0.35,0.62,0.95]      about 5 s for each place; the numbers are parts of the film
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync, spawnSync } from 'node:child_process';
import { sheet } from './sheet.mjs';
const [out, ids = '', at = '0.03,0.35,0.62,0.95'] = process.argv.slice(2),
  ROOT = path.join(import.meta.dirname, '..');
if (!out) {
  console.log('node tools/sights.mjs <out folder> [id,id,...] [parts of the film]');
  process.exit(1);
}
execFileSync(process.execPath, ['tools/area/index.mjs'], { cwd: ROOT }); // the game reads the places from the list of areas
const want = ids.split(',').filter(Boolean),
  parts = at.split(',').map(Number),
  all = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/areas/index.json'))).flatMap((a) => (a.sights ?? []).map((s) => ({ ...s, area: a.id }))), // prettier-ignore
  list = all.filter((s) => !want.length || want.includes(s.id)),
  gone = want.filter((id) => !all.some((s) => s.id === id));
if (gone.length) {
  console.log(`no such place: ${gone.join()}. There are ${all.map((s) => s.id).join()}`);
  process.exit(1);
}
fs.mkdirSync(out, { recursive: true });
let views = `@@start:js:G.choices.drizzle='off';G.menus.start('drive');await G.step(2,1/30);return 1\n`;
for (const s of list) {
  const secs = s.shots.reduce((n, q) => n + q.secs, 0);
  parts.forEach((k, i) => {
    const go = i
      ? ''
      : `G.menus.start('drive');const a=G.around.areas.find(q=>q.id==='${s.area}'),s=G.sights.get('${s.id}'),[x,z]=s.from?.[0]??[s.x,s.z];for(let i=0;i<2;i++){const p=G.ground.nearestRoadPoint(x,z,null);await G.travel({x:p.x,z:p.z,h:p.h},0,a)}await G.step(6,1/30);G.show(s);await G.step(14,1/30);`;
    views += `@@${s.id}${i}:js:${go}const f=G.film;let n=0,t=${(secs * k).toFixed(2)};while(t>=f.sight.shots[n].secs)t-=f.sight.shots[n++].secs;f.n=n;f.t=t;await G.step(14,1/60);${i ? '' : 'await new Promise(r=>setTimeout(r,4000));'}return '${s.id} at ${k}'\n`; // the words need their time to appear
  });
}
const file = path.join(out, 'views.txt');
fs.writeFileSync(file, views);
const r = spawnSync(process.execPath, ['tools/phonelook.mjs', path.join(out, 'a'), 'area=deccan&hold=1', `@${file}`], {
  cwd: ROOT,
  encoding: 'utf8',
  env: { ...process.env, MAX: String(60 + 8 * list.length) },
});
const faults = r.stdout.split('\n').filter((l) => /FAILED|ERROR|LIMIT|LOCKED|NO PHONE/.test(l));
if (faults.length) console.log(faults.join('\n'));
const each = 5; // places on one sheet
for (let i = 0; i < list.length; i += each) {
  const pics = list.slice(i, i + each).flatMap((s) => parts.map((_, k) => path.join(out, `a-${s.id}${k}.jpg`))),
    name = path.join(out, `sheet${i / each + 1}.jpg`);
  if (!pics.every((p) => fs.existsSync(p))) continue;
  await sheet(name, pics, parts.length, 660);
  console.log(name, list.slice(i, i + each).map((s) => s.id).join(', ')); // prettier-ignore
}
process.exit(faults.length ? 1 : 0);
