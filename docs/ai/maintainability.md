---
read_when: Writing or changing any code
---

# Easy to maintain

Someone will change this code in a year without knowing why it is like this.
Write it for them. Working is not enough.

## Rules

| Rule | In practice |
| --- | --- |
| One word for one thing | The same word on the screen, in the code, the database and the documents. Renaming something? Rename it everywhere in the same change, and add the old word to `words` in the test |
| One place for each rule | Search before you write a check. The second copy will be forgotten when the rule changes |
| A rule cannot be forgotten | Put the check inside the function that does the change, not in a wrapper every caller must remember. `setSuperAdmin` in `user.service.ts` is the example |
| Decide in one layer | Pages, actions and routes stay thin, services decide, components show. `src/lib` never imports from components or pages |
| A name says what it is | No `data2`, `handleStuff`, `utils2`, `newVersion`. A file is about one thing and named after it |
| Remove what you replace | No old version next to the new one, no unused export, no commented-out code. Git remembers |
| Boring beats clever | No abstraction before the second real use. Extra complexity needs a proven reason: security, correctness or a measured problem |
| Say the reason | Comment only what the code cannot say: why, and what goes wrong without it |

## Before you finish

1. Read your whole diff once as the person who has to change it next year.
2. Is something now said twice, named two ways, or left behind? Fix it in this change.
3. Did the same mistake have room to happen? Add a check for it to `tests/unit/maintainability.test.ts`.

## What the test checks

`tests/unit/maintainability.test.ts` runs with `npm test` and `npm run check`. It
fails on replaced words, on roles, permissions, settings or database queries
outside their place, on imports in the wrong direction, on files above 350 lines,
unused exports, rules of ESLint or TypeScript that are turned off, and `TODO`.

- Never raise a limit or add an exception to get past it. Fix the code. An exception that is right needs a reason next to it, and a word to the user.
- It cannot see whether a name is good or an idea is too complicated. A green test is the start, not the proof.
