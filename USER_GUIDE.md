# User guide — nextjs-saas-boilerplate-ts

Hands-on reference for this Next.js SaaS stack: **Better Auth**, **Prisma**, **Route Handlers + services**, **shadcn/ui**, and optional **R2** / **Google OAuth**. For full architecture rules, see [AGENTS.md](./AGENTS.md).

**Stack:** Next.js (App Router), React, Tailwind, TanStack Query, React Hook Form, Zod, PostgreSQL, Prisma, Better Auth (Argon2).

---

## Quick start

**Requirements:** Node.js 20+ (see `.nvmrc` for the pinned major; CI uses Node 20 LTS), PostgreSQL, npm or pnpm.

```bash
cp .env.example .env
# Set DATABASE_URL and BETTER_AUTH_SECRET (min 32 chars).
# Generate secret: npx @better-auth/cli secret

npm install
npm run db:setup    # Prisma client + push + seed (or: db:generate, db:push, db:seed)
npm run dev         # http://localhost:3000
```

| Variable | Required | Notes |
|----------|----------|--------|
| `DATABASE_URL` | Yes | PostgreSQL URL |
| `BETTER_AUTH_SECRET` | Yes | Signing secret |
| `APP_URL` | No | Defaults to `http://localhost:3000` |
| `BETTER_AUTH_URL` | No | Defaults to `APP_URL` |
| `SMTP_*` | No | Without SMTP in dev, mail is logged |
| `R2_*` | No | File uploads — [Cloudflare R2](#12-adding-cloudflare-r2-storage) |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | No | [Google sign-in](#13-adding-google-sign-in) |
| `NEXT_PUBLIC_APP_URL` | No | Client / OAuth base URL in production |
| `EXTERNAL_API_URL` / `EXTERNAL_API_TOKEN` | No | Example external-data demo only |
| `ADMIN_EMAIL` / `ADMIN_PASSWORD` | No | Seed admin |

Example: `DATABASE_URL="postgresql://user:password@localhost:5432/mydb?schema=public"`

---

## Removing example features

The npm script **`remove:examples`** removes the **demo bundle** (example CRUD, R2 upload, external-data sample) under `/dashboard/example-features/*` and related APIs. When you are ready to drop it and build your own features, remove it from the project root:

```bash
npm run remove:examples
```

**What it does:** Deletes example app routes, API handlers, dashboard components, `product` / `customer` services and validation, Prisma `Product` and `Customer` models from `schema.prisma`, resets `src/config/nav.ts` to non-demo links, and trims docs touched by the script. The checklist is `scripts/remove-examples.ts`.

**After the script:** Apply the schema change to your database, then regenerate the Prisma client (migrate dev does both):

```bash
npx prisma migrate dev --name remove-examples
```

If you use `db push` instead of migrations in development: `npx prisma db push` then `npx prisma generate` as needed.

Commit the resulting diff when you are satisfied. The script prints the same migrate reminder when it finishes.

---

## Scope and product boundaries

This stack is a **production-style starter**: auth, dashboard, admin, CRUD patterns, optional R2 and OAuth. It is **not** a full commercial SaaS product out of the box.

| Area | Boundary |
|------|----------|
| **Billing** | No subscription, invoice, or payment-provider integration in the schema or routes. Add Stripe (or similar) and entitlements when you need paid plans. |
| **Multi-tenant data** | Demo **Product** / **Customer** APIs are **global** (any logged-in user can access a row by ID). For per-user or per-tenant isolation, add ownership fields and checks — see [§17 Multi-tenant and ownership](#17-multi-tenant-and-ownership). |

---

## 8. Quick reference

| Task | Where / pattern |
|------|-----------------|
| Any logged-in user (page) | `await requireAuth()` — dashboard layout already enforces auth |
| Role-gated page | `await requireRole(["admin"])` from `@/lib/server/auth` |
| API: auth + rate limit | `withAuthAndRateLimit` from `@/lib/server/api-helpers` |
| API: need `user` in handler | `withAuthUserAndRateLimit((req, user) => …)` |
| API: role + rate limit | `withRoleAndRateLimit(["admin"], (req, user) => …)` |
| Validate body | `parseBody(schema, body)` |
| Validate `[id]` | `validateCuid(id)` |
| List pagination query | `parsePagination(searchParams)` |
| Business logic | `src/lib/server/services/*.service.ts` — not in route files |
| Prisma | `@/lib/server/prisma` only; server code only |
| New CRUD | `npm run generate:resource <name>` then `npx prisma generate` + `db push` or migrate |
| Nav / sidebar | `src/config/nav.ts` → `dashboardNavItems` |
| Roles list | `ROLES` in `src/lib/validation/user.ts` |
| Toasts | `toast` from `sonner` |
| Destructive confirm | `ConfirmDialog` from `@/components/ui` |
| Remove demo bundle | [`remove:examples`](#removing-example-features) |

---

## Project structure

```
src/
├── app/                 # Routes (App Router)
│   ├── api/             # Route handlers
│   ├── dashboard/       # Protected app (layout uses auth)
│   ├── login/, signup/, home/
├── components/          # ui/, layout/, dashboard/, providers/
├── config/nav.ts        # Sidebar items
├── hooks/               # useCrudList, useCrudSingle, useCrudCreate, …
└── lib/
    ├── server/          # auth, prisma, api-helpers, rate-limit, r2, services/
    ├── validation/      # Zod + entity types
    ├── api.ts, api-types.ts, types.ts
```

| File / area | Role |
|-------------|------|
| `src/lib/server/auth.ts` | `getAuthUser`, `requireAuth`, `requireRole` |
| `src/lib/server/api-helpers.ts` | `withAuth*`, `withRole*`, `parseBody`, `parsePagination`, `validateCuid` |
| `src/lib/server/prisma.ts` | Singleton Prisma client |
| `src/lib/server/services/` | Services; route handlers stay thin |
| `src/app/dashboard/layout.tsx` | Dashboard shell + auth |

Generator: `scripts/generate-resource.ts` → `npm run generate:resource <name>`.

---

## 5. Implementation examples

### New page (role-gated)

1. Add `src/app/dashboard/my-feature/page.tsx`.
2. Call `requireRole([...])` at the top.
3. Add a nav row in `src/config/nav.ts`.

New role string? Follow [Adding a new role (end-to-end)](#adding-a-new-role-end-to-end) in [Navigation and sidebar](#7-adding-navigation-and-sidebar-items).

```tsx
import { requireRole } from "@/lib/server/auth";

export default async function MyFeaturePage() {
  const user = await requireRole(["editor", "admin"]);
  return (
    <div>
      <h1 className="text-2xl font-semibold">My Feature</h1>
      <p>Hello, {user.email}.</p>
    </div>
  );
}
```

| Need | Use |
|------|-----|
| Any logged-in user | `requireAuth()` |
| Admin only | `requireRole(["admin"])` |

Unauthorized → `/login` or `/dashboard?error=forbidden`.

### Page that fetches via TanStack Query

1. **API** `src/app/api/my-data/route.ts` — return `{ data }` on success.
2. **Client** component with `"use client"` + `useQuery` + `apiFetch`.
3. **Page** (RSC): `requireAuth()` and render the client.

```ts
import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/server/auth";

// Success shape must be { data }
export async function GET() {
  try {
    await requireAuth();
    return NextResponse.json({ data: [{ id: 1, title: "Item 1" }] });
  } catch {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
}
```

```tsx
"use client";
import { useQuery } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { apiFetch } from "@/lib/api";

async function fetchMyData() {
  return apiFetch<{ id: number; title: string }[]>("/api/my-data");
}

export function MyDataClient() {
  const { data, error, isLoading, isFetching } = useQuery({
    queryKey: ["my-data"],
    queryFn: fetchMyData,
  });
  if (isLoading || isFetching) {
    return (
      <div className="flex justify-center py-16">
        <Loader2 className="size-8 animate-spin text-muted-foreground" />
      </div>
    );
  }
  if (error) {
    return (
      <div className="rounded-xl border border-destructive/50 bg-destructive/10 p-6 text-sm">
        {error instanceof Error ? error.message : "Failed to fetch"}
      </div>
    );
  }
  return (
    <div className="space-y-4">
      {data?.map((item) => (
        <div key={item.id} className="rounded-lg border p-4">
          <p className="font-medium">{item.title}</p>
        </div>
      ))}
    </div>
  );
}
```

### New CRUD resource

```bash
npm run generate:resource product
npx prisma generate
npx prisma db push   # or migrate dev
```

That adds model, Zod schema, service, APIs, pages, form, and a nav entry. Customize as needed. Manual steps: [Adding features (consolidated)](#14-consolidated-guide-adding-features).

### Delete with confirmation (not `window.confirm`)

```tsx
const deleteMutation = useCrudDelete("customers");
const [confirmOpen, setConfirmOpen] = useState(false);

<>
  <Button variant="ghost" size="sm" onClick={() => setConfirmOpen(true)}>
    <Trash2 className="size-4 text-destructive" />
  </Button>
  <ConfirmDialog
    open={confirmOpen}
    onOpenChange={setConfirmOpen}
    title="Delete customer"
    description={`Remove ${customer.name}? This cannot be undone.`}
    confirmLabel="Delete"
    variant="destructive"
    onConfirm={() => deleteMutation.mutate(customer.id)}
  />
</>
```

`useCrudCreate` / `useCrudUpdate` / `useCrudDelete` toast success/error via Sonner.

### Search on list pages

```tsx
const [search, setSearch] = useState("");
const { data, total, ...rest } = useCrudList<Customer>("customers", {
  page: currentPage,
  pageSize: 10,
  sort: "createdAt",
  order: "desc",
  search: search || undefined,
});

<input
  type="search"
  placeholder="Search by name..."
  value={search}
  onChange={(e) => {
    setSearch(e.target.value);
    setCurrentPage(1);
  }}
/>
```

**DX:** Hooks `useCrudList` (supports `search`), `useCrudSingle`, `useCrudCreate`, `useCrudUpdate`, `useCrudDelete`. UI: `DataTable`, `FormField`, `CrudPageLayout`, `Pagination`, `Skeleton`, `ConfirmDialog`, `ErrorBoundary`.

**Examples in repo:** `/dashboard/example-features/*`, `/dashboard/admin`. Remove demos: [Removing example features](#removing-example-features) (`npm run remove:examples`).

---

## 6. Common patterns

### Server vs client components

| Server (default) | Client (`"use client"`) |
|------------------|-------------------------|
| Data fetch on server, `requireAuth` / `requireRole` | `useState`, `useQuery`, browser APIs |
| No hooks | Clicks, forms, interactivity |

### API route handlers

```ts
export const GET = withAuthAndRateLimit(async (request: NextRequest) => {
  return NextResponse.json({ data: true });
});
```

When the handler needs `user` (ownership, `user.id`):

```ts
export const GET = withAuthUserAndRateLimit(async (_request, user) => {
  return NextResponse.json({ userId: user.id });
});
```

Admin-only APIs:

```ts
export const GET = withRoleAndRateLimit(["admin"], async (_request, user) => {
  return NextResponse.json({ ok: true });
});
```

- No session → **401**. Wrong role → **403** `{ error: "Forbidden" }`.
- Add new role strings to `ROLES` in `src/lib/validation/user.ts` before using them ([checklist below](#adding-a-new-role-end-to-end)).

**IDOR:** Demo `products` / `customers` APIs are **global** (any authed user can access any row by id). For per-user data, add `userId` / `tenantId` and enforce in services on every query — see [Multi-tenant and ownership](#17-consolidated-guide-multi-tenant--ownership).

### Zod in handlers

```ts
const parsed = schema.safeParse(body);
if (!parsed.success) {
  return NextResponse.json(
    { error: parsed.error.errors[0]?.message ?? "Validation failed" },
    { status: 400 }
  );
}
// use parsed.data
```

Prefer `parseBody` from api-helpers where it fits.

### Prisma

- Import `@/lib/server/prisma`.
- Only in server code (RSC, Server Actions, route handlers, services).

### Dynamic route `params` (App Router)

`params` is a **Promise** — always await:

```ts
export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
}
```

---

## 7. Adding navigation and sidebar items

Config: **`src/config/nav.ts`** (`dashboardNavItems`). Rendered by `Sidebar.tsx`.

```ts
{
  href?: string;
  label: string;
  icon: LucideIcon;
  resource?: string;   // optional; used by generate:resource
  roles?: Role[];      // optional; omit = all authenticated users
  children?: NavItem[];
}
```

**Add a link:** import an icon from `lucide-react`, append an object to `dashboardNavItems`, create the page at `href`.

```ts
import { BarChart3 } from "lucide-react";
// …
{ href: "/dashboard/analytics", label: "Analytics", icon: BarChart3 },
```

**Role-only nav:** `roles: ["admin"]`. Canonical role values: `ROLES` in `src/lib/validation/user.ts`.

**Important:** `roles` on nav only **hides** the link. Always protect the route with `requireRole` / `requireAuth`.

### Adding a new role (end-to-end)

1. **Code:** Append the string to `ROLES` in `src/lib/validation/user.ts` (drives `Role` type and `roleSchema`).
2. **Data:** Set `user.role` in DB (admin UI, seed, Prisma Studio). No migration needed for a new string value on an existing string column.
3. **Page:** `await requireRole(["yourRole", "admin"])` in the RSC or layout.
4. **API:** `withRole` / `withRoleAndRateLimit` with the same roles.
5. **Nav:** `roles: ["yourRole", "admin"]` on the item.

| Layer | Action |
|--------|--------|
| Source of truth | `ROLES` in `user.ts` |
| Page | `requireRole` |
| API | `withRole*` |
| Nav | `roles` on `NavItem` |

---

## 9. TypeScript patterns (best practices)

**Zod first:** define schema, then `z.infer<typeof schema>`. App roles: import `Role` from `@/lib/validation/user` — do not hand-roll role unions.

**API shape:** Success `{ data: T }` or list `{ data: T[], total }`. Error `{ error: string }`. Use `apiFetch` / `apiFetchList` from `@/lib/api`.

**Props:** Prefer `type Props = { … }` over inline `{ x }: { x: X }`.

**Async:** Return `Promise<T>` from async functions, not `T`.

**Prisma types:** `Prisma.ModelGetPayload<{}>` from `@/generated/prisma` instead of duplicating DB shapes. Dates in JSON responses are ISO strings at runtime.

### TypeScript cheat sheet (JS → TS)

| Syntax | Meaning |
|--------|---------|
| `: Type` | Annotated type |
| `as Type` | Assertion |
| `<T>` | Generic |
| `?.` | Optional chaining |
| `string \| null` | Union |

Common errors: `Type 'X' is not assignable to 'Y'` → wrong value or add narrow check; `Object is possibly null` → `?.` or guard; async return → use `Promise<…>`.

---

## 10. Type definition placement guide

```mermaid
flowchart TD
    Start[New type needed] --> Q1{Backed by Prisma model?}
    Q1 -->|Yes| Validation[src/lib/validation/resource.ts]
    Q1 -->|No| Q2{Used in 2+ files?}
    Q2 -->|Yes| Q3{Cross-cutting?}
    Q2 -->|No| Local[Same file as component or config]
    Q3 -->|Yes| Shared[src/lib/types.ts]
    Q3 -->|No| Feature[src/lib/types/feature.ts or validation]
```

| Kind | Location |
|------|----------|
| CRUD entity | `src/lib/validation/{resource}.ts` |
| Form / API input | Same file as Zod schema (`z.infer`) |
| Shared, not Prisma | `src/lib/types.ts` |
| API wrapper | `src/lib/api-types.ts` |
| Component props | Same file as component |
| Config shape | Same file as config |

**Avoid:** Duplicating Prisma models by hand; random type files; inline props types for complex components.

---

## 12. Adding Cloudflare R2 storage

Optional uploads (avatars, documents). Helpers: **`src/lib/server/r2.ts`**.

| Env | Purpose |
|-----|---------|
| `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET_NAME` | Required when using R2 |
| `R2_PUBLIC_URL` | Optional; public base URL instead of presigned URLs |

| Helper | Use |
|--------|-----|
| `putObject(key, body, contentType?)` | Upload |
| `deleteObject(key)` | Delete |
| `getSignedUrlForKey(key, expiresIn?)` | Read URL |

Example route snippet: use `withAuthAndRateLimit`, read `FormData`, `putObject`, return `{ data: { key, url } }`. Reference: `src/app/api/upload/route.ts` and `example-features/upload` (removed by `remove:examples` if you delete demos).

**Security:** Validate keys (no `..`, allowed prefixes). R2 code is server-only.

---

## 13. Adding Google sign-in

Not on by default. Use **Better Auth** social provider: [Better Auth — Google](https://www.better-auth.com/docs/authentication/google).

1. Google Cloud OAuth **Web** client; redirect URI like `{APP_URL}/api/auth/callback/google`.
2. `.env`: `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`; align `APP_URL` / `NEXT_PUBLIC_APP_URL` with production.
3. Extend **`src/lib/server/better-auth.ts`** with `socialProviders.google` per docs.
4. Client: `signIn.social` from `src/lib/auth-client.ts` on login/signup UI.

Keep the client secret server-only; use HTTPS in production.

---

<span id="14-consolidated-guide-adding-features"></span>

## 14. Consolidated guide: adding features

### Generator (fastest)

```bash
npm run generate:resource product
npx prisma generate
npx prisma db push   # or migrate dev
```

Creates Prisma model, Zod schema, service, `/api/products` + `[id]`, list/create/edit pages, form, nav under example features. Run `npm run remove:examples` when you no longer need the demo bundle.

### Manual CRUD checklist

1. Model in `prisma/schema.prisma`
2. `src/lib/validation/{resource}.ts` (Zod + `Prisma.*GetPayload`)
3. `src/lib/server/services/{resource}.service.ts` (business logic)
4. `src/app/api/{resources}/route.ts` and `[id]/route.ts` (thin; use `withAuthAndRateLimit`, `parseBody`, `validateCuid`)
5. Dashboard pages + form component
6. `src/config/nav.ts`

**Responses:** `{ data }` or `{ data, total }`; errors `{ error }` with appropriate status.

**Hooks:** `useCrudList`, `useCrudSingle`, `useCrudCreate`, `useCrudUpdate`, `useCrudDelete` — match API resource name string.

### Protected pages

- **Any user:** dashboard layout already requires auth; add `src/app/dashboard/.../page.tsx` + nav.
- **Roles:** `await requireRole(["admin"])` and nav `roles: ["admin"]`. New role → [role checklist](#adding-a-new-role-end-to-end) in [Navigation and sidebar](#7-adding-navigation-and-sidebar-items).

### Reusable pieces

| Component | Use |
|-----------|-----|
| `DataTable` | Lists |
| `FormField` | Label + control + error |
| `CrudPageLayout` | Create/edit chrome |
| `Pagination` | List paging |

### File conventions

| What | Path pattern |
|------|----------------|
| Validation | `src/lib/validation/{resource}.ts` |
| Service | `src/lib/server/services/{resource}.service.ts` |
| API | `src/app/api/{resources}/route.ts`, `[id]/route.ts` |
| Pages | `src/app/dashboard/...` |
| Forms | `src/components/dashboard/{Resource}Form.tsx` |

Also see [docs/ADDING_FEATURES.md](./docs/ADDING_FEATURES.md).

---

<span id="15-consolidated-guide-api-reference"></span>

## 15. Consolidated guide: API reference

JSON only. **Auth:** cookie session (Better Auth); same-origin requests include credentials.

**Shape:** Success `{ data: T }` or `{ data: T[], total: number }`. Error `{ error: string }`.

Demo routes under `/api/products`, `/api/customers`, `/api/upload`, `/api/external-data` support **Example Features**; `npm run remove:examples` removes them.

### GET /api/health

No auth. `{ status: "ok" }`.

### POST /api/auth/logout

Clears session; redirects to `/login`.

### /api/products and /api/products/[id]

Authenticated + rate-limited (e.g. 100 req / 15 min per IP).

**GET list** query: `_start`, `_end`, `_sort` (e.g. `createdAt`, `name`), `_order` (`asc`/`desc`), `_search` (name contains).

**POST** body: `{ name, description? }`. **PUT/PATCH** same. **DELETE** → `{ data: null }` or 404.

### /api/customers and /api/customers/[id]

Same list params. Body includes `name`, `email`, `city`, `companyName`.

### GET /api/external-data

Auth. Server proxy to `EXTERNAL_API_URL`; optional `EXTERNAL_API_TOKEN` (Bearer). **Never expose the token to the client** — read only in server code (e.g. `src/lib/server/external-api.ts`). In production, set secrets in the host (Render, Vercel, etc.).

### POST /api/upload

Auth, multipart `file`, size/type limits. Needs R2 configured; otherwise **503**. Response `{ data: { key, url } }`.

### Error status codes

| Code | Typical cause |
|------|----------------|
| 400 | Validation / invalid CUID |
| 401 | Not authenticated |
| 403 | Wrong role |
| 404 | Not found |
| 429 | Rate limited |
| 500 | Server error |
| 503 | R2 (or similar) not configured |

---

<span id="16-consolidated-guide-architecture-overview"></span>

## 16. Consolidated guide: architecture overview

```mermaid
flowchart TB
    subgraph client [Client]
        Browser[Browser]
    end
    subgraph next [Next.js]
        MW[Middleware]
        Layout[Layout]
        Page[Page]
        RH[Route Handler]
        SA[Server Action]
    end
    subgraph server [Server]
        Service[Services]
        Auth[Auth]
        Prisma[Prisma]
    end
    DB[(PostgreSQL)]
    Browser --> MW --> Layout --> Page
    Page --> RH
    Page --> SA
    RH --> Auth
    SA --> Auth
    Auth --> Service
    RH --> Service
    Service --> Prisma --> DB
```

```mermaid
flowchart TB
    Root[Root layout]
    Root --> Query[QueryProvider]
    Root --> Toaster[Toaster]
    Query --> Dash[Dashboard layout]
    Dash --> Sidebar[Sidebar]
    Dash --> Navbar[Navbar]
    Dash --> Content[Page]
```

**CRUD flow:** Client hooks → route handler (`withAuthAndRateLimit`) → service → Prisma.

**Auth:** Login/signup server actions validate input, rate limit, Argon2 verify / hash, Better Auth session in DB, cookie set.

Folder layout matches [Project structure](#project-structure) above.

---

<span id="17-consolidated-guide-multi-tenant--ownership"></span>

## 17. Multi-tenant and ownership

Default demo models are **global**. For per-user rows:

1. **Schema:** `userId String` + `user User @relation(...)` + `@@index([userId])`.
2. **Service:** Every `findMany` / `findFirst` / `update` / `delete` includes `where: { userId }` (or `tenantId`).
3. **API:** Use `withAuthUserAndRateLimit`, pass `user.id` into service methods — avoid fetching `user` again inside a generic `withAuth` wrapper.

```ts
export const GET = withAuthUserAndRateLimit(async (_request, user) => {
  const { items, total } = await listProducts(options, user.id);
  return NextResponse.json({ data: items, total });
});
```

4. **Create:** `data: { ...fields, userId: user.id }`.

Optional: extend `createCrudService` with a `where` filter factory for generated CRUD.

---

<span id="18-consolidated-guide-prisma-relationships"></span>

## 18. Prisma one-to-many relationships

**1. Schema** — parent has `children Child[]`, child has `parentId` + `@relation`.

**2. Migrate / push** schema changes.

**3. Validation** — `src/lib/validation/child.ts` with Zod + `Prisma.ChildGetPayload`.

**4. Service + APIs** — list with `include: { parent: { select: { … } } }` as needed.

**5. Forms** — e.g. `useCrudList` on parents, `<select>` for foreign key.

**6. Tables** — column `cell` reads nested `relation.field`.

---

<span id="19-consolidated-guide-ai-prompting-guide"></span>

## 19. Consolidated guide: AI prompting guide

This repo includes `.cursorrules`, `AGENTS.md`, and `.cursor/rules/*.mdc`. Point assistants at those files; prefer **small, single-area** tasks.

**Do not** rip out Better Auth or replace the stack without a deliberate plan. Prefer extending `src/lib/server/better-auth.ts` and existing patterns.

**After Prisma edits:** run `npx prisma generate` and `db push` or `migrate dev` locally.

### Prompt templates (copy and edit)

**New CRUD resource**

```text
Add a CRUD resource [Name]. Follow .cursor/rules/create-crud.mdc.
- prisma/schema.prisma fields: [list]
- Add userId (or tenantId) for ownership unless this is intentionally global data.
- Zod in src/lib/validation, service in src/lib/server/services, thin routes with withAuthAndRateLimit and parseBody/validateCuid.
- Dashboard list + create/edit with shadcn/ui, DataTable, existing hooks.
```

**Non-CRUD feature**

```text
Build [description]. No new Prisma model unless necessary.
Use a server action or route handler calling code under src/lib/server/services; client UI in src/components/dashboard/...
Protect APIs with withAuthAndRateLimit. Match ui-components.mdc spacing and hierarchy.
```

**UI polish**

```text
Refactor [path]: align with ui-components.mdc — spacing (gap-4/gap-6), border-border, muted secondary text, hover states. Fix layout bugs without changing behavior.
```

**Debug**

```text
Error when [action]: [paste log]. Check troubleshooting.mdc and backend-security.mdc — await params in App Router, Zod errors, CUID validation, service-layer access rules.
```

---

## 20. Troubleshooting and deployment checks

**npm `ERESOLVE`:** use `package.json` `overrides` like the existing repo pattern; align peer versions.

**Before push / deploy:**

```bash
npm run ci:check
```

Covers install sanity, Prisma generate, ESLint, TypeScript, etc.

---

## Where to look next

| Doc | Purpose |
|-----|---------|
| [AGENTS.md](./AGENTS.md) | Full architecture and agent contract |
| [CONTRIBUTING.md](./CONTRIBUTING.md) | Local dev and workflow |
| [docs/ADDING_FEATURES.md](./docs/ADDING_FEATURES.md) | Short entry → [Adding features](#14-consolidated-guide-adding-features) |
| [Prisma docs](https://www.prisma.io/docs) | Schema and queries |
| [Next.js App Router](https://nextjs.org/docs/app) | Routing and RSC |
