# Testing

| Command | Runs |
| --- | --- |
| `npm test` | Unit and component tests, again on every change |
| `npm test -- --run` | The same, once |
| `npx vitest run tests/unit/auth.test.ts` | One file |
| `npm run test:coverage` | Once, with a report in `coverage/` |
| `npm run test:e2e` | Whole journeys in a real browser |
| `npm run check` | Everything needed before a deploy, except the browser tests |

`npm run check` also looks at dependencies, the database schema, code style and
types, and makes a production build. No automatic checks run on GitHub, so run
it yourself before you push.

## Browser tests

They need a database with the tables in place, and a browser once:

```bash
npx playwright install chromium    # once, and after an update of Playwright
npm run test:e2e
```

Playwright starts the app for you. If it is already running, start it with
`npm run dev:e2e` instead of `npm run dev`, or the limit on sign-in attempts
makes the tests fail.

## What is covered

| Area | Where |
| --- | --- |
| Signing up, in and out, changing and forgetting a password | `tests/unit/auth-actions.test.ts` |
| Verification email, accounts and reset links from an admin, the example secret | `tests/unit/account-emails.test.ts` |
| Sign-up, sign-in, email check, forbidden pages, sign-out | `tests/e2e/auth.spec.ts` |
| Access checks on pages and API routes | `tests/unit/auth.test.ts`, `api-helpers-*.test.ts`, `rbac.test.ts` |
| Who can change whom, the last admin, sign-up turned off | `tests/unit/access.service.test.ts`, `auth-hooks.test.ts` |
| Who can do what in a workspace, invitations, the last owner | `tests/unit/workspace.test.ts` |
| Notifications: who is told, who may read them | `tests/unit/notification.test.ts`, `workspace.test.ts` |
| The activity log: who, what, 90 days, personal workspaces | `tests/unit/activity.test.ts` |
| Every dashboard page is protected and listed, roles after a deploy | `tests/unit/pages.test.ts`, `sync-access.test.ts` |
| Limits on attempts, security headers, who may read the API | `tests/unit/rate-limit.test.ts`, `security-headers.test.ts`, `middleware.test.ts` |
| Where people go after signing in, two admins at once, links to files | `tests/unit/path-after-login.test.ts`, `admin-races.test.ts`, `r2.test.ts` |
| Reading and checking forms, the error log | `tests/unit/forms.test.ts`, `error-log.test.ts`, `errors-route.test.ts`, `browser-errors.test.ts` |
| Users, roles, shared list logic | other files in `tests/unit` |
| Form, tables in the browser and from the server, a lost connection, homepage, steps, menu, buttons, choosing permissions | `tests/component` |
| Days, moving cards, CSV import, page search, QR codes | `tests/unit/dates.test.ts`, `tests/unit/qr.test.ts`, `tests/component/csv-import.test.tsx` |
| Uploads: what is really in a file, limits, cancel and retry; reading CSV | `tests/unit/files.test.ts`, `tests/component/file-upload.test.tsx` |
| Documents: links, rule files, components, helpers and hooks that have no description | `tests/unit/docs.test.ts` |

Not covered yet: uploading and deleting files (`src/lib/server/r2.ts`). Add tests
when you change these, and always for payment, sign-in and who can see which data.
