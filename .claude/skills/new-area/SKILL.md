---
name: new-area
description: Add a new part of Pune to the game, or go on refining a draft such as Kothrud or Karve Road. Use it when the user names a neighbourhood to add or open, or asks what is left in an area. Covers the draft, the key places agreed with the user, the to-do list, and opening it.
argument-hint: "[name of the area]"
allowed-tools: Bash(npm run -s area)
---

# A new part of the city

Areas now: !`npm run -s area`

`areas/README.md` has the whole procedure and every setting. Read it first. What it leaves to judgement:

1. **Draft** with `npm run area -- "Name"`. Look at the pictures in `data/areas/<id>/` before anything else.
2. **Key places come before building.** The first item of `areas/<id>/todo.md` lists what Wikidata knows. Let `researcher` find what it does not: food and tea, shops, theatres, temples, festivals, old stories, local jokes. Give it the edges of the area in degrees. Then show the user a short table: place, why people know it, and what it becomes in the game (its real name if it is public, an invented twin if it is a business). Ask what only a local knows. Wait for their answer on this point, and build the uncontested streets meanwhile.
   Look for photos on Wikimedia Commons first: for Karve Road it had the stations, the temple, a school and a church from several sides, but one single shop board, and none for Kothrud. For the twins of its shops, ask the user for a photo of each board, straight from the front. Logos on the web are not always what hangs there.
   A place gets the name that people say: the chowk is Nal Stop, although its station is called SNDT now.
3. **Settle the edge first** (`play`, `box`, `bbox`, and `joins` if it touches an older area: "Areas that touch" in `areas/README.md`), then streets, models, and shops last. A new `bbox` downloads everything again and a new `play` cuts all streets again, and `shops.json` names shopfronts by position: a new model or a house taken out moves them, and the build stops and names the boards that have lost their shopfront.
4. **Work through `todo.md`,** the most important first. Read the list, not the map data. Each kind of work has its own skill: `add-landmark`, `add-signs`, `add-model`.
   When the streets are right, choose the shops of the main streets by hand (`shops.json`, and `boards.mjs` for the area's own twins; skill `add-signs`). The script leaves many repeats, on purpose, and hangs a Ganpati board on every temple.
   `node tools/build-city.mjs --area=<id>` builds only the map, in half the time, for trying out. Name boards of stations and public places stay empty until a whole `npm run area -- <id>`.
   Landmarks can be modelled at the same time by several `builder` agents, each in its own copy (`npm run copy -- <name>`) and with a parts file of its own. They look at shapes with `tools/preview.mjs` only. Bring all pieces here first, then make letters, landmarks and maps once: every agent building for itself overheated the laptop. Both sides add at the end of the same lists in `area.json`, so compare the lists afterwards, not only the lines.
5. **Show pictures on the way,** above all of signs and places.
6. **Sanity tests, then a drive** on the phone at 60 fps: `npm run check -- --area=<id>`.
   Add its main street to the way in `tests/across.test.mjs`, which drives between the real walls and pillars. On Karve Road it found a house in the lane that no list and no picture had shown. When the area touches another one, fly over the seam at top speed too (`WAY`, skill `phone-test`).
   **What was forgotten before,** and what no script finds yet (#89). Go through it for every new part and every large new model, and write the result into `todo.md`:
   - Do two models stand in each other? Decks, stations, houses, metro pillars, also across the edge of two parts. The Z bridge ran through the shell of a metro station.
   - Is every flyover as wide as the real one (user, 2 Jan 2027)? Count its lanes in a photo or the news, not in the map data, which often says nothing: about 3.5 m for each lane, 3 m for pillars in the middle. Then look for pillars in its lanes, from above and from the driver's seat. `tests/flyover.test.mjs` finds those of the metro, `tools/area/sanity.mjs` walls in lanes.
   - Are the lines at the famous places new? Parking has been joked about enough, in songs, notices and films (user, 2 Jan 2027). The most loved places get the best line, and a temple a warm one.
   - Can one see the terrain? Name the streets that climb in real life, and look at them from the driver's seat.
   - Does a landmark stand in a hollow? Compare the ground under it with the streets around it; `lifts` in `area.json` levels it (Shaniwar Wada, #122).
   - Does every footbridge and skywalk have a way in at both ends?
   - Do lamps and posts give way, also those that a landmark draws?
   - Do the colours at night follow the newest night photos, not a guess?
   - Look at every bridge from its deck, from the bank and from the next bridge, and at every landmark from the side that people know.
7. **Famous places to discover: part of every area, and it does not open without them** (user, 28 Dec 2026, #100: "any new additions to map or changes will need updates to landmarks as well"; and on 1 Jan 2027: "just like rest of the maps ... implement the same in these regions as well and add this task to the SOP"). Plan them with the key places in step 2, one column more in the table: does it get a film. They should lie all over the area, not only along its main street. "Comes later" under `without` is fine in a draft only. Each landmark that was built gets its entry in `areas/<id>/sights.json`, or a reason under `without`: "Famous places to discover" in `areas/README.md`. The facts come from the key places of step 2, with a source. Look at the films with `node tools/sights.mjs <folder> <ids>`, and show the user the lines in both languages. When streets, houses or trees changed in an older area, film the places around them again.
   **Hidden parking spots** (user, 28 Dec 2026, #106) are not built yet. Until they are, write good corners into `todo.md` while you look at the streets: dead ends, yards, the space below a flyover, all off the lane of the traffic.
8. **Open it** with `"ready": true` and `npm run area`, then skill `finish-change`.

If the same correction is needed in a second area, only then teach it to the script. No area is named in the tools.
