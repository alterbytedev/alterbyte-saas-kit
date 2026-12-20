# RBAC Guide

Use this when you need to protect a page, API route, or feature with role-based permissions.

## TL;DR: Quick Reference

### Add a New Permission

1. Add the permission key to [`src/lib/rbac/permissions.ts`](../src/lib/rbac/permissions.ts).
2. Add its readable label to `PERMISSION_LABELS` in the same file.
3. Optional: assign it to built-in roles in [`src/lib/rbac/role-permissions.ts`](../src/lib/rbac/role-permissions.ts).
4. Guard the server page, route handler, or server action.
5. Run `npm run check`.
6. Deploy. Admins can then assign the permission to custom roles from `/dashboard/admin`.

```ts
// src/lib/rbac/permissions.ts
export const PERMISSIONS = [
  "app:dashboard",
  "app:account",
  "admin:users",
  "admin:site",
  "invoice:read",
  "invoice:create",
] as const;

export const PERMISSION_LABELS: Record<Permission, string> = {
  "app:dashboard": "Access Dashboard",
  "app:account": "Manage Own Account",
  "admin:users": "Manage Users",
  "admin:site": "Manage Site Configuration",
  "invoice:read": "View Invoices",
  "invoice:create": "Create Invoices",
};
```

```ts
// src/lib/rbac/role-permissions.ts
export const ROLE_PERMISSIONS: Record<Role, readonly Permission[]> = {
  admin: ["app:dashboard", "app:account", "admin:users", "admin:site", "invoice:read", "invoice:create"],
  manager: ["app:dashboard", "app:account", "admin:users", "invoice:read"],
  standard: ["app:dashboard", "app:account"],
  viewer: ["app:dashboard"],
};
```

### Protect a Dashboard Page

Use this in Server Components under `src/app/dashboard/...`.

```tsx
import { requireAllPermissions } from "@/lib/server/auth";

export default async function InvoicesPage() {
  const user = await requireAllPermissions("invoice:read");

  return <main>{user.email}</main>;
}
```

Use `requireVerifiedAllPermissions(...)` when the page should also require verified email.

### Protect an API Route

Use this in route handlers under `src/app/api/...`.

```ts
import { NextResponse } from "next/server";
import { withPermissionAndRateLimit } from "@/lib/server/api-helpers";

export const GET = withPermissionAndRateLimit(["invoice:read"], async () => {
  return NextResponse.json({ data: [] });
});

export const POST = withPermissionAndRateLimit(
  ["invoice:create"],
  async (request, user) => {
    return NextResponse.json({ createdBy: user.id }, { status: 201 });
  }
);
```

Require at least one permission:

```ts
export const GET = withPermissionAndRateLimit(
  ["invoice:read", "admin:site"],
  async () => NextResponse.json({ ok: true }),
  { mode: "any" }
);
```

### Protect a Server Action

```ts
"use server";

import { withActionPermission } from "@/lib/server/action-helpers";

export async function createInvoice(formData: FormData) {
  return withActionPermission(["invoice:create"], async (user) => {
    // user is authenticated and has invoice:create
  });
}
```

### Show or Hide UI by Permission

For built-in roles only, client-safe sync helpers are available from `@/lib/rbac`.

```tsx
"use client";

import { roleHasPermission } from "@/lib/rbac";

export function InvoiceActions({ role }: { role: "admin" | "manager" | "standard" | "viewer" }) {
  if (!roleHasPermission(role, "invoice:create")) return null;

  return <button type="button">Create invoice</button>;
}
```

For custom roles, check permissions on the server with `getPermissionsForRoleAsync` and pass booleans to the client component.

```tsx
import { getPermissionsForRoleAsync } from "@/lib/rbac/role-cache";
import { requireAllPermissions } from "@/lib/server/auth";

export default async function InvoicesPage() {
  const user = await requireAllPermissions("invoice:read");
  const permissions = await getPermissionsForRoleAsync(user.role);

  return <InvoiceActions canCreate={permissions.includes("invoice:create")} />;
}
```

### Create a Custom Role

No code change is needed after the permission exists.

1. Go to `/dashboard/admin`.
2. Open **Roles** in the sidebar.
3. Create a role such as `accountant`.
4. Select permissions such as `invoice:read` and `invoice:create`.
5. Assign users to the new role from the Users area.

### Which Helper Should I Use?

