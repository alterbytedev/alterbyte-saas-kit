# Roles and permissions

A **permission** allows one thing, such as `invoice:create`. It is defined in
code. A **role** is a set of permissions, such as Manager. A user has one role.

| Built-in role | Can |
| --- | --- |
| `admin` | Use the dashboard, manage users, roles and site settings |
| `manager` | Use the dashboard, manage users |
| `standard` | Use the dashboard, manage their own account |
| `viewer` | Open the dashboard |

## Make a role in the app

1. Open **Roles** in the menu (`/dashboard/admin/roles`) and choose **New role**.
2. Give it a key such as `accountant` and tick its permissions.
3. Open **Users**, select a person and choose the new role.

No code change is needed.

Built-in roles are set back to the list in `prisma/seed.ts` on every deploy. To
change one for good, change it there. Roles you made yourself are left alone.

## Add a permission

This example protects an invoices area.

1. Add the key and its label in `src/lib/rbac/permissions.ts`:

   ```ts
   // in PERMISSIONS
   "invoice:read",
   "invoice:create",

   // in PERMISSION_LABELS
   "invoice:read": "View invoices",
   "invoice:create": "Create invoices",
   ```

2. If built-in roles should have it, add it to the role in `src/lib/rbac/role-permissions.ts` and in `SEED_ROLES` in `prisma/seed.ts`.
3. Protect the page, the actions and the API routes, as shown below.
4. Deploy. The app adds the permission to the database when it starts, and it appears on the Roles page.

Do not rename a key later: roles that use it would lose the access.

## Protect a page

```tsx
export default async function InvoicesPage() {
  const user = await requireVerifiedAllPermissions("invoice:read");
  // ...
}
```

People without the permission go to `/forbidden`. Also set
`requiredPermissions: ["invoice:read"]` on the menu entry in `src/config/nav.ts`,
so they do not see a link they cannot use.

## Protect an action

```ts
export async function createInvoice(formData: FormData) {
  return withActionPermission(["invoice:create"], async (user) => {
    // ...
  });
}
```

## Protect an API route

```ts
export const GET = withPermissionAndRateLimit(["invoice:read"], async (request, user) => {
  // ...
});
```

Add `{ mode: "any" }` as the last argument when one of several permissions is
enough.

## Show a button only to some people

Check on the server and pass the answer to the component:

```tsx
const user = await requireVerifiedAllPermissions("invoice:read");
const permissions = await getPermissionsForRoleAsync(user.role);

return <InvoiceTable canCreate={permissions.includes("invoice:create")} />;
```

A hidden button protects nothing by itself. The action behind it needs its own
check.

## Try it

Sign in as someone with the role and as someone without it, and open the page
address directly. For the second person the page must lead to `/forbidden` and
the API must answer 403.

## When it does not work

| Problem | Check |
| --- | --- |
| The permission is missing on the Roles page | It has a label, and the app was restarted |
| A role has the permission but is refused | The key is spelled the same in the role and in the guard |
| A built-in role lost a permission after a deploy | It is missing in `SEED_ROLES` in `prisma/seed.ts` |
| TypeScript refuses the key | It is missing in `PERMISSIONS` |
