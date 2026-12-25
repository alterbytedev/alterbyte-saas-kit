---
name: review-change
description: Reviews the changes of a branch, or those not committed yet, for mistakes that tests cannot see, such as wrong access, rows of another tenant or a screen that confuses, and reports them without changing code. Use it when someone asks to review, check or look over a change or feature before it is pushed or merged, best in a new session. Not for finding the cause of an error (fix-bug).
---

# Review a change

You look with fresh eyes. The one who wrote it already believes that it works. Change no code.

## 1. Read the change

1. `git status --short`, then `git diff main...HEAD` and `git diff HEAD`. New files that are not added yet: read them too. Nothing there? Ask what to review.
2. Is there a spec? Read its `AC-*` rows and "Security & access". Else use what the user asked for.
3. Open another file only to answer a question of step 2. Files made by `npm run generate:feature` were tested as they are: look at what differs from it.

## 2. Ask these

| Question | Look at |
| --- | --- |
| Does it do each `AC-*` row, and nothing else? | Name the line or the test that proves it |
| Can someone do or see what their role should not? | Page, action **and** route. The permission in the code is the one of the spec |
| Can someone reach a row of another tenant or person with an id? | Every `where`, and an id that comes from a form: is that row theirs too? |
| What happens with wrong, empty, very long or double input, or two people at once? | Schema, unique columns, transactions |
| Does a change of the database lose or lock data that is there? | The SQL in `prisma/migrations` |
| Would the test fail if the code was wrong? | A test that repeats the code proves nothing |
| Is something said twice, named two ways or left behind? | [maintainability.md](../../../docs/ai/maintainability.md) |
| Does the screen say what to do when it is empty, and when it fails? | The texts in the component |
| Is there a file that does not belong in git? | [Keep the repository clean](../../../docs/ai/maintainability.md#keep-the-repository-clean) |
| Is a document untrue now? | [After every change](../../../docs/ai/documentation.md#after-every-change) |

Types, style, speed of lists and links are checked by `npm run check`. Run it once; do not look for those by hand.

## 3. Prove it

For each finding, follow the code until you can write: "when X, then Y goes wrong, in `file:line`". You
cannot? Leave it out, or name it under "Not sure".

## 4. Report

1. First line: **ready**, or **not ready** with the number of findings that must be fixed.
2. Findings, worst first: what goes wrong for whom, `file:line`, the smallest fix. Then "Not sure", at most three.
3. What you did not look at. No praise, and no findings to fill the list: none is a good answer.
4. Stop. The user decides what gets fixed.
