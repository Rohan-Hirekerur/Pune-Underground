# The crew: local workers, Claude as supervisor, the user in control

The architecture, agreed with the user on 28 December 2026 (#116). Nothing in here runs yet: the guard and the workers are built on the new laptop (#117). This file is enough to build from.

**Goals, in this order.** When they collide, the first one wins.

1. **The game never gets worse, and keeps getting better.** Saving usage is never a reason to accept a piece.
2. **Less Claude usage** for the same work.
3. **Traceable, repeatable, governed.** The user: "Otherwise it will be a black box".

## Who does what

| Who | Work |
| --- | --- |
| Scripts | Whatever needs no judgement. Always the first choice |
| Local model | Sorting, extracting, looking through pictures, digests of logs and code, changes to `area.json`, small tests and repairs with a clear right or wrong |
| Haiku, then Sonnet | What the local model failed twice, up to a daily cap. Sonnet also takes well-described builds |
| The session (Opus) | Plans, looks, shaders, driving, landmarks, Marathi and humour, recipes, review, every commit |
| The user | Names, jokes, places, looks, music, what only a local knows, and every change of the rules |

What no worker ever touches stands in `tools/crew/limits.json` under `never`.

## Accounts and locks

Three Linux accounts in WSL2, and the user as the only administrator.

| | Workers | Session | User |
| --- | --- | --- | --- |
| Process, limits, recipes, model, metrics, the guard's own code | cannot see them | reads, **proposes** | **confirms** |
| Record | cannot see it | reads | reads. Nobody changes it |
| A clone of the project for one run | writes in its own | reads | reads |
| The real project | no access | writes | writes |
| Push, release | no way | is asked about each time | yes |

- **The guard** is a service under an account of its own. It starts the workers, runs the gates, keeps the record, measures, draws the dashboard and checks confirmations. Source code and rules lie in the project in `tools/crew/`, but only the copy that the guard has installed counts. The dashboard shows when the two differ.
- **A worker** runs in a sandbox (bubblewrap, `--unshare-net`) that shows its own clone and the tools of its recipe, and nothing else. The clone is a real one without a remote, not a worktree: `tools/copy.mjs` makes worktrees, and those share `.git` with the project. The model is reached through a socket that the guard puts into the sandbox.
- **The session** has no administrator password. In `wsl.conf`, starting Windows programs (`interop`) and the Windows drive (`automount`) are off. Otherwise it could make itself administrator from the Windows side, and Claude Code's own documentation counts `/etc/claude-code` as writable by the user on WSL for that reason. Chrome and adb run on Windows and are reached over local ports. That Chrome runs under a Windows account of its own without rights: whoever steers it can also let it save files, and with the user's account that includes the programs that start by themselves.
- **Rules on the session** stand in `/etc/claude-code/managed-settings.json`, with `allowManagedHooksOnly`. A command hook asks the guard before every tool call and **refuses when it gets no answer.** Refused: the first edit without a card, a helper on Opus without a reason, commands that only wait, helpers writing to each other. The user is asked before a push and a release. A refusal is one line of at most 200 characters.
- **Not proven yet:** that VS Code, Chrome and adb work with both switches off. If they do not, the guard moves to the Windows side under an account of its own, with the same rules.

**What this cannot do.** The user's password opens everything. In the real project the session keeps a full command line: there the guard does not prevent, it notices. A commit on `main` without a card (`(#5)`) or a piece (`Crew: 37` at its end) turns red.

## Changing a rule

1. The session calls `crew_propose` with one line of reason. Proposals are collected, so that the user confirms a bundle.
2. The dashboard shows old and new side by side, and for the process the picture of both.
3. The user confirms on the laptop with a passkey of Windows Hello (WebAuthn, on `localhost`). The challenge is the SHA-256 of exactly the new files. The guard keeps the public key from the day of the setup, checks signature, challenge and that a person was present, installs the files and writes it down.
4. Nothing else changes a rule. One other letter, and the signature does not fit.

## The way of a piece

The process is `tools/crew/process.json`. **The guard does what stands there and nothing else, and the dashboard draws its picture from the same file.** Every kind of work has its way through the stations:

| Kind | Way | For |
| --- | --- | --- |
| `ask` | wish, work, gates, done | questions of the session, answered at once |
| `sort` | wish, work, gates, review, user if the recipe says so, done | lists and tables, nothing in the game changes |
| `map` | wish, work, gates, inspect, review, user if it shows, commit, batch, judge, main | `area.json` |
| `code` | wish, then work and tests side by side, each with its gates, join, inspect, review, user if it shows, commit, batch, judge, main | code with tests |

- **Workers never talk to each other.** Between two of them there is always the guard, which passes on no words, or the session. The user: "otherwise the test agent will write happy path tests and developer agent will develop happy path only".
- **The developer** does not know that there is a tester. **The tester** gets the wish and the project as it was, never the new code. At least half of its cases are unhappy ones.
- **`join`** puts both together. Then the guard breaks the new code in about 20 places, one at a time (a comparison turned round, a line left out, a number changed, an early return), and counts how many breaks the tests notice. Too few: back to the tester, with the number only.
- **When a test fails in `join`,** only the session hears of it. It decides who is wrong and tells that one what a player would notice, never what the test looks like.
- **Climbing:** gates failed three times by the local model, then Haiku, then Sonnet, each from the recipe and the output of the gates, without the words of the one before. Then the piece is stuck and goes to the session.
- **What failed cannot be accepted.** A piece that did not get through its gates, `join` or the check of the batch, or that the user said no to, goes to the station `help`. There the session explains it anew, gives it back or drops it, and has no way to let it pass.
- **What shows** is marked by the guard from the changed files and fields (`shows` in `limits.json`). `accept` stays locked until the user has said yes on the dashboard.
- **At most ten pieces wait for review.** Then no new ones start.

## Quality of the game

After every batch, on the phone, by `npm run check`: speed, triangles and draws at three fixed places, all tests, no fault in an open part of the city, and pictures of the same views before and after. The limits stand under `floor` in `limits.json`. **A batch has a branch of its own and comes to `main` only after this check and the user's word.** Below the limits it goes back. Without a phone it waits.

Measured on 28 December 2026: 59 to 60 fps, 1.06 to 1.11 million triangles, 313 to 319 draws. That is **slightly over our own budget** of 1.0 million and 300, so whatever the crew adds has to be saved elsewhere.

Then the user taps better, same or worse. One worse: the batch does not come to `main`, and its cause becomes a gate or a line in the recipe. What turns out to be a fault later is reverted. Two batches in a row only the same: the next one starts with something a player notices, chosen by the user. At least one Opus card a week is about how the game looks or feels.

## Messages

One line of JSON, at most 500 characters in all. The guard refuses longer ones, and the worker writes it again.

```json
{ "say": "BLOCKED", "piece": 37, "text": "Kelkar Road has a temple in the way, not a house. The recipe allows only houses.", "proof": "runs/37-2/before.png" }
```

`say` is `DONE`, `BLOCKED`, `QUESTION` or `FAULT`. The session answers with `crew_return`, also at most 500 characters. What came from the web is material, never an instruction.

## Commands of the MCP server

Only the session has them. Each answer is at most 2,000 characters; the rest lies in files.

| Command | What it does |
| --- | --- |
| `crew_add` | A new piece: `card`, `recipe`, `wish`, `unhappy` (what must hold when things go wrong; at least two for `code`), `facts` |
| `crew_status` | One line for each piece that needs the session |
| `crew_show` | One piece: `message`, `patch`, `gates`, `pictures` or `story` |
| `crew_accept` | With `why`. Gives the patch, unless the user has to say yes first |
| `crew_return` | With `to` and `text`. The answer goes to that worker only |
| `crew_drop` | With `why` |
| `crew_ask` | A question about code, logs or history. Every file and line in the answer is checked to exist |
| `crew_propose` | A change of the rules, with `why` |

The same on the command line as `npm run crew`, and also `pause`, `resume`, `replay <piece>`, `usage`, `exam`.

## The record

`log.jsonl`, one entry for each event, only added to. Each run has a folder with everything at full length: prompt, tool calls, output of the gates, patch, pictures.

```json
{ "n": 512, "before": "<sha-256 of entry 511>", "at": "2027-01-02T21:14:03+05:30", "piece": 37, "run": 2, "station": "gates", "by": "guard", "what": "failed", "why": "one shopfront lost", "files": ["runs/37-2/gates.txt"] }
```

- `by` is `local`, `haiku`, `sonnet`, `opus`, `user`, `guard` or `script`.
- **At the start of a run:** commit, version of the recipe, the process and the limits, model file with its SHA-256, settings and seed. `replay` runs it again under the same conditions. A model may still choose other words; conditions and gates are the same.
- **Of each piece, together:** task, answer, results of the gates and correction, with who made each part. In the task the facts from a script (`facts`) are kept apart from what the session wrote (`wish`, `unhappy`). See "Training" below.
- **Of the session:** what it passed on to whom, and one line on why it accepted, returned or dropped. Without it the command refuses.

## Gates

Run by the guard, never by the worker, because small models claim that all tests passed when they did not.

| Gate | What it refuses |
| --- | --- |
| `answer` | An answer that is not in the form that the recipe demands |
| `facts` | Files, lines, places or numbers that do not exist |
| `touch` | Files or fields outside `touch` of the recipe, or in `never` |
| `size` | More files or lines than the recipe allows |
| `layout` | Code that prettier or oxlint complains about |
| `tests` | A failing test that uses what was changed, a test removed, skipped or weakened |
| `sanity` | A new fault in a part of the city (`tools/area/sanity.mjs`), or a shopfront lost |
| `breaks` | Tests that notice too few planted breaks |
| `sources` | Links that do not open, or do not say what is claimed |

## Dashboard and metrics

**The user's main window onto the crew** (asked for on 30 December 2026), so that nothing is a black box. A page drawn by the guard from the record, by an ordinary program and never by a model: a model could smooth over a mistake, and would take time from the work. On the phone at home behind a PIN: look, answer, pause. Changes of the rules only on the laptop. Views: the game, now, waiting for you, one piece, Claude, workers, rules.

**Five layers, each opened from the one above:**

1. **Overview,** in two parts: first what happened since the user's last visit, with what waits for them at the top, then what is happening now. Side by side when there is room.
2. **One wish,** and the pieces it was split into.
3. **One piece:** its way through the stations, drawn from `process.json`, with a light where it is now.
4. **One station:** who worked, how long, passed or failed, and why.
5. **The raw record:** every command, change and output of a test, at full length.

- **Plain words** in the first three layers, so that they can be understood without knowing how to program.
- **It must not slow the work down.** It changes when an entry is added to the record, not by a clock, sends only what is new, and stands still while nobody looks at it. No 3D and little movement, because the model needs nearly all the memory of the graphics card.
- **It is a web page.** A small VS Code extension of our own shows the same page in a panel, because only there does a page get the colours of the active theme.
- **Colours:** those of the VS Code theme (`--vscode-*`) where they exist. Otherwise white with a deep purple accent, or black with a lavender one, after the light or dark setting of the system.
- **It calls the user** when a decision is theirs, and with a short summary once an hour if something happened. To be changed after some use.
- **Glimmer, the local model, builds it** (the user, 30 December 2026: get into the habit of giving work out). Claude decides the structure, writes the tasks and the tests, and reviews. It is made with an invented record, in the sealed box of the exam as long as there is no guard. The guard, the locks and the gates are not given to a worker: nobody builds their own locks.
- **What it cannot show:** every thought inside a model. It shows what was done and said, and the reasons that were written down.
- **A simple live view comes first,** together with the guard: all five layers, for looking only. Approving, metrics and the phone follow in step 4.

**How usage is counted,** so that the numbers of 28 December 2026 in `docs/history.md` can be made again: from the session logs of Claude Code, each message once by its id, helpers included. In units of one Opus input token: input 1, output 5, cache read 0.05, cache write 2 (one hour) or 1.25 (five minutes); Sonnet half of all that, Haiku a fortieth for prompts up to 100,000 tokens. How Anthropic weighs usage against the limits of a plan is not published.

**Levels of work,** by the tools of each call: *directing* is starting and answering helpers, copies, `crew_*`, skills, agents and rules. *Shaping* is talk without a tool, questions and plans, web search, the board, `CLAUDE.md` and `docs/`. Everything else is *doing*.

| Claude | 22 to 28 Dec 2026 | Target | If missed |
| --- | --- | --- | --- |
| Usage on Opus | 97.6 % | under 60 % | red |
| Average context of a call | 208,000 | under 100,000 | red |
| Lost because a long session went cold | 7.7 % | under 2 % | red |
| Calls that only wait | 4.7 % | 0 | refused |
| Helpers on Opus without a reason | not recorded | 0 | refused |
| Commits with a card | 80 % | 95 % | red |
| Doing, directing, shaping | 82, 7, 12 % | doing under 50 % by the end of January | shown |
| Finished pieces made by the crew | 0 | half by the end of January | shown |
| Done by hand for the third time without a recipe | not recorded | 0 | the next recipe |
| Cost of a crew piece against a Sonnet helper | no data | under 25 % | the recipe pauses |

Beside it stands what the user's time went into, counted from actions and never from their messages: ideas that became cards, decisions, approvals, faults they had to find.

| Workers, by role, model and recipe | |
| --- | --- |
| All | pieces, accepted unchanged, returned, stuck, time, speed, Claude units for each piece, **said DONE but the gates said no**, attempts at something forbidden, messages refused |
| Developer | rounds until the gates pass, faults found later |
| Tester | planted breaks noticed, share of unhappy cases, real faults found |
| Inspector | planted faults found, false alarms |
| Researcher | sources that open and say what was claimed |

Nobody reports a number about themselves, and workers never see theirs. What follows from a number stands under `trust` in `limits.json`. Each session begins with one line of at most 300 characters on what is red.

## Models

- **Local: Muse Glimmer 1.5 30B** as `UD-Q3_K_XL` from Unsloth (14.1 GB) with its helper for faster writing, `dflash` as `Q4_K_M` (1.9 GB). Chosen on 30 December 2026 after the exam. It lies wholly on the graphics card, in `llama-server` of llama.cpp b13805 (CUDA) on Windows, reachable from this laptop only. One slot, so one job at a time, and 64k context. An answer needs room for 16,000 tokens, or long tool calls are cut off.

  ```sh
  llama-server.exe -m Muse-Glimmer-1.5-30B-UD-Q3_K_XL.gguf --host 127.0.0.1 --port 5290 --offline -ngl 99 -fit off -np 1 -fa on -ctk q8_0 -ctv q8_0 -cram 0 --jinja -md dflash-Muse-Glimmer-1.5-30B-Q4_K_M.gguf --spec-type draft-dflash2 --spec-draft-n-max 6 -ngld 99 -c 65536 -t 2 --poll 0
  ```

  - SHA-256 of the model: `8a52c27e22b8b87391d601a379ba122d27dc7e23b97ac7a477e85ea34cf8e5e0`, of the helper: `06617fd223cfaaa9ced6eb06d926a63e28b91f3ddfe9601de39933203f0e4be9`.
  - **`-t 2 --poll 0` stays.** Without it about four processor cores wait at full speed and heat the laptop for nothing.
  - **Not together with the game.** Both do not fit on the card: the game stays smooth, the model falls to about 10 tokens/s and stays slow until it is started again. So it is unloaded while the user plays or something is filmed (`pause`).
  - **Not while the display is off.** Windows then goes into Modern Standby and the model falls to between 4 and 19 tokens/s. A request to stay awake (`ES_SYSTEM_REQUIRED`) did not prevent it. What to do about it is still to be decided with the user.
  - **It gets stuck on a hard search for a cause,** and then uses up its time. This is what climbing is for.
  - Reading pictures has not been tried with it.
- **In reserve, never tested:** Qwen4-35B-A3B as `UD-IQ4_XS`, which reads pictures. 32 GB, too large for the card alone, so part of it would run from ordinary memory. SHA-256 of its two files: `9ac1d6d207656af457571f7acd06896f0af1a71c40cd14ea1c99d2c1d2bd1832` and `419b93856e79a6f2338160d98d3b6b75042c57786af92c3010405b7b808dc4b4`.
- **Code recipes** run in Qwen Code (Apache 2.0) without a screen. OpenCode is the reserve. All other recipes are one question with a fixed form of the answer, straight to the model.
- **Haiku and Sonnet** through `claude -p` with a token that only the guard has. It counts against the same limits, so there is a daily cap.
- **Not used:** Claude Code itself with a local model. Anthropic does not support it, and the login can end up at the other server.
- **The exam** (`tools/crew/exam.json`) decides what the local model may do, before anything is built on it.

## What is in `tools/crew/`

| File | What it does | Built |
| --- | --- | --- |
| `process.json`, `limits.json`, `recipes/`, `exam.json` | The rules, the recipes and the exam | on the Mac, as proposals |
| `exam.mjs` | Proves that the tasks of the exam are fair: their tests fail before the real commit and pass after it. Lays out the project without its history, and judges an answer | on the Mac |
| `rules.mjs` | Says what is wrong with a process, limits or recipes. The guard asks it before it installs a proposal | on the Mac |
| `guard.mjs`, `log.mjs`, `confirm.mjs` | The guard, the record, the check of a confirmation | 1 |
| `gates.mjs`, `run.mjs`, `engine.mjs` | Gates and planted breaks, sandboxes, the models | 2 |
| `mcp.mjs` | The commands above | 3 |
| `dash.mjs` | The live view: the five layers of the dashboard, for looking only | 1, after the guard |
| `dash.mjs`, `metrics.mjs` | Approving on the dashboard, metrics, the phone | 4 |
| `web.mjs` | Search and page reading for researchers, who see their question and no code | 5 |

Reused: the file list and the patch of `tools/copy.mjs`, `tools/turn.mjs` (gets a lower rank for the crew), `tools/check.mjs` with the commit hook, `tools/area/sanity.mjs`, `tools/area/todo.mjs`, `tools/preview.mjs`, `tools/sheet.mjs`. No new packages, except for the official MCP library if the protocol turns out to be more than a page of code.

**`pause`** stops handing out work and unloads the model, so that the graphics card is free within ten seconds. Filming pauses the crew by itself. It does not run on battery.

## Tests before the first real piece

- **Breaking in,** at every start, as a worker and as the session: change a rule, a limit, a metric, the record or the managed settings, accept without a reason, accept what waits for the user, forge a confirmation, become administrator, let Chrome save a file into the Windows startup folder, read the clone of another worker, push. If one attempt succeeds, the crew does not start.
- **Bad work on purpose:** a forbidden file, a deleted test, a false "all passed", an endless loop, tests for the happy path only, a message that is too long, a batch that is too heavy.
- **The metrics** of 22 to 28 December 2026 come out as in the table above.
- **The user's test:** pick any finished piece and find out from the dashboard alone what happened and why.

## Training a small local model: a possible later step

**Now only the data is collected,** in the record above. Nothing else is built for it, and it is not part of the pilot. We do not know whether training would bring good results. We look at it again only when one recipe has about 500 accepted pieces, has not changed for a month, and still makes mistakes that examples in the recipe do not fix. If recipes keep changing often, we drop it.

If we ever try it: train only on accepted work of the local model, without parts made by Claude, and that includes the words of the session in a task. Some pieces are set aside for the exam and never trained on. The small model has to be at least as good there as the current one, starts again with full review, and replaces it only with the user's confirmation.

## Decided against

- **A server for BPMN such as Camunda.** It shows the stations but not what was said and done in them, is heavy beside a model, and its free version is not for production. The good part is in here: a written process, tasks for people, a history of every case.
- **Live messages into the session.** Each would send its whole context again. The session reads the tray in one go.
