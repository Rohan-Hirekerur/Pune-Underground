// Starts the film behind the first screen (tools/intro.mjs) before anything of the game has arrived, so that there is something to see from the first second.
// vite.config.js writes this function into play.html as text, right behind the empty <video>, so it may use nothing from outside itself.
// The film is a picture and nothing else: it makes no sound, nothing waits for it, and where it cannot play the painted title stays. Then #boot has no class `rolling`.
export function roll(win) {
  const doc = win.document,
    film = doc.getElementById('reel'),
    boot = doc.getElementById('boot'),
    asks = (q) => win.matchMedia(q),
    upright = asks('(orientation: portrait)');
  if (!film) return;
  let whole = false, // it was fetched in one piece
    over = false;
  if (win.navigator.connection?.saveData || asks('(prefers-reduced-motion: reduce)').matches) return film.remove();
  const play = () => film.play()?.catch?.(() => {}), // a phone that saves its battery says no, until the player has tapped
    load = () => {
      whole = false;
      film.src = name();
      play();
    },
    // the website has a sharper one for large screens (data-wide)
    name = () =>
      upright.matches ? '/intro/tall.mp4' : (win.innerWidth > 1100 && film.dataset?.wide) || '/intro/wide.mp4',
    // Safari plays only from a host that hands out parts of a file, and ours does not (Cloudflare, December 2026). So there the film is fetched whole, once
    failed = async () => {
      boot.classList.remove('rolling');
      if (whole || !film.hasAttribute('src')) return;
      whole = true;
      const file = name();
      try {
        const answer = await win.fetch(file);
        if (!answer.ok) return;
        const url = win.URL.createObjectURL(await answer.blob());
        if (over || file !== name()) return win.URL.revokeObjectURL(url);
        film.src = url;
        play();
      } catch {
        /* no film, then */
      }
    },
    // The phone is turned, usually because the player has tapped: the same scene goes on in the other shape
    turned = () => {
      const at = film.currentTime;
      film.addEventListener('loadedmetadata', () => (film.currentTime = at), { once: true });
      load();
    };
  film.muted = true; // the attribute alone is not enough for every browser
  film.addEventListener('playing', () => boot.classList.add('rolling'));
  film.addEventListener('error', failed);
  upright.addEventListener('change', turned);
  film.again = play;
  // Gives the phone back the part of its chip that plays films
  film.stop = () => {
    over = true;
    upright.removeEventListener('change', turned);
    boot.classList.remove('rolling');
    film.pause();
    film.removeAttribute('src');
    film.load();
    film.remove();
  };
  load();
}
