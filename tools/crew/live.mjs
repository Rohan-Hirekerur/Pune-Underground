// What Glimmer is thinking and writing at this moment, and how fast, for the dashboard. give.mjs lets every answer of the model run through here.
import fs from 'node:fs';
import { StringDecoder } from 'node:string_decoder';
const KEEP = 12000, // letters that are kept, the newest ones
  WINDOW = 3000; // ms over which the speed of the moment is measured

export function live(file, about, now = Date.now) {
  const parts = [], // { kind: think | say | tool, text }
    s = { ...about, phase: 'starting', speed: null, average: null, tokens: 0, parts };
  let timer = null,
    times = [];
  const write = () => {
      timer = null;
      const t = now();
      times = times.filter((x) => x > t - WINDOW);
      s.speed = times.length > 1 ? +((times.length - 1) / ((times.at(-1) - times[0]) / 1000 || 1)).toFixed(1) : null;
      try {
        fs.writeFileSync(file + '.part', JSON.stringify({ ...s, at: new Date(t).toISOString() }));
        fs.renameSync(file + '.part', file);
      } catch {
        // only for looking at: a piece never fails because of it
      }
    },
    soon = () => (timer ??= setTimeout(write, 400)),
    add = (kind, text) => {
      if (!text) return;
      if (parts.at(-1)?.kind === kind) parts.at(-1).text += text;
      else parts.push({ kind, text });
      let over = parts.reduce((n, p) => n + p.text.length, 0) - KEEP;
      while (over > 0) {
        const cut = Math.min(over, parts[0].text.length);
        parts[0].text = parts[0].text.slice(cut);
        over -= cut;
        if (!parts[0].text) parts.shift();
      }
    };
  return {
    // a question goes to the model: first it reads, and nothing comes back
    asked() {
      if (s.phase !== 'reading') {
        s.phase = 'reading';
        times = [];
        soon();
      }
    },
    // one answer, as it comes through the socket
    answer() {
      const letters = new StringDecoder('utf8');
      let rest = '';
      return (bytes) => {
        const lines = (rest + letters.write(bytes)).split('\n');
        rest = lines.pop();
        for (const line of lines) {
          if (!line.startsWith('data: {')) continue;
          let d;
          try {
            d = JSON.parse(line.slice(6));
          } catch {
            continue; // cut in two by the protocol
          }
          const a = d.choices?.[0]?.delta ?? {};
          add('think', a.reasoning_content);
          add('say', a.content);
          for (const c of a.tool_calls ?? []) {
            if (c.function?.name) add('tool', `\n${c.function.name} `);
            add('tool', c.function?.arguments);
          }
          if (a.reasoning_content || a.content || a.tool_calls) {
            s.phase = 'writing';
            s.tokens++;
            times.push(now());
          }
          if (d.timings?.predicted_per_second) s.average = +d.timings.predicted_per_second.toFixed(1);
          soon();
        }
      };
    },
    end() {
      clearTimeout(timer);
      s.phase = 'over';
      times = [];
      write();
    },
  };
}
