# User Guide: nextjs-saas-boilerplate-ts

This guide explains how to use nextjs-saas-boilerplate-ts to build your SaaS application. It is written for developers of all levels, including those new to TypeScript.

---

## Table of Contents

1. [Introduction](#1-introduction)
2. [TypeScript Quick Reference](#2-typescript-quick-reference-for-js-developers)
3. [Prerequisites and Setup](#3-prerequisites-and-setup)
4. [Project Structure Overview](#4-project-structure-overview)
5. [Implementation Examples](#5-implementation-examples)
6. [Common Patterns](#6-common-patterns)
7. [Adding Navigation and Sidebar Items](#7-adding-navigation-and-sidebar-items)
8. [Quick Reference](#8-quick-reference)
9. [TypeScript Patterns (Best Practices)](#9-typescript-patterns-best-practices)
10. [Type Definition Placement Guide](#10-type-definition-placement-guide)
11. [Where to Go Next](#11-where-to-go-next)
12. [Adding Cloudflare R2 Storage](#12-adding-cloudflare-r2-storage)
13. [Adding Google Sign-In](#13-adding-google-sign-in)
14. [Consolidated Guide: Adding Features](#14-consolidated-guide-adding-features)
15. [Consolidated Guide: API Reference](#15-consolidated-guide-api-reference)
16. [Consolidated Guide: Architecture Overview](#16-consolidated-guide-architecture-overview)
17. [Consolidated Guide: Multi-Tenant & Ownership](#17-consolidated-guide-multi-tenant--ownership)
18. [Consolidated Guide: Prisma Relationships](#18-consolidated-guide-prisma-relationships)
19. [Consolidated Guide: AI Prompting Guide](#19-consolidated-guide-ai-prompting-guide)
20. [Troubleshooting & Deployment Checks](#20-troubleshooting--deployment-checks)

---

## 1. Introduction

### What is this?

This is **nextjs-saas-boilerplate-ts**, a Next.js SaaS boilerplate designed for modern full-stack web applications. It provides a solid foundation with authentication, dashboard layout, CRUD operations, and API patterns so you can focus on building your product.

### Who is it for?

- Developers building SaaS products
- Teams that want enterprise-grade architecture (similar to Vercel, Linear, Stripe dashboards)
- Developers coming from JavaScript who are learning TypeScript

### Tech Stack

| Layer | Technology |
|-------|------------|
| Framework | Next.js 16 (App Router) |
| UI | React 19, TailwindCSS, shadcn/ui |
| Data / CRUD | TanStack Query, Route Handlers |
| Forms | React Hook Form |
| Auth | Lucia, Argon2 |
| Database | PostgreSQL, Prisma ORM |
| Validation | Zod |
| File Storage | Cloudflare R2 (optional) |

---

## 2. TypeScript Quick Reference (for JS Developers)

If you are used to JavaScript, TypeScript adds **type annotations** that help catch bugs early and improve editor support. This section covers syntax, how to read errors, and common patterns.

### JavaScript vs TypeScript

**What stays the same:** All JavaScript syntax works. Variables, functions, objects, arrays, async/await—everything you know from JS runs the same at runtime.

**What's added:** Types are checked at compile time. They help your editor autocomplete, catch typos, and prevent bugs before you run the code. Types are stripped away when the code is built—they don't exist at runtime.

If you know JavaScript, you already know most of TypeScript. The learning curve is mainly about reading and writing type annotations.

### Reading TypeScript Syntax

Here's a quick decoder for symbols you'll see in the codebase:

| Symbol | Meaning | Example |
|--------|---------|---------|
| `: Type` | "has type" | `const name: string` = name is a string |
| `as Type` | "treat as" (assertion) | `params.id as string` = I know this is a string |
| `<T>` | Generic type parameter | `useCrudList<Customer>` = this list holds Customers |
| `?` | Optional | `user?.name` = safe access; `id?: string` = id may be undefined |
| `|` | Union (or) | `string \| null` = string or null |
| `&` | Intersection (and) | `A & B` = has both A and B |
| `void` | Returns nothing | `function log(): void` |
| `Promise<T>` | Async returns T | `async function get(): Promise<User>` |

### Type Annotations

You add types after variable names or function parameters:

```ts
const name: string = "Alice";
function greet(id: string): void {
  console.log(id);
}
```

### Interfaces vs Types

Both describe object shapes. Use `interface` for objects you might extend; use `type` for unions or inferred shapes:

```ts
interface Customer {
  id: string;
  name: string;
}

type Role = "admin" | "user" | "editor";
```

### Type Assertions (`as`)

When you know more than TypeScript, use `as` to assert a type:

```ts
const id = params.id as string;  // params.id might be string | string[]
```

### Generics

Generics let you pass a type into a function or hook. Think of them as "type parameters":

```ts
useCrudList<Customer>("customers", { page, sort, order });  // data is Customer[]
useQuery<ExternalPost[]>({ queryKey: ["posts"], ... });  // data is ExternalPost[]
```

### Optional Chaining (`?.`)

Safely access nested properties that might be `null` or `undefined`:

```ts
const name = customer?.name;        // undefined if customer is null
const title = query?.data?.data?.title;  // Safe nested access
```

### Importing Types

Use `import type` when you only need types (they are removed at build time):

```ts
import type { Customer } from "@/lib/validation/customer";
```

### Understanding TypeScript Errors

When you see a red squiggle or an error in the terminal, here are the most common messages and how to fix them:

| Error | What it means | Fix |
|-------|---------------|-----|
| `Type 'X' is not assignable to type 'Y'` | You're passing the wrong type | Check the expected type; add a type assertion if you're sure |
| `Object is possibly 'null' or 'undefined'` | You're accessing a property that might not exist | Use optional chaining (`?.`) or add a null check |
| `Property 'X' does not exist on type 'Y'` | Typo or wrong type | Fix the property name or ensure the object has that property |
| `Expected X arguments, but got Y` | Wrong number of arguments | Add or remove arguments to match the function signature |
| `'X' is not assignable to parameter of type 'Y'` | Argument type mismatch | Pass the correct type or cast with `as` |

**Tip:** Hover over the underlined code in your editor to see the full error. The message often tells you exactly what TypeScript expected vs what you gave it.

### Common Mistakes and Fixes

| Mistake | Fix |
|---------|-----|
| Forgetting `await` on `params` in Next.js 15 | `params` is a Promise—use `const { id } = await params` |
| `async function get(): User` instead of `Promise<User>` | Async functions always return a Promise—use `Promise<User>` |
| Inline props: `({ user }: { user: User })` | Use a named type: `type Props = { user: User }; ({ user }: Props)` |
| Manual types that duplicate Prisma models | Use `Prisma.XGetPayload<{}>` so types stay synced with the database |
| API returns raw data, client expects `{ data }` | All APIs in this boilerplate return `{ data }` on success—parse accordingly |

### Common Gotcha: Next.js Route Params

In Next.js App Router, `params` in route handlers and dynamic segments is a **Promise**:

```ts
// In route handler: src/app/api/customers/[id]/route.ts
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;  // Must await!
  // ...
}
```

---

## 3. Prerequisites and Setup

### Requirements

- **Node.js** 18+ (20+ recommended)
- **PostgreSQL** database
- **npm** or **pnpm**

### Environment Variables

Copy `.env.example` to `.env` and configure:

```bash
cp .env.example .env
```

| Variable | Required | Description |
|----------|----------|-------------|
| `DATABASE_URL` | Yes | PostgreSQL connection string |
| `EXTERNAL_API_URL` | No | For external data page (e.g. JSONPlaceholder) |
| `EXTERNAL_API_TOKEN` | No | Bearer token if external API requires it |
| `R2_*` | No | Cloudflare R2 for file uploads |
| `ADMIN_EMAIL` / `ADMIN_PASSWORD` | No | Initial admin (production; set in Render/Vercel env) |
| `NEXT_PUBLIC_APP_URL` | No | App URL (e.g. `https://yourdomain.com`); used for OAuth redirect |
| `GOOGLE_REDIRECT_URI` | No | Override for Google OAuth callback (default: `{NEXT_PUBLIC_APP_URL}/login/google/callback`) |

Example `DATABASE_URL`:

```
DATABASE_URL="postgresql://user:password@localhost:5432/mydb?schema=public"
```

### Setup Commands

```bash
# Install dependencies
npm install

# Generate Prisma client and push schema to database
npx prisma generate
npx prisma db push
# Or use npm scripts: npm run db:generate && npm run db:push
# Full setup with seed: npm run db:setup

# Start development server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Sign up at `/signup` to create an account.

---

## 4. Project Structure Overview

```
src/
├── app/                    # Routes and pages
│   ├── dashboard/          # Dashboard pages (layout has requireAuth)
│   │   ├── layout.tsx      # Sidebar + Navbar, requireAuth
│   │   └── error.tsx       # Dashboard error boundary
│   ├── home/               # Marketing home
│   ├── login/              # Login page
│   ├── signup/             # Signup page
│   └── api/                # API route handlers
├── components/
│   ├── ui/                 # Primitives (Button, Input, DataTable, Skeleton, ConfirmDialog, ErrorBoundary)
│   ├── layout/             # Sidebar, Navbar
│   ├── dashboard/          # Dashboard-specific components
│   └── providers/          # QueryProvider
├── config/
│   └── nav.ts              # Sidebar nav items (config-driven)
├── hooks/                  # useCrudList, useCrudSingle, useCrudCreate, useCrudUpdate, useCrudDelete
└── lib/
    ├── server/             # Server-only (auth, prisma, api-helpers, rate-limit, r2)
    │   └── services/       # Business logic (product.service, customer.service, crud-factory)
    ├── validation/         # Zod schemas, CRUD entity types
    ├── types/              # Feature-specific shared types (e.g. external.ts)
    ├── api.ts              # apiFetch, apiFetchList (client)
    ├── api-types.ts        # ApiResponse type
    ├── types.ts            # Cross-cutting shared types (SiteConfig, UserSummary)
    └── utils.ts            # Utilities (cn, formatRelativeTime)

scripts/
└── generate-resource.ts    # Scaffold new CRUD resources (model, schema, service, API, pages, form)
```

### Key Files

| File | Purpose |
|------|---------|
| `src/lib/server/auth.ts` | Lucia auth, `validateRequest`, `requireAuth`, `requireRole` |
| `src/lib/server/auth-actions.ts` | Server actions: `login`, `signup`, `changePassword` |
| `src/lib/server/prisma.ts` | Single Prisma client instance |
| `src/lib/server/api-helpers.ts` | `withAuth`, `withAuthAndRateLimit`, `parseBody`, `parsePagination`, `validateCuid` |
| `src/lib/server/rate-limit.ts` | Rate limiting for auth and API routes |
| `src/lib/server/services/` | Business logic (product, customer, user services; crud-factory) |
| `src/config/nav.ts` | Dashboard sidebar nav items |
| `src/app/dashboard/layout.tsx` | Dashboard layout with auth check |
| `src/app/dashboard/error.tsx` | Dashboard error boundary |

For full architecture rules, see [AGENTS.md](./AGENTS.md).

---

## 5. Implementation Examples

### Example 1: New Page with Auth Roles

**Goal:** Create a page only accessible to `editor` or `admin` roles.

**Steps:**

1. Create the page at `src/app/dashboard/my-feature/page.tsx`
2. Call `requireRole(["editor", "admin"])` at the top
3. Add a sidebar link in `src/config/nav.ts`

**Code:**

```tsx
import { requireRole } from "@/lib/server/auth";

export default async function MyFeaturePage() {
  const user = await requireRole(["editor", "admin"]);

  return (
    <div>
      <h1 className="text-2xl font-semibold">My Feature</h1>
      <p>Hello, {user.email}. You have editor or admin access.</p>
    </div>
  );
}
```

**Variants:**

| Need | Use |
|------|-----|
| Any logged-in user | `requireAuth()` |
| Admin only | `requireRole(["admin"])` |
| Editor or Admin | `requireRole(["editor", "admin"])` |

If the user is not allowed, they are redirected to `/login` (not logged in) or `/dashboard?error=forbidden` (wrong role).

---

### Example 2: New Page with TanStack Query + API + Spinner

**Goal:** Fetch data from an API with loading and error states.

**Steps:**

1. Create an API route (or use an existing one)
2. Create a **client component** (needs `"use client"` for `useQuery`)
3. Use `useQuery` with `queryKey` and `queryFn`
4. Render loading spinner, error UI, and data

**1. API route** (`src/app/api/my-data/route.ts`):

```ts
import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/server/auth";

export async function GET() {
  try {
    await requireAuth();

    // Replace with your data source. APIs return { data } on success.
    const data = [{ id: 1, title: "Item 1" }, { id: 2, title: "Item 2" }];
    return NextResponse.json({ data });
  } catch {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
}
```

**2. Client component** (`src/components/dashboard/MyDataClient.tsx`):

```tsx
"use client";

import { useQuery } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { apiFetch } from "@/lib/api";

interface MyItem {
  id: number;
  title: string;
}

async function fetchMyData(): Promise<MyItem[]> {
  const data = await apiFetch<MyItem[]>("/api/my-data");
  return Array.isArray(data) ? data : [];
}

export function MyDataClient() {
  const { data, error, isLoading, isFetching } = useQuery({
    queryKey: ["my-data"],
    queryFn: fetchMyData,
  });

  const isProcessing = isLoading || isFetching;

  if (isProcessing) {
    return (
      <div className="flex justify-center py-16">
        <Loader2 className="size-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-xl border border-destructive/50 bg-destructive/10 p-6">
        <p className="font-medium text-destructive">Error</p>
        <p className="mt-2 text-sm">{error instanceof Error ? error.message : "Failed to fetch"}</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {data?.map((item) => (
        <div key={item.id} className="p-4 border rounded-lg">
          <p className="font-medium">{item.title}</p>
        </div>
      ))}
    </div>
  );
}
```

**3. Page** (`src/app/dashboard/my-data/page.tsx`):

```tsx
import { requireAuth } from "@/lib/server/auth";
import { MyDataClient } from "@/components/dashboard/MyDataClient";

export default async function MyDataPage() {
  await requireAuth();

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">My Data</h1>
      <MyDataClient />
    </div>
  );
}
```

---

### Example 3: Full CRUD (New Resource)

**Goal:** Add a new resource (e.g. "Products") with list, create, and edit pages.

**Fastest way – use the generator:**

```bash
npm run generate:resource product
npx prisma generate
npx prisma db push
```

This creates the Prisma model, Zod schema, **service** (via crud-factory), API routes, pages, form component, and nav entry. Customize the generated files as needed.

**Manual way – use the CRUD hooks and components:**

1. Add Prisma model, validation schema, and API routes (see [docs/ADDING_FEATURES.md](./docs/ADDING_FEATURES.md)).
2. Create the list page with `useCrudList`, `DataTable`, and `Pagination`.
3. Create page: `useCrudCreate` with `CrudPageLayout` and your form.
4. Edit page: `useCrudSingle` + `useCrudUpdate` with `CrudPageLayout`.
5. Add nav entry in `src/config/nav.ts`.

---

### Example 4: Delete Button with Confirmation

**Goal:** Add a Delete button using `useCrudDelete` with a confirmation dialog (not `window.confirm`).

Use the `ConfirmDialog` component and `useCrudDelete`. The CRUD mutation hooks automatically show success/error toasts via Sonner:

```tsx
const deleteMutation = useCrudDelete("customers");
const [confirmOpen, setConfirmOpen] = useState(false);

// In DataTable actions:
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

**Toast feedback:** `useCrudCreate`, `useCrudUpdate`, and `useCrudDelete` automatically call `toast.success()` or `toast.error()` on completion.

---

### Example 5: Search on List Page

**Goal:** Add a search input that filters the list by name.

`useCrudList` supports a `search` option. Pass it and the API will filter server-side:

```tsx
const [search, setSearch] = useState("");

const { data, total, ... } = useCrudList<Customer>("customers", {
  page: currentPage,
  pageSize: 10,
  sort: "createdAt",
  order: "desc",
  search: search || undefined,  // Filters by name (contains, case-insensitive)
});

// In JSX:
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

---

### Developer Experience

- **Generator:** `npm run generate:resource product` – scaffolds full CRUD (model, schema, service, API, pages, form, nav)
- **Hooks:** `useCrudList` (supports `search`), `useCrudSingle`, `useCrudCreate`, `useCrudUpdate`, `useCrudDelete`
- **Components:** `DataTable`, `FormField`, `CrudPageLayout`, `Pagination`, `Skeleton`, `ConfirmDialog`, `ErrorBoundary`
- **Feedback:** Sonner toasts (success/error); `ConfirmDialog` for destructive actions
- **Nav:** `src/config/nav.ts` – add items, use `roles` for role-gated links

See [docs/ADDING_FEATURES.md](./docs/ADDING_FEATURES.md) for details.

---

## 6. Common Patterns

### Server vs Client Components

| Use Server Components when... | Use Client Components when... |
|------------------------------|-------------------------------|
| Fetching data on the server | Using hooks (`useState`, `useQuery`, etc.) |
| Checking auth with `requireAuth` | Handling user interactions (clicks, forms) |
| No browser APIs needed | Using browser APIs |
| Default in App Router | Add `"use client"` at top of file |

### Auth in API Routes

Use `withAuthAndRateLimit` for CRUD routes (combines auth + rate limiting):

```ts
import { withAuthAndRateLimit } from "@/lib/server/api-helpers";

export const GET = withAuthAndRateLimit(async (request: NextRequest) => {
  // User is authenticated; rate limit checked
  const user = await requireAuth();  // if you need user in handler
  // ... your logic
});
```

For routes that only need auth (no rate limit), use `withAuth` from `@/lib/server/api-helpers`.

**Resource access:** The built-in products and customers APIs allow any authenticated user to access any record by ID (global list). For multi-tenant or per-user data, see [docs/MULTI_TENANT.md](./docs/MULTI_TENANT.md). Add a `userId` or `tenantId` to your model and enforce it in every service/API handler.

### Validation with Zod

Use `schema.safeParse()` and return 400 on failure:

```ts
const parsed = customerSchema.safeParse(body);

if (!parsed.success) {
  return NextResponse.json(
    { error: parsed.error.errors[0]?.message ?? "Validation failed" },
    { status: 400 }
  );
}

// Use parsed.data
```

### Prisma Access

- Import from `@/lib/server/prisma`
- Use only in server code (API routes, Server Actions, Server Components)
- Never import Prisma in client components

---

## 7. Adding Navigation and Sidebar Items

The dashboard sidebar is driven by a single config file. There is no separate sidebar config—add items to `src/config/nav.ts` and they appear in the sidebar automatically.

### Where It Lives

| File | Purpose |
|------|---------|
| `src/config/nav.ts` | Defines `dashboardNavItems`—the list of sidebar links |
| `src/components/layout/Sidebar.tsx` | Renders the sidebar from `dashboardNavItems` |
| `src/app/dashboard/layout.tsx` | Passes `userRole` to Sidebar for role filtering |

### NavItem Shape

Each item in `dashboardNavItems` has this shape:

```ts
{
  href?: string;        // URL path (omit when the item just holds nested links, e.g. the Example Features group)
  label: string;        // Display text, e.g. "Customers"
  icon: LucideIcon;     // Icon component from lucide-react
  resource?: string;    // Optional: used by generate:resource script (e.g. "customers")
  roles?: string[];     // Optional: show only to these roles (e.g. ["admin"])
  children?: NavItem[]; // Optional nested links (used by the Example Features group)
}
```

- **href, label, icon** – Required. The link path, display text, and icon.
- **resource** – Optional. Used when the link points to a CRUD resource; the scaffold script uses this.
- **roles** – Optional. If present, the item is shown only to users with one of these roles. If omitted, the item is visible to all authenticated users.
- **children** – Optional; the Example Features group nests the demo links under its own entry.

### How to Add a Nav Item

1. **Import an icon** from `lucide-react` (e.g. `BarChart3`, `FileText`).
2. **Add an object** to the `dashboardNavItems` array in `src/config/nav.ts`.
3. **Create the page** at the `href` path.

Example—add "Analytics" for all users:

```ts
// In src/config/nav.ts
import { BarChart3 } from "lucide-react";

export const dashboardNavItems: NavItem[] = [
  // ... existing items
  { href: "/dashboard/analytics", label: "Analytics", icon: BarChart3 },
];
```

Then create `src/app/dashboard/analytics/page.tsx`.

### Role-Based Visibility

To show an item only to certain roles, add the `roles` property:

```ts
{ href: "/dashboard/admin", label: "Administrator", icon: Shield, roles: ["admin"] }
```

**Available roles** are defined in `src/lib/validation/user.ts`:

```ts
export const ROLES = ["admin", "user", "editor", "approval1", "approval2"] as const;
```

The Sidebar filters items by comparing `userRole` (from the layout) with each item's `roles` array. If `roles` is omitted, the item is shown to everyone.

### Authorization: Hiding vs Protecting

**Important:** Hiding a link does not protect the page. Anyone can still access the URL directly.

| What | Purpose |
|------|---------|
| `roles` on nav item | Hides the link from users who don't have that role |
| `requireRole()` on page | Actually protects the page—redirects unauthorized users |

Always use `requireRole()` (or `requireAuth()`) at the top of the page to enforce access control:

```tsx
// src/app/dashboard/admin/page.tsx
export default async function AdminPage() {
  await requireRole(["admin"]);  // Redirects if not admin
  // ...
}
```

---

## 8. Quick Reference

| Task | File / Pattern |
|------|----------------|
| Auth check (any user) | `requireAuth()` from `@/lib/server/auth` |
| Role check | `requireRole(["admin", "editor"])` |
| API route with auth + rate limit | `withAuthAndRateLimit(handler)` from `@/lib/server/api-helpers` |
| Validate request body | `parseBody(schema, body)` – returns `{ success, data }` or `{ success: false, error }` |
| Validate `[id]` param | `validateCuid(id)` – returns `{ valid }` or `{ valid: false, error }` |
| Add API route | `src/app/api/[name]/route.ts` |
| Add service (business logic) | `src/lib/server/services/[name].service.ts` |
| Add nav item | `src/config/nav.ts` – add to `dashboardNavItems` |
| Add role-gated nav item | `src/config/nav.ts` – add `roles: ["admin"]` to item |
| Available roles | `ROLES` in `src/lib/validation/user.ts` |
| Generate CRUD resource | `npm run generate:resource <name>` |
| Add validation schema | `src/lib/validation/[name].ts` |
| Add Prisma model | `prisma/schema.prisma` then `npx prisma db push` |
| Toast notification | `toast.success("message")` or `toast.error("message")` from `sonner` |
| Confirmation dialog | `ConfirmDialog` from `@/components/ui` |

---

## 9. TypeScript Patterns (Best Practices)

This project follows these patterns for consistent, maintainable code.

### Schema-First Typing (Zod)

Define schemas first, then infer types. Don't write types manually when you can derive them:

```ts
// Define schema
const userSchema = z.object({
  email: z.string().email(),
});

// Infer type
type UserInput = z.infer<typeof userSchema>;
```

Benefits: runtime validation, automatic types, fewer bugs.

### Generic API Response

All APIs return a consistent wrapper:

```ts
type ApiResponse<T> = { data: T } | { error: string };
```

- Success: `{ data: item }` or `{ data: items, total }` for lists
- Error: `{ error: "message" }`

Use `apiFetch<T>` and `apiFetchList<T>` from `@/lib/api`—they handle parsing and throw on error.

### React Props Pattern

Use a named `Props` type instead of inline typing:

```tsx
// Prefer
type Props = {
  user: User;
};

export function UserCard({ user }: Props) { ... }

// Avoid
export function UserCard({ user }: { user: User }) { ... }
```

This improves readability and makes it easier to add or change props.

### Async Typing

Async functions always return a `Promise`. Type them correctly:

```ts
// Wrong
async function getUser(): User { ... }

// Correct
async function getUser(): Promise<User> { ... }
```

### Prisma Model Inference

Use Prisma's generated types instead of duplicating them manually:

```ts
import type { Prisma } from "@/generated/prisma";

type Product = Prisma.ProductGetPayload<{}>;

// With relations
type UserWithPosts = Prisma.UserGetPayload<{
  include: { posts: true };
}>;
```

Types stay synced with your database schema. Shared types (e.g. `UserSummary`, `SiteConfig`) live in `src/lib/types.ts`.

**Note:** API responses serialize `Date` to ISO strings. When using Prisma types for client-side API data, the runtime values for date fields will be strings.

---

## 10. Type Definition Placement Guide

When adding types for new features, put them in the right place so the codebase stays consistent and easy to maintain. This section explains where each kind of type belongs.

### Decision Tree

```mermaid
flowchart TD
    Start[New type needed] --> Q1{Backed by Prisma model?}
    Q1 -->|Yes| Validation[src/lib/validation/resource.ts]
    Q1 -->|No| Q2{Used in 2+ files?}
    Q2 -->|Yes| Q3{Cross-cutting?}
    Q2 -->|No| Local[Component or config file]
    Q3 -->|Yes| Shared[src/lib/types.ts]
    Q3 -->|No| Feature[src/lib/types/feature.ts or validation]
    Validation --> Export[Export entity + Input types]
```

### Placement Rules

| Type of data | Put it here | Import pattern |
|--------------|-------------|----------------|
| CRUD entity (has Prisma model) | `src/lib/validation/{resource}.ts` | `import type { Customer, CustomerInput } from "@/lib/validation/customer"` |
| Schema-derived input (form/API body) | Same file as validation | `z.infer<typeof schema>` |
| Shared across features (no Prisma) | `src/lib/types.ts` | `import type { UserSummary } from "@/lib/types"` |
| API response wrapper | `src/lib/api-types.ts` | Already exists |
| Component props | Same file as component | `type Props = { ... }` |
| Config shape | Same file as config | `config/nav.ts` → `NavItem` |
| Feature-specific, used in 2+ files | New file: `src/lib/types/{feature}.ts` or `src/lib/validation/{feature}.ts` | Depends on whether it has Zod schema |

### Step-by-Step Examples

**Example A: New CRUD resource (Product)**

Use the generator → types go in `validation/product.ts`. No extra steps.

```bash
npm run generate:resource product
```

**Example B: New feature (e.g. External API response)**

If the type is used in multiple files (e.g. API route + client component), create a dedicated file:

- With Zod schema: `src/lib/validation/external.ts` – define schema, export `z.infer` type
- Without Zod: `src/lib/types/external.ts` – export the interface/type

```ts
// src/lib/types/external.ts
export interface ExternalPost {
  id: number;
  title: string;
  body: string;
  userId: number;
}
```

**Example C: Component-only props**

Keep in the component file:

```tsx
type ProductFormProps = {
  product?: Product;
  onSubmit: (data: ProductInput) => void;
};

export function ProductForm({ product, onSubmit }: ProductFormProps) { ... }
```

### Anti-Patterns (What to Avoid)

| Avoid | Put it instead |
|-------|----------------|
| Defining types in `types.ts` when they belong to a resource | `validation/{resource}.ts` |
| Duplicating Prisma shapes manually | Use `Prisma.XGetPayload<{}>` |
| Putting types in random files | Follow the placement rules above |
| Inline `{ user: User }` for props | Use named `type Props = { user: User }` |

### Quick Reference

- **CRUD entity** → `src/lib/validation/{resource}.ts`
- **Shared/cross-cutting** → `src/lib/types.ts`
- **API wrapper** → `src/lib/api-types.ts`
- **Component props** → Same file
- **Feature-specific, shared** → `src/lib/types/{feature}.ts` (new file)

---

## 11. Where to Go Next

- **[AGENTS.md](./AGENTS.md)** – Architecture rules and conventions for this project
- **[docs/ADDING_FEATURES.md](./docs/ADDING_FEATURES.md)** – How to add CRUD resources and protected pages
- **[docs/API.md](./docs/API.md)** – API endpoints reference
- **[docs/ARCHITECTURE.md](./docs/ARCHITECTURE.md)** – Request flow, component hierarchy, auth flow
- **[docs/MULTI_TENANT.md](./docs/MULTI_TENANT.md)** – Ownership and multi-tenant patterns
- **[docs/RELATIONSHIPS.md](./docs/RELATIONSHIPS.md)** – One-to-many relationships
- **[CONTRIBUTING.md](./CONTRIBUTING.md)** – Dev setup, conventions, workflow
- **[§12. Adding Cloudflare R2 Storage](#12-adding-cloudflare-r2-storage)** – File storage with R2 (put, delete, presigned URLs)
- **[§13. Adding Google Sign-In](#13-adding-google-sign-in)** – Enable sign-in/sign-up with Google OAuth
- **Existing examples** – Study `/dashboard/example-features/customers`, `/dashboard/example-features/products`, `/dashboard/example-features/upload`, `/dashboard/example-features/external-data`, `/dashboard/example-features/samples/any-user`, `/dashboard/admin`. Run `npm run remove:examples` to delete the demo bundle when you no longer need it.
- **Documentation** – [Prisma](https://www.prisma.io/docs), [Next.js App Router](https://nextjs.org/docs/app)

---

## 12. Adding Cloudflare R2 Storage

This section explains how to add Cloudflare R2 storage to your app. R2 is S3-compatible; the boilerplate provides a client and **built-in helpers** for upload, delete, and presigned URLs.

### When to Use It

Use R2 for optional file storage: user uploads, avatars, documents, or any binary assets.

### Environment Variables

Configure R2 in `.env` (see [.env.example](.env.example)):

| Variable | Required | Description |
|----------|----------|-------------|
| `R2_ACCOUNT_ID` | Yes (for R2) | Cloudflare account ID |
| `R2_ACCESS_KEY_ID` | Yes (for R2) | R2 API token access key |
| `R2_SECRET_ACCESS_KEY` | Yes (for R2) | R2 API token secret |
| `R2_BUCKET_NAME` | Yes (for R2) | Bucket name |
| `R2_PUBLIC_URL` | No | Base URL for public access; when set, `getSignedUrlForKey` returns this instead of a presigned URL |

If any of the first four are missing, the R2 helpers throw `"R2 is not configured"`.

### Built-in Helpers

**[src/lib/server/r2.ts](src/lib/server/r2.ts)** exports:

| Helper | Purpose |
|--------|---------|
| `putObject(key, body, contentType?)` | Upload a file. Returns the key. |
| `deleteObject(key)` | Delete a file by key. |
| `getSignedUrlForKey(key, expiresIn?)` | Get a readable URL. If `R2_PUBLIC_URL` is set, returns public URL; otherwise returns presigned URL (default 1 hour). |

**Usage in an API route:**

```ts
import { putObject, getSignedUrlForKey } from "@/lib/server/r2";
import { withAuthAndRateLimit } from "@/lib/server/api-helpers";

export const POST = withAuthAndRateLimit(async (request: NextRequest) => {
  const formData = await request.formData();
  const file = formData.get("file");
  if (!file || !(file instanceof File)) {
    return NextResponse.json({ error: "No file" }, { status: 400 });
  }
  const key = `uploads/${Date.now()}-${file.name}`;
  const buffer = Buffer.from(await file.arrayBuffer());
  await putObject(key, buffer, file.type);
  const url = await getSignedUrlForKey(key);
  return NextResponse.json({ data: { key, url } });
});
```

### Example Upload Page

The boilerplate includes a **File Upload** example under `/dashboard/example-features/upload` using `FileUploadExample` and `/api/upload`. See [src/app/dashboard/example-features/upload/page.tsx](src/app/dashboard/example-features/upload/page.tsx) and [src/app/api/upload/route.ts](src/app/api/upload/route.ts). Run `npm run remove:examples` to strip this feature once you've built your own storage flow.

### Security and Conventions

- **Validate keys** – Reject keys containing `..`; restrict to allowed prefixes (e.g. `uploads/`).
- **Auth** – Use `withAuthAndRateLimit` or `requireAuth()` in upload/delete routes.
- **Server-only** – R2 helpers are in `src/lib/server/r2.ts`; never expose credentials to the client.

### Quick Reference

| Operation | Helper | Notes |
|-----------|--------|--------|
| Upload | `putObject(key, body, contentType?)` | Body: `Buffer`, `Uint8Array`, or `string` |
| Delete | `deleteObject(key)` | Key required |
| Get URL | `getSignedUrlForKey(key, expiresIn?)` | Public URL if `R2_PUBLIC_URL` set; else presigned |

---

## 13. Adding Google Sign-In

This section explains how to enable sign-in and sign-up with Google OAuth. The boilerplate does not implement this by default—you add it when you need social authentication. Lucia v3 works with [Arctic](https://arcticjs.dev/) for OAuth 2.0 (PKCE, state, token exchange).

### When to Use It

Use Google OAuth for social sign-in alongside or instead of email/password. Benefits: no password management, faster onboarding, and trusted identity from Google.

### Prerequisites

- **Google Cloud Console:** Create OAuth 2.0 credentials (Web application type)
- **Authorized redirect URI:** Add `http://localhost:3000/login/google/callback` for development, and your production URL (e.g. `https://yourdomain.com/login/google/callback`) for production
- **Scopes:** Request `openid`, `profile`, and `email` for user profile and email

### Environment Variables

Configure Google OAuth in `.env` (see [.env.example](.env.example)):

| Variable | Required | Description |
|----------|----------|-------------|
| `GOOGLE_CLIENT_ID` | Yes (for Google OAuth) | OAuth client ID from Google Cloud Console |
| `GOOGLE_CLIENT_SECRET` | Yes (for Google OAuth) | OAuth client secret |
| `GOOGLE_REDIRECT_URI` | No | Override redirect URI (default: `{NEXT_PUBLIC_APP_URL}/login/google/callback` or `http://localhost:3000/login/google/callback`) |

### Install Arctic

```bash
npm install arctic
```

### Database Schema Changes

Update the User model in [prisma/schema.prisma](prisma/schema.prisma):

- Add `googleId String? @unique @map("google_id")` – nullable, unique (identifies users who signed in with Google)
- Make `passwordHash` optional: `passwordHash String? @map("password_hash")` – OAuth-only users have no password

Run `npx prisma db push` or create a migration.

### Update Lucia Types

In [src/lib/server/auth.ts](src/lib/server/auth.ts), extend `DatabaseUserAttributes` in the `declare module "lucia"` block:

```ts
DatabaseUserAttributes: {
  email: string;
  role: string;
  passwordHash: string | null;
  googleId: string | null;
};
```

### Create Google OAuth Module

Create `src/lib/server/oauth.ts` (server-only):

```ts
import { Google } from "arctic";

const redirectUri =
  process.env.GOOGLE_REDIRECT_URI ??
  (typeof window === "undefined"
    ? `${process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000"}/login/google/callback`
    : "");

export const google = new Google(
  process.env.GOOGLE_CLIENT_ID ?? "",
  process.env.GOOGLE_CLIENT_SECRET ?? "",
  redirectUri
);
```

Set `NEXT_PUBLIC_APP_URL` in production (e.g. `https://yourdomain.com`) so the callback URL is correct.

### Route: Generate Authorization URL

Create `src/app/login/google/route.ts`:

- Call `generateState()` and `generateCodeVerifier()` from Arctic
- Call `google.createAuthorizationURL(state, codeVerifier, ["openid", "profile", "email"])`
- Store `google_oauth_state` and `google_code_verifier` in HTTP-only cookies (10 min, `sameSite: "lax"`, `secure` in production)
- Redirect to `url.toString()`

**Example:**

```ts
// src/app/login/google/route.ts
import { generateState, generateCodeVerifier } from "arctic";
import { google } from "@/lib/server/oauth";
import { cookies } from "next/headers";

export async function GET(): Promise<Response> {
  const state = generateState();
  const codeVerifier = generateCodeVerifier();
  const url = google.createAuthorizationURL(state, codeVerifier, [
    "openid",
    "profile",
    "email",
  ]);

  const cookieStore = await cookies();
  cookieStore.set("google_oauth_state", state, {
    path: "/",
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    maxAge: 60 * 10,
    sameSite: "lax",
  });
  cookieStore.set("google_code_verifier", codeVerifier, {
    path: "/",
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    maxAge: 60 * 10,
    sameSite: "lax",
  });

  return new Response(null, {
    status: 302,
    headers: { Location: url.toString() },
  });
}
```

### Route: Handle Callback

Create `src/app/login/google/callback/route.ts`:

- Read `code` and `state` from the URL; `storedState` and `codeVerifier` from cookies
- Validate `state === storedState`
- Call `google.validateAuthorizationCode(code, codeVerifier)`
- Use `decodeIdToken(tokens.idToken())` from Arctic to get `sub` (Google user ID), `email`, and `name`
- Look up user by `googleId` (or by `email` if you support account linking)
- If user exists: create session with `auth.createSession()`, set session cookie, redirect to `/dashboard`
- If new user: check `isSignupEnabled()`; if disabled, redirect to `/login?error=signup_disabled`
- Create user with `googleId`, `email`, `role: "user"`, `passwordHash: null`
- Create session and redirect to `/dashboard`

**Example flow:**

```ts
// src/app/login/google/callback/route.ts (simplified)
import { auth } from "@/lib/server/auth";
import { google } from "@/lib/server/oauth";
import { prisma } from "@/lib/server/prisma";
import { isSignupEnabled } from "@/lib/server/site-config";
import { cookies } from "next/headers";
import { decodeIdToken } from "arctic";
import { OAuth2RequestError } from "arctic";
import { randomUUID } from "node:crypto";

export async function GET(request: Request): Promise<Response> {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  const cookieStore = await cookies();
  const storedState = cookieStore.get("google_oauth_state")?.value ?? null;
  const codeVerifier = cookieStore.get("google_code_verifier")?.value ?? null;

  if (!code || !state || !storedState || !codeVerifier || state !== storedState) {
    return new Response(null, { status: 400 });
  }

  try {
    const tokens = await google.validateAuthorizationCode(code, codeVerifier);
    const claims = decodeIdToken(tokens.idToken());
    const googleId = claims.sub as string;
    const email = (claims.email as string) ?? "";
    const name = (claims.name as string) ?? email;

    const existingUser = await prisma.user.findUnique({
      where: { googleId },
    });

    if (existingUser) {
      const session = await auth.createSession(existingUser.id, {});
      const sessionCookie = auth.createSessionCookie(session.id);
      cookieStore.set(sessionCookie.name, sessionCookie.value, sessionCookie.attributes);
      return new Response(null, {
        status: 302,
        headers: { Location: "/dashboard" },
      });
    }

    const signupAllowed = await isSignupEnabled();
    if (!signupAllowed) {
      return new Response(null, {
        status: 302,
        headers: { Location: "/login?error=signup_disabled" },
      });
    }

    const userId = randomUUID();
    await prisma.user.create({
      data: {
        id: userId,
        email: email.toLowerCase().trim() || `google-${googleId}@placeholder.local`,
        role: "user",
        passwordHash: null, // OAuth-only users; schema must have passwordHash as optional
        googleId,
      },
    });

    const session = await auth.createSession(userId, {});
    const sessionCookie = auth.createSessionCookie(session.id);
    cookieStore.set(sessionCookie.name, sessionCookie.value, sessionCookie.attributes);
    return new Response(null, {
      status: 302,
      headers: { Location: "/dashboard" },
    });
  } catch (e) {
    if (e instanceof OAuth2RequestError) {
      return new Response(null, { status: 400 });
    }
    return new Response(null, { status: 500 });
  }
}
```

**Note:** If you have not yet made `passwordHash` optional in the schema, use a placeholder value (e.g. empty string) for OAuth-only users until you apply the schema change.

### Update Login and Signup Forms

Add a "Sign in with Google" button to [src/components/auth/login-form.tsx](src/components/auth/login-form.tsx):

```tsx
import Link from "next/link";

// In the form, before or after the email/password fields:
<Link href="/login/google">
  <Button variant="outline" type="button" className="w-full">
    Sign in with Google
  </Button>
</Link>
```

Add the same "Sign up with Google" link to the signup page. Both use the same route `/login/google`—the callback creates a user on first sign-in.

### OAuth Flow Diagram

```mermaid
sequenceDiagram
    participant User
    participant App
    participant Google

    User->>App: Click "Sign in with Google"
    App->>App: Generate state + codeVerifier
    App->>App: Store in cookies
    App->>Google: Redirect to auth URL
    User->>Google: Sign in / consent
    Google->>App: Redirect with code + state
    App->>App: Validate state
    App->>Google: Exchange code for tokens
    Google->>App: Tokens + id_token
    App->>App: Decode id_token, get user
    App->>App: Find or create user
    App->>App: Create session
    App->>User: Redirect to /dashboard
```

### Security and Conventions

- **State + PKCE:** Always validate state and use the code verifier to prevent CSRF and code interception
- **Cookies:** HTTP-only, `secure` in production, `sameSite: "lax"`
- **Signup disabled:** Block new OAuth user creation when `isSignupEnabled()` is false
- **Account linking (optional):** If the same email exists with a password, you can link Google to that account or show an error—document as an advanced topic

### Quick Reference

| Step | File / Action |
|------|---------------|
| Env vars | `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` |
| Install | `npm install arctic` |
| Schema | Add `googleId`, make `passwordHash` optional |
| OAuth module | `src/lib/server/oauth.ts` |
| Auth route | `src/app/login/google/route.ts` |
| Callback route | `src/app/login/google/callback/route.ts` |
| UI | Add "Sign in with Google" to login/signup forms |
# Adding New Features

This guide explains how to add new CRUD resources and protected pages to nextjs-saas-boilerplate-ts quickly.

For TypeScript patterns, nav/sidebar setup, and authorization roles, see [USER_GUIDE.md](../USER_GUIDE.md).

---

## Quick Start: New CRUD Resource

Use the generator to scaffold a full CRUD resource in one command:

```bash
npm run generate:resource product
```

This creates:

- Prisma model (`Product` with `name`, `description`)
- Zod schema (`src/lib/validation/product.ts`)
- API routes (`/api/products`, `/api/products/[id]`)
- Pages (list, create, edit)
- Form component
- Sidebar nav entry under the Example Features submenu (shows up at `/dashboard/example-features/*`)

Once you replace the demo flows, run `npm run remove:examples` to delete the bundled pages, APIs, services, and docs related to the Example Features bundle.

**Next steps:**

1. Run `npx prisma generate`
2. Run `npx prisma db push` (or `npx prisma migrate dev`)
3. Customize the generated files (add fields, change validation, etc.)

---

## Manual: New CRUD Resource

If you prefer to build from scratch or the generator doesn't fit your needs:

### Checklist

1. **Prisma model** – Add to `prisma/schema.prisma`
2. **Validation** – Create `src/lib/validation/{resource}.ts`
3. **API routes** – `src/app/api/{resources}/route.ts` and `[id]/route.ts`
4. **Pages** – List, create, edit
5. **Form component** – `src/components/dashboard/{Resource}Form.tsx`
6. **Nav** – Add to `src/config/nav.ts`

### 1. Prisma Model

```prisma
model Product {
  id          String   @id @default(cuid())
  name        String
  description String?
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt
}
```

### 2. Validation Schema

Use schema-first typing: define the Zod schema, infer input types with `z.infer`, and use Prisma for entity types:

```ts
// src/lib/validation/product.ts
import { z } from "zod";
import type { Prisma } from "@/generated/prisma";

export const productSchema = z.object({
  name: z.string().min(1, "Name is required"),
  description: z.string().optional(),
});

export type ProductInput = z.infer<typeof productSchema>;
export type Product = Prisma.ProductGetPayload<{}>;
```

### 3. API Routes

Use `withAuth` and `parseBody` from `@/lib/server/api-helpers` to reduce boilerplate. See `src/app/api/customers/` for the pattern.

**API response format:** All routes return a consistent wrapper. On success: `{ data: item }` or `{ data: items, total }` for lists. On error: `{ error: "message" }`.

```ts
// Single item
return NextResponse.json({ data: item });

// List
return NextResponse.json({ data: items, total });

// Error
return NextResponse.json({ error: "Not found" }, { status: 404 });
```

### 4. Pages and Hooks

- **List:** `useCrudList("products", { page, pageSize, sort, order })` – expects API to return `{ data, total }`
- **Create:** `useCrudCreate("products", { redirectTo: "/dashboard/example-features/products" })`
- **Edit:** `useCrudSingle("products", id)` + `useCrudUpdate("products", id, { redirectTo: "..." })` – expects API to return `{ data }`

The `apiFetch` and `apiFetchList` helpers in `@/lib/api` parse the standard response format and throw on error.

### 5. Nav Config

Add to `src/config/nav.ts` (nest under Example Features):

```ts
{ href: "/dashboard/example-features/products", label: "Products", icon: Package, resource: "products" },
```

Import `Package` from `lucide-react` if needed. For role-gated links, add `roles: ["admin"]`. See [USER_GUIDE.md](../USER_GUIDE.md#7-adding-navigation-and-sidebar-items) for the full nav/sidebar guide.

---

## New Protected Page

### Any logged-in user

1. Create the page at `src/app/dashboard/my-feature/page.tsx`
2. The dashboard layout already calls `requireAuth()`, so all dashboard routes are protected
3. Add a nav entry in `src/config/nav.ts`

### Role-restricted (e.g. admin only)

1. Call `requireRole(["admin"])` at the top of the page (or in a nested layout)
2. Add nav entry with `roles: ["admin"]` so only admins see it

```ts
// src/app/dashboard/admin/page.tsx
import { requireRole } from "@/lib/server/auth";

export default async function AdminPage() {
  const user = await requireRole(["admin"]);
  return <div>Admin panel for {user.email}</div>;
}
```

```ts
// In nav.ts – only admins see this link
{ href: "/dashboard/admin", label: "Administrator", icon: Shield, roles: ["admin"] },
```

---

## Reusable Components

| Component | Use |
|-----------|-----|
| `DataTable` | List pages with columns, loading, empty state |
| `FormField` | Label + input + error in forms |
| `CrudPageLayout` | Back link + title + error for create/edit pages |
| `Pagination` | Prev/Next with "Showing X of Y" |

Use named `Props` types for component props (e.g. `type ProductFormProps = { ... }`). See [USER_GUIDE.md](../USER_GUIDE.md#9-typescript-patterns-best-practices) for TypeScript patterns.

---

## File Conventions

| Type | Location |
|------|----------|
| Validation | `src/lib/validation/{resource}.ts` |
| API routes | `src/app/api/{resources}/route.ts`, `[id]/route.ts` |
| Dashboard pages | `src/app/dashboard/example-features/{resources}/` |
| Form components | `src/components/dashboard/{Resource}Form.tsx` |
| Nav config | `src/config/nav.ts` |
| Shared types | `src/lib/types.ts` (Prisma-inferred types) |
| API types | `src/lib/api-types.ts` (`ApiResponse<T>`) |
| Type definitions | See [USER_GUIDE.md §11](../USER_GUIDE.md#11-type-definition-placement-guide) – placement guide |
# API Reference

All API routes return JSON. Success: `{ data: T }` or `{ data: T[], total: number }`. Error: `{ error: string }`.

Authentication: Cookie-based session (Lucia). Include credentials for same-origin requests.

> Products, Customers, External Data, and File Upload APIs power the Example Features pages under `/dashboard/example-features`. Run `npm run remove:examples` to delete the bundled demo (nav, pages, APIs, services, docs) once you build your own experience.

## Health

### GET /api/health

No auth required.

**Response:** `{ status: "ok" }`

---

## Auth

### POST /api/auth/logout

Invalidates the current session and redirects to `/login`.

---

## Products

Base path: `/api/products`

All product endpoints require authentication and are rate-limited (100 req/15 min per IP).

### GET /api/products

List products with pagination and sort.

**Query params:**
| Param | Type | Default | Description |
|-------|------|---------|-------------|
| _start | number | 0 | Skip (offset) |
| _end | number | 10 | End index (take = _end - _start) |
| _sort | string | createdAt | Sort field (createdAt, name) |
| _order | string | desc | asc or desc |
| _search | string | - | Filter by name (contains, case-insensitive) |

**Response:** `{ data: Product[], total: number }`

### POST /api/products

Create a product.

**Body:** `{ name: string, description?: string }`

**Response:** `{ data: Product }`

### GET /api/products/[id]

Get a single product. `id` must be a valid CUID.

**Response:** `{ data: Product }` or 404

### PUT /api/products/[id]

Update a product.

**Body:** `{ name: string, description?: string }`

**Response:** `{ data: Product }` or 404

### PATCH /api/products/[id]

Alias for PUT.

### DELETE /api/products/[id]

Delete a product.

**Response:** `{ data: null }` or 404

---

## Customers

Base path: `/api/customers`

Same auth and rate limits as products.

### GET /api/customers

List customers. Supports _start, _end, _sort, _order, _search (by name).

**Response:** `{ data: Customer[], total: number }`

### POST /api/customers

Create a customer.

**Body:** `{ name: string, email: string, city: string, companyName: string }`

**Response:** `{ data: Customer }`

### GET /api/customers/[id]

Get a single customer.

**Response:** `{ data: Customer }` or 404

### PUT /api/customers/[id]

Update a customer.

**Response:** `{ data: Customer }` or 404

### DELETE /api/customers/[id]

Delete a customer.

**Response:** `{ data: null }` or 404

---

## External Data

### GET /api/external-data

Requires auth. Proxies to `EXTERNAL_API_URL` with optional `EXTERNAL_API_TOKEN` Bearer header. This endpoint is part of the Example Features demo and mirrors the data shown at `/dashboard/example-features/external-data`. See [docs/EXTERNAL_API_TOKEN.md](./EXTERNAL_API_TOKEN.md) for the sample configuration (removed by `npm run remove:examples`).

**Response:** `{ data: unknown }`

---

## File Upload

### POST /api/upload

Requires auth. Multipart form with `file` field. Max 5MB. Allowed: JPEG, PNG, WebP, PDF.

Requires R2 to be configured. Returns 503 if not configured. This endpoint supports the `/dashboard/example-features/upload` page powered by `FileUploadExample`. Run `npm run remove:examples` to drop this API when you no longer use the demo.

**Response:** `{ data: { key: string, url: string } }`

---

## Error Codes

| Status | Meaning |
|--------|---------|
| 400 | Validation error or invalid id format |
| 401 | Unauthenticated |
| 404 | Not found |
| 429 | Rate limited |
| 500 | Server error |
| 503 | Service not configured (e.g. R2) |
# Architecture Overview

## Request Flow

```mermaid
flowchart TB
    subgraph client [Client]
        Browser[Browser]
    end

    subgraph next [Next.js]
        MW[Middleware]
        RH[Route Handler]
        SA[Server Action]
        Layout[Layout]
        Page[Page]
    end

    subgraph server [Server Layer]
        Service[Service]
        Auth[Auth]
        Prisma[Prisma]
    end

    subgraph external [External]
        DB[(PostgreSQL)]
    end

    Browser --> MW
    MW --> Layout
    Layout --> Page
    Page --> RH
    Page --> SA
    RH --> Auth
    SA --> Auth
    Auth --> Service
    RH --> Service
    Service --> Prisma
    Prisma --> DB
```

> The Product Service node represents the demo CRUD service behind the Example Features bundle at `/dashboard/example-features`. Run `npm run remove:examples` to delete it along with the associated APIs and pages once you build your own features.

## Component Hierarchy

```mermaid
flowchart TB
    RootLayout[Root Layout]
    QueryProvider[QueryProvider]
    Toaster[Toaster]

    RootLayout --> QueryProvider
    RootLayout --> Toaster

    subgraph dashboard [Dashboard]
        DashLayout[Dashboard Layout]
        Sidebar[Sidebar]
        Navbar[Navbar]
        Content[Page Content]
    end

    QueryProvider --> DashLayout
    DashLayout --> Sidebar
    DashLayout --> Navbar
    DashLayout --> Content
```

## Auth Flow

```mermaid
sequenceDiagram
    participant User
    participant LoginForm
    participant AuthAction
    participant Lucia
    participant DB

    User->>LoginForm: Submit credentials
    LoginForm->>AuthAction: login(formData)
    AuthAction->>AuthAction: Rate limit check
    AuthAction->>AuthAction: Zod validate
    AuthAction->>DB: Find user by email
    AuthAction->>AuthAction: Argon2 verify
    AuthAction->>Lucia: createSession(userId)
    Lucia->>DB: Create session
    AuthAction->>LoginForm: Set session cookie
    AuthAction->>LoginForm: redirect /dashboard
```

## Data Flow (CRUD)

```mermaid
flowchart LR
    subgraph client [Client]
        ListPage[List Page]
        Form[Form]
        useCrudList[useCrudList]
        useCrudCreate[useCrudCreate]
    end

    subgraph api [API]
        Route[Route Handler]
        withAuth[withAuthAndRateLimit]
    end

    subgraph server [Server]
        Service[Example Product Service]
        Prisma[Prisma]
    end

    ListPage --> useCrudList
    Form --> useCrudCreate
    useCrudList --> Route
    useCrudCreate --> Route
    Route --> withAuth
    withAuth --> Service
    Service --> Prisma
```

## Folder Structure

```
src/
├── app/                 # Routes (App Router)
│   ├── api/             # API route handlers
│   ├── dashboard/       # Protected dashboard pages
│   ├── login/           # Auth pages
│   └── home/            # Landing
├── components/          # React components
│   ├── ui/              # Primitives (shadcn)
│   ├── layout/          # Sidebar, Navbar
│   └── dashboard/       # Domain components
├── lib/
│   ├── server/          # Server-only (auth, prisma, r2, services)
│   ├── validation/      # Zod schemas
│   └── types/           # Shared types
├── hooks/               # React hooks (CRUD, etc.)
└── config/              # Nav, site config
```
# External API Token - Safe Storage Instructions

> This document documents the Example Features external-data demo at `/dashboard/example-features/external-data`. Run `npm run remove:examples` to delete this note (and the demo) if you do not need it once you build your own integrations.

This document explains how to safely store and use API tokens when fetching data from external REST APIs.

## Overview

The external data feature uses `EXTERNAL_API_TOKEN` for APIs that require Bearer token authentication. The token is **never** exposed to the client and is only used in server-side code.

## Storage

### Development

1. Create a `.env` file in the project root (if it does not exist)
2. Add the token:
   ```
   EXTERNAL_API_TOKEN=your_secret_token_here
   EXTERNAL_API_URL=https://api.example.com/endpoint
   ```
3. **Never commit `.env`** - it is listed in `.gitignore`

### Production (Render.com)

1. Go to your Render dashboard
2. Select your service
3. Navigate to **Environment** tab
4. Add environment variables:
   - `EXTERNAL_API_TOKEN` - your API token (mark as **Secret**)
   - `EXTERNAL_API_URL` - the API endpoint URL

## Security Rules

- **Never** put the token in client-side code
- **Never** commit `.env` or any file containing the token
- Use server-side only: `src/lib/server/external-api.ts` reads from `process.env.EXTERNAL_API_TOKEN`
- For production, use your platform's secrets manager (e.g. Render env vars, Vercel env vars)

## Optional Configuration

- `EXTERNAL_API_URL` - Override the default API URL (default: JSONPlaceholder)
- `EXTERNAL_API_TOKEN` - Bearer token for authenticated APIs (optional for public APIs)
# Multi-Tenant / Ownership Scaffolding

By default, products and customers are **global**: any authenticated user can read, update, or delete any record. These models power the Example Features demo under `/dashboard/example-features`; run `npm run remove:examples` to drop them once you build your own multi-tenant data.

To add **per-user or per-tenant ownership**, follow this pattern.

## 1. Add `userId` to the Prisma Model

```prisma
model Product {
  id          String   @id @default(cuid())
  userId      String   // Add ownership
  name        String
  description String?
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt

  user User @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@index([userId])
  @@index([createdAt])
  @@index([name])
}

model User {
  // ... existing fields
  products Product[]
}
```

## 2. Update the Service Layer

In `src/lib/server/services/product.service.ts`, add a `userId` filter to all queries:

```ts
export async function listProducts(
  options: ProductListOptions,
  userId: string  // Add parameter
) {
  const [items, total] = await Promise.all([
    prisma.product.findMany({
      where: { userId },
      skip: options.skip,
      take: options.take,
      orderBy: { [options.sort]: options.order },
    }),
    prisma.product.count({ where: { userId } }),
  ]);
  return { items, total };
}

export async function getProductById(id: string, userId: string) {
  return prisma.product.findFirst({
    where: { id, userId },
  });
}

export async function createProduct(data: ProductInput, userId: string) {
  return prisma.product.create({
    data: { ...data, userId },
  });
}

export async function updateProduct(id: string, data: ProductInput, userId: string) {
  return prisma.product.update({
    where: { id, userId },
    data,
  });
}

export async function deleteProduct(id: string, userId: string) {
  await prisma.product.delete({
    where: { id, userId },
  });
}
```

## 3. Update API Routes

Pass `user.id` from `requireAuth()` to each service call:

```ts
export const GET = withAuthAndRateLimit(async (request: NextRequest) => {
  const user = await requireAuth();
  // ...
  const { items, total } = await listProducts(options, user.id);
  return NextResponse.json({ data: items, total });
});
```

## 4. Update the CRUD Factory (Optional)

To make the generator support ownership, extend `createCrudService` to accept an optional `whereFilter`:

```ts
export function createCrudService<TEntity, TInput>(
  delegate: Delegate,
  allowedSortFields: readonly string[],
  getWhereFilter?: () => Record<string, unknown>
) {
  const baseWhere = getWhereFilter?.() ?? {};
  // Use baseWhere in findMany, findUnique, update, delete
}
```

## Summary

| Step | Action |
|------|--------|
| 1 | Add `userId` (or `tenantId`) to model + relation |
| 2 | Add `where: { userId }` to all service queries |
| 3 | Pass `user.id` from `requireAuth()` to services in API routes |
| 4 | Update create to include `userId` in data |

This ensures users only see and modify their own data (IDOR protection).
# AI Developer Manual & Prompting Guide

Welcome to the `nextjs-saas-boilerplate-ts` AI Quickstart Guide. This document will walk you through setting up your AI tool (Cursor, GitHub Copilot, Windsurf) and executing complex tasks using specific prompt templates.

---

## 🚀 Beginner Step-by-Step Quickstart Workflow

Follow this sequence if you are jumping into the project for the first time.

### Step 1: Environment Setup
1. Open this repository in your IDE of choice (e.g., Cursor).
2. The AI is already equipped with context via the `.cursorrules` and `.cursor/rules/*.mdc` files.
3. Your database must be running (see `README.md`).

### Step 2: Generating Your First Feature
Use the **"Creating a completely new feature/resource"** prompt template below.
1. Copy the template.
2. Replace `[Entity Name]` with your desired table (e.g. `Invoice`, `Project`, `Task`).
3. Fire the prompt. The AI will read the specific `.cursor/rules/create-crud.mdc` guardrails and scaffold everything across the Prisma model, validation layers, server actions, and frontend tables.
4. Run `npm run db:push` to sync the newly generated database table.

### Step 3: Polishing the UI
Sometimes the AI generates a functional but "boring" or slightly unaligned layout.
Use the **"Fixing messy UI, layout misalignment, or spacing regressions"** template below. The AI will strictly follow `ui-components.mdc` to bring the component up to Vercel/Linear/Stripe standards.

### Step 4: Troubleshooting
If the Next.js compiler throws an error or the terminal shows a 500 Route Handler fail, use the **"Troubleshooting a backend bug or server error"** template. The AI knows how to fetch and parse internal API helper files to fix it properly.

---

## 📚 Prompt Template Gallery

Copy and paste these directly into your AI assistant for the absolute best, bug-free results.

### 1. Creating a completely new feature/resource (CRUD)
```text
I need to add a new CRUD resource called [Entity Name]. 
Please follow the rules in `.cursor/rules/create-crud.mdc`.
1. Add it to `prisma/schema.prisma` with fields: [Field 1: String, Field 2: Date, etc.] 
2. Ensure you add `userId` for IDOR protection.
3. Build the Zod schema in `src/lib/validation`.
4. Create the Service layer methods (using the service pattern) and API route handlers.
5. Create the Dashboard List view and Create/Edit forms using shadcn/ui components.
Do not proceed until you've verified you are using the `withAuthAndRateLimit` wrapper for the APIs.
```

### 2. Creating a Complex / Non-CRUD Feature
```text
I need to build a new interactive feature: [Describe Feature, e.g., 'A multi-step onboarding wizard' OR 'A dashboard analytics widget fetching from an external API'].
This feature does NOT require a standard database CRUD table. 
Please implement it using:
1. A Server Action (for business logic/API calls) located in `src/lib/server/services/`.
2. A main Client Component for interactivity located in `src/components/dashboard/...`.
3. Strict adherence to `.cursor/rules/ui-components.mdc` for the visual layout.
4. If exposing an API endpoint instead of a Server Action, ensure it is protected via `withAuthAndRateLimit`.
Do not generate unnecessary Prisma models. Focus on a high-quality, Vercel-like UI state.
```

### 3. Refactoring a UI Component to Match Enterprise SaaS Standards
```text
Refactor the [Component Name] component in `src/components/...`.
Please consult `.cursor/rules/ui-components.mdc` for our aesthetic rules.
Make it look like a modern Vercel or Linear dashboard element:
- Use consistent `gap-4`, `p-6` spacing patterns.
- Ensure subtle borders (`border-border`) and muted secondary prose.
- Integrate micro-interactions on buttons/links (`hover:bg-accent`).
- Do not use random pixel values or messy nested divs.
```

### 3. Adding a New Server Action / Component Connection
```text
I need a new Server Action inside `src/lib/server/services/...` that does [describe action, e.g., 'Approves a user request'].
Follow the `backend-security.mdc` rule for ensuring database writes check the tenant ID and User roles.
Once the backend logic validates, wire it up to the [Component Name] using an asynchronous onClick event and render a success/failure notification using our `sonner` toast system.
```

### 4. Troubleshooting a Backend Bug or Server Error
```text
I am getting a [500 Server Error / Prisma Migration Crash / Failed Fetch] when trying to [Describe action].
Here is the error log:
[Paste Log Here]
Please review `.cursor/rules/troubleshooting.mdc` and `.cursor/rules/backend-security.mdc`.
Focus on checking if there is a missing `await` on the database call, a malformed `Zod` payload failing early without a helpful error message, or a missing CUID validation script. Fix the root cause.
```

### 5. Fixing Messy UI, Layout Misalignment, or Spacing Regressions
```text
The layout in [Path/To/Page or Component] looks messy and the alignment is totally off.
[Describe issue, e.g., 'The form inputs are squeezed together and the table runs off the screen'].
Consult `.cursor/rules/ui-components.mdc` and `.cursor/rules/troubleshooting.mdc`.
Please reorganize the HTML flow. Use clean `flex flex-col gap-6` wrappers instead of arbitrary paddings. Ensure responsive constraints using standard Tailwind break points (`md:`, `lg:`). Provide the diff edit to fix it.
```

---

## ⚠️ Best Practices for AI Prompting & Hallucination Avoidance

1. **Be granular**: The AI performs best when modifying one component/route at a time. If doing a massive update, give it one prompt per file/phase.
2. **Never ask to "rebuild the auth system"**: The authentication and core layout is heavily customized and secured. Referencing new frameworks (e.g., "Switch to NextAuth") will cause cascade failures. Use `lucia`.
3. **Reference the correct files**: Next.js App Router causes AI confusion. Explicitly mention `page.tsx`, `route.ts`, or the `/components/` folder to prevent the AI from generating old Pages Router logic (`pages/api`).
4. **Enforce Checksums**: If you modify `schema.prisma` via AI, ALWAYS run `npx prisma db push` or `npx prisma generate` yourself in the terminal. The AI cannot sync database types dynamically without it.
# One-to-Many Relationship Example

This guide shows how to add a one-to-many relationship (e.g., Customer has many Orders).

> The `Customer` model shown below is part of the Example Features bundle. Run `npm run remove:examples` to delete the demo (including the Customer model) before you replace it with your own data model.

## 1. Prisma Schema

```prisma
model Customer {
  id          String   @id @default(cuid())
  name        String
  email       String   @unique
  city        String
  companyName String   @map("company_name")
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt
  orders      Order[]  // One-to-many

  @@index([createdAt])
  @@index([name])
}

model Order {
  id          String   @id @default(cuid())
  customerId  String
  total       Decimal  @db.Decimal(10, 2)
  status      String   @default("pending")
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt

  customer Customer @relation(fields: [customerId], references: [id], onDelete: Cascade)

  @@index([customerId])
  @@index([createdAt])
}
```

## 2. Validation Schemas

```ts
// src/lib/validation/order.ts
import { z } from "zod";
import type { Prisma } from "@/generated/prisma";

export const orderSchema = z.object({
  customerId: z.string().min(1, "Customer is required"),
  total: z.number().min(0),
  status: z.enum(["pending", "paid", "shipped"]).default("pending"),
});

export type OrderInput = z.infer<typeof orderSchema>;
export type Order = Prisma.OrderGetPayload<{}>;
```

## 3. API with Relations

**List orders with customer:**

```ts
const orders = await prisma.order.findMany({
  include: { customer: { select: { name: true, email: true } } },
  orderBy: { createdAt: "desc" },
});
```

**Create order:**

```ts
await prisma.order.create({
  data: {
    customerId: parsed.data.customerId,
    total: parsed.data.total,
    status: parsed.data.status,
  },
});
```

## 4. Form with Customer Select

In your OrderForm, add a select that fetches customers:

```tsx
const { data: customers } = useCrudList<Customer>("customers", { pageSize: 100 });

<select {...register("customerId")}>
  <option value="">Select customer</option>
  {customers?.map((c) => (
    <option key={c.id} value={c.id}>{c.name}</option>
  ))}
</select>
```

## 5. Display Related Data in Tables

```tsx
{
  key: "customer",
  header: "Customer",
  cell: (order: OrderWithCustomer) => order.customer?.name ?? "-",
}
```

## Summary

| Step | Action |
|------|--------|
| 1 | Add relation in Prisma schema (foreign key + `@relation`) |
| 2 | Run `prisma migrate dev` |
| 3 | Create Zod schema for the new model |
| 4 | Create service + API routes |
| 5 | Use `include` or `select` to fetch related data |
| 6 | Add customer select to order form |

---

# 14. Additional Documentation (Consolidated)


## ADDING FEATURES

# Adding New Features

This guide explains how to add new CRUD resources and protected pages to nextjs-saas-boilerplate-ts quickly.

For TypeScript patterns, nav/sidebar setup, and authorization roles, see [USER_GUIDE.md](../USER_GUIDE.md).

---

## Quick Start: New CRUD Resource

Use the generator to scaffold a full CRUD resource in one command:

```bash
npm run generate:resource product
```

This creates:

- Prisma model (`Product` with `name`, `description`)
- Zod schema (`src/lib/validation/product.ts`)
- API routes (`/api/products`, `/api/products/[id]`)
- Pages (list, create, edit)
- Form component
- Sidebar nav entry under the Example Features submenu (shows up at `/dashboard/example-features/*`)

Once you replace the demo flows, run `npm run remove:examples` to delete the bundled pages, APIs, services, and docs related to the Example Features bundle.

**Next steps:**

1. Run `npx prisma generate`
2. Run `npx prisma db push` (or `npx prisma migrate dev`)
3. Customize the generated files (add fields, change validation, etc.)

---

## Manual: New CRUD Resource

If you prefer to build from scratch or the generator doesn't fit your needs:

### Checklist

1. **Prisma model** – Add to `prisma/schema.prisma`
2. **Validation** – Create `src/lib/validation/{resource}.ts`
3. **API routes** – `src/app/api/{resources}/route.ts` and `[id]/route.ts`
4. **Pages** – List, create, edit
5. **Form component** – `src/components/dashboard/{Resource}Form.tsx`
6. **Nav** – Add to `src/config/nav.ts`

### 1. Prisma Model

```prisma
model Product {
  id          String   @id @default(cuid())
  name        String
  description String?
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt
}
```

### 2. Validation Schema

Use schema-first typing: define the Zod schema, infer input types with `z.infer`, and use Prisma for entity types:

```ts
// src/lib/validation/product.ts
import { z } from "zod";
import type { Prisma } from "@/generated/prisma";

export const productSchema = z.object({
  name: z.string().min(1, "Name is required"),
  description: z.string().optional(),
});

export type ProductInput = z.infer<typeof productSchema>;
export type Product = Prisma.ProductGetPayload<{}>;
```

### 3. API Routes

Use `withAuth` and `parseBody` from `@/lib/server/api-helpers` to reduce boilerplate. See `src/app/api/customers/` for the pattern.

**API response format:** All routes return a consistent wrapper. On success: `{ data: item }` or `{ data: items, total }` for lists. On error: `{ error: "message" }`.

```ts
// Single item
return NextResponse.json({ data: item });

// List
return NextResponse.json({ data: items, total });

// Error
return NextResponse.json({ error: "Not found" }, { status: 404 });
```

### 4. Pages and Hooks

- **List:** `useCrudList("products", { page, pageSize, sort, order })` – expects API to return `{ data, total }`
- **Create:** `useCrudCreate("products", { redirectTo: "/dashboard/example-features/products" })`
- **Edit:** `useCrudSingle("products", id)` + `useCrudUpdate("products", id, { redirectTo: "..." })` – expects API to return `{ data }`

The `apiFetch` and `apiFetchList` helpers in `@/lib/api` parse the standard response format and throw on error.

### 5. Nav Config

Add to `src/config/nav.ts` (nest under Example Features):

```ts
{ href: "/dashboard/example-features/products", label: "Products", icon: Package, resource: "products" },
```

Import `Package` from `lucide-react` if needed. For role-gated links, add `roles: ["admin"]`. See [USER_GUIDE.md](../USER_GUIDE.md#7-adding-navigation-and-sidebar-items) for the full nav/sidebar guide.

---

## New Protected Page

### Any logged-in user

1. Create the page at `src/app/dashboard/my-feature/page.tsx`
2. The dashboard layout already calls `requireAuth()`, so all dashboard routes are protected
3. Add a nav entry in `src/config/nav.ts`

### Role-restricted (e.g. admin only)

1. Call `requireRole(["admin"])` at the top of the page (or in a nested layout)
2. Add nav entry with `roles: ["admin"]` so only admins see it

```ts
// src/app/dashboard/admin/page.tsx
import { requireRole } from "@/lib/server/auth";

export default async function AdminPage() {
  const user = await requireRole(["admin"]);
  return <div>Admin panel for {user.email}</div>;
}
```

```ts
// In nav.ts – only admins see this link
{ href: "/dashboard/admin", label: "Administrator", icon: Shield, roles: ["admin"] },
```

---

## Reusable Components

| Component | Use |
|-----------|-----|
| `DataTable` | List pages with columns, loading, empty state |
| `FormField` | Label + input + error in forms |
| `CrudPageLayout` | Back link + title + error for create/edit pages |
| `Pagination` | Prev/Next with "Showing X of Y" |

Use named `Props` types for component props (e.g. `type ProductFormProps = { ... }`). See [USER_GUIDE.md](../USER_GUIDE.md#9-typescript-patterns-best-practices) for TypeScript patterns.

---

## File Conventions

| Type | Location |
|------|----------|
| Validation | `src/lib/validation/{resource}.ts` |
| API routes | `src/app/api/{resources}/route.ts`, `[id]/route.ts` |
| Dashboard pages | `src/app/dashboard/example-features/{resources}/` |
| Form components | `src/components/dashboard/{Resource}Form.tsx` |
| Nav config | `src/config/nav.ts` |
| Shared types | `src/lib/types.ts` (Prisma-inferred types) |
| API types | `src/lib/api-types.ts` (`ApiResponse<T>`) |
| Type definitions | See [USER_GUIDE.md §11](../USER_GUIDE.md#11-type-definition-placement-guide) – placement guide |

## API

# API Reference

All API routes return JSON. Success: `{ data: T }` or `{ data: T[], total: number }`. Error: `{ error: string }`.

Authentication: Cookie-based session (Lucia). Include credentials for same-origin requests.

> Products, Customers, External Data, and File Upload APIs power the Example Features pages under `/dashboard/example-features`. Run `npm run remove:examples` to delete the bundled demo (nav, pages, APIs, services, docs) once you build your own experience.

## Health

### GET /api/health

No auth required.

**Response:** `{ status: "ok" }`

---

## Auth

### POST /api/auth/logout

Invalidates the current session and redirects to `/login`.

---

## Products

Base path: `/api/products`

All product endpoints require authentication and are rate-limited (100 req/15 min per IP).

### GET /api/products

List products with pagination and sort.

**Query params:**
| Param | Type | Default | Description |
|-------|------|---------|-------------|
| _start | number | 0 | Skip (offset) |
| _end | number | 10 | End index (take = _end - _start) |
| _sort | string | createdAt | Sort field (createdAt, name) |
| _order | string | desc | asc or desc |
| _search | string | - | Filter by name (contains, case-insensitive) |

**Response:** `{ data: Product[], total: number }`

### POST /api/products

Create a product.

**Body:** `{ name: string, description?: string }`

**Response:** `{ data: Product }`

### GET /api/products/[id]

Get a single product. `id` must be a valid CUID.

**Response:** `{ data: Product }` or 404

### PUT /api/products/[id]

Update a product.

**Body:** `{ name: string, description?: string }`

**Response:** `{ data: Product }` or 404

### PATCH /api/products/[id]

Alias for PUT.

### DELETE /api/products/[id]

Delete a product.

**Response:** `{ data: null }` or 404

---

## Customers

Base path: `/api/customers`

Same auth and rate limits as products.

### GET /api/customers

List customers. Supports _start, _end, _sort, _order, _search (by name).

**Response:** `{ data: Customer[], total: number }`

### POST /api/customers

Create a customer.

**Body:** `{ name: string, email: string, city: string, companyName: string }`

**Response:** `{ data: Customer }`

### GET /api/customers/[id]

Get a single customer.

**Response:** `{ data: Customer }` or 404

### PUT /api/customers/[id]

Update a customer.

**Response:** `{ data: Customer }` or 404

### DELETE /api/customers/[id]

Delete a customer.

**Response:** `{ data: null }` or 404

---

## External Data

### GET /api/external-data

Requires auth. Proxies to `EXTERNAL_API_URL` with optional `EXTERNAL_API_TOKEN` Bearer header. This endpoint is part of the Example Features demo and mirrors the data shown at `/dashboard/example-features/external-data`. See [docs/EXTERNAL_API_TOKEN.md](./EXTERNAL_API_TOKEN.md) for the sample configuration (removed by `npm run remove:examples`).

**Response:** `{ data: unknown }`

---

## File Upload

### POST /api/upload

Requires auth. Multipart form with `file` field. Max 5MB. Allowed: JPEG, PNG, WebP, PDF.

Requires R2 to be configured. Returns 503 if not configured. This endpoint supports the `/dashboard/example-features/upload` page powered by `FileUploadExample`. Run `npm run remove:examples` to drop this API when you no longer use the demo.

**Response:** `{ data: { key: string, url: string } }`

---

## Error Codes

| Status | Meaning |
|--------|---------|
| 400 | Validation error or invalid id format |
| 401 | Unauthenticated |
| 404 | Not found |
| 429 | Rate limited |
| 500 | Server error |
| 503 | Service not configured (e.g. R2) |

## ARCHITECTURE

# Architecture Overview

## Request Flow

```mermaid
flowchart TB
    subgraph client [Client]
        Browser[Browser]
    end

    subgraph next [Next.js]
        MW[Middleware]
        RH[Route Handler]
        SA[Server Action]
        Layout[Layout]
        Page[Page]
    end

    subgraph server [Server Layer]
        Service[Service]
        Auth[Auth]
        Prisma[Prisma]
    end

    subgraph external [External]
        DB[(PostgreSQL)]
    end

    Browser --> MW
    MW --> Layout
    Layout --> Page
    Page --> RH
    Page --> SA
    RH --> Auth
    SA --> Auth
    Auth --> Service
    RH --> Service
    Service --> Prisma
    Prisma --> DB
```

> The Product Service node represents the demo CRUD service behind the Example Features bundle at `/dashboard/example-features`. Run `npm run remove:examples` to delete it along with the associated APIs and pages once you build your own features.

## Component Hierarchy

```mermaid
flowchart TB
    RootLayout[Root Layout]
    QueryProvider[QueryProvider]
    Toaster[Toaster]

    RootLayout --> QueryProvider
    RootLayout --> Toaster

    subgraph dashboard [Dashboard]
        DashLayout[Dashboard Layout]
        Sidebar[Sidebar]
        Navbar[Navbar]
        Content[Page Content]
    end

    QueryProvider --> DashLayout
    DashLayout --> Sidebar
    DashLayout --> Navbar
    DashLayout --> Content
```

## Auth Flow

```mermaid
sequenceDiagram
    participant User
    participant LoginForm
    participant AuthAction
    participant Lucia
    participant DB

    User->>LoginForm: Submit credentials
    LoginForm->>AuthAction: login(formData)
    AuthAction->>AuthAction: Rate limit check
    AuthAction->>AuthAction: Zod validate
    AuthAction->>DB: Find user by email
    AuthAction->>AuthAction: Argon2 verify
    AuthAction->>Lucia: createSession(userId)
    Lucia->>DB: Create session
    AuthAction->>LoginForm: Set session cookie
    AuthAction->>LoginForm: redirect /dashboard
```

## Data Flow (CRUD)

```mermaid
flowchart LR
    subgraph client [Client]
        ListPage[List Page]
        Form[Form]
        useCrudList[useCrudList]
        useCrudCreate[useCrudCreate]
    end

    subgraph api [API]
        Route[Route Handler]
        withAuth[withAuthAndRateLimit]
    end

    subgraph server [Server]
        Service[Example Product Service]
        Prisma[Prisma]
    end

    ListPage --> useCrudList
    Form --> useCrudCreate
    useCrudList --> Route
    useCrudCreate --> Route
    Route --> withAuth
    withAuth --> Service
    Service --> Prisma
```

## Folder Structure

```
src/
├── app/                 # Routes (App Router)
│   ├── api/             # API route handlers
│   ├── dashboard/       # Protected dashboard pages
│   ├── login/           # Auth pages
│   └── home/            # Landing
├── components/          # React components
│   ├── ui/              # Primitives (shadcn)
│   ├── layout/          # Sidebar, Navbar
│   └── dashboard/       # Domain components
├── lib/
│   ├── server/          # Server-only (auth, prisma, r2, services)
│   ├── validation/      # Zod schemas
│   └── types/           # Shared types
├── hooks/               # React hooks (CRUD, etc.)
└── config/              # Nav, site config
```

## EXTERNAL API TOKEN

# External API Token - Safe Storage Instructions

> This document documents the Example Features external-data demo at `/dashboard/example-features/external-data`. Run `npm run remove:examples` to delete this note (and the demo) if you do not need it once you build your own integrations.

This document explains how to safely store and use API tokens when fetching data from external REST APIs.

## Overview

The external data feature uses `EXTERNAL_API_TOKEN` for APIs that require Bearer token authentication. The token is **never** exposed to the client and is only used in server-side code.

## Storage

### Development

1. Create a `.env` file in the project root (if it does not exist)
2. Add the token:
   ```
   EXTERNAL_API_TOKEN=your_secret_token_here
   EXTERNAL_API_URL=https://api.example.com/endpoint
   ```
3. **Never commit `.env`** - it is listed in `.gitignore`

### Production (Render.com)

1. Go to your Render dashboard
2. Select your service
3. Navigate to **Environment** tab
4. Add environment variables:
   - `EXTERNAL_API_TOKEN` - your API token (mark as **Secret**)
   - `EXTERNAL_API_URL` - the API endpoint URL

## Security Rules

- **Never** put the token in client-side code
- **Never** commit `.env` or any file containing the token
- Use server-side only: `src/lib/server/external-api.ts` reads from `process.env.EXTERNAL_API_TOKEN`
- For production, use your platform's secrets manager (e.g. Render env vars, Vercel env vars)

## Optional Configuration

- `EXTERNAL_API_URL` - Override the default API URL (default: JSONPlaceholder)
- `EXTERNAL_API_TOKEN` - Bearer token for authenticated APIs (optional for public APIs)

## MULTI TENANT

# Multi-Tenant / Ownership Scaffolding

By default, products and customers are **global**: any authenticated user can read, update, or delete any record. These models power the Example Features demo under `/dashboard/example-features`; run `npm run remove:examples` to drop them once you build your own multi-tenant data.

To add **per-user or per-tenant ownership**, follow this pattern.

## 1. Add `userId` to the Prisma Model

```prisma
model Product {
  id          String   @id @default(cuid())
  userId      String   // Add ownership
  name        String
  description String?
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt

  user User @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@index([userId])
  @@index([createdAt])
  @@index([name])
}

model User {
  // ... existing fields
  products Product[]
}
```

## 2. Update the Service Layer

In `src/lib/server/services/product.service.ts`, add a `userId` filter to all queries:

```ts
export async function listProducts(
  options: ProductListOptions,
  userId: string  // Add parameter
) {
  const [items, total] = await Promise.all([
    prisma.product.findMany({
      where: { userId },
      skip: options.skip,
      take: options.take,
      orderBy: { [options.sort]: options.order },
    }),
    prisma.product.count({ where: { userId } }),
  ]);
  return { items, total };
}

export async function getProductById(id: string, userId: string) {
  return prisma.product.findFirst({
    where: { id, userId },
  });
}

export async function createProduct(data: ProductInput, userId: string) {
  return prisma.product.create({
    data: { ...data, userId },
  });
}

export async function updateProduct(id: string, data: ProductInput, userId: string) {
  return prisma.product.update({
    where: { id, userId },
    data,
  });
}

export async function deleteProduct(id: string, userId: string) {
  await prisma.product.delete({
    where: { id, userId },
  });
}
```

## 3. Update API Routes

Pass `user.id` from `requireAuth()` to each service call:

```ts
export const GET = withAuthAndRateLimit(async (request: NextRequest) => {
  const user = await requireAuth();
  // ...
  const { items, total } = await listProducts(options, user.id);
  return NextResponse.json({ data: items, total });
});
```

## 4. Update the CRUD Factory (Optional)

To make the generator support ownership, extend `createCrudService` to accept an optional `whereFilter`:

```ts
export function createCrudService<TEntity, TInput>(
  delegate: Delegate,
  allowedSortFields: readonly string[],
  getWhereFilter?: () => Record<string, unknown>
) {
  const baseWhere = getWhereFilter?.() ?? {};
  // Use baseWhere in findMany, findUnique, update, delete
}
```

## Summary

| Step | Action |
|------|--------|
| 1 | Add `userId` (or `tenantId`) to model + relation |
| 2 | Add `where: { userId }` to all service queries |
| 3 | Pass `user.id` from `requireAuth()` to services in API routes |
| 4 | Update create to include `userId` in data |

This ensures users only see and modify their own data (IDOR protection).

## PROMPTING GUIDE

# AI Developer Manual & Prompting Guide

Welcome to the `nextjs-saas-boilerplate-ts` AI Quickstart Guide. This document will walk you through setting up your AI tool (Cursor, GitHub Copilot, Windsurf) and executing complex tasks using specific prompt templates.

---

## 🚀 Beginner Step-by-Step Quickstart Workflow

Follow this sequence if you are jumping into the project for the first time.

### Step 1: Environment Setup
1. Open this repository in your IDE of choice (e.g., Cursor).
2. The AI is already equipped with context via the `.cursorrules` and `.cursor/rules/*.mdc` files.
3. Your database must be running (see `README.md`).

### Step 2: Generating Your First Feature
Use the **"Creating a completely new feature/resource"** prompt template below.
1. Copy the template.
2. Replace `[Entity Name]` with your desired table (e.g. `Invoice`, `Project`, `Task`).
3. Fire the prompt. The AI will read the specific `.cursor/rules/create-crud.mdc` guardrails and scaffold everything across the Prisma model, validation layers, server actions, and frontend tables.
4. Run `npm run db:push` to sync the newly generated database table.

### Step 3: Polishing the UI
Sometimes the AI generates a functional but "boring" or slightly unaligned layout.
Use the **"Fixing messy UI, layout misalignment, or spacing regressions"** template below. The AI will strictly follow `ui-components.mdc` to bring the component up to Vercel/Linear/Stripe standards.

### Step 4: Troubleshooting
If the Next.js compiler throws an error or the terminal shows a 500 Route Handler fail, use the **"Troubleshooting a backend bug or server error"** template. The AI knows how to fetch and parse internal API helper files to fix it properly.

---

## 📚 Prompt Template Gallery

Copy and paste these directly into your AI assistant for the absolute best, bug-free results.

### 1. Creating a completely new feature/resource (CRUD)
```text
I need to add a new CRUD resource called [Entity Name]. 
Please follow the rules in `.cursor/rules/create-crud.mdc`.
1. Add it to `prisma/schema.prisma` with fields: [Field 1: String, Field 2: Date, etc.] 
2. Ensure you add `userId` for IDOR protection.
3. Build the Zod schema in `src/lib/validation`.
4. Create the Service layer methods (using the service pattern) and API route handlers.
5. Create the Dashboard List view and Create/Edit forms using shadcn/ui components.
Do not proceed until you've verified you are using the `withAuthAndRateLimit` wrapper for the APIs.
```

### 2. Creating a Complex / Non-CRUD Feature
```text
I need to build a new interactive feature: [Describe Feature, e.g., 'A multi-step onboarding wizard' OR 'A dashboard analytics widget fetching from an external API'].
This feature does NOT require a standard database CRUD table. 
Please implement it using:
1. A Server Action (for business logic/API calls) located in `src/lib/server/services/`.
2. A main Client Component for interactivity located in `src/components/dashboard/...`.
3. Strict adherence to `.cursor/rules/ui-components.mdc` for the visual layout.
4. If exposing an API endpoint instead of a Server Action, ensure it is protected via `withAuthAndRateLimit`.
Do not generate unnecessary Prisma models. Focus on a high-quality, Vercel-like UI state.
```

### 3. Refactoring a UI Component to Match Enterprise SaaS Standards
```text
Refactor the [Component Name] component in `src/components/...`.
Please consult `.cursor/rules/ui-components.mdc` for our aesthetic rules.
Make it look like a modern Vercel or Linear dashboard element:
- Use consistent `gap-4`, `p-6` spacing patterns.
- Ensure subtle borders (`border-border`) and muted secondary prose.
- Integrate micro-interactions on buttons/links (`hover:bg-accent`).
- Do not use random pixel values or messy nested divs.
```

### 3. Adding a New Server Action / Component Connection
```text
I need a new Server Action inside `src/lib/server/services/...` that does [describe action, e.g., 'Approves a user request'].
Follow the `backend-security.mdc` rule for ensuring database writes check the tenant ID and User roles.
Once the backend logic validates, wire it up to the [Component Name] using an asynchronous onClick event and render a success/failure notification using our `sonner` toast system.
```

### 4. Troubleshooting a Backend Bug or Server Error
```text
I am getting a [500 Server Error / Prisma Migration Crash / Failed Fetch] when trying to [Describe action].
Here is the error log:
[Paste Log Here]
Please review `.cursor/rules/troubleshooting.mdc` and `.cursor/rules/backend-security.mdc`.
Focus on checking if there is a missing `await` on the database call, a malformed `Zod` payload failing early without a helpful error message, or a missing CUID validation script. Fix the root cause.
```

### 5. Fixing Messy UI, Layout Misalignment, or Spacing Regressions
```text
The layout in [Path/To/Page or Component] looks messy and the alignment is totally off.
[Describe issue, e.g., 'The form inputs are squeezed together and the table runs off the screen'].
Consult `.cursor/rules/ui-components.mdc` and `.cursor/rules/troubleshooting.mdc`.
Please reorganize the HTML flow. Use clean `flex flex-col gap-6` wrappers instead of arbitrary paddings. Ensure responsive constraints using standard Tailwind break points (`md:`, `lg:`). Provide the diff edit to fix it.
```

---

## ⚠️ Best Practices for AI Prompting & Hallucination Avoidance

1. **Be granular**: The AI performs best when modifying one component/route at a time. If doing a massive update, give it one prompt per file/phase.
2. **Never ask to "rebuild the auth system"**: The authentication and core layout is heavily customized and secured. Referencing new frameworks (e.g., "Switch to NextAuth") will cause cascade failures. Use `lucia`.
3. **Reference the correct files**: Next.js App Router causes AI confusion. Explicitly mention `page.tsx`, `route.ts`, or the `/components/` folder to prevent the AI from generating old Pages Router logic (`pages/api`).
4. **Enforce Checksums**: If you modify `schema.prisma` via AI, ALWAYS run `npx prisma db push` or `npx prisma generate` yourself in the terminal. The AI cannot sync database types dynamically without it.

## RELATIONSHIPS

# One-to-Many Relationship Example

This guide shows how to add a one-to-many relationship (e.g., Customer has many Orders).

> The `Customer` model shown below is part of the Example Features bundle. Run `npm run remove:examples` to delete the demo (including the Customer model) before you replace it with your own data model.

## 1. Prisma Schema

```prisma
model Customer {
  id          String   @id @default(cuid())
  name        String
  email       String   @unique
  city        String
  companyName String   @map("company_name")
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt
  orders      Order[]  // One-to-many

  @@index([createdAt])
  @@index([name])
}

model Order {
  id          String   @id @default(cuid())
  customerId  String
  total       Decimal  @db.Decimal(10, 2)
  status      String   @default("pending")
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt

  customer Customer @relation(fields: [customerId], references: [id], onDelete: Cascade)

  @@index([customerId])
  @@index([createdAt])
}
```

## 2. Validation Schemas

```ts
// src/lib/validation/order.ts
import { z } from "zod";
import type { Prisma } from "@/generated/prisma";

export const orderSchema = z.object({
  customerId: z.string().min(1, "Customer is required"),
  total: z.number().min(0),
  status: z.enum(["pending", "paid", "shipped"]).default("pending"),
});

export type OrderInput = z.infer<typeof orderSchema>;
export type Order = Prisma.OrderGetPayload<{}>;
```

## 3. API with Relations

**List orders with customer:**

```ts
const orders = await prisma.order.findMany({
  include: { customer: { select: { name: true, email: true } } },
  orderBy: { createdAt: "desc" },
});
```

**Create order:**

```ts
await prisma.order.create({
  data: {
    customerId: parsed.data.customerId,
    total: parsed.data.total,
    status: parsed.data.status,
  },
});
```

## 4. Form with Customer Select

In your OrderForm, add a select that fetches customers:

```tsx
const { data: customers } = useCrudList<Customer>("customers", { pageSize: 100 });

<select {...register("customerId")}>
  <option value="">Select customer</option>
  {customers?.map((c) => (
    <option key={c.id} value={c.id}>{c.name}</option>
  ))}
</select>
```

## 5. Display Related Data in Tables

```tsx
{
  key: "customer",
  header: "Customer",
  cell: (order: OrderWithCustomer) => order.customer?.name ?? "-",
}
```

## Summary

| Step | Action |
|------|--------|
| 1 | Add relation in Prisma schema (foreign key + `@relation`) |
| 2 | Run `prisma migrate dev` |
| 3 | Create Zod schema for the new model |
| 4 | Create service + API routes |
| 5 | Use `include` or `select` to fetch related data |
| 6 | Add customer select to order form |

---

## 20. Troubleshooting & Deployment Checks

### Dependency Conflicts (ERESOLVE)

If you encounter `ERESOLVE could not resolve` errors during `npm install` (common when upgrading major versions like Prisma 7), use the `overrides` field in `package.json` to force a resolution:

```json
"overrides": {
  "@lucia-auth/adapter-prisma": {
    "@prisma/client": "$@prisma/client"
  }
}
```

### Verifying Deployment Readiness

To prevent build failures on Vercel or GitHub Actions, run this local check before pushing:

```bash
npm run ci:check
```

This script verifies:
1. Dependency resolution (dry-run clean install)
2. Peer dependency satisfaction
3. Prisma client generation
4. ESLinte compliance
5. TypeScript type-checking

