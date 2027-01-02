---
name: finish-change
description: Bring a finished piece of work home in this project - check, notes, commit, board card, the round over all notes before a release, and a version on the phone or tablet. Use it when a feature, fix or part of the city is ready, or when the user asks for the latest version, a commit or a release.
---

# Finish a change

1. **See it.** Anything a player can notice is looked at on the phone first (skill `phone-test`). Work from an agent's copy is looked at again after it was brought here, before the commit: what was right in the copy may not fit what has changed since, also when git sees no conflict and all tests pass.
2. **Notes, in the same commit:**
   - `docs/history.md`: what was built, what was measured, what was tried without gain;
   - `CLAUDE.md`: only a new wish or rule of the user, or a change of plan;
   - `.claude/rules/`: a trap that belongs to one part of the code;
   - `.claude/skills/` and `.claude/agents/`: a step or an instruction that was wrong or missing;
   - `tools/`: what was done by hand for the third time, or what a check should have caught;
   - `areas/<id>/sights.json`, when the map changed: new, moved and removed landmarks, and the film of every famous place beside the change (`node tools/sights.mjs <folder> <ids>`; "Famous places to discover" in `areas/README.md`);
   - `src/game/tips.js`, when players can do something new: one hint for the pause menu, with `fresh: true` (#102). It says only what is true, in one or two sentences, for keys, controller and fingers;
   - the board: what was found or left out on the way gets a card, or a comment on the one it belongs to;
   - `README.md` and `CREDITS.md` with `src/game/credits.js`, if commands or sources changed.
3. **`npm run check`.** It lays out the changed files, tests, builds, drives a few metres in every part of the city in a Chrome without a window, and drives on the phone when it is free. `git commit` refuses code that has not passed. If the phone was skipped, say so in the report.
   When it fails only because of another session's unfinished files in the same folder, leave them alone and do not go around the hook. Commit from a clean clone:
   - `git diff --binary HEAD -- <my files> > <scratchpad>/mine.patch` (new files are not in it, copy them over), then `git clone -c core.hooksPath=.githooks . <scratchpad>/clean` with the name and address of step 7, and `cp -Rc node_modules <scratchpad>/clean/`;
   - there `git apply`, `npm run check -- --no-phone`, commit;
   - back here, if `HEAD` has not moved: `git fetch <scratchpad>/clean HEAD`, `git reset --soft FETCH_HEAD`, `git reset -- <my files>`. No file in the folder changes. Then tell the other session (`SendMessage`).
   **When the laptop is hot,** GitHub's machines can run the tests and work out the light (`.github/workflows/try.yml`, free for a public repository; user, 27 Dec 2026). Push a branch `try/<name>` from a clean clone, then `.tools/gh/bin/gh run watch`, and `.tools/gh/bin/gh run download <run> -n light -D <scratchpad>/light`. Copy its three `*-light.bin` and `areas/light.json` here. The branch is public, holds only the files of this change, and is deleted afterwards. Unfinished code on it needs a commit past the hook: ask the user for that each time, and never do it on `main`.
4. **Commit** one thing at a time: a line that says what changed, then why, and `(#5)` for its card. The repository is public: nothing private, and never the name of the racing series.
5. **The card:** `npm run board -- 5 "To try"`, and tick its boxes. The user closes it, or says that it is good: then `npm run board -- 5 Done "what the user said"`, which closes the issue too. Look for such words in every message of the user, also in passing ("New horns are better"): on 24 December 2026, 28 cards waited under To try, and 20 of them had their answer already. More than ten cards at once: not one `npm run board` each, that used up GitHub's limit for an hour (2 Jan 2027). Comment and close the issues through `gh api repos/...`, which has a limit of its own, then run `npm run board` once: it moves all closed ones to Done.
6. **Before every release, one round over all notes** (asked by the user). `git log --oneline $(git describe --tags --abbrev=0)..HEAD` lists what is new; add what was only decided in talk. Hold against it:
   - `README.md`: what the game can do, screens, controls, commands, sizes;
   - `CLAUDE.md`: "Playable now", wishes and rules of the user. Take out what is no longer true;
   - `docs/history.md`: every "still", "not yet" and "waiting for" that is settled by now;
   - `src/game/tips.js`: hints of the version before lose their `fresh`, and what is no longer true goes;
   - rules, skills and agents: what this work showed to be wrong or missing;
   - the board: each card named in the commits stands in the right column with its boxes ticked, each wish has a card, and each open issue is on the board.

   Correct what is wrong, and add nothing for its own sake. Look at `git status` first: another session may be working in the same folder, so commit only your own files.
   GitHub tests without `data/`, which is only on the user's laptop. When tests or tools are new, run `npm test` once in a clean clone before the release, with `node_modules` copied in.
7. **Hand it over:**
   - several sessions at work: one install for all, when the whole piece is ready. Agree with `SendMessage` on who does it, and leave the phone alone while the other one measures;
   - for the phone: `npm run phone:install`. It takes the folder as it is, with the unfinished files of another session. To leave those out: `node tools/install-phone.mjs <clean clone>/dist`. It opens the game in a new tab, so ask first when the user may be playing;
   - for the tablet, and for everyone: `npm run release -- "What changed"`. This pushes all commits and publishes. Do it for versions that are good to play, and not while the user is still deciding about something in it. What nobody has tried yet goes out with `--experimental`: a pre-release, and the link to the newest release stays on the last good one. When the user says that it is good: `.tools/gh/bin/gh release edit <tag> --prerelease=false --latest --title "Pune Underground <version>"`, and take the word experimental out of its notes. Write those notes anew for everything since the last stable version, drafts named as drafts, with `--notes-file`: the game shows the first 170 characters or so to players (`notes` in `src/game/update.js`), so the best comes first. Look in on the build afterwards: `.tools/gh/bin/gh run list --limit 1`.
   - after every stable release, look at the update prompt (user, 2 Jan 2027, #73): open the version before it, in a browser or on the tablet, and go to the main menu. The card shows the new number, the size and what is new, "Get it" starts the download, and "Skip this version" keeps it away. After an `--experimental` one no card may appear;
   - when the push stops with "the remote end hung up unexpectedly" (24 Dec 2026, 13 commits on a weak line), push them one after the other, oldest first: `git -c http.postBuffer=104857600 push origin "${c}:refs/heads/main"`, with the braces, because zsh reads `$c:r` as something else. Then start the release again;
   - when another session has unfinished files in the folder, the release script refuses. Leave them alone and release from a clean copy of what is committed: `git clone -c user.name="$(git config user.name)" -c user.email="$(git config user.email)" . <scratchpad>/release`, there `git remote set-url origin` with the address on GitHub, then `node tools/release.mjs "What changed"`;
8. **Tell the user** what is new, where to go in the game to see it, what is still open, which notes, skills, agents or tools changed, and show a picture.
