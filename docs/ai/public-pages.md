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

## Languages

The site has two languages, English and Bahasa Indonesia (`src/lib/i18n`). The choice is a cookie named `locale`,
read on the server with `currentLocale()` (`src/lib/server/locale.ts`). Put every new text of a translated page in
`src/lib/i18n/messages.ts` with a key in both languages; the type makes a missing key a compile error. Show the
text with `translate(locale, key, values)`. `LocaleSwitch` (`src/components/providers/locale-switch.tsx`) lets the
person choose; its action is `src/lib/i18n/actions.ts`, which accepts only a known language. Other pages still
show English text until they are moved to the dictionary.

## Search engines and install

- `src/app/robots.ts` lets search engines in on `/` and keeps `/dashboard`, `/api`, `/sso`, `/survey`, the
  sign-in pages and the account links out. A page with private answers also sets `robots: { index: false }` in its own metadata.
- `src/app/sitemap.ts` lists the public pages. Add a page to its list when it should be found.
- Full addresses come from `APP_URL`, read when the page is asked for, not at build time.
- `src/app/manifest.ts` makes the site installable (name, colours, icons in `public/icons`).
  Another brand: replace those PNG files and `src/app/apple-icon.png` too; `maskable` keeps the mark away from the edge.
  There is no offline cache yet; a service worker is a separate change.

## Samples

<!-- samples:start -->
The customer survey in `src/app/survey` (public) and `src/app/dashboard/samples/survey` (its answers for the
team) is the example of a public form. `npm run samples:remove` removes both; the rules above stay.
<!-- samples:end -->
