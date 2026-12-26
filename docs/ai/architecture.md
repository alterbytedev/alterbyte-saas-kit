---
read_when: Finding where something lives, adding files, types or data access
---

# Architecture

Next.js 16 App Router, React 19, TypeScript (strict), PostgreSQL with Prisma 7,
Better Auth, Tailwind 4 with shadcn/ui on Base UI, TanStack Query, Vitest, Playwright.

Several customers share one app (multi-tenant). Data belongs to a **tenant**.
Everyone is in one, as `admin` (shown as Tenant admin), `operator` or `viewer`: the
role decides which pages open, the tenant whose rows they show. A **super admin**
(`User.superAdmin`) runs the platform and sees no data of tenants. Only they create
tenants. Someone without one only reaches `/welcome`.

A super admin can switch multi-tenancy off. Then there is one tenant and everyone
who signs up is in it. It is the same code with one row: never write a second path. See [backend.md](./backend.md).

## Where things live

| Path | Holds |
| --- | --- |
| `src/app/` | Pages, layouts, route handlers |
| `src/app/dashboard/<feature>/` | One signed-in feature per folder |
| `src/app/api/` | Route handlers: `health`, `auth/[...all]`, `errors`, `tasks`, `notifications`, `webhooks/[sender]`, `payments/[stripe or xendit]`, `cron/[job]`, `analytics/vitals`, `openapi.json`, `platform/`, `sso/logout`, yours |
| `src/components/ui/` | Generic parts, exported from `index.ts`; charts in `ui/charts`, text editors in `ui/editor` |
| `src/components/layout/` | Page frame: `Page`, `ContentSection`, `SettingsSection`, sidebar, navbar, `QuickSearch` (Ctrl+K), `Notifications` (the bell) |
| `src/components/auth/`, `home/`, `providers/` | Parts of the sign-in pages, of the homepage, and what wraps the whole app |
| `src/components/dashboard/` | Parts of one feature: `platform/` for super admins, `tenant/` for the people of a tenant |
| `src/config/` | `env.ts` (checked settings), `background-tasks.ts` (all work that can go on in the background), `nav.ts` (every dashboard page with its permissions), `site.ts`, `auth-paths.ts`, `sso.ts` (the other website people can come from), `systems.ts` (other systems this app calls), `webhooks.ts` (messages it accepts), `cron.ts` (timed jobs), `payments.ts` (plans), `api-docs.ts` (routes in the API document), `home.ts` and `home-features.ts` (homepage) |
| `src/hooks/` | `useServerAction`, `useAutoSave`, `useServerTable`, `useBackgroundTasks`, `useInfiniteList`, `useLiveUpdates`, `useRefreshList`, `useCrudList`, `useToday`, `useDismissed` (closed for good, in this browser), and for layout `useMediaQuery` and `useElementWidth` |
| `src/lib/server/` | Server-only code |
| `src/lib/server/services/` | Business logic and database queries |
| `src/lib/validation/` | Zod schemas and the types made from them |
| `src/lib/forms.ts` | `parseForm` and `ActionResult`, for browser and server |
| `src/lib/dates.ts` | Days as text (`Day`): `addDays`, `addMonths`, `toDay`, names of days and months |
| `src/lib/files.ts`, `csv.ts`, `upload.ts` | Size and kind of a file, `parseCsv` and `downloadCsv`, `uploadFile` with progress |
| `src/lib/rich-text.ts` | What text with formatting can hold, and `getPlainText` |
| `src/lib/reorder.ts` | `moveItem`, for a list or board after a card moved |
| `src/lib/i18n/` | The texts in two languages |
| `src/lib/rbac/` | Everything about roles and permissions: what exists, the roles, and which role has what. Import from `@/lib/rbac` |
| `src/generated/prisma/` | Generated. Never edit |
| `prisma/` | `schema.prisma`, migrations, seed |
| `src/instrumentation.ts`, `src/instrumentation-client.ts` | Catch errors for the error log |
| `scripts/build-app.ts` | Builds, and packs source maps for the error log |
| `scripts/install-dev.sh`, `scripts/install-production.sh` | Set up a computer for development, or a server and every new version on it |
| `src/middleware.ts` | Has to stand next to `app`, or it does not run while developing. Sign-in redirect for `/dashboard`, CORS for `/api` |
| `next.config.ts` | Security headers for every page |
| `services/automation/` | Our Python service, a program of its own. Never imported here, see [other-systems.md](./other-systems.md) |
| `tests/unit`, `tests/component`, `tests/e2e` | Tests |

## Flow

```text
page or server action or route handler   checks access, checks input
  -> service in src/lib/server/services  decides and queries
    -> prisma from src/lib/server/prisma
```

- Pages, actions and handlers stay thin. Rules and queries go in services.
- `src/lib/server/prisma.ts` is the only Prisma client. Never create another.
- Start every new file in `src/lib/server` with `import "server-only";`. Files with server actions start with `"use server";` instead.
- Read settings from `env` in `src/config/env.ts`, not `process.env`. Add a new setting there and in `.env.example`.

## Server and client

- Client code gets data as props from a page, from a server action, or from an API route through the hooks.
- Components and hooks may import server actions, nothing else from `@/lib/server`. ESLint blocks the modules listed in `eslint.config.mjs` (add a new service there) and `server-only` stops the build for the rest. Fetch in the page and pass props.
- `@/lib/rbac` is safe in client code. What the signed-in person may do is only known on the server: `getPermissions` in `src/lib/server/permissions.ts`.

## Types and data

- Input types come from Zod: `z.infer<typeof schema>`. Entity types come from Prisma: `Prisma.ProjectGetPayload<object>`. Do not write either by hand.
- Avoid `any` and `!`. Use `unknown` and narrow it.
- IDs are `String @id @default(cuid())`. Models have `createdAt` and `updatedAt`.

| Type | Place |
| --- | --- |
| Entity, form or API input | `src/lib/validation/<resource>.ts` |
| Shared, not from the database | `src/lib/types.ts` |
| API response wrapper | `src/lib/api-types.ts` |
| Component props | The component's file |

Keep files under about 250 lines. Split by purpose, not by length alone.
