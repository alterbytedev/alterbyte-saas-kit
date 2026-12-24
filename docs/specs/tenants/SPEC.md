---
title: "Tenants"
slug: "tenants"
status: done
created: "2026-12-23"
updated: "2026-12-24"
owner: ""
---

# Tenants

## Problem / outcome

The first version gave everyone a personal workspace next to a company, and two
kinds of roles: one for the app, one for the company. People did not know where
they were, or which role decided what. Success: one person, one tenant, one role,
and everyone can read what that role can do.

## Scope & non-goals

**In scope**

- One tenant per person. No personal workspace and no switcher.
- Three fixed roles in a tenant: Tenant admin, Operator, Viewer (looks, changes nothing).
- Super admins, who run the platform, are the only ones to create and delete tenants, and see no data of them.
- A Roles page and an explanation of the roles that people understand without help.
- One word, tenant, on screens and in code and database.

**Non-goals (this iteration)**

- Several tenants per person. The membership table stays, so it can come later.
- Roles made by a tenant itself. Billing and plans.
- Someone starting a tenant without a super admin.
- An app with a single tenant: see [single-tenant](../single-tenant/SPEC.md).

## Users & scenarios

| Actor | Scenario |
|-------|----------|
| Super admin | Creates a tenant with the email of its first admin; changes what a role can do, for every tenant at once |
| Tenant admin | Accepts, adds operators and viewers, gives one another role after reading what each is for |
| Invited colleague | Signs up with the invited address, also when public sign-up is closed, and accepts |
| Person without invitation | Reads that they need one, and whom to ask |
| Viewer | Opens every list and has no button to change anything |
| Refused person | Reads which role they have and which tenant admin to ask |

## Functional requirements

| ID | Requirement |
|----|-------------|
| FR-1 | A person is in at most one tenant, kept by the database |
| FR-2 | Without a tenant every dashboard page leads to `/welcome`, and API routes answer 403. A super admin still reaches the platform pages, Overview and Account settings |
| FR-3 | A higher role always has every permission of a lower role |
| FR-4 | Each permission has a lowest role in `src/config/nav.ts`; super admins can change it, and only differences are saved |
| FR-5 | An action is never allowed to someone who cannot open its page |
| FR-6 | Tenant admins always have everything in their tenant. A super admin who is in a tenant does too |
| FR-7 | Everyone adds, changes and removes only roles below their own, in the order super admin, tenant admin, operator, viewer. So only super admins choose tenant admins |
| FR-8 | Platform pages are only for super admins, whatever is saved for a role. Only they create and delete tenants |
| FR-9 | At least one verified super admin stays, and nobody changes this for themselves |
| FR-10 | Public sign-up is closed at first. An invited address can sign up while it is |

## Acceptance criteria

| ID | Criterion |
|----|-----------|
| AC-1 | Given a verified person without a tenant, when they open a deep link, then they get `/welcome`, without a way to make a tenant |
| AC-2 | Given a viewer, when they call an action or API route that changes data, then it is refused |
| AC-3 | Given two tenants, then neither sees rows of the other, and a super admin sees neither |
| AC-4 | Given a tick for Viewer, then Operator has it too, and it applies on the next request |
| AC-5 | Given someone in a tenant, when they are invited elsewhere, then they read that they must leave first and cannot accept |
| AC-6 | Given the last tenant admin or the last super admin, when they would go, then it is refused with a reason |
| AC-7 | Given a removed person, then their next request leads to `/welcome` |
| AC-8 | Given closed sign-up, then a stranger is refused, in the form and in `/api/auth`, and an invited person is not |

## Technical approach (this repo)

- **Data:** `Tenant`, `TenantMember` (unique `userId`), `TenantInvite`. `User.superAdmin` replaces `User.role`. `RoleAccess` holds one lowest role per changed permission. The tables `Role`, `Permission` and `RolePermission` are gone.
- **Migration:** people in a company lose their personal workspace with its data; for others it becomes their tenant. Owner and admin become Tenant admin, member becomes Operator, administrators of the app become super admins.
- **Permissions:** `src/lib/rbac` (rules, for browser and server), `role.service.ts` (reading and saving), `getPermissions(user)` in `src/lib/server/permissions.ts` (used by every guard).
- **Rules that must stay true:** `changeWithRules` in `src/lib/server/rules.ts`, called inside the services.
- **UI:** `TenantTable` and `RoleMatrix` for super admins, `RoleGuide` and `RoleChoices` on the Tenant page, all from the same settings. `/welcome`, `/forbidden`.

## Security & access

- **Auth / roles:** every guard goes through `getPermissions`, read fresh on each request. A database error is an error, never access.
- **Ownership / IDOR:** the tenant comes from the membership of the session, never from the request. Only `platform:tenants` actions take the id of a tenant.
- **Super admins:** the flag cannot be set through sign-up or `/api/auth` (`input: false`). When one invites an admin to a tenant, its activity log shows it.

## Observability / errors

- **User-visible errors:** refusals say what to do next.
- **Logging:** changes in a tenant are in its activity log; other changes by super admins are not logged yet.

## Definition of done

- [x] Spec `status` updated.
- [x] `npm run check` passes.
- [x] Acceptance criteria **AC-*** satisfied.
- [x] Tests: `rbac.test.ts`, `tenant.test.ts`, `rules.test.ts`, `role-matrix.test.tsx`, `auth.spec.ts`.
- [x] `docs/guide/tenants.md`, `docs/guide/roles-and-permissions.md` and `docs/ai/backend.md` describe it.

## Open questions

Decided on 2026-12-23 and 2026-12-24: one tenant per person; the names Super admin,
Tenant admin, Operator and Viewer; only a super admin creates tenants, so only a
super admin deletes them; a tenant admin only manages operators and viewers; data of personal workspaces may be deleted.
