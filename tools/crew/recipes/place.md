---
name: place
version: 1
role: maker
way: sort
models: local, haiku
pictures: no
project: no
web: no
touch: none
gates: answer, facts
shows: always
---

# Sort famous places

## Goal

Say for each place what a driver at night could see of it, so that the user can choose what gets built. You sort. You build nothing and invent nothing.

## You get

Up to ten places. For each one, facts that a script collected:

- `id`, `en`, `mr`: its names. `mr` may be empty.
- `kinds`: what it is, in the words of the encyclopedia.
- `street`, `metres`: the nearest street that can be driven, and how far away it is. Places farther than 120 m were taken out before.
- `here`: models and name boards that stand within 60 m in the game now, with their distance.
- `map`: what the map says about the building or ground at this spot.
- `text`: the first lines of the article, if there is one.

## Steps

1. Read `kinds` and `text`. Is it a thing that stands at this spot? An event, a road, a person, a district or an office inside another building is `noise`. So is a place whose name or text puts it in another town.
2. Look at `here`. Does a model or board there clearly belong to this place, by name or kind? Then it is `built`.
3. Is it a private business, such as a cafe, a shop or a hotel? Then it is `twin`: the user decides on a parody.
4. What does one need to recognise it from a car?
   - `board`: its name on a board is enough. Offices, libraries, hospitals, old houses without a special front.
   - `gate`: it has a wall and an entrance on the street. Parks, schools, colleges, grounds, clinics, small temples and shrines.
   - `model`: people know it by its shape. Forts, palaces, large temples, theatres, stations, statues, city gates.
5. Choose `ask` when the facts do not settle it. Write in `why` what is missing. That is a good answer, a guess is not.

## Rules

- Places of worship of every religion are sorted in the same way, by size and shape only.
- Use only the facts you were given. Do not use what you remember about Pune.
- Copy `id` exactly. Do not write, correct or translate Marathi.

## Stop

Answer `BLOCKED` when a place has no `kinds`, no `text` and no `map`, for more than half of the list.

## Answer

One JSON object, nothing before or after it. One line for each place, in the same order:

```json
{ "places": [{ "id": "Q1", "sort": "gate", "why": "at most 120 characters", "from": ["kinds", "here"], "sure": true }] }
```

`sort` is one of `noise`, `built`, `twin`, `board`, `gate`, `model`, `ask`. `from` names the facts that decided it. `sure` is `false` when somebody should look twice.

## Example

These were decided by hand in Kothrud and on Karve Road, or follow from the list of Shivajinagar:

| Place | Facts | Answer |
| --- | --- | --- |
| Dashabhuja Temple | Hindu temple, `here`: `dashabhuja` at 4 m | `built` |
| Yashwantrao Chavan Natya Gruha | theatre on the main street, nothing `here` | `model` |
| Abhinava Vidyalaya | school beside the street, nothing `here` | `gate` |
| M.S.Bidve Engineering College, Latur | the name puts it in another town | `noise` |
| Pune Ganesh Visarjan Procession | annual event | `noise` |
| Cafe Good Luck | restaurant | `twin` |
