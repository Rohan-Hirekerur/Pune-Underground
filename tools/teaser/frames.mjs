// What pace, size and place a plan is filmed at, and which pictures of a shot the cut shows. Shared by film.mjs, cut.mjs and picture.js, and loaded in a browser too: no imports.
export const settings = (plan) => ({
  fps: plan.FPS ?? 30,
  dpr: plan.LINES ? plan.LINES / 1080 : 2,
  shots: plan.SHOTS_AT ?? 'data/teaser',
});
export const used = (cuts, name, n, { beat, end, fps, more }) => {
  const s = new Set();
  cuts.forEach(([b, shot, from], i) => {
    if (shot !== name) return;
    const a = Math.round(from * fps);
    for (let f = a - more; f <= a + Math.ceil(((cuts[i + 1]?.[0] ?? end) - b) * beat * fps) + more; f++)
      if (f >= 0 && f < n) s.add(f);
  });
  return [...s];
};
