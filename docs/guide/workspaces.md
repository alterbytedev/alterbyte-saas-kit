# Workspaces

A workspace holds data. Everyone has a **personal** workspace that only they
can see, and can be in **one company** workspace that is shared with colleagues.
The name in the top bar shows where you are; select it to switch. Its icon tells
a company (building, filled) from your personal one (person).

- Your choice is remembered in this browser. Without one, for example on a new device, you start in your company.
- After you sign in, the switcher is highlighted and a line under the top bar names the workspace, until you close it or open the menu.
- In your personal workspace, an empty list offers to switch to the company.

## Who can do what in a company

| | Member | Admin | Owner |
| --- | --- | --- | --- |
| Work with the data, see who is in it, leave | Yes | Yes | Yes |
| Invite people, withdraw invitations, change the name | | Yes | Yes |
| Remove a member | | Yes | Yes |
| Remove an admin or owner, change roles, delete the workspace | | | Yes |

- Whoever creates the company is its owner. There can be several owners, and there is always at least one: the last one cannot leave before someone else is owner.
- Someone who is removed or leaves loses access at once. What they made stays.
- To join another company, leave the current one first.
- Deleting a company workspace deletes everything in it, for everyone.

## Invite someone

1. Switch to the company and open **Workspace** in the menu.
2. Choose **Invite**, enter the email and the role.
3. They sign in, or sign up, with **that email address**. The invitation is at the top of every dashboard page, with **Accept** and **Decline**.

An invitation is valid for 7 days. Inviting the same address again renews it.
Without email set up (`SMTP_*`) no message is sent, but the invitation still
shows after signing in.

## Workspace roles and app roles

They are two different things:

| | Decides | Set by |
| --- | --- | --- |
| App role, such as `standard` | Which pages and actions someone has | Admins of the app, under **Users** and **Roles** |
| Workspace role, such as Owner | What someone can do inside one company | Owners of that company |

`workspace:read` opens the Workspace page. `workspace:manage` is needed to
create a company and manage it. Take it from a role to stop those people from
making companies.

An admin of the app does **not** see the data of workspaces they are not in.
They can remove accounts. An account that is the only owner of a company with
other members cannot be removed until someone else is owner. When the last
member's account is removed, the company and its data go with it.

## Activity

Owners and admins of a company see **Activity** on the Workspace page: who
changed what and when, newest first (times are UTC), with **Newer** and **Older** to move through it. It stays fast with hundreds of thousands of entries. It covers members and
invitations, the name of the workspace, and, in the sample, projects. Entries
are kept for 90 days and removed when the workspace writes a new one. A personal
workspace has no log, and deleting a workspace deletes its log. The entry keeps
the email of the person, also after their account is gone.

It is a record for people to read, not a tamper-proof audit trail: a failed
write is reported on the Errors page and does not stop the change.

## Notifications

The bell in the top bar shows what others changed for you: an invitation, another
role, being removed, and a new password or role of your account. Owners and
admins also see who joined or left. It looks for news once a minute, keeps the
newest 30, and removes them after 90 days. Someone who leaves a company no
longer sees what was about it. No email is sent for these, except the invitation.

## Use it in your feature

Give the table a `workspaceId`, and name the active workspace in every query:

```ts
const workspace = await getActiveWorkspace(user);
const projects = await listProjects(workspace.id);
```

Write what changed to the activity log in the same service function, after the
change worked:

```ts
await logActivity({ workspace, user }, "project.deleted", `deleted the project “${name}”`);
```

Tell someone what changed for them, but not the person who did it:

```ts
if (ownerId !== user.id) {
  await notify([ownerId], {
    title: `You are now owner of ${name}`,
    href: `/dashboard/projects/${id}`,
    workspaceId: workspace.id,
  });
}
```

The [developer guide](./developer-guide.md#add-a-list-people-can-edit) has the
whole example.
