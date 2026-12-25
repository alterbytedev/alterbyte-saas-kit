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

- [ ] `npm run check` measured it. "NOT measured" means start PostgreSQL and run `npm run speed`, see [speed.md](./speed.md).
- [ ] A new function, list or table has its line in the tests of speed.

**Everyone can use it**, when a screen changed

- [ ] `PAGES=/the/page npx playwright test pages` passes for the pages you changed; without `PAGES` after a change to a shared component. See [usability.md](./usability.md).
- [ ] You did its main task yourself, and went through [what only you can see](./usability.md#what-only-you-can-see) and the end of [design-system.md](./design-system.md).

**Others can go on**

- [ ] You went through every row of [After every change](./documentation.md#after-every-change). A green docs test is not enough: it cannot see that a guide is missing.
- [ ] You report honestly: what you ran, what failed, what you skipped. For documents, name per row what you updated, or why nothing was needed. Do this before you offer to push.

`npm run check` runs a dependency check, Prisma generate and validate, ESLint,
TypeScript, Vitest, a production build, the speed of every page and function, and an audit. If it stops, run that step
alone and fix the cause. A failure that was there before your change: say so, do
not hide it.

## How much to run

| When | Run | Takes about |
| --- | --- | --- |
| While you write | `npx vitest run tests/unit/x.test.ts` | seconds |
| A change is done | `npm run typecheck && npm test -- --run` | a minute |
| Before a push | `npm run check`, and `PAGES=… npx playwright test pages` for a changed screen | four minutes |
| Sign-in, tenants, roles or a shared component changed | `npm run test:e2e` | five minutes |

Do not run more than the change can break, and nothing twice: `npm run check` includes the
two rows above it.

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
| `ERESOLVE` on install | Align versions, or use `overrides` in `package.json` |
