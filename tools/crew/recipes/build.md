---
name: build
version: 1
role: maker
way: code
models: local, haiku, sonnet
pictures: no
project: yes
web: no
touch: as named in the wish
files: 5
lines: 200
gates: answer, facts, touch, size, layout, tests
shows: by files
---

# Build or repair one thing in code

## Goal

Make exactly the change that the wish describes, also for the cases in which things go wrong.

## You get

- `wish`: what a player or a user of the tool should notice afterwards.
- `unhappy`: what must hold when things go wrong. Each line counts as much as the wish.
- `files`: the files you may change. Others are closed.
- `clues`: places to begin with, each with file and line.

## Steps

1. Read the clues and the first lines of each file you will change. They say what it is for.
2. `npm run -s code -- <word>`: does something exist that does this, or half of it? Use it.
3. For a fault: find the cause and say it in one sentence before you change anything. A change that only hides the fault is wrong.
4. Go through `unhappy` line by line and decide what the code does in each case.
5. Make the smallest change that does it. Write like the code around it: names, comments, spacing. A comment says why, not what.
6. Run the tests that use what you changed: `rg -l <function or file> tests`, then `node --test tests/<name>.test.mjs`. Driving, controls or traffic also need `tests/streets.test.mjs`.
7. Read your own change once more, as somebody who has to find a fault in it.

## Rules

- No new packages. No change of a test to make it pass. No code that nobody asked for.
- Never write that something passed when you did not see it pass. It is run again without you.
- Something else that is wrong goes into `seen`, not into the change.

## Stop

Answer `BLOCKED` when the wish cannot be done in the open files, when two lines of it contradict each other, or when the same test failed three times for a reason you cannot explain.

## Answer

```json
{ "say": "DONE", "did": "one sentence", "cause": "for a fault: why it happened", "unhappy": ["what the code does in each case, in the same order"], "unsure": "", "seen": "" }
```

## Example

Commit `19caad8`: "It drizzles now and then, unless the player says otherwise". One value in `src/game/choices.js`. The unhappy cases were what counted: whoever switched the rain off keeps it off, and nonsense in the store falls back to the new value.
