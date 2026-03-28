# nextjs-saas-boilerplate-ts

A Next.js SaaS boilerplate with authentication, dashboard, and CRUD features. Built for enterprise-grade applications (Vercel, Linear, Stripe-style).

## Tech Stack

- **Framework**: Next.js 16 (App Router), React 19
- **Database**: PostgreSQL + Prisma ORM
- **Auth**: Better Auth + Argon2
- **UI**: TailwindCSS, shadcn/ui
- **Data**: TanStack Query, React Hook Form, Zod
- **Storage**: Cloudflare R2 (optional)

## Features

- **Auth**: Login, signup, logout with Better Auth + Argon2. Role-based access (admin, user, editor, approval1, approval2)
- **Dashboard**: Vercel-style layout with sidebar, navbar, metric cards, activity table
- **Example features**: Ready-to-go flows for Customers CRUD, Products CRUD, external API data, file uploads, and sample pages under `/dashboard/example-features/*`. Run `npm run remove:examples` once you replace them with your own experiences.
- **Admin**: User management, site config (signup toggle)

### What’s included vs not included

| Included | Not included (you extend the codebase) |
|----------|--------------------------------------|
| Auth (email/password, optional Google OAuth), roles, dashboard layout | **Billing / subscriptions** — no Stripe (or other) checkout, invoices, or plan tables |
| Admin: users, site config (e.g. signup toggle) | **Organizations / teams** as built-in models — add `tenantId` or org tables when you need them |
| Example CRUD (Products, Customers), R2 upload demo, external API sample page | **Row-level ownership** on demo resources — see limits below |

### Limits and assumptions

- **Demo CRUD APIs** (Products, Customers used by `/dashboard/example-features/*`) are **intentionally global**: any authenticated user can read, update, or delete any row by ID. That simplifies the demo; for production SaaS or multi-tenant data, add ownership (`userId`, `tenantId`, …) and enforce it in services and APIs. See [AGENTS.md](AGENTS.md) (API routes) and [USER_GUIDE.md §17](USER_GUIDE.md#17-multi-tenant-and-ownership).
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
| `ADMIN_EMAIL` | Prod | Initial admin email (production deploy / seed) |
| `ADMIN_PASSWORD` | Prod | Initial admin password (production deploy / seed) |
| `SMTP_*` | No | Outbound email; in dev without SMTP, mail is logged to the console |
| `R2_*` | No | Cloudflare R2 for file uploads |
| `EXTERNAL_API_URL` | No | REST API URL for external data page |
| `EXTERNAL_API_TOKEN` | No | Bearer token if API requires auth (example feature only) |

See [USER_GUIDE — AI prompting](./USER_GUIDE.md#19-consolidated-guide-ai-prompting-guide) for sample prompts, or [Implementation examples](./USER_GUIDE.md#5-implementation-examples) for patterns like the external API page.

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
| `npm run generate:resource <name>` | Scaffold new CRUD resource |
| `npm run remove:examples` | Delete the bundled example features (pages, APIs, services, validation, docs) |
| `npm run ci:check` | Run a local "clean install" check to verify deployment readiness |
| `npm run lint` | Run ESLint |

### Removing example features

Run this from the **repository root** when you no longer need the demo under `/dashboard/example-features` (Products, Customers, upload, external-data) and its APIs:

1. **`npm run remove:examples`** — Runs `scripts/remove-examples.ts`, which removes example files, strips `Product` / `Customer` from `prisma/schema.prisma`, and resets sidebar nav. See the script for the full list.

2. **Apply database changes** so your DB matches the schema:

   ```bash
   npx prisma migrate dev --name remove-examples
   ```

   For a dev workflow that uses schema push instead of migrations, use `npx prisma db push` (and `npx prisma generate` if needed).

3. **Commit** the changes when ready.

See [USER_GUIDE — Removing example features](USER_GUIDE.md#removing-example-features) for the same steps with a bit more context.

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

To prevent deployment failures on Vercel or GitHub Actions (e.g. dependency conflicts or Prisma issues), run the verification script before pushing:

```bash
npm run ci:check
```

This simulates a clean CI environment by running a dry-run installation and verifying peer dependencies and Prisma generation. The script exports minimal test env vars (including `BETTER_AUTH_SECRET`) before the production build step so `npm run ci:check` succeeds without a hand-edited `.env`.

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
3. **Environment variables**: `DATABASE_URL`, `BETTER_AUTH_SECRET`, `APP_URL` (your production URL), `ADMIN_EMAIL`, `ADMIN_PASSWORD`
   - To use the same admin account as dev, set `ADMIN_EMAIL=admin@admin.com` and `ADMIN_PASSWORD` to a secure password. The seed runs during build and provisions this account with admin role.
4. **Build command**: `npm run build` (runs migrations, seed, then Next.js build)
5. Deploy

---

### Render (Free)

1. Push repo to GitHub
2. [New Web Service](https://dashboard.render.com) → connect repo
3. **Runtime**: Node
4. **Build command**: `npm run build`
5. **Start command**: `npm run start`
6. **Environment**: `DATABASE_URL`, `BETTER_AUTH_SECRET`, `APP_URL`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`
7. Deploy

---

**First admin**: Set `ADMIN_EMAIL` and `ADMIN_PASSWORD` in your deploy env vars. The build runs `prisma db seed`, so the admin is created or updated to admin role on each deploy when those vars are set. Use `ADMIN_EMAIL=admin@admin.com` (and a secure `ADMIN_PASSWORD`) to match the dev account. Remove or rotate credentials after first login if desired.

## Project Structure

```
src/
├── app/          # Routes (home, login, signup, dashboard, api)
├── components/   # UI, layout, dashboard, auth
├── config/       # Nav (sidebar), site config
├── hooks/        # useCrudList, useCrudSingle, useCrudCreate, etc.
└── lib/          # server (auth, prisma, r2), validation, types, api, utils
```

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
