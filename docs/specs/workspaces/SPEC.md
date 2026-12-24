---
title: "Workspaces"
slug: "workspaces"
status: done
created: "2026-12-20"
updated: "2026-12-20"
owner: ""
---

# Workspaces

> Changed on 2026-12-24 by [tenants](../tenants/SPEC.md): no personal
> workspace, no switcher, one tenant per person, other roles. This file
> stays as a record of the first version.

## Problem / outcome

Today every signed-in user shares one app. A business app needs data that
belongs to one person (personal) or to a company or team (shared). Success: a
user without a company works in a personal workspace, can create or join a company
workspace, and never sees data of a workspace they are not in.

## Scope & non-goals

**In scope**

- A personal workspace for every user, also for accounts that existed before.
- Company workspaces: create, rename, invite by email, remove members, leave. A user is a member of at most one company workspace, next to their personal one.
- A role per member inside a workspace: `owner`, `admin`, `member`.
- A switcher in the navbar (Personal and the company, if any); the chosen workspace is kept between visits.
- One helper that every query uses to scope rows to the active workspace.
- The existing sample "projects" style data shows how a feature scopes its rows.

**Non-goals (this iteration)**

- Billing, plans and seat limits.
- Custom roles per workspace (the app-wide roles from Roles stay as they are).
- Moving data between workspaces.
- Single sign-on, domain-based auto join, joining by a shareable link.
- Being a member of several company workspaces.

## Users & scenarios

| Actor | Scenario |
|-------|----------|
| New user | Signs up, lands in "Personal" workspace with nothing to set up |
| User | Creates "Acme" workspace, becomes its owner |
| Owner or admin | Invites a colleague by email; the colleague signs in, sees the invitation and accepts it |
| Member | Switches between Personal and Acme; sees different data in each |
| Owner | Removes a member; that person loses access at once |
| Last owner | Cannot leave or be removed; must hand over ownership first |

## Functional requirements

| ID | Requirement |
|----|-------------|
| FR-1 | Every user has exactly one personal workspace, made the first time it is needed, that cannot be deleted or shared |
| FR-2 | A user without a company workspace can create one and becomes its owner. Someone who is in one must leave it first to create or join another |
| FR-3 | Owner and admin can invite by email; an invitation expires after 7 days and can be withdrawn |
| FR-4 | Accepting an invitation needs a signed-in, verified account with the invited email, and no other company workspace |
| FR-5 | A workspace always keeps at least one owner |
| FR-6 | Every request has one active workspace, chosen by the user and checked against membership on the server |
| FR-7 | Rows that belong to a workspace carry `workspaceId` and every read, update and delete names it |
| FR-8 | App-wide permissions (Roles) still decide which pages a user can open; the workspace role decides what they may do with that workspace's data |
| FR-9 | Deleting a workspace deletes its data after a confirmation; only the owner can do it |
| FR-10 | Without a choice the company workspace is active. After sign-in the switcher is highlighted with a line naming the workspace, and an empty list in the personal workspace offers the company |

## Acceptance criteria

| ID | Criterion |
|----|-----------|
| AC-1 | Given a new sign-up, then a personal workspace exists and is active |
| AC-2 | Given a user who is not a member, when they put another workspace's id in the cookie or the switcher, then they stay in their own workspace and no data is returned |
| AC-3 | Given an expired or withdrawn invitation, then accepting it fails with a clear message |
| AC-4 | Given the only owner, when they leave or are removed, then the change is refused |
| AC-5 | Given a removed member, when they reload, then the workspace is gone from the switcher and its data is not reachable |
| AC-6 | Given two workspaces with data, when the user switches, then lists show only the active workspace's rows |
| AC-7 | Given a member (not admin), when they invite, remove, rename or delete, then it is refused on the server. They may see who is in it |
| AC-9 | Given a user who is in a company workspace, when they accept another invitation or create a company, then it is refused |
| AC-8 | A test per query helper proves it cannot return rows of another workspace |

## Technical approach (this repo)

- **Data:** `Workspace`, `WorkspaceMember` (unique `slot` per user and kind, so the database itself allows one personal and one company workspace), `WorkspaceInvite` (one per workspace and email). Rows of features get `workspaceId`.
- **Active workspace:** a cookie holds only the id; `getActiveWorkspace()` in `src/lib/server/workspace.ts` checks membership on every request and falls back to the company, else the personal one. `requireCompany(user, role)` guards the company actions.
- **Roles:** `src/lib/workspace-roles.ts`, for browser and server.
- **Validation:** `src/lib/validation/workspace.ts`, used with `Form` and `parseForm`.
- **Service:** `workspace.service.ts`; changes to members run in a transaction that keeps an owner.
- **Actions:** `workspace-actions.ts`.
- **UI:** switcher in the navbar, one page `/dashboard/workspace`, invitations above every dashboard page.
- **Email:** a message that points to the dashboard, through `sendEmail`.
- **Example:** `src/app/dashboard/samples/projects`.

## Security & access

- **Auth / roles:** the page needs `workspace:read`, the actions `workspace:manage` (leaving and answering an invitation need neither); the role in the workspace is checked on the server for every action.
- **Ownership / IDOR:** never `where: { id }` alone; always `{ id, workspaceId }` with the workspace from `getActiveWorkspace()`, never from the request body.
- **Invitations:** found by id and the email of the session; they are useless to anyone else. Sending is rate limited.
- **Secrets / PII:** invitation emails are personal data; they are removed when the invitation is answered or withdrawn.

## Observability / errors

- **User-visible errors:** field errors through `Form`; refusals such as "the last owner cannot leave" as messages.
- **Logging:** unexpected errors go to the error log by themselves.

## Definition of done

- [x] Spec `status` updated (`implementing` → `done` when merged).
- [x] `npm run check` passes.
- [x] Acceptance criteria **AC-*** satisfied or explicitly deferred in spec with reason.
- [x] Tests added/updated for non-trivial logic (see `docs/ai/quality.md`).
- [x] `docs/ai/architecture.md` ("One app, no tenants") and `docs/ai/backend.md` describe workspaces.

## Open questions

Decided on 2026-12-20:

- One company workspace per user, next to the personal one.
- Joining by invitation email only.
- An app-wide admin does not see workspace data; they manage users and roles.
- A new small "Projects" feature, removable with the samples, shows the scoping.

- When the account of a company's last member is deleted, the company and its data go with it. The only owner of a company with other members cannot be deleted first.

Changed while building: no token and no `/invite/[token]` page. The invitation
shows in the dashboard to the verified account with the invited email, so there
is no link that can leak or be forwarded.
