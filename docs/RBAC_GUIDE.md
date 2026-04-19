# RBAC Setup Guide: Complete Tutorial

This guide walks you through adding a new route with a new role and permission from scratch. We'll use a real example: **Creating an Invoicing Module accessible only to users with the `accountant` role.**

## Table of Contents

1. [Understand the Architecture](#understand-the-architecture)
2. [Step-by-Step Setup](#step-by-step-setup)
3. [Example Scenario](#example-scenario)
4. [Common Patterns](#common-patterns)
5. [Troubleshooting](#troubleshooting)

---

## Understand the Architecture

Before we start, understand how RBAC works in this system:

```
┌─────────────────────────────────────────────────────────────┐
│                    PERMISSION                               │
│            (Code-reviewed, hardcoded)                        │
│  Example: "invoice:create", "invoice:approve"               │
└─────────────────────────────────────────────────────────────┘
                            ▲
                            │
            ┌───────────────┴───────────────┐
            │                               │
    ┌───────▼─────────┐          ┌─────────▼──────────┐
    │  BUILT-IN ROLES │          │  CUSTOM ROLES      │
    │  (Hardcoded)    │          │  (Database-driven) │
    │  • admin        │          │  • accountant      │
    │  • manager      │          │  • auditor         │
    │  • standard     │          │  • hr-specialist   │
    │  • viewer       │          │  (created by admins)
    └─────────────────┘          └────────────────────┘
            │                              │
            └──────────────┬───────────────┘
                           │
                    ┌──────▼──────┐
                    │ USER        │
                    │ role: "admin"
                    └─────────────┘
```

**Key Points:**
- **Permissions** are code-reviewed and require deployment to add
- **Built-in roles** are hardcoded (admin, manager, standard, viewer)
- **Custom roles** are created in the admin UI with zero code changes
- **At runtime**, the system checks: Does this user's role have this permission?

---

## Step-by-Step Setup

### Phase 1: Define the Permission (Code Change)

#### Step 1.1: Add permission to `permissions.ts`

Open `src/lib/rbac/permissions.ts` and add your permissions:

```typescript
export const PERMISSIONS = [
  "app:dashboard",
  "app:account",
  "admin:users",
  "admin:site",
  "invoice:read",     // ← Add: View invoices
  "invoice:create",   // ← Add: Create new invoices
  "invoice:approve",  // ← Add: Approve invoices for payment
  "invoice:export",   // ← Add: Export invoices as PDF/CSV
] as const;
```

Then add labels for the UI:

```typescript
export const PERMISSION_LABELS: Record<Permission, string> = {
  "app:dashboard": "Access Dashboard",
  "app:account": "Manage Own Account",
  "admin:users": "Manage Users",
  "admin:site": "Manage Site Configuration",
  "invoice:read": "View Invoices",            // ← Add this
  "invoice:create": "Create Invoices",        // ← Add this
  "invoice:approve": "Approve Invoices",      // ← Add this
  "invoice:export": "Export Invoices",        // ← Add this
};
```

**Why:** Permissions are the API contract. They're code-reviewed and stable.

---

#### Step 1.2: Update `ROLE_PERMISSIONS` (optional)

If you want to give invoice permissions to existing built-in roles, update `src/lib/rbac/role-permissions.ts`:

```typescript
export const ROLE_PERMISSIONS: Record<Role, readonly Permission[]> = {
  admin: [
    "app:dashboard",
    "app:account",
    "admin:users",
    "admin:site",
    "invoice:read",     // ← Add: admins can read invoices
    "invoice:create",   // ← Add: admins can create invoices
    "invoice:approve",  // ← Add: admins can approve invoices
    "invoice:export",   // ← Add: admins can export invoices
  ],
  manager: [
    "app:dashboard",
    "app:account",
    "admin:users",
    "invoice:read",     // ← Managers can view invoices
    "invoice:create",   // ← Managers can create invoices
  ],
  standard: ["app:dashboard", "app:account", "invoice:read"],  // ← Standard users can only view
  viewer: ["app:dashboard"],
};
```

**Note:** If you only want the custom `accountant` role to have invoice permissions, **skip this step**. Then accountants will have these permissions while standard users don't.

---

#### Step 1.3: Verify TypeScript Compilation

Run the type check to make sure there are no errors:

```bash
npm run typecheck
```

You should see no errors. This confirms the permission is correctly added.

---

### Phase 2: Create the Route (Code Change)

#### Step 2.1: Create the API routes

Create a new file: `src/app/api/invoices/route.ts`

```typescript
import { NextResponse } from "next/server";
import { withPermissionAndRateLimit } from "@/lib/server/api-helpers";
import { prisma } from "@/lib/server/prisma";
import { parseBody, parsePagination } from "@/lib/server/api-helpers";
import { z } from "zod";

// List invoices — requires "invoice:read" permission
export const GET = withPermissionAndRateLimit(
  "invoice:read",
  async (req, { user }) => {
    const pagination = parsePagination(req.nextUrl.searchParams);
    const invoices = await prisma.invoice.findMany({
      skip: pagination.skip,
      take: pagination.take,
      orderBy: { createdAt: "desc" },
    });
    return NextResponse.json({ data: invoices });
  }
);

// Create invoice — requires "invoice:create" permission
const createInvoiceSchema = z.object({
  clientName: z.string().min(1),
  amount: z.number().positive(),
  dueDate: z.string().datetime(),
  items: z.array(z.object({ description: z.string(), quantity: z.number() })),
});

export const POST = withPermissionAndRateLimit(
  "invoice:create",
  async (req, { user }) => {
    const body = await parseBody(createInvoiceSchema, req);
    
    const invoice = await prisma.invoice.create({
      data: {
        clientName: body.clientName,
        amount: body.amount,
        dueDate: new Date(body.dueDate),
        status: "draft",
        createdBy: user.id,
        items: { create: body.items },
      },
    });
    
    return NextResponse.json({ data: invoice }, { status: 201 });
  }
);
```

Create another file: `src/app/api/invoices/[id]/approve/route.ts`

```typescript
import { NextResponse } from "next/server";
import { withPermissionAndRateLimit } from "@/lib/server/api-helpers";
import { prisma } from "@/lib/server/prisma";

// Approve invoice for payment — requires "invoice:approve" permission
export const POST = withPermissionAndRateLimit(
  "invoice:approve",
  async (req, { user }, { params }) => {
    const { id } = params;
    
    const invoice = await prisma.invoice.update({
      where: { id },
      data: {
        status: "approved",
        approvedBy: user.id,
        approvedAt: new Date(),
      },
    });
    
    return NextResponse.json({ data: invoice });
  }
);
```

**How it works:**
- `withPermissionAndRateLimit("invoice:read", handler)` checks the permission first
- If the user lacks the permission, they get a 403 (Forbidden) response
- Only users with that permission can reach your handler
- The `user` object contains the authenticated user's data

---

#### Step 2.2: Create the dashboard page

Create `src/app/dashboard/invoices/page.tsx`:

```typescript
import { requireAllPermissions } from "@/lib/server/auth";
import { getAuthUser } from "@/lib/server/auth";
import { prisma } from "@/lib/server/prisma";
import InvoiceList from "@/components/invoices/invoice-list";
import CreateInvoiceButton from "@/components/invoices/create-invoice-button";

export default async function InvoicesDashboard() {
  const user = await getAuthUser();
  
  // Page requires at least 'invoice:read' permission to view
  await requireAllPermissions("invoice:read");

  // Fetch invoices
  const invoices = await prisma.invoice.findMany({
    orderBy: { createdAt: "desc" },
    take: 50,
  });

  return (
    <div className="p-8">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-3xl font-bold">Invoices</h1>
          <p className="text-gray-600 mt-2">Manage and track all invoices</p>
        </div>
        
        {/* Show "Create Invoice" button only if user has permission */}
        {user && (
          <CreateInvoiceButton 
            canCreate={user.role === "accountant" || user.role === "admin"} 
          />
        )}
      </div>

      <InvoiceList invoices={invoices} user={user} />
    </div>
  );
}
```

**Key functions:**
- `requireAllPermissions("invoice:read")` — page requires this permission; redirects if user lacks it
- Use `user.role` or permission checks to conditionally show features (create, approve buttons)

---

### Phase 3: Create the Custom Role (Database & Admin UI)

#### Step 3.1: Start the development server

```bash
npm run dev
```

Visit `http://localhost:3000`

---

#### Step 3.2: Navigate to Admin Roles

1. Log in as an admin user
2. Go to `/dashboard/admin`
3. Click the **"Roles"** tab (if it exists in your nav)
4. Click **"Create Role"** button

---

#### Step 3.3: Create the `accountant` role

Fill in the form:

| Field | Value |
|-------|-------|
| **Name** | `accountant` |
| **Label** | `Accountant` |
| **Description** | Users responsible for creating, managing, and approving invoices |
| **Permissions** | Check: ✓ "View Invoices", ✓ "Create Invoices", ✓ "Approve Invoices", ✓ "Export Invoices" |

Click **"Create"**.

**Result:** A new `accountant` role is created in the database with invoice permissions.

---

#### Step 3.4: Create another custom role (optional)

You can also create a restricted role for employees who can only view invoices:

| Field | Value |
|-------|-------|
| **Name** | `employee` |
| **Label** | `Employee (View Only)` |
| **Description** | Regular employees can view invoices but cannot create or approve |
| **Permissions** | Check: ✓ "View Invoices" (nothing else) |

Click **"Create"**.

---

#### Step 3.5: Assign roles to test users

1. Go to `/dashboard/admin` → **"Users"** tab
2. Find or create test users
3. Edit each user:
   - **User 1:** Change role to **`accountant`** (full invoice access)
   - **User 2:** Change role to **`employee`** (view-only access)
   - **User 3:** Keep as **`standard`** (no invoice access)
4. Click **"Save"** for each

---

### Phase 4: Test the Setup

#### Step 4.1: Test with the accountant role

1. Log out if you're logged in
2. Log in with the test user assigned to **`accountant`** role

---

#### Step 4.2: Verify full access (accountant)

**Test 1: List invoices**
```bash
curl http://localhost:3000/api/invoices
```

You should get a 200 response with invoice data:
```json
{
  "data": [
    {
      "id": "invoice-1",
      "clientName": "Acme Corp",
      "amount": 5000,
      "status": "approved",
      "createdAt": "2026-04-19T10:00:00Z"
    }
  ]
}
```

**Test 2: Create an invoice**
```bash
curl -X POST http://localhost:3000/api/invoices \
  -H "Content-Type: application/json" \
  -d '{
    "clientName": "Tech Startup Inc",
    "amount": 3500,
    "dueDate": "2026-05-19T23:59:59Z",
    "items": [
      {"description": "Consulting Services", "quantity": 10}
    ]
  }'
```

Should return 201 with the created invoice.

**Test 3: Approve an invoice**
```bash
curl -X POST http://localhost:3000/api/invoices/invoice-1/approve
```

Should return 200 with updated invoice status: `"status": "approved"`.

**Test 4: Dashboard page loads**
- Visit `http://localhost:3000/dashboard/invoices`
- You should see the invoices list and a "Create Invoice" button

---

#### Step 4.3: Test view-only access (employee)

1. Log out
2. Log in with the user assigned to **`employee`** role

**Expected behavior:**
- ✓ Can visit `/dashboard/invoices` and see the list
- ✓ Can call `GET /api/invoices` successfully
- ❌ **Cannot** see the "Create Invoice" button (conditional UI)
- ❌ Cannot call `POST /api/invoices` → 403 Forbidden
- ❌ Cannot call `/api/invoices/[id]/approve` → 403 Forbidden

---

#### Step 4.4: Test no access (standard user)

1. Log out
2. Log in with a **`standard`** user (no invoice permissions)

**Expected behavior:**
- ❌ Cannot visit `/dashboard/invoices` → 403 Forbidden or redirect
- ❌ Cannot call `GET /api/invoices` → 403 Forbidden
- ❌ Cannot create or approve invoices

---

### Phase 5: Deploy (Production)

```bash
npm run check          # Verify everything (lint, typecheck, test, build)
git add .
git commit -m "feat: add invoicing module with invoice permissions and accountant role"
git push
```

Your permissions and routes are now in production. Admins can create or modify roles (like `accountant`) and assign invoice permissions without any code changes or re-deployment.

---

## Example Scenario

Let's walk through another real-world example: **"Add a Document Collaboration feature with granular permissions for different team roles."**

### Scenario Setup

You want to add a document management system where:
- **Admins** can create, edit, delete, and share documents
- **Managers** can create, edit, and share (but not delete)
- **Team Leads** (new custom role) can create and edit their own documents, share with team
- **Contributors** (new custom role) can edit documents shared with them but cannot create or delete
- **Viewers** can only view documents

### Permissions

Add to `src/lib/rbac/permissions.ts`:

```typescript
export const PERMISSIONS = [
  // ... existing permissions ...
  "document:read",
  "document:create",
  "document:edit",
  "document:delete",
  "document:share",
  "document:comment",
] as const;

export const PERMISSION_LABELS: Record<Permission, string> = {
  // ... existing labels ...
  "document:read": "View Documents",
  "document:create": "Create New Documents",
  "document:edit": "Edit Documents",
  "document:delete": "Delete Documents",
  "document:share": "Share Documents with Others",
  "document:comment": "Add Comments to Documents",
};
```

### Update Built-in Roles

Update `src/lib/rbac/role-permissions.ts`:

```typescript
export const ROLE_PERMISSIONS: Record<Role, readonly Permission[]> = {
  admin: [
    "app:dashboard",
    "app:account",
    "admin:users",
    "admin:site",
    "document:read",
    "document:create",
    "document:edit",
    "document:delete",
    "document:share",
    "document:comment",
  ],
  manager: [
    "app:dashboard",
    "app:account",
    "admin:users",
    "document:read",
    "document:create",
    "document:edit",
    "document:share",
    "document:comment",
  ],
  standard: [
    "app:dashboard",
    "app:account",
    "document:read",
    "document:comment",
  ],
  viewer: ["app:dashboard", "document:read"],
};
```

### Create the API Routes

`src/app/api/documents/route.ts`:

```typescript
import { NextResponse } from "next/server";
import { withPermissionAndRateLimit } from "@/lib/server/api-helpers";

// List documents — requires "document:read"
export const GET = withPermissionAndRateLimit(
  "document:read",
  async (req, { user }) => {
    const documents = await prisma.document.findMany({
      where: {
        OR: [
          { ownerId: user.id },
          { sharedWith: { some: { userId: user.id } } },
        ],
      },
    });
    return NextResponse.json({ data: documents });
  }
);

// Create document — requires "document:create"
export const POST = withPermissionAndRateLimit(
  "document:create",
  async (req, { user }) => {
    const { title, content } = await req.json();
    const doc = await prisma.document.create({
      data: { title, content, ownerId: user.id },
    });
    return NextResponse.json({ data: doc }, { status: 201 });
  }
);
```

`src/app/api/documents/[id]/route.ts`:

```typescript
// Update document — requires "document:edit"
export const PATCH = withPermissionAndRateLimit(
  "document:edit",
  async (req, { user }, { params }) => {
    const { id } = params;
    const { title, content } = await req.json();
    
    const doc = await prisma.document.update({
      where: { id },
      data: { title, content, updatedAt: new Date() },
    });
    
    return NextResponse.json({ data: doc });
  }
);

// Delete document — requires "document:delete"
export const DELETE = withPermissionAndRateLimit(
  "document:delete",
  async (req, { user }, { params }) => {
    const { id } = params;
    await prisma.document.delete({ where: { id } });
    return NextResponse.json({ success: true });
  }
);
```

### Create Custom Roles (Admin UI)

**Team Lead Role:**
1. Go to `/dashboard/admin` → Roles → Create Role
2. Fill in:
   - **Name:** `team-lead`
   - **Label:** `Team Lead`
   - **Permissions:** document:read, document:create, document:edit, document:share, document:comment

**Contributor Role:**
1. Create another role:
   - **Name:** `contributor`
   - **Label:** `Contributor`
   - **Permissions:** document:read, document:edit, document:comment (no create, delete, share)

### Result

Now you have:
- **Admins** — full control
- **Managers** — can create and share, but not delete
- **Team Leads** — can create, edit, share documents with team
- **Contributors** — can edit shared documents and comment
- **Viewers** — read-only access
- **Standard Users** — read documents they have access to + comment

All configured without changing code after initial deployment. To adjust permissions later, just edit the role in the admin UI.

---

## Common Patterns

### Pattern 1: Fine-Grained Permissions

Create multiple permissions for one resource:

```typescript
export const PERMISSIONS = [
  "document:read",
  "document:create",
  "document:update",
  "document:delete",
] as const;
```

Then assign granularly:

```typescript
export const ROLE_PERMISSIONS: Record<Role, readonly Permission[]> = {
  admin: ["document:read", "document:create", "document:update", "document:delete"],
  manager: ["document:read", "document:create", "document:update"],
  standard: ["document:read", "document:create"],
  viewer: ["document:read"],
};
```

---

### Pattern 2: Conditional UI Rendering

In a Client Component, hide features if the user lacks permissions:

```typescript
"use client";

import { useAuthStore } from "@/hooks/use-auth";
import { roleHasPermission } from "@/lib/rbac";

export function ExportButton() {
  const { user } = useAuthStore();
  
  // Hide if user doesn't have permission
  if (!user || !roleHasPermission(user.role, "report:export")) {
    return null;
  }

  return <button onClick={handleExport}>Export Report</button>;
}
```

---

### Pattern 3: Multiple Permission Check

Require multiple permissions:

```typescript
import { requireAllPermissions } from "@/lib/server/auth";

export default async function AdminPanel() {
  // User must have ALL of these permissions
  await requireAllPermissions("admin:users", "admin:site");
  
  return <div>Admin content</div>;
}
```

Or check with `AND`:

```typescript
import { roleHasAllPermissions } from "@/lib/rbac";

if (roleHasAllPermissions(user.role, "report:export", "report:schedule")) {
  // Can export and schedule
}
```

---

### Pattern 4: Custom Role with Limited Scope

**Scenario:** Create a "content-editor" role that can only edit content, not manage users.

**Steps:**

1. Add permissions:
```typescript
export const PERMISSIONS = [
  // ... existing ...
  "content:read",
  "content:edit",
  "content:publish",
] as const;
```

2. Create role in admin UI:
   - **Name:** `content-editor`
   - **Permissions:** content:read, content:edit, content:publish (NOT admin:users)

3. Create the route:
```typescript
export const PATCH = withPermissionAndRateLimit(
  "content:edit",
  async (req, { user }) => {
    // Only content editors can reach here
  }
);
```

---

## Troubleshooting

### Issue: "Permission not found" error

**Cause:** You added the permission to the code but didn't build.

**Solution:**
```bash
npm run typecheck
npm run build
```

---

### Issue: User can't access the route even with the permission

**Cause:** The permission string might be different in the database vs. code.

**Solution:**
1. Check spelling: `"testing:edit"` (code) vs. what's in the database
2. Go to admin UI → Roles tab
3. Click the role → verify the permission is checked
4. Restart the dev server

---

### Issue: Database migration failed

**Cause:** You might have changed the schema in an incompatible way.

**Solution:**
```bash
# Reset the database (dev only!)
npm run db:reset

# Or create a proper migration
npm run db:migrate
```

---

### Issue: "accountant is not a valid role" TypeScript error

**Cause:** You used a custom role name where the built-in `Role` type is expected.

**Solution:** Use `string` instead of `Role` type for custom roles:

```typescript
// Wrong ❌
const role: Role = "accountant";  // TypeScript error

// Right ✓
const role = "accountant"; // type is inferred as string
```

Or get the role from the database (it's already a string):

```typescript
const user = await getAuthUser();
console.log(user.role); // Always a string (could be "accountant", "admin", etc.)
```

---

## Summary

| Step | What | Where | Code Change? | Example |
|------|------|-------|--------------|---------|
| 1 | Add permissions | `src/lib/rbac/permissions.ts` | ✅ Yes | `"invoice:create"`, `"invoice:approve"` |
| 2 | Update built-in roles (optional) | `src/lib/rbac/role-permissions.ts` | ✅ Yes | Give `manager` the `invoice:create` permission |
| 3 | Create API routes | `src/app/api/...` | ✅ Yes | `POST /api/invoices` with `withPermissionAndRateLimit` |
| 4 | Create dashboard pages | `src/app/dashboard/...` | ✅ Yes | `/dashboard/invoices` with `requireAllPermissions` |
| 5 | Create custom role | Admin UI at `/dashboard/admin` | ❌ No | Create `accountant` role with invoice permissions |
| 6 | Assign roles to users | Admin UI at `/dashboard/admin` | ❌ No | Assign `accountant` role to accounting team |
| 7 | Deploy | Git push | ✅ Yes | All permissions & routes deployed |

**Key Insight:** Steps 1-4 require code changes and deployment. Steps 5-6 are done by admins in the UI with zero re-deployment.

---

## Next Steps

- Read [CLAUDE.md](../CLAUDE.md) for architecture overview
- Check [permissions.ts](../src/lib/rbac/permissions.ts) for existing permissions
- Explore [api-helpers.ts](../src/lib/server/api-helpers.ts) for other guard types
- Review [ability.ts](../src/lib/rbac/ability.ts) for fine-grained authorization (CASL)
