---
name: next-task
description: Does the next open task of a feature that was split into tasks, from docs/specs/<slug>/TASKS.md, and nothing more. Use it when someone says "next task", "continue with the invoices", "do task 3", or names a TASKS.md, best in a new session and also with a smaller model. Not for a feature without tasks (build-feature) or for something broken (fix-bug).
---

# Do the next task

One task, one session. The thinking was done when the tasks were made, so follow the task.

## 1. Read only this

1. `docs/specs/<slug>/TASKS.md`: the first task with `[ ]`, and the notes at the end. No slug given? Take the spec with `status: ready` or `implementing` that has an open task. More than one? Ask.
2. In `SPEC.md` next to it, only the `AC-*` rows the task names, and "Security & access".
3. What the task lists under **Read** and **Copy from**, and the files it changes.

Do not explore the rest of the app. Missing something? Search for that one name.

## 2. Is the task right?

| You find | Do |
| --- | --- |
| A `generate:feature` command that is not the one on the "Start" line of the spec | Run the one of the spec: the user agreed to that one |
| A path or name that changed | Use the new one, and write it in the notes |
| It needs a table, permission, page or package that the spec does not name | **Stop** and ask |
| It asks for something the rules in `AGENTS.md` forbid | **Stop** and say which rule |

## 3. Do it

1. Change what the task names, in the way of the file under **Copy from**. A better idea for something else goes in the notes, not in the code.
2. Write the test for the behaviour that changed.
3. Run the command under **Check** until it passes. The same problem still there after two tries? Follow [When it fails twice](../../../docs/ai/quality.md#when-it-fails-twice).
4. A screen changed? Do items 4 to 6 of [Make the screen](../build-feature/SKILL.md#4-make-the-screen).

## 4. Finish

1. Run `npm run check`.
2. Mark the task `[x]`, and add a note only if the next one needs it. First task: set `status: implementing` in the spec.
3. Last task: do [step 5 of build-feature](../build-feature/SKILL.md#5-finish), and suggest `review-change` in a new session.
4. Report in a few lines: what works now, what you ran, what you did not test, which documents changed, and the name of the next task. **Then stop**, also when it went fast: a new session for the next one costs less. Commit or push only when the user asked.
