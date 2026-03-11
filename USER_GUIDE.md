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
| Data / CRUD | Refine, TanStack Query |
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
useTable<Customer>({ resource: "customers", ... });  // Table rows are Customer[]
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
│   ├── (dashboard)/        # Dashboard layout group
│   │   └── layout.tsx      # Sidebar + Navbar, requireAuth
│   ├── dashboard/          # Dashboard pages
│   ├── home/               # Marketing home
│   ├── login/              # Login page
│   ├── signup/             # Signup page
│   └── api/                # API route handlers
├── components/
│   ├── ui/                 # shadcn primitives (Button, Input, etc.)
│   ├── layout/             # Sidebar, Navbar
│   ├── dashboard/          # Dashboard-specific components
│   └── providers/          # RefineProvider
└── lib/
    ├── server/             # Server-only code (auth, prisma, r2)
    ├── validation/         # Zod schemas
    └── utils.ts            # Utilities (cn, formatRelativeTime)
```

### Key Files

| File | Purpose |
|------|---------|
| `src/lib/server/auth.ts` | Lucia auth, `validateRequest`, `requireAuth`, `requireRole` |
| `src/lib/server/prisma.ts` | Single Prisma client instance |
| `src/components/providers/refine-provider.tsx` | Refine config, data provider, resources |
| `src/app/(dashboard)/layout.tsx` | Dashboard layout with auth check |

For full architecture rules, see [AGENTS.md](./AGENTS.md).

---

## 5. Implementation Examples

### Example 1: New Page with Auth Roles

**Goal:** Create a page only accessible to `editor` or `admin` roles.

**Steps:**

1. Create the page at `src/app/dashboard/my-feature/page.tsx`
2. Call `requireRole(["editor", "admin"])` at the top
3. Optionally add a sidebar link in `src/components/layout/Sidebar.tsx`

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

### Example 3: Full CRUD with Refine (New Resource)

**Goal:** Add a new resource (e.g. "Projects") with list, create, and edit pages.

**Steps (in order):**

#### Step 1: Add Prisma model

Edit `prisma/schema.prisma`:

```prisma
model Project {
  id          String   @id @default(cuid())
  name        String
  description String?
  status      String   @default("active")
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt
}
```

Then run:

```bash
npx prisma db push
```

#### Step 2: Create validation schema

Create `src/lib/validation/project.ts`:

```ts
import { z } from "zod";
import type { BaseRecord } from "@refinedev/core";

export const projectSchema = z.object({
  name: z.string().min(1, "Name is required"),
  description: z.string().optional(),
  status: z.string().min(1, "Status is required"),
});

export type ProjectInput = z.infer<typeof projectSchema>;

export interface Project extends BaseRecord {
  id: string;
  name: string;
  description?: string;
  status: string;
}
```

#### Step 3: Create API routes

**List and create** (`src/app/api/projects/route.ts`):

```ts
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/server/prisma";
import { requireAuth } from "@/lib/server/auth";
import { projectSchema } from "@/lib/validation/project";

