---
title: "Single tenant"
slug: "single-tenant"
status: done
created: "2026-12-24"
updated: "2026-12-24"
owner: ""
---

# Single tenant

## Problem / outcome

The template is multi-tenant, and only a super admin creates tenants. An app for
one company or community does not need that. Success: one switch makes it a single
tenant app, without a second way through the code, and back again without losing data.

## Scope & non-goals

**In scope**

- A switch **Multi-tenancy** in Site settings, on by default.
- Off: everyone who makes an account joins the only tenant, sign-up opens, nobody can leave, and no tenant is added or deleted.
- A setting for the role of new people: Viewer (default) or Operator.
- Other names on screen when it is off: Team and Admin.

**Non-goals (this iteration)**

- Merging tenants, or choosing which of several stays.
- Limiting sign-up to email domains, or approving people one by one.
- Other text on the homepage.

## Users & scenarios

| Actor | Scenario |
|-------|----------|
| Super admin | Turns it off after reading what happens, chooses the role of new people, closes sign-up for an internal app |
| New person | Signs up, confirms the email and is at work, without an invitation |
| Invited person | Signs up and has the role of the invitation |
| Super admin with several tenants | Is refused and reads which tenants are in the way |

## Functional requirements

| ID | Requirement |
|----|-------------|
| FR-1 | It can only go off with exactly one tenant |
| FR-2 | Off: a new account joins the only tenant, with the role of an open invitation, else the one from Site settings. That is never admin |
| FR-3 | Going off adds everyone without a tenant, except super admins, and opens sign-up. Going on closes it. Neither happens when it was already so |
| FR-4 | Off: creating, deleting and leaving a tenant are refused on the server, and the Tenants page is closed |
| FR-5 | Someone who was removed does not come back by themselves |
| FR-6 | The word tenant is not on any screen of the dashboard when it is off |

## Acceptance criteria

| ID | Criterion |
|----|-----------|
| AC-1 | Given two tenants, when it goes off, then it is refused, both are named, and nothing changed |
| AC-2 | Given it is off, when a stranger signs up and verifies, then they open the dashboard as Viewer and cannot change data |
| AC-3 | Given it is off, when sign-up is closed, then only an invited address gets in |
| AC-4 | Given it is off, then a direct call to create or delete a tenant, or to leave, is refused |
| AC-5 | Given it goes on again, then everyone keeps their role and data, and a second tenant can be created |

## Technical approach (this repo)

- **Data:** `SiteConfig.multiTenant` and `SiteConfig.newUserRole`. No setting for "the" tenant: it is the only one there is.
- **Service:** `tenancy.service.ts`: `setMultiTenant`, `addToOnlyTenant`, `joinOnlyTenant`. All in `changeWithRules`, so a tenant cannot be created during the switch.
- **Joining:** `databaseHooks.user.create` in `better-auth.ts`, and `addUser` in `user.service.ts`.
- **Access:** `getPermissions` leaves out `platform:tenants`. That closes the menu, page, API and actions together.
- **Words:** `src/lib/tenant-words.ts`, for browser and server.
- **UI:** `TenancySetting` asks first and says what happens.

## Security & access

- **Open sign-up:** with one tenant it shows shared data to anyone. The question says so, new people start as Viewer, and sign-up can be closed separately.
- **An invited address:** gets its role at sign-up, before the email is verified. No page, action or API opens before that.
- **Ownership / IDOR:** unchanged. Every row and query keeps `tenantId`.

## Observability / errors

- **User-visible errors:** a refusal names the tenants in the way.
- **Logging:** when joining fails, the account still works, the error is in the log, and the person waits on `/welcome`.

## Definition of done

- [x] Spec `status` updated.
- [x] `npm run check` passes.
- [x] Acceptance criteria **AC-*** satisfied.
- [x] Tests: `tenancy.test.ts`, `auth-actions.test.ts`.
- [x] `docs/guide/tenants.md` and `docs/ai/backend.md` describe it.

## Open questions

Decided on 2026-12-24: the template starts multi-tenant; new people start as
Viewer; with one tenant the screens say Team and Admin.
