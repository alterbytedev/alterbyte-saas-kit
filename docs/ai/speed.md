---
read_when: Reading data, a new page, list, service function or table, anything that feels slow
---

# Speed

`npm run speed` builds the app, fills a database of its own with years of use
(20,000 people, 200,000 log entries) and measures **every page, every list of the
API and every function of a service**. It finds them in the code, so a new one is measured by
itself. `npm run check` runs it too.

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
| `js kB` | JavaScript of a first visit | Keep it a server component; `dynamic()` from `next/dynamic` for a large part that opens later |

A test that fails lists every question the page asked, with when it ran.

## While you write

- Call the guard first, then everything else in one `Promise.all`. The dashboard layout does it the same way.
- `getActiveTenant`, `getPermissions` and `getSiteConfig` are read once per request, however often you call them.
- Every list has a `take` or a page size. "There are only a few" is true until it is not.
- No `await` on the database inside a loop.
- A search for a part of a word reads every row. That is fine inside one tenant, not over all of them for everyone.
- Classes that repeat in every row of a list belong once on the parent, as in `table.tsx`.

## Add something new

| You added | Do |
| --- | --- |
| A page or a `GET` route | Nothing. With `[id]` in the address: a row for `EXAMPLES` in `tests/speed/pages.speed.ts` |
| A function in a `*.service.ts` | A line in `CALLS` in `tests/speed/functions.speed.ts`: `read(...)` or `change(...)` with arguments |
| A table | Thousands of rows in `tests/speed/fill.sql`, with different values in the columns you search |

The test fails and says so when you forget one. The limits are in
`tests/speed/limits.ts`. Server actions are not measured by themselves: they are thin, and
the service they call is.

## What it cannot see

The distance between the app and its database, a cold start, a slow phone, and work in the
browser such as drawing thousands of rows. On Vercel, keep the database in the region of
the functions. For a page that feels slow with these numbers in order, measure in the
browser before you change code.
