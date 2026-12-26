# Tenants

Every customer is a **tenant**: a company or a team with its own people and data.
Everyone works in exactly one, and sees nothing of the others. The name in the top
bar shows which one, and leads to the **Tenant** page. An app for a single company
can do without: see [One tenant or many](#one-tenant-or-many).

## Who is who

| | Works in | Can |
| --- | --- | --- |
| **Super admin** | The platform | Create and delete tenants, choose tenant admins, manage all users, decide what each role can do, change site settings, read the error log |
| **Tenant admin** | One tenant | Add, change and remove operators and viewers, change the name of the tenant, and everything below |
| **Operator** | One tenant | Add, change and delete data, and everything below |
| **Viewer** | One tenant | Look at the data |

**Everyone manages only who is below them.** A tenant admin cannot make, change or
remove another tenant admin, and cannot add or delete a tenant: a super admin does.
Nobody in a tenant can change a super admin.

The Tenant page shows them under **What each role can do**, always as it
is set now. See [Roles and permissions](./roles-and-permissions.md) to change it.

A super admin sees the name of every tenant and who is in it, and **not** its data.
In the one tenant they can be a member of themselves, they can do everything.

## One tenant or many

The app serves many customers, or one company or community. A super admin switches
it under **Site settings**, with **Multi-tenancy**. It starts on.

| | On | Off |
| --- | --- | --- |
| For | A product with many customers | One company, club or community |
| Someone new | Joins by invitation | Signs up and works with everyone else at once |
| Public sign-up | Closed at first | Open at first |
| Their role | The one in the invitation | The invitation, else **Role of new people** in Site settings: Viewer or Operator |
| Tenants page, tenant name, leaving | There | Gone |
| Names on screen | Tenant, Tenant admin | Team, Admin |

> **With one tenant and open sign-up, anyone on the internet can make an account
> and see the data.** That is right for a community. For an app inside a company,
> close **User signups** right after switching and invite people instead.

- **Turning it off** needs exactly one tenant: data of customers is never merged. People who were waiting for an invitation join it. Super admins without a tenant stay outside.
- **Turning it on** is always possible. The people and data stay together in the first tenant, and sign-up closes.
- Switching sets sign-up to what fits. After that it is yours to change.
- An admin can still remove someone. That person cannot come back without an invitation.

The code is the same in both: with one tenant, the app has many tenants of which
there is one. So you can change your mind later. The homepage text is not part of
the switch; change it in `src/config/home.ts`.

## Create a tenant

Only a super admin can.

1. Open **Tenants** in the menu and choose **New tenant**.
2. Enter its name and the email of the first tenant admin.
3. That person gets an invitation. After accepting it, they invite the others.

Did the admin never answer, or leave the company? Choose **Invite admin** behind
the tenant. To make someone who is in it admin, open them on the **Users** page and
choose **Change role**. **Delete** removes a tenant with everything in it. The accounts of its
people stay.

## Add a member

1. Open **Tenant** in the menu.
2. Choose **Add member**, enter the email and pick a role below your own.
3. They sign in, or sign up, with **that email address** and accept.

- An invitation is valid for 7 days. Inviting the same address again renews it.
- Without email set up (`SMTP_*`) no message is sent, but the invitation still shows after signing in.
- Public sign-up is closed at first: only invited people can make an account. A super admin can open it under **Site settings**.
- When it is open, someone without an invitation gets an account, but waits on a page that says to ask for one.
- Someone in another tenant sees the invitation too, but has to leave that one before they can accept.

## Leaving

- A tenant with people in it always has at least one admin: the last one cannot leave, step down or be deleted before a super admin made someone else tenant admin.
- Someone who is removed or leaves loses access at once. What they made stays.

## Activity

Tenant admins see **Activity** on the Tenant page: who
changed what and when, newest first (times are UTC), with **Newer** and **Older** to move through it. It stays fast with hundreds of thousands of entries. It covers members and
invitations, the tenant and its name, a super admin who looked at the site as one of its people, and, in the
sample, projects. Entries
are kept for 90 days and removed when the tenant writes a new one. Deleting
a tenant deletes its log. The entry keeps the email of the person, also
after their account is gone.

It is a record for people to read, not a tamper-proof audit trail: a failed
write is reported on the Errors page and does not stop the change.

## Notifications

The bell in the top bar shows what others changed for you: an invitation, another
role, being removed, and a new password. Tenant admins
also see who joined or left. It looks for news once a minute, keeps the
newest 30, and removes them after 90 days. Someone who leaves no
longer sees what was about it. No email is sent for these, except the invitation.

## Use it in your feature

Give the table a `tenantId`, and name the tenant in every query:

```ts
const tenant = await getActiveTenant(user);
const projects = await listProjects(tenant.id);
```

Write what changed to the activity log in the same service function, after the
change worked:

```ts
await logActivity({ tenant, user }, "project.deleted", `deleted the project “${name}”`);
```

Tell someone what changed for them, but not the person who did it:

```ts
if (ownerId !== user.id) {
  await notify([ownerId], {
    title: `You are now owner of ${name}`,
    href: `/dashboard/projects/${id}`,
    tenantId: tenant.id,
  });
}
```

The [developer guide](./developer-guide.md#add-a-list-people-can-edit) says how to
make such a list.
