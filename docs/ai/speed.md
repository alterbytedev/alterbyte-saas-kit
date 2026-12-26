---
read_when: Reading data, a loop over a list, a pattern, a new page, service function or table, choosing between two ways, anything slow
---

# Speed

`npm run speed` builds the app, fills a database of its own with years of use
(20,000 people, 200,000 log entries) and measures **every page, every list of the
API and every function of a service**. It finds them in the code, so a new one is measured by
itself. It takes two minutes, so it runs [on demand](../../README.md#on-demand); only
`tests/unit/growth.test.tsx` runs with every change.

Something above its limit? **Fix the cause.** Raising a limit or adding an exception
needs a reason that stays true, written next to it, and a word to the user.

## What it measures

Not seconds: those depend on the computer. It counts what makes a page slow everywhere.

| Column | Means | Usually fixed by |
| --- | --- | --- |
| `steps` | Questions to the database that wait for each other. Each is a trip to another computer | `Promise.all` for what does not need the answer of the other |
| `queries` | All questions. One per row of a list goes far above the limit | One query with `where: { id: { in: ids } }`, or `select` with the relation |
| `reads whole table` | No index fits, so it gets slower with every row | `@@index` in `prisma/schema.prisma`, first the columns of `where`, then of `orderBy` |
| `slowest ms` | The slowest question | Fewer rows (`take`), only the columns you show |
| `html kB` | The page itself | `pageSize` on `DataTable`; `ServerTable` for a list that grows to thousands |
| `action`, `ms` | How long the screen stands still on a slow device after someone types or presses. | Draw fewer rows; `useDeferredValue` for a slow part next to a field |
| `js kB` | JavaScript of a first visit | Keep it a server component; `dynamic()` from `next/dynamic` for a large part that opens later |

A test that fails lists every question the page asked, with when it ran.

## Work that explodes

`tests/unit/growth.test.tsx` gives every shared function and list component eight times as
much and looks at how much longer it takes. That is the `k` in `time = c · n^k`:

| `k` | What it does | With 1,000 times as much |
| --- | --- | --- |
| 0 | Looks something up in a `Map`, or in an index | as fast |
| 1 | Looks at every item once | 1,000 times as long |
| 1.1 | Sorts them | 2,000 times |
| 2 | Compares every item with all others | 1,000,000 times. **The test stops above 1.5** |

It is `includes`, `find`, `indexOf` or `filter` inside a loop, `[...list, item]` in a `reduce`, or a
pattern such as `/[a-z]+@/` that starts again at every letter: give it a beginning,
`/(?<![a-z])[a-z]+@/`. Test texts that someone sends on purpose too, not only normal ones.

## Choose between two ways

First: does it matter? Making a part that takes the share `p` of the time `s` times
faster makes the whole `1 / ((1 - p) + p / s)` times faster. Ten times faster code that is
5% of a page saves 4.5%. Then take the clear way and stop here.

If it matters, compare. A file that you delete afterwards:

```ts
export const prepare = (size: number) => Array.from({ length: size }, (_, n) => `u${n}`);
export const ways = {
  list: (ids: string[]) => ids.filter((id) => ids.includes(id)).length,
  set: (ids: string[]) => { const known = new Set(ids); return ids.filter((id) => known.has(id)).length; },
};
```

`npm run compare my-ways.ts` checks that the answers are the same, and prints the time for each
size, the fastest and the `k` of each. Then:

| Result | Choose |
| --- | --- |
| About the same at the size this app has | The one that is easier to read |
| They cross at some size | The one that wins at the largest size this list can get. Say the size in a comment |
| One has a much lower `k`, and the list has no limit | That one, also when it loses with ten items |
| Faster, but keeps a copy of everything in memory | Not on the server: a function there has a fixed amount of memory for all requests |

For the database, the way there counts more than the work: `time ≈ steps × distance + work`. Two
questions at the same time beat one after the other; one question for a list beats one per row. How
many connections it needs is `requests per second × seconds per request`: 50 requests of 0.1 s hold 5.
Halving the time of a page doubles how many people the same database can serve.

## While you write

- Call the guard first, then everything else in one `Promise.all`. The dashboard layout does it the same way.
- `getActiveTenant`, `getPermissions` and `getSiteConfig` are read once per request, however often you call them.
- Every list has a `take` or a page size. Needs all of them? A line above says why, `// All: …`; a test looks for it.
- No `await` inside a loop. ESLint stops it. A file where each step needs the one before is in `noWaitingInLoops` in `eslint.config.mjs`, with the reason.
- A search for a part of a word reads every row. That is fine inside one tenant, not over all of them for everyone.
- Classes that repeat in every row of a list belong once on the parent, as in `table.tsx`.

## Add something new

`npm run generate:feature` writes these lines itself. By hand:

| You added | Do |
| --- | --- |
| A page or a `GET` route | Nothing. With `[id]` in the address: a row for `EXAMPLES` in `tests/speed/pages.speed.ts` |
| A function in a `*.service.ts` | A line in `CALLS` in `tests/speed/functions.speed.ts`: `read(...)` or `change(...)` with arguments. It runs several times, so make another name or row from `n`: `change((n) => ...)`. Tenant `t0` has every fifth row of `fill.sql` |
| A function in `src/lib`, or a component in `ui` that takes a list | A line in `FUNCTIONS` or `COMPONENTS` in `tests/unit/growth.test.tsx` |
| A table | Thousands of rows in `tests/speed/fill.sql`, with different values in the columns you search |

The test fails and says so when you forget one. The limits are in
`tests/speed/limits.ts`. Server actions are not measured by themselves: they are thin, and
the service they call is.

## What it cannot see

The distance between the app and its database, a cold start, a slow connection, and actions that are
not in `tests/speed/response.speed.ts`. On Vercel, keep the database in the region of
the functions. For a page that feels slow with these numbers in order, measure in the
browser before you change code.

## Real visitors

`WebVitals` (`src/components/providers/web-vitals.tsx`, in the root layout) sends LCP, INP, CLS, FCP and TTFB
to `/api/analytics/vitals`, in one request when a person leaves or hides the page. The route checks the report with `src/lib/vitals.ts` and writes one line
to the server log: `{"kind":"web-vital","name":"LCP","value":1234,"rating":"good","path":"/home"}`. Find the slow
pages there. Nothing names a person: no address, no cookie. To send them to a monitoring service, change only the
route. Compare with `npm run speed`, which measures the app itself.
