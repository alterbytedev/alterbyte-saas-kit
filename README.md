# alterbyte-saas-kit

A Next.js SaaS boilerplate with authentication, dashboard, and CRUD features. Built for enterprise-grade applications (Vercel, Linear, Stripe-style).

## Tech Stack

- **Framework**: Next.js 16 (App Router), React 19
- **Database**: PostgreSQL + Prisma ORM
- **Auth**: Better Auth + Argon2
- **UI**: TailwindCSS, shadcn/ui
- **Data**: TanStack Query, React Hook Form, Zod
- **Storage**: Cloudflare R2 (optional)

## Features

- **Auth**: Login, signup, logout with Better Auth + Argon2. RBAC: roles map to permissions in [`src/lib/rbac/`](src/lib/rbac/) (`admin`, `manager`, `standard`, `viewer`)
- **Dashboard**: Vercel-style layout with sidebar, navbar, metric cards, activity table
- **Admin**: User management, site config (signup toggle)

### What’s included vs not included

| Included | Not included (you extend the codebase) |
|----------|--------------------------------------|
| Auth (email/password, optional Google OAuth), roles, dashboard layout | **Billing / subscriptions** — no Stripe (or other) checkout, invoices, or plan tables |
| Admin: users, site config (e.g. signup toggle) | **Organizations / teams** — not included (no tenant/org models in this boilerplate); add your own tables if you need them |
| CRUD generator, R2 helpers, hooks (`useCrudList`, …) | **Row-level ownership** on generated CRUD until you add it — see limits below |

### Limits and assumptions

- **Tests**: Vitest covers services and helpers; Playwright E2E runs in GitHub Actions CI against PostgreSQL (see [docs/TEST_COVERAGE.md](docs/TEST_COVERAGE.md)).

## Prerequisites

