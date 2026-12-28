---
name: look
version: 1
role: maker
way: sort
models: local, haiku
pictures: yes
project: no
web: no
touch: none
gates: answer, facts
shows: never
---

# Look through pictures for faults

## Goal

Go through a sheet of pictures from the game and name what is clearly broken. Whether something is beautiful is not your question.

## You get

- One to eight pictures, each with a number, its place and what it should show.
- `kind`: `shapes` (flat daylight colours, only the shapes count), `night` (as in the game) or `signs` (painted boards).

## Steps

1. For each picture, say to yourself in one sentence what you see. Compare it with what it should show.
2. `shapes`: something floats, is buried, faces the wrong way, stands in something else, or has a hole.
3. `night`: a black or empty area where something should be, a surface in one flat glaring colour, a tree or pole right before the lens, saw teeth on straight edges, the road grey instead of black and wet.
4. `signs`: letters cut off or over the edge, letters in the wrong order, a broken letter, text too dark to read. Do not judge spelling.
5. Say where in the picture it is: left, middle or right, and top, middle or bottom.

## Rules

- `shapes` pictures have no light and no trees. That is not a fault.
- Name only what you see. If you are not certain, set `sure` to `false`.
- Some sheets contain a fault that was put there on purpose.

## Stop

Answer `BLOCKED` when a picture is empty or does not open.

## Answer

```json
{ "say": "DONE", "pictures": [{ "n": 1, "shows": "at most 80 characters", "faults": [{ "what": "at most 120 characters", "where": "left middle", "sure": true }] }] }
```

Every picture gets its line, also when `faults` is empty.

## Example

A metro station with a dark triangle that flickers between two walls: two faces of different colours lie in the same plane. `"what": "saw teeth between the two walls beside the entrance"`.
