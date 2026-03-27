# nextjs-saas-boilerplate-ts

A Next.js SaaS boilerplate with authentication, dashboard, and CRUD features. Built for enterprise-grade applications (Vercel, Linear, Stripe-style).

## Tech Stack

- **Framework**: Next.js 16 (App Router), React 19
- **Database**: PostgreSQL + Prisma ORM
- **Auth**: Lucia + Argon2
- **UI**: TailwindCSS, shadcn/ui
- **Data**: TanStack Query, React Hook Form, Zod
- **Storage**: Cloudflare R2 (optional)

## Features

- **Auth**: Login, signup, logout with Lucia + Argon2. Role-based access (admin, user, editor, approval1, approval2)
- **Dashboard**: Vercel-style layout with sidebar, navbar, metric cards, activity table
- **Example features**: Ready-to-go flows for Customers CRUD, Products CRUD, external API data, file uploads, and sample pages under `/dashboard/example-features/*`. Run `npm run remove:examples` once you replace them with your own experiences.
- **Admin**: User management, site config (signup toggle)

## Prerequisites

- **Node.js** 18 or later
- **PostgreSQL** (or [NeonDB](https://neon.tech) for serverless)
- **npm** or **pnpm**

## Getting Started

1. Copy `.env.example` to `.env` and set `DATABASE_URL`:

```bash
cp .env.example .env
```

2. Run database setup (creates tables and seeds default admin in development):

```bash
npm run db:setup
```

3. Start the dev server:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

**Dev login**: `admin@admin.com` / `admin123` (created by seed when `NODE_ENV=development`). Change via Dashboard → Administrator.

## Environment Variables

| Variable | Required | Description |
|----------|----------|-------------|
| `DATABASE_URL` | Yes | PostgreSQL connection string |
| `ADMIN_EMAIL` | Prod | Initial admin email (production deploy) |
| `ADMIN_PASSWORD` | Prod | Initial admin password (production deploy) |
| `R2_*` | No | Cloudflare R2 for file uploads |
| `EXTERNAL_API_URL` | No | REST API URL for external data page |
| `EXTERNAL_API_TOKEN` | No | Bearer token if API requires auth (example feature only) |

See [USER_GUIDE.md §19](./USER_GUIDE.md#19-consolidated-guide-ai-prompting-guide) for sample AI prompting or the [Example Features guide](./USER_GUIDE.md#5-implementation-examples) for external API setup.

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

## Testing

The project includes unit tests for business logic and E2E tests for authentication, authorization, and dashboard flows.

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

This simulates a clean CI environment by running a dry-run installation and verifying peer dependencies and Prisma generation.

## Troubleshooting

- **Prisma connection error**: Ensure PostgreSQL is running and `DATABASE_URL` is correct. For NeonDB, add `?sslmode=require` to the URL.
- **Port 3000 in use**: Run `npm run dev -- -p 3001` to use a different port.
- **Argon2 native build fails**: Ensure you have build tools (e.g. `build-essential` on Ubuntu, Xcode on macOS). Fallback to `npm install argon2 --build-from-source` if needed.
- **Missing env vars**: Copy `.env.example` to `.env` and fill in required values. The app will not start without `DATABASE_URL`.

## Docker (Local Dev)

Run PostgreSQL in Docker:

```bash
docker compose up -d db
```

Then set `DATABASE_URL=postgresql://postgres:postgres@localhost:5432/nextjs_saas` in `.env` and run `npm run db:setup` and `npm run dev`.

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
3. **Environment variables**: `DATABASE_URL`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`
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
6. **Environment**: `DATABASE_URL`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`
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

## Learn More

- [USER_GUIDE.md](USER_GUIDE.md) – Setup, TypeScript guide, patterns, CRUD
- [AGENTS.md](AGENTS.md) – Architecture and conventions
- [Next.js Docs](https://nextjs.org/docs)
- [Prisma Docs](https://www.prisma.io/docs)
- [Lucia Auth](https://lucia-auth.com)
