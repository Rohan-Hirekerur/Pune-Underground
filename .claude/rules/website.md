---
paths:
  - "index.html"
  - "vite.site.js"
  - "src/site/**"
  - "tools/site/**"
  - "tools/site.mjs"
  - "public/site/**"
  - "public/_headers"
  - "src/logo.js"
  - "tools/icons.mjs"
  - "wrangler.jsonc"
---

# The website: easy to get wrong

- **The game is at `/play`, the website at the root** (#113). The service worker belongs to the game but sees both, because an installed game of before December 2026 is known to the browser by the root. So `public/sw.js` lets everything of the website through to the network (`APART`), and leads to `/play` only when there is none. A new page or folder of the website goes into `APART` there and stays out of the offline list (`tools/precache.mjs`), or players store the website with the city.
- **Old links keep working:** the root with one of the game's options (`?app`, `?area`, `?at`, `?gfx`, `?gl`, `?hold`) goes on to `/play`. The installed game opens `/play?app`, but keeps `/` as its id and scope in the manifest, or it would become a second app.
- **Nothing is written twice.** What the page says about places, cars, paints and songs comes from the game's own lists at build time (`tools/site/home.mjs`). Write a fact by hand only when no list has it.
- **Only what is true** (user's page, but also the law of advertising): numbers with the day they were true, no invented players or likes, and no shot that the game does not look like. Whatever has no address yet is left out or says "soon"; `tests/found.test.mjs` looks for links that lead nowhere.
- **The page must be whole without its script:** the text is in the HTML, and `map.js` and `garage.js` are loaded when they are nearly on the screen. The garage falls back to pictures on an iPhone, on an iPad, and wherever three dimensions fail.
- **The host hands out no parts of a file,** and Safari plays no film then. Films and songs go through `src/site/sound.js` or `src/roll.js`, which fetch the file whole in that case. No file may be larger than 25 MB.
- **A landmark that was made anew has to be filmed again** (user, 28 Dec 2026, who found the old tanpura bridge in the film at the top): `tools/teaser/film.mjs` with the name of the shot, lying (`WIDE=1`) and upright, with `ALL=1`, then `node tools/intro.mjs`, `node tools/intro.mjs site` and `node tools/site/pictures.mjs`.
- **The first teaser plays on the page, later films lead to YouTube** (user, 28 Dec 2026). The numbers beside the teaser are those of Instagram, "otherwise the stats will be for insta and link for youtube where stats won't match. Better to start from next time there." So `LINKS.teaser` stays empty for this one. The songs lead to YouTube, "so that we get some traction there as well", and are on the page only once a video is in `VIDEOS`: "we'll add it once Youtube uploads are done". The addresses go into `src/site/links.js`. The video of the chosen song is YouTube's own player beside the list, and nothing is asked of YouTube before somebody has chosen. Silent pictures of the city, such as the famous places, stay on the page.
- **Figures roll** (`data-count`, `src/site/count.js`) to what is true today. Once one is live, `el.show(n)` lets it roll on from where it stands.
- **The logo is one drawing,** `src/logo.js`, flush on both sides. After a change there run `node tools/icons.mjs`, or icons and the picture for shared links show the old one.
- **`npm run build:soon` empties `dist/`.** Run `npm run build` afterwards, before the phone or a release gets anything from there.
- **Public since 28 December 2026:** puneunderground.com, with "coming soon" in place of the game. `npm run site` uploads it. Whatever is new on the page has to be right in both kinds: `tests/found.test.mjs` looks for ways into the game and to its download.
- **The host changes pages on the domain:** Cloudflare puts its visitor counter into them, not on the test site. The user keeps it (28 Dec 2026). Before the game opens there, `/play` needs `Cache-Control: no-transform` in `public/_headers`: `public/sw.js` refuses a page that was changed on the way (#17).
- **Never upload `dist/` with the game to the domain** before the user opens it. The test site is `--env dev`; its address stays out of the code, the notes and the cards.
- **Look at it upright on a phone first,** 390 x 780, then 320 x 568, 844 x 390 and 1440 x 860: "first visit will most likely be on phone in portrait orientation" (user). Play has to be on the first screen in each of them. This page may be checked on the laptop; speed and touch on the phone as always.
