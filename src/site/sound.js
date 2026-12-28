// Plays a film or a song of the website. Safari only plays from a host that hands out parts of a file, and ours does not (Cloudflare, December 2026):
// there the file is fetched whole, once, as src/roll.js does it.
let now = null;
export async function play(media, url, onStop = () => {}) {
  if (now && now !== media) now.pause();
  now = media;
  media.addEventListener('pause', onStop, { once: true });
  if (media.dataset.from !== url) {
    media.dataset.from = url;
    media.src = url;
    media.addEventListener(
      'error',
      async () => {
        const answer = await fetch(url).catch(() => null);
        if (!answer?.ok || media.dataset.from !== url) return;
        media.src = URL.createObjectURL(await answer.blob());
        media.play().catch(() => {});
      },
      { once: true },
    );
  }
  await media.play().catch(() => {}); // the error above takes care of it
}
