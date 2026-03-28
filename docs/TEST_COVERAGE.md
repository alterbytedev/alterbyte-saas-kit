# Test coverage map

This document records what automated tests cover and where gaps remain. Use it when changing auth, APIs, or deployment-sensitive paths.

## CI (GitHub Actions)

| Step | Scope |
|------|--------|
| ESLint | Repo-wide |
| `tsc --noEmit` | Full TypeScript project |
| Vitest (`npm run test -- --run`) | Unit tests under `tests/unit/` |
| `npm run build` | Prisma migrate deploy, seed, Next.js production build (with Postgres service) |
| Playwright (`npm run test:e2e`) | E2E under `tests/e2e/` — Chromium, dev server + Postgres (separate job) |

## Unit tests (Vitest)

| Area | Files | Notes |
|------|--------|--------|
| API helpers / auth wrappers | `tests/unit/api-helpers-auth.test.ts` | Auth + rate-limit composition |
| Auth utilities | `tests/unit/auth.test.ts` | Server-side auth helpers |
| User service | `tests/unit/user.service.test.ts` | User/admin service behavior |
| External API helper (example) | `tests/unit/external-api.test.ts` | Example feature |
| Example demo | `tests/unit/example.test.ts` | Example feature |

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
| Admin-only API routes (`/api/admin/*` or similar) | Privileged operations | Request tests with session cookies or handler-level tests |
| Better Auth callbacks / session edge cases | Security-sensitive | Extend E2E or unit tests when changing `better-auth.ts` |
| File upload route (`/api/upload` if present) | Auth + storage | E2E with test bucket or mocked adapter |

This list is not exhaustive; prefer tests for any change to **payment**, **auth**, or **data isolation** logic.
