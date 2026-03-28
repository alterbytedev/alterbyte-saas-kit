# Contributing to nextjs-saas-boilerplate-ts

Thank you for your interest in contributing. This guide will help you get started.

## Development Setup

1. **Prerequisites**
   - Node.js 20+ (see `.nvmrc`; CI uses Node 20 LTS)
   - PostgreSQL (or [NeonDB](https://neon.tech) for serverless)
   - npm or pnpm

2. **Clone and install**
   ```bash
   git clone <repo-url>
   cd nextjs-saas-boilerplate-ts
   npm install
   ```

   For an ordered checklist, see [BOILERPLATE_CHECKLIST.md](./BOILERPLATE_CHECKLIST.md).

3. **Environment**
   ```bash
   cp .env.example .env
   # Edit .env with your DATABASE_URL
   ```

4. **Database**
   ```bash
   npm run db:setup
   ```

5. **Run dev server**
   ```bash
   npm run dev
   ```

6. **Login**
   - Dev: `admin@admin.com` / `admin123`

## Code Style and Conventions

- Follow the patterns in [AGENTS.md](./AGENTS.md)
- Use TypeScript strictly
- Prefer Server Components; use `"use client"` only when needed
- Keep files under ~200 lines; split when larger
- Use conventional commits: `feat:`, `fix:`, `refactor:`, `chore:`

## Adding a New Feature

The boilerplate is a **single deployed app** with **no built-in tenant or organization models**; use per-user ownership and RBAC as in [AGENTS.md](./AGENTS.md) unless you intentionally add org/team tables.

0. **Spec (non-trivial work)** — Add `docs/specs/<kebab-slug>/SPEC.md` and set `status: ready` when aligned with [AGENTS.md](./AGENTS.md). Quick start:
   ```bash
   npm run generate:spec <kebab-slug>
   ```
   See [docs/specs/README.md](./docs/specs/README.md) for SDD workflow and how to prompt AI assistants.

1. **CRUD resource**: Use the generator
   ```bash
   npm run generate:resource <resource-name>
   ```
   See [docs/ADDING_FEATURES.md](./docs/ADDING_FEATURES.md) for details.

2. **Protected page**: Add under `src/app/dashboard/`; use `requireRole` for admin-only routes.

3. **Type placement**: See [USER_GUIDE.md §10](./USER_GUIDE.md#10-type-definition-placement-guide).

## Running Tests

```bash
npm run test           # Unit tests (Vitest, watch mode)
npm run test:coverage  # Unit tests once with coverage report (`coverage/`, server code — see vitest.config.ts)
npm run test:e2e       # E2E tests (Playwright; needs DATABASE_URL and migrations applied)
```

GitHub Actions runs Vitest with coverage, `prisma validate`, an informational `npm audit --audit-level=high` (non-blocking), and Playwright (Chromium) against PostgreSQL — see `.github/workflows/ci.yml`. Details: [docs/TEST_COVERAGE.md](./docs/TEST_COVERAGE.md).

## Linting

```bash
npm run lint
```

## Quality gate (before a PR or release)

Run the full local CI bar (dependency sanity, Prisma generate, ESLint, TypeScript, Vitest, Prisma validate, production build, audit awareness):

```bash
npm run check
```

`npm run ci:check` is an alias for the same script. See [AGENTS.md](./AGENTS.md) (Quality gate and maintainability).

## Commit Messages

Use [Conventional Commits](https://www.conventionalcommits.org/):

- `feat: add user export`
- `fix: resolve auth redirect loop`
- `refactor: extract product service`
- `chore: update dependencies`
