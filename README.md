# nextjs-saas-boilerplate-ts

A Next.js SaaS boilerplate with authentication, dashboard, and CRUD features. Built for enterprise-grade applications (Vercel, Linear, Stripe-style).

## Tech Stack

- **Framework**: Next.js 16 (App Router)
- **Database**: PostgreSQL + Prisma ORM
- **Auth**: Lucia + Argon2
- **UI**: TailwindCSS, shadcn/ui
- **Data**: TanStack Query, React Hook Form, Zod
- **Storage**: Cloudflare R2 (optional)

## Features

- **Auth**: Login, signup, logout with Lucia + Argon2. Role-based access (admin, user, editor, approval1, approval2)
- **Dashboard**: Vercel-style layout with sidebar, navbar, metric cards, activity table
- **Customers CRUD**: Full CRUD with Zod + React Hook Form
- **Products CRUD**: Full CRUD with Zod + React Hook Form
- **External API**: Server-side fetch from configurable REST API with optional Bearer token
- **Sample pages**: Protected routes for any user, editor-only, approval1-only
- **Admin**: User management, site config (signup toggle)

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
| `EXTERNAL_API_TOKEN` | No | Bearer token if API requires auth |

See [docs/EXTERNAL_API_TOKEN.md](docs/EXTERNAL_API_TOKEN.md) for external API setup.

## Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Start dev server |
| `npm run build` | Build for production |
| `npm run start` | Start production server |
| `npm run db:setup` | Push schema + seed (dev) |
| `npm run db:push` | Push schema only |
| `npm run db:seed` | Run seed |
| `npm test` | Unit tests (Vitest) |
| `npm run test:e2e` | E2E tests (Playwright) |
| `npm run generate:resource` | Scaffold new CRUD resource |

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
4. **Build command**: `prisma generate && prisma db push && prisma db seed && next build`
5. Deploy

---

### Render (Free)

1. Push repo to GitHub
2. [New Web Service](https://dashboard.render.com) → connect repo
3. **Runtime**: Node
4. **Build command**: `prisma generate && prisma db push && prisma db seed && npm run build`
5. **Start command**: `npm run start`
6. **Environment**: `DATABASE_URL`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`
7. Deploy

---

**First admin**: Set `ADMIN_EMAIL` and `ADMIN_PASSWORD` in your deploy env vars. The seed runs during build and creates the admin on first deploy. Remove or rotate these after first login if desired.

## Project Structure

```
src/
├── app/          # Routes (home, login, dashboard, api)
├── components/   # UI, layout, dashboard
├── lib/          # Server, validation, utils
└── config/       # Nav, site config
```

## Learn More

- [Next.js Docs](https://nextjs.org/docs)
- [Prisma Docs](https://www.prisma.io/docs)
- [Lucia Auth](https://lucia-auth.com)