| Need | Use |
| --- | --- |
| Server page requires all permissions | `requireAllPermissions("a:b", "c:d")` |
| Server page requires one of several permissions | `requireAnyPermission("a:b", "c:d")` |
| Server page requires verified email plus permissions | `requireVerifiedAllPermissions("a:b")` |
| API route requires permissions | `withPermissionAndRateLimit(["a:b"], handler)` |
| API route requires a specific role string | `withRoleAndRateLimit(["admin"], handler)` |
| Server action requires permissions | `withActionPermission(["a:b"], handler)` |
| Load DB-backed custom role permissions on server | `getPermissionsForRoleAsync(role)` |
| Client check for built-in roles only | `roleHasPermission(role, permission)` |

## Practical Workflow: Add an Invoices Area

### 1. Define Permissions

Add resource-action permission names to `src/lib/rbac/permissions.ts`.

```ts
export const PERMISSIONS = [
  // existing permissions...
  "invoice:read",
  "invoice:create",
  "invoice:approve",
  "invoice:export",
] as const;
```

Then add labels:

```ts
export const PERMISSION_LABELS: Record<Permission, string> = {
  // existing labels...
  "invoice:read": "View Invoices",
  "invoice:create": "Create Invoices",
  "invoice:approve": "Approve Invoices",
  "invoice:export": "Export Invoices",
};
```

Use `resource:action` names. They are easy to grep and stable enough to treat like an API contract.

### 2. Assign Built-In Roles, If Needed

Only edit `ROLE_PERMISSIONS` when a built-in role should get the permission by default.

```ts
export const ROLE_PERMISSIONS: Record<Role, readonly Permission[]> = {
  admin: [
    "app:dashboard",
    "app:account",
    "admin:users",
    "admin:site",
    "invoice:read",
    "invoice:create",
    "invoice:approve",
    "invoice:export",
  ],
  manager: [
    "app:dashboard",
    "app:account",
    "admin:users",
    "invoice:read",
    "invoice:create",
  ],
  standard: ["app:dashboard", "app:account"],
  viewer: ["app:dashboard"],
};
```

Skip this step if only custom roles, such as `accountant`, should receive the permission. Custom roles are managed in the database from the admin UI.

### 3. Guard the Dashboard Page

```tsx
import { requireAllPermissions } from "@/lib/server/auth";
import { getPermissionsForRoleAsync } from "@/lib/rbac/role-cache";
import { prisma } from "@/lib/server/prisma";
import { InvoiceActions } from "@/components/dashboard/invoice-actions";

export default async function InvoicesPage() {
  const user = await requireAllPermissions("invoice:read");
  const permissions = await getPermissionsForRoleAsync(user.role);

  const invoices = await prisma.invoice.findMany({
    orderBy: { createdAt: "desc" },
    take: 50,
  });

  return (
    <main className="space-y-6">
      <header className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Invoices</h1>
          <p className="text-sm text-muted-foreground">Manage customer invoices.</p>
        </div>
        <InvoiceActions canCreate={permissions.includes("invoice:create")} />
      </header>

      {/* render invoices */}
    </main>
  );
}
```

Do not rely on hidden buttons as authorization. The page, API route, or action still needs the server-side guard.

### 4. Guard API Routes

```ts
import { NextResponse } from "next/server";
import { z } from "zod";
import {
  parseBody,
  withPermissionAndRateLimit,
} from "@/lib/server/api-helpers";
import { prisma } from "@/lib/server/prisma";

const createInvoiceSchema = z.object({
  clientName: z.string().min(1),
  amount: z.number().positive(),
});

export const GET = withPermissionAndRateLimit(["invoice:read"], async () => {
  const invoices = await prisma.invoice.findMany({
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({ data: invoices });
});

export const POST = withPermissionAndRateLimit(
  ["invoice:create"],
  async (request, user) => {
    const parsed = parseBody(createInvoiceSchema, await request.json());

    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error }, { status: 400 });
    }

    const invoice = await prisma.invoice.create({
      data: {
        clientName: parsed.data.clientName,
        amount: parsed.data.amount,
        createdById: user.id,
      },
    });

    return NextResponse.json({ data: invoice }, { status: 201 });
  }
);
```

For per-user resources, include ownership constraints in service/database calls. Never read, update, or delete protected user-owned records by `id` alone.

### 5. Create the Custom Role

After deploy, create the role in `/dashboard/admin`.

Example:

