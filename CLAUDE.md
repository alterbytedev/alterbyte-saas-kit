# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm run dev              # Start development server
npm run dev:e2e          # Start dev server with auth rate limiting disabled (for E2E)
npm run build            # Production build (migrates, generates Prisma, seeds, builds)
npm run lint             # ESLint
npm run typecheck        # TypeScript check (no emit)
npm run test             # Vitest unit tests (watch mode)
npm run test:coverage    # Vitest with coverage report
npm run test:e2e         # Playwright E2E tests (requires running server)
npm run check            # Full local quality gate (lint + typecheck + test + build)

# Database
npm run db:generate      # Generate Prisma client
npm run db:push          # Push schema changes (dev only)
npm run db:migrate       # Create and run migrations
npm run db:seed          # Seed initial data

# Scaffolding
npm run generate:spec <slug>       # Create spec template in docs/specs/<slug>/
```

Run a single test file: `npx vitest run tests/unit/your-file.test.ts`

## Architecture

**Stack:** Next.js 16 App Router · React 19 · TypeScript 5 (strict) · PostgreSQL + Prisma · Better Auth · TailwindCSS 4 + shadcn/ui · TanStack Query 5 · Vitest + Playwright

### Core Principles

- **Server-first:** Prefer Server Components and Server Actions; use client components only when interactivity requires it.
- **Strict TypeScript + Zod at all boundaries:** Validate external input with Zod; never use `any`.
- **No multi-tenancy built-in:** RBAC + per-user ownership handles isolation.

### Folder Layout

```
src/
├── app/              # Next.js App Router (pages, layouts, API routes)
├── components/       # UI: ui/ (shadcn primitives), layout/, dashboard/, auth/
├── config/           # env.ts (Zod-validated env), auth-paths.ts, nav.ts
├── lib/
│   ├── server/       # SERVER-ONLY — never import into client components
│   │   ├── better-auth.ts     # Auth configuration (Argon2)
│   │   ├── auth.ts            # getAuthUser(), session validation, role guards
│   │   ├── api-helpers.ts     # withAuth*, withRole*, withPermission*, parseBody
│   │   ├── services/          # Business logic (crud-factory, user.service, role.service)
│   │   ├── prisma.ts          # Singleton Prisma client
│   │   └── rate-limit.ts      # IP-based rate limiting
│   ├── rbac/
│   │   ├── permissions.ts     # Permission catalog (client-safe)
│   │   ├── role-permissions.ts# Static role→permission map + Role type (client-safe)
│   │   ├── checks.ts          # Sync helpers: roleHasPermission etc. (client-safe)
│   │   ├── role-cache.ts      # SERVER-ONLY: DB loader, React cache(), getPermissionsForRoleAsync
│   │   ├── ability.ts         # SERVER-ONLY: CASL defineAbilityFor()
│   │   └── index.ts           # Barrel (client-safe exports only)
│   └── validation/   # Shared Zod schemas
├── hooks/            # TanStack Query wrappers: use-crud-list, use-crud-single, use-crud-mutation
└── proxy.ts          # Security headers (CSP, HSTS), CORS middleware
```

### API Route Pattern

All API routes use helper decorators from `src/lib/server/api-helpers.ts`:

```ts
// withPermissionAndRateLimit wraps handler with auth + permission check + rate limit
export const GET = withPermissionAndRateLimit("resource:read", async (req, { user }) => {
  const items = await listItems(parsePagination(req.nextUrl.searchParams));
  return NextResponse.json({ data: items });
});
```

Use `parseBody(schema, body)` to validate request bodies. Never skip the permission/auth wrapper.


### Authentication

Better Auth handles sessions. In Server Components / Route Handlers, use `getAuthUser()` from `src/lib/server/auth.ts`. Use `requireAllPermissions(...perms)` to guard pages and `withPermission(perms, handler)` to guard API routes.

### RBAC

Roles and permissions are DB-driven (`Role`, `Permission`, `RolePermission` tables). The four built-in roles (`admin`, `manager`, `standard`, `viewer`) are seeded with `isSystem: true` and cannot be deleted. Admins can create custom roles in the UI at `/dashboard/admin/roles`.

**Import rules — critical for the Next.js bundle:**
- `@/lib/rbac` barrel exports **client-safe** exports only (static map, sync checks, types).
- `getPermissionsForRoleAsync` and `getCachedRolePermissions` live in `@/lib/rbac/role-cache` — **server-only**, import directly, never via the barrel.
- `defineAbilityFor` lives in `@/lib/rbac/ability` — **server-only**, same rule.
- Never import `role-cache` or `ability` from a Client Component or any file reachable by one.

```ts
// In server guards (auth.ts, api-helpers.ts, server actions):
import { getPermissionsForRoleAsync } from "@/lib/rbac/role-cache";

// In client components or shared code:
import { PERMISSIONS, PERMISSION_LABELS, roleHasPermission } from "@/lib/rbac";
```

### Environment Variables

Required: `DATABASE_URL`, `BETTER_AUTH_SECRET` (≥32 chars), `APP_URL`.  
Optional: SMTP (`SMTP_*`), Cloudflare R2 (`R2_*`), Google OAuth (`GOOGLE_*`).  
All env vars are validated at startup via `src/config/env.ts` — add new vars there first.

### Testing Conventions

- **Unit tests** (`tests/unit/`): business logic in `src/lib/server/services/` and utilities. Run with Vitest.
- **E2E tests** (`tests/e2e/`): full auth, CRUD, and RBAC flows via Playwright (Chromium only, single worker).
- Coverage is tracked for `src/lib/server/**`.

### Quality Gate

Before any PR: `npm run check` runs lint → typecheck → unit tests → build. CI runs both unit and E2E jobs.

### UI Rules

Read `docs/DESIGN_SYSTEM.md` before adding or changing any screen or component. It defines the tokens, sizes, page patterns and which component to use.

### Tailwind CSS Rules

- **Never use conflicting width constraints**: `max-w-[90vw] max-w-md` creates a conflict. Use `max-w-[min(90vw,28rem)]` for responsive clamping instead.
- **Use canonical CSS variable syntax** in Tailwind: `bg-(--var-name)/20` not `bg-[var(--var-name)]/20`. The arbitrary `var()` syntax triggers lint warnings.
- **Arbitrary values with CSS variables** must use the canonical form: `bg-(--var-name)/opacity` is valid; `bg-[var(--var-name)]/opacity` is not.

### Spec-Driven Development

Non-trivial features should have a spec. Use `npm run generate:spec <slug>` to scaffold `docs/specs/<slug>/`. See `docs/ADDING_FEATURES.md` for the full workflow.
