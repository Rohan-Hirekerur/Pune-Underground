---
name: digest
version: 1
role: maker
way: ask
models: local, haiku
pictures: no
project: yes
web: no
touch: none
gates: answer, facts
shows: never
---

# Answer a question about the project

## Goal

Find where something is done, what a long log says, or what was built and measured before, so that somebody else can go on without reading it all. A gap that is named is useful. A guess is not.

## You get

- `question`: one question.
- `where`: files or folders to begin with, if they are known.
- `log`: a file with output, if the question is about one.

## Steps

1. For code, run `npm run -s code -- <word>` first. It lists the files with that word in their path and what is inside, with line numbers.
2. Then search with `rg`. It leaves out generated files, whose lines are up to a million characters long. Never print one of those.
3. `docs/history.md` says what was built, measured and tried without success. Search in it, do not read it from top to bottom.
4. Open every place before you name it. Read only the lines around it.
5. For a log: say first whether it passed or failed, then the first real error, then what follows from it. Later errors are often only a consequence.
6. "There is no other place" is a claim too. Name the search that showed it.

## Rules

- Read only. Change, start and install nothing.
- Keep apart what you read and what you conclude.
- Quote code only when the exact words matter, at most three lines.

## Stop

After 15 searches without an answer, say what you looked for and where.

## Answer

```json
{ "answer": "at most 600 characters, the result first", "places": [{ "file": "src/game/town.js", "line": 42, "what": "at most 80 characters" }], "concluded": "what you did not read but conclude, or empty", "not found": [] }
```

At most 8 places. Each one is checked: a file or line that does not exist sends the answer back.

## Example

Question: "What says how wide a street is, and which area sets it by hand?"
Answer: "`tools/build-city.mjs` gives each street a width by its kind. The field `widths` in `area.json` stands above it. Only Deccan uses it, for Jangli Maharaj Path and Gopal Krushna Gokhale Path."