- **Node.js** 20 or later (`.nvmrc` pins **20**; GitHub Actions CI uses **Node 20 LTS**)
- **PostgreSQL** (or [NeonDB](https://neon.tech) for serverless)
- **npm** or **pnpm**

## Getting Started

1. Install dependencies:

```bash
npm install
```

2. Copy [`.env.example`](.env.example) to `.env` and set at least:

   - **`DATABASE_URL`** — PostgreSQL connection string (see [Docker](#docker-local-dev) below for a local URL)
   - **`BETTER_AUTH_SECRET`** — at least 32 characters. Generate one with:

```bash
npx @better-auth/cli secret
```

   - **`APP_URL`** — public base URL of the app (defaults to `http://localhost:3000` if unset; set your production URL when deploying)

3. Run database setup (creates tables and seeds default admin in development):

```bash
npm run db:setup
```

4. Start the dev server:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

**Dev login**: `admin@admin.com` / `admin123` (created by seed when `NODE_ENV=development`). Change via Dashboard → Administrator.

## Environment Variables

| Variable | Required | Description |
|----------|----------|-------------|
| `DATABASE_URL` | Yes | PostgreSQL connection string |
| `BETTER_AUTH_SECRET` | Yes | Signing secret for Better Auth (min 32 chars; use `npx @better-auth/cli secret`) |
| `APP_URL` | No | Public app URL for links and Better Auth base URL; defaults to `http://localhost:3000` |
| `BETTER_AUTH_URL` | No | Override Better Auth base URL; defaults to `APP_URL` |
| `ADMIN_EMAIL` | Deploy | Admin account email. Created or updated by `prisma db seed`, which runs on every build. Required in production |
| `ADMIN_PASSWORD` | Deploy | Admin account password. Required in production. Use a strong value |
| `SMTP_*` | No | Outbound email; in dev without SMTP, mail is logged to the console |
| `R2_*` | No | Cloudflare R2 for file uploads |

See [USER_GUIDE — AI prompting](./USER_GUIDE.md#19-consolidated-guide-ai-prompting-guide) for sample prompts, or [Implementation examples](./USER_GUIDE.md#5-implementation-examples) for fetch and CRUD patterns.

## Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Start dev server |
| `npm run build` | Build for production (migrate deploy + generate + seed + next build) |
| `npm run start` | Start production server |
| `npm run db:setup` | Push schema + seed (dev) |
| `npm run db:generate` | Generate Prisma client |
| `npm run db:push` | Push schema only (no migrations) |
| `npm run db:migrate` | Run migrations (dev) |
| `npm run db:seed` | Run seed |
| `npm run test` | Unit tests (Vitest) |
| `npm run test:e2e` | E2E tests (Playwright) |
| `npm run generate:spec <kebab-slug>` | Copy spec template to `docs/specs/<slug>/` |
| `npm run check` | Full local quality gate (see [AGENTS.md](AGENTS.md)) — same steps as [`scripts/test-deploy-clean.sh`](scripts/test-deploy-clean.sh) |
| `npm run ci:check` | Alias for `npm run check` |
| `npm run lint` | Run ESLint |
| `npm run typecheck` | `tsc --noEmit` |

## Testing

The project includes unit tests for business logic and E2E tests for authentication, authorization, and dashboard flows. **GitHub Actions** runs Vitest, TypeScript, lint, production build, and **Playwright (Chromium)** against PostgreSQL — see [docs/TEST_COVERAGE.md](docs/TEST_COVERAGE.md).

### 1. Unit Tests (Vitest)
Unit tests cover services, validation, and utility functions.
```bash
npm run test
```

### 2. End-to-End Tests (Playwright)
E2E tests verify the entire application flow including signup, login, role-based access control, and CRUD operations.

Before running E2E tests for the first time, install the required browsers:
```bash
npx playwright install chromium
```

To run all E2E tests:
```bash
npm run test:e2e
```

To run a specific test file (e.g., authentication and authorization):
```bash
npm run test:e2e tests/e2e/auth.spec.ts
```

The E2E suite will automatically start the development server if it's not already running using the `webServer` config in `playwright.config.ts`.

## Deployment Verification

Before pushing, run the same bar the repo uses as the definition of done:

```bash
npm run check
```

(`npm run ci:check` is an alias.) The script [`scripts/test-deploy-clean.sh`](scripts/test-deploy-clean.sh) runs, in order: dependency dry-run, peer dependency check, `prisma generate`, ESLint, `tsc --noEmit`, Vitest (`--run`), `prisma validate`, `CI=true next build`, and reports `npm audit` (high/critical). It sets minimal test env vars when needed so the build can succeed without a hand-edited `.env`.

**CI vs local:** [GitHub Actions](.github/workflows/ci.yml) runs `npm run build` (migrate, seed, Next build) in the build job; local `npm run check` uses `next build` only in its build step—both validate compilation; align expectations when debugging CI-only failures.

## Troubleshooting

- **Prisma connection error**: Ensure PostgreSQL is running and `DATABASE_URL` is correct. For NeonDB, add `?sslmode=require` to the URL.
- **Port 3000 in use**: Run `npm run dev -- -p 3001` to use a different port.
- **Argon2 native build fails**: Ensure you have build tools (e.g. `build-essential` on Ubuntu, Xcode on macOS). Fallback to `npm install argon2 --build-from-source` if needed.
- **Missing env vars**: Copy `.env.example` to `.env` and set `DATABASE_URL` and `BETTER_AUTH_SECRET` (see [Environment variables](#environment-variables)). Validation errors list missing or invalid fields at startup.

## Docker (Local Dev)

Run PostgreSQL in Docker:

```bash
docker compose up -d db
```

Then set `DATABASE_URL=postgresql://postgres:postgres@localhost:5432/nextjs_saas` in `.env`, set `BETTER_AUTH_SECRET` (see [Getting started](#getting-started)), and run `npm run db:setup` and `npm run dev`.

For a full production-style build in Docker, see the `Dockerfile`. Build with `docker build -t nextjs-saas .` and run with the appropriate `DATABASE_URL`.

## Deploy

### NeonDB (Free PostgreSQL)

1. Sign up at [neon.tech](https://neon.tech)
2. Create a project → copy connection string
3. Format: `postgresql://user:pass@ep-xxx.neon.tech/neondb?sslmode=require`

---

### Vercel (Free)

1. Push repo to GitHub
2. [Import project](https://vercel.com/new) → connect repo
3. **Environment variables** (Project → Settings → Environment Variables). Set them for Production (and Preview if you test branches):

   | Name | Example | Notes |
   |------|---------|-------|
   | `DATABASE_URL` | `postgresql://user:pass@host:5432/db?sslmode=require` | Must be reachable from Vercel's build machines, because migrations and seed run during the build |
   | `BETTER_AUTH_SECRET` | output of `npx @better-auth/cli secret` | At least 32 characters. Keep it secret and stable between deploys |
   | `APP_URL` | `https://your-project.vercel.app` | Your public URL, no trailing slash |
   | `ADMIN_EMAIL` | `admin@admin.com` | Admin account created on each build |
   | `ADMIN_PASSWORD` | a strong password | Admin account password. Do not use `admin123` on a public deploy |

   Optional: `BETTER_AUTH_URL` (defaults to `APP_URL`), `SMTP_*` (outbound email), `R2_*` (file uploads), `GOOGLE_*` (Google sign-in).

4. **Build command**: `npm run build`. It runs `prisma migrate deploy`, then `prisma db seed`, then `next build`.
5. Deploy. After it finishes, sign in at `/login` with `ADMIN_EMAIL` and `ADMIN_PASSWORD`.

---

### Render (Free)

1. Push repo to GitHub
2. [New Web Service](https://dashboard.render.com) → connect repo
3. **Runtime**: Node
4. **Build command**: `npm run build`
5. **Start command**: `npm run start`
6. **Environment**: `DATABASE_URL`, `BETTER_AUTH_SECRET`, `APP_URL`, `ADMIN_EMAIL`, `ADMIN_PASSWORD` (see the Vercel table above for what each one holds)
7. Deploy

---

**First admin**: Set `ADMIN_EMAIL` and `ADMIN_PASSWORD` in your deploy env vars. The build runs `prisma db seed`, so the admin is created or updated to admin role on each deploy when those vars are set. The dev account `admin@admin.com` / `admin123` is only created when `NODE_ENV=development`; it is **not** created on a deploy. Use a strong `ADMIN_PASSWORD` in production, and rotate it after first login if desired.

## Design System

Every screen follows [docs/DESIGN_SYSTEM.md](./docs/DESIGN_SYSTEM.md): colours, sizes, page patterns and which component to use. Change the look in one place, `src/app/globals.css`.

## Project Structure

```
src/
├── app/            # Routes (home, login, signup, dashboard, api)
├── components/     # UI, layout, dashboard, auth
├── config/         # Nav (sidebar), env
├── generated/      # Prisma client (see prisma/schema.prisma `output`)
├── hooks/          # useCrudList, useCrudSingle, useCrudCreate, etc.
└── lib/            # server (auth, prisma, better-auth, r2), rbac, validation, api helpers
```

**API routes in the template:** `GET /api/health` and the Better Auth catch-all at `/api/auth/*`.

## AI Agent / MCP Setup

This project ships with [`.mcp.json`](.mcp.json) pre-configured so Claude Code agents can introspect the live database schema and run read queries without manual setup.

### What's included

- **`postgres` MCP server** — powered by [`@bytebase/dbhub`](https://github.com/bytebase/dbhub), connects read-only to your local PostgreSQL instance.

### Usage

The `.mcp.json` is picked up automatically by Claude Code. Update the DSN if your local DB credentials differ:

```json
{
  "mcpServers": {
    "postgres": {
      "type": "stdio",
      "command": "npx",
      "args": ["-y", "@bytebase/dbhub", "--dsn", "postgres://postgres:postgres@localhost:5432/app1?sslmode=disable"]
    }
  }
}
```

Verify the connection is active:

```bash
claude mcp list
```

### Caveats

- **Read-only** — the MCP server cannot run INSERT/UPDATE/DELETE.
- **Local only** — `.mcp.json` points to `localhost`. For a remote DB, update the DSN (add `?sslmode=require` for NeonDB/production).
- **Credentials** — do not commit real passwords. Use `.env.local` for secrets and reference them outside of `.mcp.json`, or use a read-only DB user.

## License

This project is released under the [MIT License](LICENSE).

## Learn More

- [BOILERPLATE_CHECKLIST.md](BOILERPLATE_CHECKLIST.md) – Short checklist from clone to first feature
- [docs/TEST_COVERAGE.md](docs/TEST_COVERAGE.md) – What tests cover and known gaps
- [USER_GUIDE.md](USER_GUIDE.md) – Setup, TypeScript guide, patterns, CRUD
- [AGENTS.md](AGENTS.md) – Architecture and conventions
- [Next.js Docs](https://nextjs.org/docs)
- [Prisma Docs](https://www.prisma.io/docs)
- [Better Auth](https://www.better-auth.com/)
