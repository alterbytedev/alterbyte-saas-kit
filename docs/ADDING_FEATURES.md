# Adding New Features

This guide explains how to add new CRUD resources and protected pages to the boilerplate quickly.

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
- Sidebar nav entry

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

```ts
// src/lib/validation/product.ts
import { z } from "zod";

export const productSchema = z.object({
  name: z.string().min(1, "Name is required"),
  description: z.string().optional(),
});

export type ProductInput = z.infer<typeof productSchema>;

export interface Product {
  id: string;
  name: string;
  description?: string | null;
  createdAt?: string;
  updatedAt?: string;
}
```

### 3. API Routes

Use `withAuth` and `parseBody` from `@/lib/server/api-helpers` to reduce boilerplate. See `src/app/api/customers/` for the pattern.

### 4. Pages and Hooks

- **List:** `useCrudList("products", { page, pageSize, sort, order })`
- **Create:** `useCrudCreate("products", { redirectTo: "/dashboard/products" })`
- **Edit:** `useCrudSingle("products", id)` + `useCrudUpdate("products", id, { redirectTo: "..." })`

### 5. Nav Config

Add to `src/config/nav.ts`:

```ts
{ href: "/dashboard/products", label: "Products", icon: Package, resource: "products" },
```

Import `Package` from `lucide-react` if needed.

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

---

## File Conventions

| Type | Location |
|------|----------|
| Validation | `src/lib/validation/{resource}.ts` |
| API routes | `src/app/api/{resources}/route.ts`, `[id]/route.ts` |
| Dashboard pages | `src/app/dashboard/{resources}/` |
| Form components | `src/components/dashboard/{Resource}Form.tsx` |
| Nav config | `src/config/nav.ts` |
