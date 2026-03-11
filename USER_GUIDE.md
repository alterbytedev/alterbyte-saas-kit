# User Guide: Next.js SaaS Boilerplate

This guide explains how to use this boilerplate to build your SaaS application. It is written for developers of all levels, including those new to TypeScript.

---

## 1. Introduction

### What is this?

This is a **Next.js SaaS boilerplate** designed for modern full-stack web applications. It provides a solid foundation with authentication, dashboard layout, CRUD operations, and API patterns so you can focus on building your product.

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
| Auth | Lucia, Argon2 |
| Database | PostgreSQL, Prisma ORM |
| Validation | Zod |
| File Storage | Cloudflare R2 (optional) |

---

## 2. TypeScript Quick Reference (for JS Developers)

If you are used to JavaScript, TypeScript adds **type annotations** that help catch bugs early and improve editor support. Here are the essentials you will see in this codebase.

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
| `NEXT_PUBLIC_API_URL` | No | API base URL (defaults to `/api`) |
| `EXTERNAL_API_URL` | No | For external data page |
| `EXTERNAL_API_TOKEN` | No | Bearer token if external API requires it |
| `R2_*` | No | Cloudflare R2 for file uploads |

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
│   │   └── layout.tsx      # Sidebar + Navbar, requireAuth
│   ├── home/               # Marketing home
│   ├── login/              # Login page
│   ├── signup/             # Signup page
│   └── api/                # API route handlers
├── components/
│   ├── ui/                 # shadcn primitives (Button, Input, DataTable, etc.)
│   ├── layout/             # Sidebar, Navbar
│   ├── dashboard/          # Dashboard-specific components
│   └── providers/          # QueryProvider
├── config/
│   └── nav.ts              # Sidebar nav items (config-driven)
├── hooks/                  # useCrudList, useCrudSingle, useCrudCreate, etc.
└── lib/
    ├── server/             # Server-only (auth, prisma, api-helpers, r2)
    ├── validation/         # Zod schemas
    ├── api.ts              # apiFetch, apiFetchList (client)
    └── utils.ts            # Utilities (cn, formatRelativeTime)

scripts/
└── generate-resource.ts    # Scaffold new CRUD resources
```

### Key Files

| File | Purpose |
|------|---------|
| `src/lib/server/auth.ts` | Lucia auth, `validateRequest`, `requireAuth`, `requireRole` |
| `src/lib/server/prisma.ts` | Single Prisma client instance |
| `src/lib/server/api-helpers.ts` | `withAuth`, `parseBody` for API routes |
| `src/config/nav.ts` | Dashboard sidebar nav items |
| `src/app/dashboard/layout.tsx` | Dashboard layout with auth check |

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

    // Replace with your data source
    const data = [{ id: 1, title: "Item 1" }, { id: 2, title: "Item 2" }];
    return NextResponse.json(data);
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

interface MyItem {
  id: number;
  title: string;
}

async function fetchMyData(): Promise<MyItem[]> {
  const res = await fetch("/api/my-data");
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error ?? `Request failed: ${res.status}`);
  }
  const data = await res.json();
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

This creates the Prisma model, Zod schema, API routes, pages, form component, and nav entry. Customize the generated files as needed.

**Manual way – use the CRUD hooks and components:**

1. Add Prisma model, validation schema, and API routes (see [docs/ADDING_FEATURES.md](./docs/ADDING_FEATURES.md)).
2. Create the list page with `useCrudList`, `DataTable`, and `Pagination`.
3. Create page: `useCrudCreate` with `CrudPageLayout` and your form.
4. Edit page: `useCrudSingle` + `useCrudUpdate` with `CrudPageLayout`.
5. Add nav entry in `src/config/nav.ts`.

---

### Example 4: Delete Button in Table Row

**Goal:** Add a Delete button using `useCrudDelete`.

```tsx
const { mutate: deleteOne } = useCrudDelete("customers");
const { refetch } = useCrudList<Customer>("customers", { ... });

// In DataTable actions:
<Button onClick={() => deleteOne(customer.id, { onSuccess: () => refetch() })}>
  <Trash2 className="size-4 text-destructive" />
</Button>
```

---

### Developer Experience

- **Generator:** `npm run generate:resource product` – scaffolds full CRUD
- **Hooks:** `useCrudList`, `useCrudSingle`, `useCrudCreate`, `useCrudUpdate`, `useCrudDelete`
- **Components:** `DataTable`, `FormField`, `CrudPageLayout`, `Pagination`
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

Always call `requireAuth()` (or `requireRole`) at the start of each handler:

```ts
export async function GET() {
  try {
    await requireAuth();
    // ... your logic
  } catch {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
}
```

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

## 7. Quick Reference

| Task | File / Pattern |
|------|----------------|
| Auth check (any user) | `requireAuth()` from `@/lib/server/auth` |
| Role check | `requireRole(["admin", "editor"])` |
| Add API route | `src/app/api/[name]/route.ts` |
| Generate CRUD resource | `npm run generate:resource <name>` |
| Add validation schema | `src/lib/validation/[name].ts` |
| Add sidebar link | `src/config/nav.ts` |
| Add Prisma model | `prisma/schema.prisma` then `npx prisma db push` |

---

## 8. Where to Go Next

- **[AGENTS.md](./AGENTS.md)** – Architecture rules and conventions for this project
- **[docs/ADDING_FEATURES.md](./docs/ADDING_FEATURES.md)** – How to add CRUD resources and protected pages
- **Existing examples** – Study `dashboard/customers`, `dashboard/external-data`, `dashboard/samples/`, `dashboard/admin`
- **Documentation** – [Prisma](https://www.prisma.io/docs), [Next.js App Router](https://nextjs.org/docs/app)