| Role | Permissions |
| --- | --- |
| `accountant` | `invoice:read`, `invoice:create`, `invoice:approve`, `invoice:export` |
| `billing-viewer` | `invoice:read` |

Then assign test users to each role and verify access.

### 6. Verify

Run:

```bash
npm run check
```

At minimum, test:

- user with permission can access the page and API route
- user without permission is redirected to `/forbidden` for pages
- user without permission gets `403` for API routes
- custom role permissions work after assignment in `/dashboard/admin`

## How RBAC Works Here

This project uses a hybrid RBAC model.

Permissions are code-defined in `src/lib/rbac/permissions.ts`. Adding a new permission requires a code change and deploy because permission keys are the application contract.

Built-in roles are defined in `src/lib/rbac/role-permissions.ts`:

- `admin`
- `manager`
- `standard`
- `viewer`

Custom roles are database-backed. Admins create and edit them in `/dashboard/admin` without code changes, but they can only assign permissions that already exist in the code-defined permission catalog.

Runtime permission lookup uses `getPermissionsForRoleAsync(role)`. It reads database role permissions first and falls back to the static built-in role map when needed.

## Rules of Thumb

- Prefer permissions over hardcoded role checks for feature access.
- Use role checks only for truly role-specific behavior, such as admin-only system areas.
- Add narrow permissions, such as `invoice:read` and `invoice:create`, instead of one broad permission when actions have different risk.
- Keep permission names stable. Renaming a permission can break saved custom role assignments.
- Keep route handlers and server actions thin. Put business logic in `src/lib/server/services/`.
- Validate input with Zod at API and form boundaries.
- Use `getPermissionsForRoleAsync` for custom roles. The sync helpers in `@/lib/rbac` are only for built-in role maps.

## Common Mistakes

### Passing a String to API Permission Helpers

Use an array:

```ts
withPermissionAndRateLimit(["invoice:read"], handler);
```

Do not use:

```ts
withPermissionAndRateLimit("invoice:read", handler);
```

### Checking Custom Roles With Built-In Role Helpers

`roleHasPermission` uses the static built-in role map. It does not load custom roles from the database.

For custom roles, do this on the server:

```ts
const permissions = await getPermissionsForRoleAsync(user.role);
const canCreate = permissions.includes("invoice:create");
```

### Using UI Visibility as Security

Hiding a button is useful UX, not authorization. Always protect the server page, route handler, or server action.

### Updating or Deleting by ID Alone

If a resource belongs to a user, include ownership in the query.

```ts
await prisma.invoice.update({
  where: {
    id,
    userId: user.id,
  },
  data,
});
```

Use the actual Prisma unique constraints available for the model. If the model does not support `where: { id, userId }`, enforce ownership with a read/check inside a service.

## Troubleshooting

### Permission Does Not Show in Admin UI

Check:

1. The key is in `PERMISSIONS`.
2. The key has a label in `PERMISSION_LABELS`.
3. The app has been rebuilt/restarted.
4. Permission sync has run in the environment.

### User Has Role But Still Gets Forbidden

Check:

1. The route/page guard uses the exact same permission string.
2. The custom role has the permission selected in `/dashboard/admin`.
3. The user is assigned to that role.
4. The user signed out and back in if session data is stale.

### TypeScript Rejects a Custom Role Name

The `Role` type only includes built-in roles. Custom role names are plain strings from the database.

```ts
// Built-in role only
const role: Role = "admin";

// Custom role-capable
const roleName: string = user.role;
```

### `withPermissionAndRateLimit` Type Error

The first argument must be `readonly Permission[]`.

```ts
withPermissionAndRateLimit(["invoice:read"], handler);
```

If TypeScript rejects the permission string, add it to `PERMISSIONS` first.

## Related Files

- [`src/lib/rbac/permissions.ts`](../src/lib/rbac/permissions.ts) - permission catalog and labels
- [`src/lib/rbac/role-permissions.ts`](../src/lib/rbac/role-permissions.ts) - built-in role permission map
- [`src/lib/rbac/role-cache.ts`](../src/lib/rbac/role-cache.ts) - DB-backed permission lookup
- [`src/lib/server/auth.ts`](../src/lib/server/auth.ts) - server page auth and permission guards
- [`src/lib/server/api-helpers.ts`](../src/lib/server/api-helpers.ts) - API auth, role, permission, and rate-limit helpers
- [`src/lib/server/action-helpers.ts`](../src/lib/server/action-helpers.ts) - server action permission wrappers