export async function GET(request: NextRequest) {
  try {
    await requireAuth();

    const { searchParams } = new URL(request.url);
    const _start = searchParams.get("_start");
    const _end = searchParams.get("_end");
    const _sort = searchParams.get("_sort") ?? "createdAt";
    const _order = searchParams.get("_order") ?? "desc";

    const skip = _start ? parseInt(_start, 10) : 0;
    const take = _end ? parseInt(_end, 10) - skip : 10;

    const [projects, total] = await Promise.all([
      prisma.project.findMany({
        skip,
        take,
        orderBy: { [_sort]: _order as "asc" | "desc" },
      }),
      prisma.project.count(),
    ]);

    const response = NextResponse.json(projects);
    response.headers.set("x-total-count", String(total));
    return response;
  } catch {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
}

export async function POST(request: NextRequest) {
  try {
    await requireAuth();

    const body = await request.json();
    const parsed = projectSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.errors[0]?.message ?? "Validation failed" },
        { status: 400 }
      );
    }

    const project = await prisma.project.create({
      data: parsed.data,
    });

    return NextResponse.json(project);
  } catch {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
}
```

**Get, update, delete** (`src/app/api/projects/[id]/route.ts`):

```ts
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/server/prisma";
import { requireAuth } from "@/lib/server/auth";
import { projectSchema } from "@/lib/validation/project";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireAuth();
    const { id } = await params;

    const project = await prisma.project.findUnique({ where: { id } });
    if (!project) return NextResponse.json({ error: "Not found" }, { status: 404 });

    return NextResponse.json(project);
  } catch {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireAuth();
    const { id } = await params;
    const body = await request.json();
    const parsed = projectSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.errors[0]?.message ?? "Validation failed" },
        { status: 400 }
      );
    }

    const project = await prisma.project.update({
      where: { id },
      data: parsed.data,
    });

    return NextResponse.json(project);
  } catch (e) {
    if (e && typeof e === "object" && "code" in e && e.code === "P2025") {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  return PUT(request, { params });
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireAuth();
    const { id } = await params;

    await prisma.project.delete({ where: { id } });
    return NextResponse.json({});
  } catch (e) {
    if (e && typeof e === "object" && "code" in e && e.code === "P2025") {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
}
```

#### Step 4: Register Refine resource

Edit `src/components/providers/refine-provider.tsx` and add to the `resources` array:

```tsx
{
  name: "projects",
  list: "/dashboard/projects",
  create: "/dashboard/projects/create",
  edit: "/dashboard/projects/edit/:id",
  meta: { label: "Projects" },
},
```

#### Step 5: Create pages and form component

Create the list page (`src/app/dashboard/projects/page.tsx`), create page (`src/app/dashboard/projects/create/page.tsx`), edit page (`src/app/dashboard/projects/edit/[id]/page.tsx`), and `ProjectForm.tsx`. Follow the same structure as the existing `customers` pages and `CustomerForm.tsx`.

#### Step 6: Add sidebar link

Edit `src/components/layout/Sidebar.tsx` and add to `baseNavItems`:

```ts
{ href: "/dashboard/projects", label: "Projects", icon: FolderKanban },
```

(Import `FolderKanban` from `lucide-react` if needed.)

---

### Example 4: Custom Row Action in Refine Table

**Goal:** Add a Delete button (or custom action like "Send Email") in each table row.

#### Delete button using `useDelete`

Refine's `useDelete` hook calls your API's `DELETE` method and invalidates the table cache.

```tsx
"use client";

import { useTable, useDelete } from "@refinedev/core";
import { Button } from "@/components/ui";
import { Pencil, Trash2 } from "lucide-react";

export default function CustomerListPage() {
  const { tableQuery, result, currentPage, setCurrentPage, pageCount } = useTable({
    resource: "customers",
    pagination: { pageSize: 10 },
    sorters: { initial: [{ field: "createdAt", order: "desc" }] },
  });

  const { mutate: deleteOne } = useDelete();
  const customers = result?.data ?? [];

  return (
    // ... table header ...
    <TableBody>
      {customers.map((customer) => (
        <TableRow key={customer.id}>
          {/* ... other cells ... */}
          <TableCell className="text-right">
            <Link href={`/dashboard/customers/edit/${customer.id}`}>
              <Button variant="ghost" size="sm">
                <Pencil className="size-4" />
              </Button>
            </Link>
            <Button
              variant="ghost"
              size="sm"
              onClick={() =>
                deleteOne(
                  { resource: "customers", id: customer.id },
                  { onSuccess: () => tableQuery.refetch() }
                )
              }
            >
              <Trash2 className="size-4 text-destructive" />
            </Button>
          </TableCell>
        </TableRow>
      ))}
    </TableBody>
  );
}
```

#### Custom action (e.g. "Send Email")

For actions that call a custom API (not standard CRUD), use `useCustomMutation`. It requires `url`, `method`, and `values`:

```tsx
import { useTable, useCustomMutation } from "@refinedev/core";

// Inside component:
const { mutate: sendEmail } = useCustomMutation();
const { tableQuery } = useTable({ ... });

// In Actions cell:
<Button
  variant="ghost"
  size="sm"
  onClick={() =>
    sendEmail(
      {
        url: `customers/${customer.id}/send-email`,
        method: "post",
        values: {},
      },
      {
        onSuccess: () => tableQuery.refetch(),
      }
    )
  }
>
  Send Email
</Button>
```

Create the API route `src/app/api/customers/[id]/send-email/route.ts` that handles the custom logic. The `url` is relative to your API base (e.g. `NEXT_PUBLIC_API_URL` or `/api`).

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
| Add Refine resource | `src/components/providers/refine-provider.tsx` |
| Add validation schema | `src/lib/validation/[name].ts` |
| Add sidebar link | `src/components/layout/Sidebar.tsx` |
| Add Prisma model | `prisma/schema.prisma` then `npx prisma db push` |

---

## 8. Where to Go Next

- **[AGENTS.md](./AGENTS.md)** – Architecture rules and conventions for this project
- **Existing examples** – Study `dashboard/customers`, `dashboard/external-data`, `dashboard/samples/`, `dashboard/admin`
- **Documentation** – [Refine](https://refine.dev/docs), [Prisma](https://www.prisma.io/docs), [Next.js App Router](https://nextjs.org/docs/app)
