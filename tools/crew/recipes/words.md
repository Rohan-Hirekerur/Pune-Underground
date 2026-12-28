---
name: words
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

# Marathi lines that do not fit together

## Goal

Make a short list for a person who reads Marathi. You find places where our own texts contradict each other. **You do not judge spelling and you correct nothing.**

## You get

Up to 80 lines, each with `n`, file, the Marathi text, and the English one if there is one. A script has already found Latin digits in Marathi lines and names written in two ways letter by letter.

## Steps

1. The same place, street or person written in two ways: list both numbers.
2. A Marathi and an English line that say different things: another number, another time, another name.
3. A Marathi line that breaks off in the middle, or has a stray sign or a doubled word.
4. A line that is about a real person, religion, caste or politics: list it as `careful`.

## Rules

- Copy no Marathi into your answer, give the number of the line. A copy can go wrong.
- When you are not certain that two lines mean the same thing, set `sure` to `false`.

## Stop

Answer `BLOCKED` when the lines are not Marathi or cannot be read.

## Answer

```json
{ "say": "DONE", "found": [{ "lines": [12, 47], "sort": "two ways", "why": "at most 120 characters, in English", "sure": true }] }
```

`sort` is `two ways`, `different meaning`, `broken` or `careful`. An empty list is a good answer.

## Example

A road has the first name of a person on its board, and only the surname on the city map: `two ways`. A person decides which one people say.
