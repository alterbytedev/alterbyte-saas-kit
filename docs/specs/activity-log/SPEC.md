---
title: "Activity log per workspace"
slug: "activity-log"
status: done
created: "2026-12-21"
updated: "2026-12-21"
owner: ""
---

# Activity log per workspace

## Problem / outcome

In a company workspace, several people change shared data and members. Owners
and admins need to see who changed what, without reading the database. Success:
every change of members, invitations, the workspace name and the sample data is
written down with the person and the time, and owners and admins can read it.

## Scope & non-goals

**In scope**

- A table `ActivityLog` and one function `logActivity` that a service calls after a change worked.
- Entries for: workspace created and renamed, member invited, invitation withdrawn, member joined, role changed, member removed or left, project added, changed and deleted.
- A page `/dashboard/workspace/activity` for owners and admins of a company workspace, newest first, 25 per page.
- Entries older than 90 days are removed.

**Non-goals**

- Logging in a personal workspace (one person, nothing to trace).
- Before and after values of every field, undo, export, search and filters.
- Sign-in events and app-wide admin actions (users and roles); those are not workspace data.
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
| FR-1 | `logActivity({ workspace, user }, action, summary)` writes one entry: workspace, the email and id of the person, `area.verb`, and the sentence (200 characters at most) |
| FR-2 | It writes nothing for a personal workspace |
| FR-3 | It runs after the change worked and never throws: a failure is reported with `reportError` |
| FR-4 | A new entry deletes the entries of the same workspace older than 90 days |
| FR-5 | The page lists only the active workspace, and only for owner and admin of a company; others go back to the Workspace page |
| FR-6 | An entry keeps the email of the person when their account is deleted; deleting the workspace deletes its entries |
| FR-7 | The form and the API of a feature both write entries, because the service does |

## Acceptance criteria

| ID | Criterion |
| --- | --- |
| AC-1 | Given a member is removed, then an entry "removed <email>" by the actor exists |
| AC-2 | Given a change in a personal workspace, then no entry is written |
| AC-3 | Given an entry older than 90 days, when the workspace logs something, then it is gone and a newer one stays |
| AC-4 | Given a member who is not admin, when they open the page, then they are sent to the Workspace page |
| AC-5 | Given 38 entries, then page 1 has 25, page 2 has 13, and a page past the end shows the last |
| AC-6 | Given the write fails, then the change still succeeded and the error is reported |
| AC-7 | Given a workspace is deleted, then its entries are deleted |

## Technical approach (this repo)

- **Data:** `ActivityLog` (workspaceId with cascade, `actor` email, `actorId` without relation, `action`, `summary`, `createdAt`), index on workspace and time. One migration.
- **Service:** `src/lib/server/services/activity.service.ts` with `logActivity` and `listActivity`. The sentence is written by the caller, so a feature needs no list of known actions, and removing the samples leaves nothing behind.
- **Call sites:** `workspace-actions.ts` and the Projects sample service, which takes `{ workspace, user }` for its writes.
- **UI:** one server page below `/dashboard/workspace`, so it uses the same permission and address; a button on the Workspace page.
- **Scaffold:** read-only list, server paging with `?page=`.

## Security & access

- **Auth / roles:** `workspace:read` for the page, plus the role of owner or admin in the workspace, checked on the server.
- **Ownership / IDOR:** the workspace comes from `getActiveWorkspace`; there is no id in the address.
- **Secrets / PII:** emails of members. Never write passwords, tokens or whole records in a sentence.

## Observability / errors

- **User-visible errors:** none; the page is read-only.
- **Logging:** a failed write goes to the error log with kind `activity-log`.

## Definition of done

- [x] Spec `status` updated.
- [x] `npm run check` passes, also after `npm run samples:remove`.
- [x] Acceptance criteria **AC-*** satisfied.
- [x] Tests for the service and for the calls.
- [x] `docs/guide/workspaces.md` and `docs/ai/backend.md` describe it.

## Open questions

Decided on 2026-12-21: visible to owners and admins; workspaces and projects are
logged; kept 90 days; company workspaces only.
