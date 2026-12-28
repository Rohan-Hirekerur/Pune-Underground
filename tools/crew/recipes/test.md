---
name: test
version: 1
role: tester
way: code
models: local, haiku, sonnet
pictures: no
project: yes
web: no
touch: tests/*.test.mjs
files: 1
lines: 160
gates: answer, facts, touch, size, layout, tests, breaks
shows: never
---

# Write the tests for a wish

## Goal

Write tests that fail when the wish is not fulfilled. You see the project as it was before. Somebody may build the wish, or not. You do not know how, so test **what it does, not how it is made**.

## You get

- `wish`: what a player or a user of the tool should notice.
- `unhappy`: what must hold when things go wrong.
- `doors`: the functions, files or commands that the tests may use, with what goes in and out. They stay as they are.

## Steps

1. Write down each promise of `wish` and `unhappy` as one sentence. Each becomes at least one test, and the sentence becomes its name.
2. Then look for what nobody wrote down. At least half of all tests are such cases or lines of `unhappy`:
   - nothing at all, an empty list, zero, a negative number, not a number;
   - the first, the last, exactly on the limit, one beyond it;
   - twice in a row, in the wrong order, stopped in the middle;
   - very slow and very fast (5 and 60 pictures a second, 0 and 250 km/h);
   - the edge between two parts of the city, a part that is not loaded;
   - no network, nothing stored, something old or broken stored.
3. Look at a test nearby and write like it: `node:test` and `node:assert/strict`, no new packages. `tests/stage.mjs` gives the open city without a screen.
4. Check numbers against a limit that a player would notice, not against the number the code gives today.
5. Run your tests. On the project as it is now, those for the new behaviour **must fail**, for the right reason. A test that passes already tests nothing new: say so in `already`.
6. Before you trust a check that finds nothing, show that it looked. A car once drove through the city "without a hit" because the test had loaded no walls.

## Rules

- Change no other test and nothing outside your file.
- No waiting for a time to pass, no randomness without a fixed start, nothing that depends on the order of tests.
- All of your tests together take less than ten seconds.

## Stop

Answer `QUESTION` when a promise cannot be checked through `doors`, and `BLOCKED` when wish and unhappy contradict each other.

## Answer

```json
{ "say": "DONE", "tests": 9, "unhappy": 5, "fail now": 7, "already": ["names of those that pass already"], "not tested": "what a test cannot see here" }
```

## Example

`tests/pin.test.mjs`, a pin on the city map. One test is the happy case, a tap on a street that is loaded. The others: far from any street, on a part that is not loaded, and outside the city.
