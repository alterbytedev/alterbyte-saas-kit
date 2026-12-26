# Roles and permissions

A **permission** opens a page or allows one action on it, such as adding an
invoice. Developers list them in the code, each with the lowest **role** that has
it. Everyone has one role in their [tenant](./tenants.md):

| Role | Meant for |
| --- | --- |
| Super admin | Runs the platform and chooses who is admin. Sees data only where they are a member |
| Tenant admin | Adds and manages operators and viewers. Can do everything with the data |
| Operator | Works with the data: adds, changes and deletes |
| Viewer | Looks at the data and changes nothing |

**A higher role always has what a lower role has.** So for every page and action
there is one question: from which role on? The roles are the same in every tenant,
and there are no others. **And everyone manages only the people below them.**

With [multi-tenancy off](./tenants.md#one-tenant-or-many), Tenant admin is called
**Admin** and the Tenant page is called **Team**. The rest is the same.

A **super admin** runs the platform and opens Tenants, Users, Roles, Site settings
and Errors. It is no role that someone in a tenant can give, and it gives no access
to the data of other tenants.

| | Decides | Set by |
| --- | --- | --- |
| Operator or Viewer | What someone can do in their own tenant | Tenant admins, on the **Tenant** page |
| Tenant admin | Who manages a tenant | Super admins, on the **Tenants** and **Users** pages |
| What a role can do | The same for every tenant | Super admins, on the **Roles** page |
| Super admin | Who runs the platform | Super admins, on the **Users** page |

## Change what a role can do

1. Open **Roles** in the menu (`/dashboard/platform/roles`).
2. Search the page or action, then tick the roles that need it. Ticks follow each other: a tick for Viewer also ticks Operator, and an action ticks its page.
3. Save. It applies at once in every tenant, without a deploy.

**Changed** marks what differs from the code. **Reset to default** brings the
defaults back, once you save. Super admins and tenant admins always have
everything, so their ticks are fixed. A role that may manage people still only
manages the roles below it.

Give a role only what it needs. It is easier to open something later than to find
out who should not have had it.

## Super admins and users

- The first super admin is the account from `ADMIN_EMAIL`. Make another one on the Users page: open the person and choose **Make super admin**. Give it to as few people as possible.
- Nobody can change this for themselves or remove their own account, and at least one super admin always stays.
- **Add user** makes an account without a tenant, for example for another super admin. It emails a link to choose a password, valid for 7 days. Everyone else is better invited to a tenant.
- Nobody can set or see someone else's password. **Send reset link** emails the person a link to choose a new one, which also signs them out everywhere. Both need `SMTP_*`.
- Someone who has not verified their email cannot use the dashboard or its actions.
- A super admin can [look at the site as someone else](./sign-in-security.md#look-as-someone-else), to see what that person sees.

## Add a page with permissions

This example protects an invoices area.

1. Add the page to a section in `src/config/nav.ts`:

   ```ts
   {
     href: "/dashboard/invoices",
     label: "Invoices",
     icon: Receipt,
     permission: "invoice:read",
     from: "viewer",
     actions: {
       "invoice:create": { label: "Add invoices", from: "operator" },
       "invoice:delete": { label: "Delete invoices", from: "admin" },
     },
   },
   ```

   `permission` opens the page. `actions` are the other things people can do there; leave it out if there are none. `from` is the lowest role that starts with it. People read the labels without the page next to them, so write "Add invoices", not "Add".

   A page for super admins gets `platform: true` instead of `from`, and an address below `/dashboard/platform`.

2. Start the page with a check on the same address:

   ```tsx
   export default async function InvoicesPage() {
     const user = await requirePageAccess("/dashboard/invoices");
     // ...
   }
   ```

3. Protect the actions and the API routes, as shown below.
4. Deploy. The page is in the menu, on the Roles page and in the explanation of the roles on the Tenant page.

People without the permission do not see the link, and the address leads them to
`/forbidden`. A page below it, such as `/dashboard/invoices/[id]`, uses the same
line with `"/dashboard/invoices"`. `npm test` fails when a dashboard page is not
in the list or does not start with the check.

Do not rename a permission later: what was changed for it on the Roles page would be lost.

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
lets a person open every invoice by changing the id in the address. Rows belong to
a tenant, so name it in the query. In the code it is called a tenant:

```ts
const tenant = await getActiveTenant(user);
prisma.invoice.findFirst({ where: { id, tenantId: tenant.id } });
```

[Tenants](./tenants.md) explains who is in one and what they can do there.

## Show a button only to some people

Check on the server and pass the answer to the component:

```tsx
const user = await requirePageAccess("/dashboard/invoices");
const permissions = await getPermissions(user); // @/lib/server/permissions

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
| A role has the tick but is refused | The key in `withActionPermission` is the one in `src/config/nav.ts` |
| Ticking one page also opens another | They share a permission. Give one its own in `src/config/nav.ts` |
| Everything leads to `/welcome` | The person is not in a tenant yet |
| A tenant admin cannot open Users or Roles | Those are for super admins, on purpose |
| TypeScript refuses the key | It is missing in `src/config/nav.ts` |
