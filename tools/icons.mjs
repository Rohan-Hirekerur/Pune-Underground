// Draws the icons of game and website into public/icons/, public/site/logo.png for profiles elsewhere, and the logo onto the picture for shared links, public/share.jpg: the face of the Maval in the dark over the title (src/logo.js). Run after a change here or there; needs Chrome.
//   node tools/icons.mjs            the files
//   node tools/icons.mjs look out/  a sheet with every version in the sizes that a phone and a browser show
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright-core';
import { LOGO, logo } from '../src/logo.js';
const OUT = path.join(import.meta.dirname, '../public/icons'),
  LIME = '#8dff4f',
  NIGHT = '#07080c';

// The Maval from the front, traced from the model (tools/build-maval.mjs) on a grid of 1200. What is not lit is only an edge. big: how much larger the lamps are than on the car, for small icons
const both = (f) => f(1) + `<g transform="matrix(-1 0 0 1 1200 0)">${f(-1)}</g>`;
export function maval({ big = 1.2 } = {}) {
  const ring = (r, w) => {
    // a C that opens to the grille
    const a = 0.62,
      p = (s) => `${(377 + Math.cos(a) * r).toFixed(1)} ${(597 + s * Math.sin(a) * r).toFixed(1)}`;
    return `<path d="M${p(-1)}A${r} ${r} 0 1 0 ${p(1)}" fill="none" stroke="#fff" stroke-width="${w}"/>`;
  };
  return `<g>
<path d="M232 236Q232 168 296 168H904Q968 168 968 236L990 470 1002 590 1033 640V860H167V640L198 590 210 470Z" fill="#0a0c11"/>
${both(() => `<rect x="124" y="378" width="86" height="96" rx="24" fill="#0a0c11"/><path d="M172 462l40 44" stroke="#0a0c11" stroke-width="16"/><path d="M167 850h132v180q0 26-26 26h-80q-26 0-26-26z" fill="#050608"/>`)}
<path d="M232 300V236Q232 168 296 168H904Q968 168 968 236V300" fill="none" stroke="url(#rim)" stroke-width="11"/>
<path d="M258 238H942L966 456H234Z" fill="url(#glass)"/>
<path d="M204 580Q214 492 300 486H900Q986 492 996 580" fill="none" stroke="url(#hood)" stroke-width="11" stroke-linecap="round"/>
<path d="M302 640Q292 536 400 526H800Q908 536 898 640L868 690 740 724H460L332 690Z" fill="#1b2029"/>
<g fill="#040507">${[0, 1, 2, 3, 4, 5].map((i) => `<path d="${i === 0 ? 'M448 572h34v66h-34zM448 652h34v52h-10z' : i === 5 ? 'M718 572h34v66h-34zM718 652h34l-24 52h-10z' : `M${448 + i * 54} 572h34v66h-34zM${448 + i * 54} 652h34v54h-34z`}"/>`).join('')}</g>
<path d="M176 700L332 722H868L1024 700V842H176Z" fill="#14181f"/>
${both(() => `<circle cx="377" cy="597" r="${56 * big}" fill="#0b0f15"/><circle cx="377" cy="597" r="${54 * big}" fill="url(#lamp)"/><g transform="translate(377 597) scale(${big}) translate(-377 -597)">${ring(45, 15)}</g><circle cx="377" cy="597" r="${27 * big}" fill="#fff"/><circle cx="377" cy="597" r="${200 * big}" fill="url(#glow)"/><ellipse cx="377" cy="597" rx="330" ry="9" fill="url(#glow)"/><circle cx="279" cy="772" r="18" fill="#fff"/><circle cx="279" cy="772" r="90" fill="url(#glow)"/>`)}
</g>`;
}
const DEFS = (back) => `<defs>
<radialGradient id="glow"><stop offset="0" stop-color="#fff" stop-opacity=".9"/><stop offset=".18" stop-color="#f2fbff" stop-opacity=".6"/><stop offset=".45" stop-color="#dff1ff" stop-opacity=".18"/><stop offset="1" stop-color="#dcefff" stop-opacity="0"/></radialGradient>
<radialGradient id="lamp"><stop offset="0" stop-color="#fff"/><stop offset=".6" stop-color="#8fa9bd"/><stop offset="1" stop-color="#33424f"/></radialGradient>
<radialGradient id="back"><stop offset="0" stop-color="${back[0]}"/><stop offset=".45" stop-color="${back[1]}" stop-opacity=".8"/><stop offset="1" stop-color="${back[1]}" stop-opacity="0"/></radialGradient>
<linearGradient id="rim" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${back[2]}"/><stop offset="1" stop-color="${back[2]}" stop-opacity="0"/></linearGradient>
<linearGradient id="hood" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${back[2]}" stop-opacity=".9"/><stop offset="1" stop-color="${back[2]}" stop-opacity=".1"/></linearGradient>
<linearGradient id="glass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1c222c"/><stop offset="1" stop-color="#0d1016"/></linearGradient>
<linearGradient id="foot" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${NIGHT}" stop-opacity="0"/><stop offset=".55" stop-color="${NIGHT}" stop-opacity=".94"/><stop offset="1" stop-color="${NIGHT}"/></linearGradient>
</defs>`;
export const BACKS = { lime: ['#c8ff9e', '#53d816', '#eaffdd'], lamp: ['#ffe2a8', '#ff8a1f', '#ffd9a0'] };
const title = (x, y, w) =>
  `<g transform="translate(${x} ${y}) scale(${(w / LOGO.wide).toFixed(4)})"><path d="${LOGO.pune}" fill="#fff"/><path d="${LOGO.underground}" fill="${LIME}"/></g>`;
