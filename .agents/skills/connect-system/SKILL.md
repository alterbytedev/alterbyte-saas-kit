---
name: connect-system
description: Connects this app with another system, such as Python automation of our own, an API of others, or a webhook that comes in. Use it when someone wants to call, sync with, send to or receive from another system, or wants work done in Python or another language, also when they do not name this skill.
---

# Connect another system

These are the steps. The rules are in [other-systems.md](../../../docs/ai/other-systems.md), and win when something here differs. Read that file first.

## 1. Understand it

Find out, or ask when only the user can know:

- Whose is it: ours, or a tool of others?
- Who starts: a person in this app, the other system, or a clock?
- How long does one piece of work take, and how many come at once?
- Which data leaves this app? Is there personal data in it?

Is it a tool of others? Read its documents of today on the web, not from memory: address, key,
limits, how it signs a webhook, a test environment. Name the pages you read.

## 2. Choose, then stop

1. Choose with the table [Choose the way](../../../docs/ai/other-systems.md#choose-the-way). Can plain TypeScript here do it well? Then propose that.
2. Tell the user in a few lines: the way, what goes over and back, what people see when the other side is down, and which settings they must make.
3. **Stop and wait** when it is a new system, a new package, or personal data leaves the app. Another call to a system that is connected already needs no question.

People get a new page or table with it? Then write the spec of [build-feature](../build-feature/SKILL.md) instead, with this in it.

## 3. Build it

1. Settings in `src/config/env.ts` and `.env.example`, the system in `src/config/systems.ts`. The app must also work without them. Never ask for a key in the chat: the user puts it in `.env`.
2. The other side, when it is ours: the work in `services/automation/jobs.py`, its address in `main.py`, its test.
3. This side: one service with `callSystem`, a background task with `start`, or an event with `defineEvent`. Copy the closest example from [the guide](../../../docs/guide/other-systems.md).
4. The screen, if there is one: step 4 of [build-feature](../build-feature/SKILL.md#4-make-the-screen).

## 4. Try what goes wrong

Prove each one with a test, or by doing it. Skip what does not apply, and say so.

- [ ] The other system is off, slow, or answers something else than expected: people read a clear sentence, and the reason is under Errors.
- [ ] The same request or message comes twice: it counts once.
- [ ] A message with a wrong or no signature is refused.
- [ ] A message with an id of another tenant changes nothing there.
- [ ] Long work fails halfway, or is cancelled: both sides stop.
- [ ] No key, password or personal data in the log.

Then once for real, both systems together. A tool of others: with its test environment. Not
possible? Say so clearly in the report.

## 5. Finish

1. Do [Done means](../../../docs/ai/quality.md#done-means), and `npm run test:automation` when Python changed.
2. Report: what works now, what you ran and what came out, **what the user must set and where** (here, on the host, in the other system), the documents row by row as in [After every change](../../../docs/ai/documentation.md#after-every-change), and what you did not test. Commit or push only when the user asked.
