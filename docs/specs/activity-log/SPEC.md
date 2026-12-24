---
title: "Activity log per tenant"
slug: "activity-log"
status: done
created: "2026-12-21"
updated: "2026-12-21"
owner: ""
---

# Activity log per tenant

> Changed on 2026-12-24 by [tenants](../tenants/SPEC.md): the page is
> `/dashboard/tenant/activity` with the permission `tenant:activity`, and
> there is no personal or company kind of tenant any more.

## Problem / outcome

In a company tenant, several people change shared data and members. Owners
and admins need to see who changed what, without reading the database. Success:
every change of members, invitations, the tenant name and the sample data is
written down with the person and the time, and owners and admins can read it.

## Scope & non-goals

**In scope**

- A table `ActivityLog` and one function `logActivity` that a service calls after a change worked.
- Entries for: tenant created and renamed, member invited, invitation withdrawn, member joined, role changed, member removed or left, project added, changed and deleted.
- A page `/dashboard/tenant/activity` for owners and admins of a company tenant, newest first, 25 per page, with Newer and Older links.
- Entries older than 90 days are removed.

**Non-goals**

- Logging in a personal tenant (one person, nothing to trace).
- Before and after values of every field, undo, export, search and filters.
- Sign-in events and app-wide admin actions (users and roles); those are not tenant data.
- A tamper-proof audit trail.

## Users & scenarios

| Actor | Scenario |
| --- | --- |
| Owner or admin | Opens Activity and sees that a colleague deleted a project yesterday |
| Member | Does not see the page or the button |
| Developer | Adds one line to a new service function and its changes appear in the log |

## Functional requirements

| ID | Requirement |
| --- | --- |
| FR-1 | `logActivity({ tenant, user }, action, summary)` writes one entry: tenant, the email and id of the person, `area.verb`, and the sentence (200 characters at most) |
| FR-2 | It writes nothing for a personal tenant |
| FR-3 | It runs after the change worked and never throws: a failure is reported with `reportError` |
| FR-4 | A new entry deletes the entries of the same tenant older than 90 days |
| FR-5 | The page lists only the active tenant, and only for owner and admin of a company; others go back to the Tenant page |
| FR-6 | An entry keeps the email of the person when their account is deleted; deleting the tenant deletes its entries |
| FR-7 | The form and the API of a feature both write entries, because the service does |
| FR-8 | The list needs no count and no offset, so its cost does not grow with the number of entries |

## Acceptance criteria

| ID | Criterion |
| --- | --- |
| AC-1 | Given a member is removed, then an entry "removed <email>" by the actor exists |
| AC-2 | Given a change in a personal tenant, then no entry is written |
| AC-3 | Given an entry older than 90 days, when the tenant logs something, then it is gone and a newer one stays |
| AC-4 | Given a member who is not admin, when they open the page, then they are sent to the Tenant page |
| AC-5 | Given thousands of entries, then every page costs the same: no total, no offset. Walking from the first page to the last shows each entry once, in order, and a cursor that is not one shows the first page |
| AC-6 | Given the write fails, then the change still succeeded and the error is reported |
| AC-7 | Given a tenant is deleted, then its entries are deleted |

## Technical approach (this repo)

- **Data:** `ActivityLog` (tenantId with cascade, `actor` email, `actorId` without relation, `action`, `summary`, `createdAt`), index on tenant and time. One migration.
- **Service:** `src/lib/server/services/activity.service.ts` with `logActivity` and `listActivity`. The sentence is written by the caller, so a feature needs no list of known actions, and removing the samples leaves nothing behind.
- **Call sites:** `tenant-actions.ts` and the Projects sample service, which takes `{ tenant, user }` for its writes.
- **UI:** one server page below `/dashboard/tenant`, so it uses the same permission and address; a button on the Tenant page.
- **Paging:** by cursor (`?before=` and `?after=`, the time and id of an entry), not `skip` and not a total. The index has the order of the list, and the next page is a row comparison `(createdAt, id) < (...)` the index can jump to. Measured with 200 000 entries in one tenant: the first page 0.1 ms in the database and about 50 ms for the whole page; a page at depth 100 000 the same, where `skip` plus `count` took 40 ms each and grew with the data.
- **Scaffold:** read-only list, rendered on the server, no client script for the table.

## Security & access

- **Auth / roles:** `tenant:read` for the page, plus the role of owner or admin in the tenant, checked on the server.
- **Ownership / IDOR:** the tenant comes from `getActiveTenant`; there is no id in the address.
- **Secrets / PII:** emails of members. Never write passwords, tokens or whole records in a sentence.

## Observability / errors

- **User-visible errors:** none; the page is read-only.
- **Logging:** a failed write goes to the error log with kind `activity-log`.

## Definition of done

- [x] Spec `status` updated.
- [x] `npm run check` passes, also after `npm run samples:remove`.
- [x] Acceptance criteria **AC-*** satisfied.
- [x] Tests for the service and for the calls.
- [x] `docs/guide/tenants.md` and `docs/ai/backend.md` describe it.

## Open questions

Decided on 2026-12-21: visible to owners and admins; tenants and projects are
logged; kept 90 days; company tenants only.
