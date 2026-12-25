---
read_when: Fixing a bug, testing, finishing a task
---

# Quality

## Done means

All four, for every change. Skip a line only when it cannot apply, and say so.

**It is right**

- [ ] It does what was asked and nothing else.
- [ ] `npm run check` passes. For documents only, run `npx vitest run tests/unit/docs.test.ts`.
- [ ] Changed logic has a test.
- [ ] It is easy to maintain: you did [Before you finish](./maintainability.md#before-you-finish).

**It is fast**

- [ ] No query in a loop, every list has a largest number, every `where` and `orderBy` has an index. See [speed.md](./speed.md).
- [ ] A new function, list or table has its line in the tests of speed, and your report asks whether to run `npm run speed`.

**Everyone can use it**, when a screen changed

- [ ] `PAGES=/the/page npx playwright test pages` passes for the pages you changed. A shared component changed? Test two pages that use it, and name the test of all pages in your report. See [usability.md](./usability.md).
- [ ] You did its main task yourself, and went through [what only you can see](./usability.md#what-only-you-can-see) and the end of [design-system.md](./design-system.md).

**Others can go on**

- [ ] You went through every row of [After every change](./documentation.md#after-every-change). A green docs test is not enough: it cannot see that a guide is missing.
- [ ] You report honestly: what you ran, what failed, what you skipped, and which tests on demand suit this change. For documents, name per row what you updated, or why nothing was needed. Do this before you offer to push.

`npm run check` stops at the first problem and shows its error. Fix the cause and run only that
command again, then the check once more. A failure that was there before your change: say so, do not hide it.

### When it fails twice

The same problem is still there after two different tries? **Stop trying.** A third guess costs more
than it brings, and mostly makes a mess.

1. Take back what did not help.
2. Write down: the command, the real error, what you tried, and why you think each try failed. In the notes of `TASKS.md` when there is one, else in your answer.
3. Tell the user, and suggest a new session with a stronger model, which starts from these notes.

Never make it pass another way: no skipped test, no higher limit, no `any`, no caught error.

## How much to run

| When | Run | Takes about |
| --- | --- | --- |
| While you write | `npx vitest run tests/unit/x.test.ts` | seconds |
| A change is done | The [automatic tests](../../README.md#automatic): `npm run check`, and the rows for a changed screen or sign-in when they apply | one and a half minutes, or three |
| The user says so | The tests [on demand](../../README.md#on-demand) | 15 seconds to 11 minutes |

- Do not run a test on demand by yourself, and nothing twice. Say which one suits the change and why, in one line, and let the user choose. A user who asks for a feature has not asked for these.
- One exception: a test you wrote or changed runs once, alone. `npx playwright test tasks`, or `npm run build:app && npx vitest run --config vitest.speed.config.ts -t "listTasks"`.
- `npm run check` makes no production build. Vercel does with every push, on your own server the install script does.

### A new test: automatic or on demand

| It | Goes |
| --- | --- |
| Needs no browser, build or database, and takes less than 5 seconds | Automatic: `tests/unit` or `tests/component` |
| Needs one of these, or takes longer | On demand: `tests/e2e` or `tests/speed` |

`npm run check` stays under two minutes. A test on demand gets **a row in the table of `README.md`** in
the same change: the command, what it checks, when to ask for it, and the time you measured.
`tests/unit/docs.test.ts` fails without it. Something people cannot do without, such as signing in or who may see which data,
also gets a short unit test, so that part stays automatic.

## Tests

| Change | Test |
| --- | --- |
| Service, helper, calculation | `tests/unit/*.test.ts` |
| Component with behaviour | `tests/component/*.test.tsx` |
| Sign-in, access, main user journey | `tests/e2e/*.spec.ts` |
| The Python service | `services/automation/test_automation.py`, run with `npm run test:automation` |
| New service function, table, page with `[id]`, or shared function that takes a list | A line in `tests/speed` or `growth.test.tsx`, see [speed.md](./speed.md#add-something-new) |

- Test what a user or caller sees, not internals. A test that cannot fail is worth nothing.
- Use `createRoot` with `act` as in `tests/component/data-table.test.tsx`. There is no testing-library.
- Always test: access denied, another user's row, bad input.

## Fixing a bug

Reproduce it, read the real error, find the cause, make the smallest fix, add a
test that failed before. Do not redesign while fixing.

An error with a code or a report from the error log: see [errors.md](./errors.md).

| Symptom | Look for |
| --- | --- |
| Hydration mismatch | `Date`, `Intl`, `Math.random` or `window` while rendering; a `div` inside a `p`. Use `formatDate` from `src/lib/utils.ts` |
| Field is empty, then fills in | Form values only set in the browser: also pass `defaultValue` |
| Route answers 500 | Missing `await`, `params` not awaited, Zod `parse` instead of `parseBody` |
| A role is refused | `from` in `src/config/nav.ts`, the ticks on the Roles page, or code that checks the role name |
| "server-only" build error | Server code reached a client component. Pass props instead |
| Page is slow, or `npm run speed` fails | [speed.md](./speed.md) |
| Page scrolls sideways | A child wider than the screen. Add `min-w-0` to the flex or grid child |
| Type errors in `.next/types` after deleting a page | Delete `.next` and build again |
| "the environment is non-interactive" from Prisma | [Change the database](./backend.md#change-the-database) |
| `ERESOLVE` on install | Align versions, or use `overrides` in `package.json` |
