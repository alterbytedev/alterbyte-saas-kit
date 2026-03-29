# Test coverage map

This document records what automated tests cover and where gaps remain. Use it when changing auth, APIs, or deployment-sensitive paths.

## CI (GitHub Actions)

| Step | Scope |
|------|--------|
| `npx prisma validate` | Schema syntax (after `prisma generate`; matches local `npm run check`) |
| ESLint | Repo-wide |
| `tsc --noEmit` | Full TypeScript project |
| Vitest with coverage (`npm run test -- --run --coverage`) | Unit tests under `tests/unit/`; HTML/text report under `coverage/` |
| Upload artifact | `coverage-report` ZIP (HTML + summaries) from the lint-and-test job |
| `npm audit --audit-level=high` | Informational only (`continue-on-error`); does not fail the job. Local `npm run check` also surfaces high/critical audit output without failing. |
| `npm run build` | Prisma migrate deploy, seed, Next.js production build (with Postgres service) |
| Playwright (`npm run test:e2e`) | E2E under `tests/e2e/` — Chromium, dev server + Postgres (separate job) |

## Unit tests (Vitest)

| Area | Files | Notes |
|------|--------|--------|
| API helpers (pure) | `tests/unit/api-helpers-pure.test.ts` | Parsing, validation helpers without full request mocks |
| API helpers / auth wrappers | `tests/unit/api-helpers-auth.test.ts` | Auth + rate-limit composition |
| Auth utilities | `tests/unit/auth.test.ts` | Server-side auth helpers |
| RBAC | `tests/unit/rbac.test.ts` | Role and permission helpers (`src/lib/rbac/`) |
| CRUD factory | `tests/unit/crud-factory.test.ts` | Generic CRUD service behavior |
| Rate limiting | `tests/unit/rate-limit.test.ts` | In-memory rate limiter |
| User service | `tests/unit/user.service.test.ts` | User/admin service behavior |

## Coverage (Vitest)

- **Local:** `npm run test:coverage` or `npm run test -- --run --coverage` (same as CI).
- **Scope:** Configured in [`vitest.config.ts`](../vitest.config.ts) to instrument `src/lib/server/**/*.ts` (server logic; app UI is exercised mainly via E2E).
- **Thresholds:** None by default (report-only). Add `coverage.thresholds` in Vitest config when you want CI to enforce minimums.

## End-to-end tests (Playwright)

| Area | Files | Notes |
|------|--------|--------|
| Auth & roles | `tests/e2e/auth.spec.ts` | Signup, login, verify-email flow, forbidden routes, logout |
| Public home | `tests/e2e/example.spec.ts` | Home page load |

E2E helpers (e.g. `mark-user-email-verified.ts`) require `DATABASE_URL` and talk to Postgres directly.

## Known gaps (add tests when you touch these)

| Path / concern | Why it matters | Suggested follow-up |
|----------------|----------------|---------------------|
| `src/lib/server/r2.ts` | Uploads and signed URLs | Mock S3/R2 in unit tests or a narrow integration test with env |
| Admin-only server actions (`src/lib/server/admin-actions.ts`) | Privileged operations | Covered indirectly via pages; add tests if you expand admin APIs |
| Better Auth callbacks / session edge cases | Security-sensitive | Extend E2E or unit tests when changing `better-auth.ts` |
| File upload route (`/api/upload` if present) | Auth + storage | E2E with test bucket or mocked adapter |

This list is not exhaustive; prefer tests for any change to **payment**, **auth**, or **data isolation** logic.
