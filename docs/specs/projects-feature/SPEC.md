---
title: "Projects, a complete feature"
slug: "projects-feature"
status: done
created: "2026-12-20"
updated: "2026-12-20"
owner: ""
---

# Projects, a complete feature

## Problem / outcome

The Projects sample only adds and deletes a name. A developer who wants to
build a real feature needs one example that shows everything: more fields, edit,
a detail page, paging and search on the server, an API, and tests. Success: a
developer or an AI agent can copy it and get a feature that is scoped to a
workspace, guarded and checked in the right places.

## Scope & non-goals

**In scope** (all inside the samples, so `samples:remove` takes it away)

- Fields: name, status (`planned`, `active`, `done`), due date, owner (a member of the workspace).
- List with search, status filter, sorting and paging done by the server.
- Add and edit in a side panel; delete with confirmation.
- Detail page `/dashboard/samples/projects/[id]`, with edit and delete.
- API route `/api/samples/projects` (list, add) and `/api/samples/projects/[id]` (change, delete), scoped to the active workspace.
- Tests for the service, the actions and the routes.

**Non-goals**

- Tasks inside a project, comments, files, activity log.
- Moving a project to another workspace.
- Notifying the owner.

## Users & scenarios

| Actor | Scenario |
| --- | --- |
| Member with `samples:projects-edit` | Adds a project, gives it an owner and a due date, changes its status |
| Member with `samples:projects` only | Searches, filters and opens projects, cannot change them |
| Person outside the workspace | Cannot see, change or guess a project of that workspace |
| Client outside the browser | Lists and changes projects through the API with a session |

## Functional requirements

| ID | Requirement |
| --- | --- |
| FR-1 | A project has a name, a status, an optional due date and an optional owner |
| FR-2 | The owner must be a member of the workspace of the project, checked on every write |
| FR-3 | The list shows 10 rows per page. Search (on name), status filter and sort run in the database |
| FR-4 | Add, edit and delete need `samples:projects-edit`; list and detail need `samples:projects` |
| FR-5 | The detail page of a project of another workspace answers 404 |
| FR-6 | Forms use `Form` and `parseForm`; the API uses the same schema with `parseBody` |
| FR-7 | A person who leaves the workspace stays the owner of their projects until someone changes them, and cannot be chosen again. A deleted account leaves the project without owner |

## Acceptance criteria

| ID | Criterion |
| --- | --- |
| AC-1 | Given 25 projects, when the list opens, then 10 are shown with "1–10 of 25" and Next shows the next 10 |
| AC-2 | Given a search or status filter, then only matching projects of the active workspace come back, and the page returns to 1 |
| AC-3 | Given the id of a project of another workspace, when it is opened, changed or deleted, through the page, an action or the API, then nothing is shown or changed. The page shows the 404 page (the status code stays 200, because the dashboard streams its pages) |
| AC-4 | Given an owner who is not in the workspace, when saving, then it is refused with a message at the Owner field |
| AC-5 | Given a role without `samples:projects-edit`, then add, edit and delete are hidden, and refused by the action and the API (403) |
| AC-6 | Given a bad sort field, page size or id in the API, then it falls back or answers 400, never a database error |
| AC-7 | A test per service function proves that a query without the right workspace finds nothing |

## Technical approach (this repo)

- **Data:** `Project` gets `status`, `dueDate` (date only), `ownerId` (to `User`, `SetNull`). The new relation is inside the `samples:start` marks. One migration that adds columns.
- **Service:** `project.service.ts` gets `listProjectPage`, `getProject`, `updateProject`; every function takes the workspace id first.
- **Validation:** `schema.ts` holds the one schema used by forms and API (`z.coerce.date()` so JSON strings work too).
- **Actions:** `actions.ts` with add, update (bound id) and remove.
- **API:** `src/app/api/samples/projects`, removed by `samples:remove` together with the samples.
- **UI:** `ProjectTable` is a `ServerTable` that reads the list through `useServerTable`; add, edit and delete use the actions and then refresh the list.
- **Scaffold:** CRUD by hand with the service; not `createCrudService`, which does not scope.

## Security & access

- **Auth / roles:** page `samples:projects`; edit actions and write routes `samples:projects-edit`.
- **Ownership / IDOR:** the workspace always comes from `getActiveWorkspace`, never from the request. Every query names `workspaceId`.
- **Secrets / PII:** the owner's name and id only; no email in the list.

## Observability / errors

- **User-visible errors:** field errors through `Form`; "Project not found." for a missing or foreign id.
- **Logging:** unexpected errors are logged by themselves.

## Definition of done

- [x] Spec `status` updated (`implementing` → `done` when merged).
- [x] `npm run check` passes, also after `npm run samples:remove`.
- [x] Acceptance criteria **AC-*** satisfied.
- [x] Tests for the service, actions and routes.
- [x] `docs/guide/samples.md`, `docs/ai/components.md` and the developer guide describe the example.

## Open questions

None.
