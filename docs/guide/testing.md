# Testing

Which tests are automatic, which are on demand, and how long they take: [Tests](../../README.md#tests)
in the README. This page says how to run them and what they cover.

| Command | Runs |
| --- | --- |
| `npm test` | Unit and component tests, again on every change |
| `npm test -- --run` | The same, once |
| `npx vitest run tests/unit/auth.test.ts` | One file |
| `npm run test:coverage` | Once, with a report in `coverage/` |
| `npm run test:e2e` | Whole journeys in a real browser |
| `npm run test:automation` | The tests of the [Python service](./other-systems.md#start-the-python-service). Part of `npm run check` when Python is set up |
| `npm run speed` | How much every page and function costs, with a full database |
| `npm run compare <file>` | Which of two ways to write something is faster, and from how many items on. See [speed.md](../ai/speed.md#choose-between-two-ways) |
| `npm run check` | The automatic tests |
| `npm run check:full` | Everything: the automatic tests, a production build, speed and the browser tests |

`npm run check` also looks at packages, the database schema, code style and types. It stops at
the first problem and shows it. Nothing runs on GitHub, so run it yourself before you push.

## Browser tests

They need a database with the tables in place, and a browser once:

```bash
npx playwright install chromium    # once, and after an update of Playwright
npm run test:e2e
```

Only the pages you changed, in half a minute:

```bash
PAGES=/dashboard/tenant,/login npx playwright test pages
```

Playwright starts the app for you. If it is already running, start it with
`npm run dev:e2e` instead of `npm run dev`, or the limit on sign-in attempts
makes the tests fail.

## Speed

`npm run speed` needs the PostgreSQL of `docker compose up -d`. It makes a
database called `speed_check` next to yours, fills it with thousands of rows and
leaves your own data alone. It refuses a database on another computer.

At the end it prints a table, also when all is well:

```text
page                 steps  queries  slowest ms  html kB  js kB  reads whole table
/dashboard/tenant        6       13           3      291    314
```

Above a limit it stops and says what is slow, which questions went to the database, and
what usually helps. Each column is explained in [speed.md](../ai/speed.md#what-it-measures).

The last results, of December 2026, with 20,000 people, 200,000 log entries, 50,000 projects, 50,000 survey answers and 40,000 payments on one
processor core:

| Measured | Result | Limit |
| --- | --- | --- |
| Slowest database question of a page | 18 ms (overview of the whole platform: 28 ms) | 100 ms |
| One page of a list with 50,000 rows | 19 ms | 100 ms |
| Search in all 20,000 people | 54 ms | 100 ms |
| Screen reacts to typing and clicking, on a 4× slower device | 56 to 184 ms | 300 ms |

## What is covered

| Area | Where |
| --- | --- |
| Signing up, in and out, changing and forgetting a password | `tests/unit/auth-actions.test.ts` |
| Verification email, accounts and reset links from a super admin, the example secret | `tests/unit/account-emails.test.ts` |
| Closed sign-up, signing up with an invitation, email check, joining a tenant, sign-in, forbidden pages, sign-out | `tests/e2e/auth.spec.ts` |
| Access checks on pages and API routes | `tests/unit/auth.test.ts`, `api-helpers-*.test.ts`, `rbac.test.ts` |
| The last super admin, sign-up turned off | `tests/unit/rules.test.ts`, `auth-hooks.test.ts` |
| Who can do what in a tenant, invitations, the last admin | `tests/unit/tenant.test.ts` |
| One tenant or many: switching, who joins, what is refused | `tests/unit/tenancy.test.ts` |
| Single sign-on: tokens that are wrong, old, stolen or for another website, who may come in, signing out there | `tests/unit/sso.test.ts`, `tests/e2e/sso.spec.ts` |
| Background tasks: pause, go on after a failure, whose they are, news of another system | `tests/unit/background-task.test.ts` |
| Other systems: signatures, trying again, messages that come twice | `tests/unit/systems.test.ts`, `services/automation/test_automation.py` |
| Payments: who may pay, messages of Stripe and Xendit, cancelling | `tests/unit/payments.test.ts` |
| Looking as someone else: who may, and going back | `tests/unit/impersonation.test.ts` |
| Timed jobs, live updates, the API document | `tests/unit/cron.test.ts`, `live.test.ts`, `openapi.test.ts` |
| Two languages, search engines, speed reports of visitors | `tests/unit/i18n.test.ts`, `seo.test.ts`, `vitals.test.ts` |
| A new table has a spec, and a spec is filled in | `tests/unit/specs.test.ts` |
| Notifications: who is told, who may read them | `tests/unit/notification.test.ts`, `tenant.test.ts` |
| The activity log: who, what, 90 days | `tests/unit/activity.test.ts` |
| Every dashboard page is protected and listed | `tests/unit/pages.test.ts` |
| Every action and API route asks who it is, every query of a table with tenants names the tenant | `tests/unit/access.test.ts` |
| What `npm run generate:feature` writes still fits the app | `tests/unit/generate-feature.test.ts` |
| What each role can do, super admins, the Roles page | `tests/unit/rbac.test.ts`, `tests/component/role-matrix.test.tsx` |
| Limits on attempts, security headers, who may read the API | `tests/unit/rate-limit.test.ts`, `security-headers.test.ts`, `middleware.test.ts` |
| Where people go after signing in, two super admins at once, links to files | `tests/unit/path-after-login.test.ts`, `platform-actions.test.ts`, `r2.test.ts` |
| Reading and checking forms, the error log | `tests/unit/forms.test.ts`, `error-log.test.ts`, `errors-route.test.ts`, `browser-errors.test.ts` |
| Users, roles, shared list logic | other files in `tests/unit` |
| Form, tables in the browser and from the server, a lost connection, homepage, steps, menu, buttons | `tests/component` |
| Days, moving cards, CSV import, page search, QR codes | `tests/unit/dates.test.ts`, `tests/unit/qr.test.ts`, `tests/component/csv-import.test.tsx` |
| Uploads: what is really in a file, limits, cancel and retry; reading CSV | `tests/unit/files.test.ts`, `tests/component/file-upload.test.tsx` |
| Writing and pasting: what is allowed in the text, copies from Word, Google Docs, websites and Notepad, pictures, saving by itself | `tests/unit/rich-text.test.tsx`, `tests/unit/paste.test.ts`, `tests/unit/fetch-picture.test.ts`, `tests/component/use-auto-save.test.tsx` |
| Speed: every page, list and service function with a full database, missing indexes, size of a page | `tests/speed` |
| Work that explodes with the number of items (O(n²)) | `tests/unit/growth.test.tsx` |
| Usability: contrast, names for screen readers, size of buttons, the keyboard | `tests/e2e/pages.spec.ts` |
| How fast the screen reacts on a slow device | `tests/speed/response.speed.ts` |
| Tidy pages: one of three widths, the same edges, no empty half, nothing scrolls sideways | `tests/unit/layout.test.ts`, `tests/e2e/pages.spec.ts` |
| Code that is hard to maintain: two words for one thing, rules in two places, unused code, large files | `tests/unit/maintainability.test.ts` |
| A clean repository: nothing made by a tool, no secrets, unused files or packages, and a `.gitignore` that is right | `tests/unit/repository.test.ts` |
| Documents: links, rule files, skills, components, helpers and hooks that have no description | `tests/unit/docs.test.ts` |

Not covered yet: uploading and deleting files (`src/lib/server/r2.ts`), and the screens of the second step and
passkeys. Add tests when you change these, and always for payment, sign-in and who can see which data.
