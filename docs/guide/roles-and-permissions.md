# Roles and permissions

A **permission** opens a page or allows one action on it, such as adding an
invoice. Developers list the pages and actions in the code. A **role**, such as
Manager, is a choice from that list, and admins make it in the app. A user has one role.

| Built-in role | Can |
| --- | --- |
| `admin` | Everything, also pages added later. This cannot be changed |
| `manager` | Use the dashboard, manage everyone except admins |
| `standard` | Use the dashboard, manage their own account |
| `viewer` | Open the dashboard |

## Who can change whom

- You can only change people, and give out roles, with the same access as yours or less. So a manager cannot make anyone an admin, or change an admin.
- `admin:site` stands above this rule, because it decides what every role allows. Treat it as full control and give it to as few people as possible.
- Nobody can change their own role or remove themselves.
- At least one person always keeps `admin:users` and `admin:site`. The app refuses the change that would take it from the last one.
- Nobody can set or see someone else's password. **Add user** emails the person a link to choose one, valid for 7 days. **Send reset link** emails the person a link to choose a new one, which also signs them out everywhere. Both need `SMTP_*`.
- A new role applies at once.
- A role without permissions allows nothing. Someone who has not verified their email cannot use the dashboard or its actions.

Give each role only what the job needs. It is easier to add a permission later
than to find out who should not have had it.

## Decide what a role can open

1. Open **Roles** in the menu (`/dashboard/admin/roles`).
2. Select a role, or choose **New role** and give it a key such as `accountant`.
3. Every dashboard page is listed with its address. Search, then tick the pages and the actions on them.
4. Save. It applies at once, without a deploy.
5. For a new role: open **Users**, select a person and choose the role.

Ticking an action also ticks its page. Pages that share a permission are one
choice. **Pages by role**, below the list, shows all roles side by side.

The built-in roles can be changed too, except `admin`. Later deploys leave your changes alone.

## Add a page with permissions

This example protects an invoices area.

1. Add the page to a section in `src/config/nav.ts`:

   ```ts
   {
     href: "/dashboard/invoices",
     label: "Invoices",
     icon: Receipt,
     permission: "invoice:read",
     actions: { "invoice:create": "Add", "invoice:delete": "Delete" },
   },
   ```

   `permission` opens the page. `actions` are the other things people can do there; leave it out if there are none.

2. Start the page with a check on the same address:

   ```tsx
   export default async function InvoicesPage() {
     const user = await requirePageAccess("/dashboard/invoices");
     // ...
   }
   ```

3. Protect the actions and the API routes, as shown below.
4. Should a built-in role other than `admin` start with it? Add it to the role in `src/lib/rbac/role-permissions.ts`. They get it once, on the next deploy.
5. Deploy. The page is in the menu and on the Roles page, closed for everyone but admins until a role gets it.

People without the permission do not see the link, and the address leads them to
`/forbidden`. A page below it, such as `/dashboard/invoices/[id]`, uses the same
line with `"/dashboard/invoices"`. `npm test` fails when a dashboard page is not
in the list or does not start with the check.

Do not rename a permission later: roles that use it would lose the access.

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
belong to a person or a company, also ask for the workspace in the query:

```ts
const workspace = await getActiveWorkspace(user);
prisma.invoice.findFirst({ where: { id, workspaceId: workspace.id } });
```

[Workspaces](./workspaces.md) explains who is in a workspace and what they can do there.

## Show a button only to some people

Check on the server and pass the answer to the component:

```tsx
const user = await requirePageAccess("/dashboard/invoices");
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
| A page is missing on the Roles page | It is in `src/config/nav.ts` with a `permission`, and the app was restarted |
| A role has the permission but is refused | The key in `withActionPermission` is the one in `src/config/nav.ts` |
| Ticking one page also opens another | They share a permission. Give one its own in `src/config/nav.ts` |
| A role or button on the Users page is locked | That person has more access than you |
| TypeScript refuses the key | It is missing in `src/config/nav.ts` |
