// Joins pictures into one, two side by side, so that they can be looked at together. ffmpeg scales and packs them.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import { PNG } from 'pngjs';
import { JPG, find } from './programs.mjs';
export async function sheet(out, files, cols = 2, W = 1000) {
  const ffmpeg = (from, ...how) => execFileSync(find('ffmpeg'), ['-y', '-v', 'error', '-i', from, ...how], { stdio: 'ignore' }); // prettier-ignore
  const ims = files.map((f, i) => {
      const t = `${out}.${i}.png`;
      ffmpeg(
        f,
        '-vf',
        `scale=${W}:trunc(${W}*ih/iw):flags=bicubic+accurate_rnd+full_chroma_int:in_chroma_loc=center`,
        '-pix_fmt',
        'rgba',
        '-frames:v',
        '1',
        t,
      );
      const p = PNG.sync.read(fs.readFileSync(t));
      fs.unlinkSync(t);
      return p;
    }),
    H = Math.max(...ims.map((i) => i.height)),
    s = new PNG({ width: W * Math.min(cols, ims.length), height: H * Math.ceil(ims.length / cols) }),
    t = `${out}.tmp.png`;
  ims.forEach((p, k) => PNG.bitblt(p, s, 0, 0, p.width, p.height, (k % cols) * W, Math.floor(k / cols) * H));
  // what is empty or see-through becomes white
  for (let i = 0; i < s.data.length; i += 4) {
    const a = s.data[i + 3] / 255;
    for (let c = 0; c < 3; c++) s.data[i + c] = Math.round(s.data[i + c] * a + 255 * (1 - a));
    s.data[i + 3] = 255;
  }
  fs.writeFileSync(t, PNG.sync.write(s));
  ffmpeg(t, '-vf', JPG, '-q:v', '2', '-frames:v', '1', '-update', '1', out);
  fs.unlinkSync(t);
}
