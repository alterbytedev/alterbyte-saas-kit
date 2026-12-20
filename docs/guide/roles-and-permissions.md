# Roles and permissions

A **permission** allows one thing, such as `invoice:create`. It is defined in
code. A **role** is a set of permissions, such as Manager. A user has one role.

| Built-in role | Can |
| --- | --- |
| `admin` | Use the dashboard, manage users, roles and site settings |
| `manager` | Use the dashboard, manage everyone except admins |
| `standard` | Use the dashboard, manage their own account |
| `viewer` | Open the dashboard |

## Who can change whom

- You can only change people, and give out roles, with the same access as yours or less. So a manager cannot make anyone an admin, or change an admin's password.
- `admin:site` stands above this rule, because it decides what every role allows. Treat it as full control and give it to as few people as possible.
- Nobody can change their own role or remove themselves.
- At least one person always keeps `admin:users` and `admin:site`. The app refuses the change that would take it from the last one.
- A new role or password applies at once. A new password also signs the person out everywhere.
- A role without permissions allows nothing. Someone who has not verified their email cannot use the dashboard or its actions.

Give each role only what the job needs. It is easier to add a permission later
than to find out who should not have had it.

## Make a role in the app

1. Open **Roles** in the menu (`/dashboard/admin/roles`) and choose **New role**.
2. Give it a key such as `accountant` and tick its permissions.
3. Open **Users**, select a person and choose the new role.

No code change is needed.

Built-in roles are set back to the list in `src/lib/rbac/role-permissions.ts` on
every deploy. To change one for good, change it there. Roles you made yourself are left alone.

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

2. If built-in roles should have it, add it to the role in `src/lib/rbac/role-permissions.ts`.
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

## Protect each row

A permission says what someone may do, not to whose data. `invoice:read` alone
lets a person open every invoice by changing the id in the address. If rows
belong to someone, also ask for the owner in the query:

```ts
prisma.invoice.findFirst({ where: { id, userId: user.id } });
```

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
| A built-in role lost a permission after a deploy | It is missing in `src/lib/rbac/role-permissions.ts` |
| A role or button on the Users page is locked | That person has more access than you |
| TypeScript refuses the key | It is missing in `PERMISSIONS` |
