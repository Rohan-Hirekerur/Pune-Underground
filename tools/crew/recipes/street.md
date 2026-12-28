---
name: street
version: 1
role: maker
way: map
models: local, haiku
pictures: yes
project: yes
web: no
touch: areas/*/area.json > clear, widths, rises, special.skip
files: 1
lines: 20
gates: answer, facts, touch, size, layout, sanity, tests
shows: by files
---

# Repair a street on the map, or leave it as it is

## Goal

Settle one item from the list of an area: a street that is squeezed, steep or cut off, or signals that are missing. **Most of them turn out to be right as they are.** In Kothrud and on Karve Road nearly every squeezed street stayed. Changing nothing is a full answer.

## You get

- `item`: the line from the list, with its position (x is east, z is south, in metres).
- `street`: name, importance (0 main road to 3 drive), width now and usual, for how many metres.
- `houses`: those that stand closest, each with map id, name if it has one, whether it has shops, and how far it reaches into the road.
- `slope`: heights every 5 m along the street, for steep ones.
- `ends`: what the street joins at both ends, and whether that lies inside the edge of the area.
- `chosen`: `true` when the shops of this area were chosen by hand.
- A picture from above and one from the street.

## Steps

1. **Squeezed.**
   - A lane or side street of 4 m or more: it stays. A car is 1.9 m wide.
   - One half of a road with a divider, 6 m or more: it stays.
   - The same street is squeezed to nearly the same width in three places or more: it really is narrow. Set `widths` for its name once: `[half the width, footpath, importance]`.
   - One house without name and shops reaches more than 1.5 m into a street of importance 0 or 1: take it out, `["house", x, z, radius]`, with the smallest radius that holds its middle.
2. **Steep.** Smooth over 100 m or more: it stays, that is a hill. A bump of less than 60 m: the opposite bump in `rises`, with a negative `h`.
3. **Cut off.** Its other end lies outside the edge, or it is a private drive: its map id goes into `special.skip`. A link is missing inside the area: `BLOCKED`.
4. **Signals missing.** Change nothing. Say in one line what the junction looks like: `QUESTION`.
5. Change only the one field you need. Leave every other line of `area.json` as it is.

## Stop

Answer `BLOCKED` when the house in the way has a name or shops, is a place of worship, or when `chosen` is `true` and a house would have to go: that shuffles all shops. Also when two rules above say different things.

## Answer

```json
{ "say": "DONE", "did": "stays", "field": "", "note": "A lane with real houses close to it, wide enough to drive through. Stays.", "sure": true }
```

`did` is `stays`, `widths`, `house`, `rises` or `skip`. `note` is the line for the list, in plain English, at most 160 characters.

## Example

- "An unnamed road near Vasant Divekar Path is squeezed to 4.0 m for 34 m", Kothrud: `stays`.
- "DP Road is squeezed to 6.5 m for 24 m", one half of a road with a divider: `stays`.
- "Steep: 15% on a lane near Rambaug Colony Road", smooth over 200 m, the foot of a hill: `stays`.
- "57 m of street around an unnamed lane near ARAI Road is cut off", its other end outside the edge: `skip`.
