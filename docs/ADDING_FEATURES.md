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
