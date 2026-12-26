---
read_when: Public pages and forms without sign-in, a survey, a form for visitors
---

# Public pages

Pages outside `/dashboard` are open to everyone. `middleware` guards only `/dashboard` and `/api`, so a
public page checks nothing by itself: it must show only what its owner chose to show, and a form that
anyone may send must limit how often it is sent.

## Rules for a public page

- Take the tenant from the address and check that it exists before anything else. An unknown tenant is `notFound()`.
- Read and write rows with the tenant in the `where`, as everywhere (see [backend.md](./backend.md#rows-that-belong-to-a-tenant)).
- Show nothing that is not for visitors: no costs, notes, members or email addresses. Pick the fields in the query.
- No `Page` component and no sidebar. A plain page with a top bar that names the tenant, one centred column,
  and the main action at the bottom. It is mobile first: one column, targets of 40 px or more.
- A public action (`"use server"` outside `/dashboard`) must be in the open list of
  `tests/unit/access.test.ts`, with the reason. It checks the tenant and limits the calls with
  `checkRateLimit` from `src/lib/server/rate-limit.ts`.

## A public form

- One Zod schema, used by the browser and by the action. The survey sample shows it (see Samples below).
- Use `Form` with `FormField`. Radio buttons and checkboxes go in a `fieldset` with a `legend`, and their error
  is shown once for the group (`FormContext` from `@/components/ui/form-field`, read with `useContext`).
- Mark required questions with `*` and say so under the form. Optional questions say "(optional)".
- After it is sent, replace the form with one line of thanks; do not clear it silently.
- Save what was sent as it was sent, with the tenant. Never save headers, addresses or the browser.

## Samples

<!-- samples:start -->
The customer survey in `src/app/survey` (public) and `src/app/dashboard/samples/survey` (its answers for the
team) is the example of a public form. `npm run samples:remove` removes both; the rules above stay.
<!-- samples:end -->
