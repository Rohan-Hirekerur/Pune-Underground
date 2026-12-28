// Puts together the page on which the user presses a key at the start of each line of a song: data/lyrics/sync/ (not in git), out of tools/lyrics/sync/index.html,
// the words in docs/music.md and the whole takes in data/lyrics/. What comes back from it are the times for the lyric videos (#114).
//   node tools/lyrics/sync.mjs
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
const ROOT = path.join(import.meta.dirname, '../..'),
  TAKES = path.join(ROOT, 'data/lyrics'),
  OUT = path.join(TAKES, 'sync'),
  notes = fs.readFileSync(path.join(ROOT, 'docs/music.md'), 'utf8'),
  // [file, name, English, the section of docs/music.md]
  SONGS = [
    ['one-to-four', 'एक ते चार बंद', 'Closed from one to four', 2],
    ['dipper-maar', 'डिपर मार', 'Flash your lights', 3],
    ['awaaz-yetoy-ka', 'आवाज येतोय का?', 'Am I audible?', 4],
    ['parkingcha-powada', 'पार्किंगचा पोवाडा', 'The ballad of the parking space', 5],
  ];
// The words of a section, without the directions in square brackets. The part they begin is kept for its first line
export function words(n) {
  const text = notes.slice(notes.indexOf(`\n## ${n}. `), notes.indexOf(`\n## ${n + 1}. `)),
    box = text.split('```').filter((b, i) => i % 2 && /\n\[(Intro|Verse|Stanza)/.test(b)).at(-1), // prettier-ignore
    from = box.lastIndexOf('\nLYRICS\n');
  let part = '';
  return (from < 0 ? box : box.slice(from + 8))
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean)
    .flatMap((l) => {
      const head = l.match(/^\[([^\]-]*)/);
      if (head) {
        if (/^(Intro|Verse|Pre|Chorus|Stanza|Bridge|Final|Last|Outro|Build|Drop|Break|Rap)/.test(head[1])) part = head[1].trim(); // prettier-ignore
        return [];
      }
      const row = { part, line: l.replace(/([ऀ-ॿ])\1{3,}/g, '$1$1$1') }; // a long note is written with many letters
      part = '';
      return [row];
    });
}
if (import.meta.main) {
  fs.mkdirSync(OUT, { recursive: true });
  const list = SONGS.filter(([id]) => fs.existsSync(path.join(TAKES, `${id}.mp3`))).map(([id, mr, en, n]) => {
    // without what the generator wrote into the file, such as the name of an account
    execFileSync('ffmpeg', ['-y', '-v', 'error', '-i', path.join(TAKES, `${id}.mp3`), '-map', '0:a', '-map_metadata', '-1', '-c', 'copy', path.join(OUT, `${id}.mp3`)]); // prettier-ignore
    return { id, mr, en, bytes: fs.statSync(path.join(OUT, `${id}.mp3`)).size, lines: words(n) };
  });
  fs.writeFileSync(path.join(OUT, 'songs.json'), `[\n${list.map((s) => JSON.stringify(s)).join(',\n')}\n]\n`);
  fs.copyFileSync(path.join(import.meta.dirname, 'sync/index.html'), path.join(OUT, 'index.html'));
  console.log(list.map((s) => `${s.id}: ${s.lines.length} lines`).join('\n'));
}