// kind: any (round corners, as large as it goes), mask (Android cuts any shape out of it: everything within a circle of 80 %), plain (square, for Apple and as a picture of a profile)
export function icon(kind = 'any', back = 'lime') {
  const m = kind === 'mask',
    car = m ? [0.292, 256 - 600 * 0.292, 74] : [0.37, 256 - 600 * 0.37, 8],
    w = m ? 296 : 408,
    y = m ? 284 : 300;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">${DEFS(BACKS[back])}
<clipPath id="cut"><rect width="512" height="512" rx="${kind === 'any' ? 112 : 0}"/></clipPath><g clip-path="url(#cut)"><rect width="512" height="512" fill="${NIGHT}"/>
<ellipse cx="256" cy="${m ? 200 : 170}" rx="${m ? 250 : 300}" ry="${m ? 200 : 230}" fill="url(#back)"/>
<g transform="translate(${car[1].toFixed(1)} ${car[2]}) scale(${car[0]})">${maval({ big: 1.3 })}</g>
<rect y="${m ? 226 : 222}" width="512" height="${m ? 286 : 290}" fill="url(#foot)"/>
${title((512 - w) / 2, y, w)}</g></svg>`;
}
// For the tab of a browser, 16 to 32 dots wide: the face alone, simpler and larger
export const small = (back = 'lime') => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
<rect width="64" height="64" rx="14" fill="${NIGHT}"/><path d="M12 27Q12 11 21 11H43Q52 11 52 27" fill="none" stroke="${LIME}" stroke-width="4" stroke-linecap="round"/>
<g fill="#fff" fill-opacity=".25"><circle cx="17" cy="37" r="12"/><circle cx="47" cy="37" r="12"/></g><g fill="#fff"><circle cx="17" cy="37" r="8.6"/><circle cx="47" cy="37" r="8.6"/></g>
<path d="M28.6 32v12M32 32v12M35.4 32v12" stroke="${LIME}" stroke-width="1.9" stroke-linecap="round"/><path d="M14 54H50" stroke="${LIME}" stroke-width="4" stroke-linecap="round"/></svg>`;

if (import.meta.main) {
  const browser = await chromium.launch({ channel: 'chrome' }),
    page = await browser.newPage({ viewport: { width: 1500, height: 1080 } }),
    uri = (svg) => `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`;
  if (process.argv[2] === 'look') {
    const row = (back) =>
      `<div>${[['any', 420], ['mask', 300], ['any', 96], ['any', 48]].map(([k, s]) => `<img src="${uri(icon(k, back))}" width="${s}" height="${s}"${k === 'mask' ? ' style="border-radius:50%"' : ''}>`).join('')}<img src="${uri(small(back))}" width="96"><img src="${uri(small(back))}" width="32"><img src="${uri(small(back))}" width="16"></div>`; // prettier-ignore
    await page.setContent(
      `<style>body{margin:24px;background:#3b4252}div{display:flex;gap:28px;align-items:center;margin-bottom:24px}</style>${row('lime')}${row('lamp')}`,
    );
    await page.screenshot({ path: path.join(process.argv[3] ?? '.', 'icons.png') });
  } else {
    fs.writeFileSync(path.join(OUT, 'icon.svg'), small());
    for (const [file, kind, size] of [
      ['icon-192', 'any', 192],
      ['icon-512', 'any', 512],
      ['maskable-192', 'mask', 192],
      ['maskable-512', 'mask', 512],
      ['apple', 'plain', 180],
      ['../site/logo', 'plain', 1024],
    ]) {
      // prettier-ignore
      await page.setViewportSize({ width: size, height: size });
      await page.setContent(
        `<style>*{margin:0;background:transparent}</style><img src="${uri(icon(kind))}" width="${size}" height="${size}" style="display:block">`,
      );
      await page.screenshot({ path: path.join(OUT, `${file}.png`), omitBackground: true });
    }
    // tools/site/share-plain.jpg is a shot from the game, 1200 x 630
    await page.setViewportSize({ width: 1200, height: 630 });
    const plain = fs.readFileSync(path.join(import.meta.dirname, 'site/share-plain.jpg')).toString('base64');
    await page.setContent(`<style>*{margin:0}svg{position:absolute;right:46px;top:44px;width:330px;filter:drop-shadow(0 2px 18px #000)}</style><img src="data:image/jpeg;base64,${plain}" style="display:block">${logo()}`); // prettier-ignore
    await page.screenshot({ path: path.join(OUT, '../share.jpg'), type: 'jpeg', quality: 88 });
    console.log(fs.readdirSync(OUT).filter((f) => f.includes('.')).map((f) => `${f} ${(fs.statSync(path.join(OUT, f)).size / 1024).toFixed(0)} KB`).join(', ')); // prettier-ignore
  }
  await browser.close();
}
