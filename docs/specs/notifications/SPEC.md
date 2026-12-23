---
title: "Notifications"
slug: "notifications"
status: done
created: "2026-12-23"
updated: "2026-12-23"
owner: ""
---

# Notifications

## Problem / outcome

People do not hear about changes that others make to their access: an
invitation, another role, being removed. Success: the bell in the top bar shows
these within a minute, on every device, and what someone has read stays read.

## Scope & non-goals

**In scope**

- A table `Notification` and one function `notify` that an action calls after a change worked.
- The bell in the dashboard: the newest 30, how many are new, open one, mark all as read.
- Workspace: you are invited, someone joined or left (to owners and admins), your role changed, you were removed.
- Account: an admin changed your role in the app, your password changed.

**Non-goals**

- Email, push or sound; choosing what to be told about; a page with all of them.
- Telling people about their own actions.
- Live delivery: the bell asks once a minute while the page is in view.

## Users & scenarios

| Actor | Scenario |
| --- | --- |
| Member | Sees "You are now Admin in Acme" and opens the Workspace page |
| Owner or admin | Sees that an invited colleague joined |
| Invited person with an account | Sees the invitation while working in another workspace |
| Developer | Adds one line to an action, and the right people know |

## Functional requirements

| ID | Requirement |
| --- | --- |
| FR-1 | `notify(userIds, { title, text, href, workspaceId })` writes one row per person, once per person |
| FR-2 | It runs after the change worked and never throws: a failure is reported with `reportError` |
| FR-3 | The person who did it is not told |
| FR-4 | A row about the inside of a workspace carries its `workspaceId`, and is only shown while the person is a member |
| FR-5 | Reading and marking name the signed-in person in every query |
| FR-6 | A new row deletes rows of the same people older than 90 days. Deleting the person or the workspace deletes its rows |
| FR-7 | Inviting an address does not tell the inviter whether it has an account |
| FR-8 | An invitation leaves the bell when it is answered or withdrawn, and a second one to the same person replaces the first |

## Acceptance criteria

| ID | Criterion |
| --- | --- |
| AC-1 | Given an owner makes someone admin, then that person has "You are now Admin in <company>", and the owner has nothing |
| AC-2 | Given someone accepts, then owners and admins are told, and members and the new person are not |
| AC-3 | Given someone is removed, then they are told, and no longer see earlier rows of that workspace |
| AC-4 | Given the id of someone else's row, when it is marked as read, then nothing changes |
| AC-5 | Given the write fails, then the change still succeeded and the error is reported |
| AC-6 | Given two people use one browser after each other, then the second never sees rows of the first |
| AC-7 | Given a row is read on one device, then it is read on the other within a minute |

## Technical approach (this repo)

- **Data:** `Notification` (userId and workspaceId with cascade, `title`, `text`, `href`, `readAt`, `createdAt`), index on person and time. One migration that only adds.
- **Service:** `src/lib/server/services/notification.service.ts`: `notify`, `notifyManagers`, `notifyAddress`, `removeNotifications`, `listNotifications`, `markRead`.
- **API:** `GET /api/notifications` for the bell; a server action to mark as read.
- **UI:** `src/components/layout/Notifications.tsx` puts the data in `NotificationMenu`. The layout gives the first list, so the number is there at once. The query key holds the person.

## Security & access

- **Auth / roles:** every signed-in person with a verified email; no permission, because it is only about themselves.
- **Ownership / IDOR:** no id of a person comes from the browser.
- **Secrets / PII:** names of companies and emails of colleagues. Never passwords, tokens or links that sign in.

## Observability / errors

- **User-visible errors:** marking as read shows a message when it fails, and the bell goes back.
- **Logging:** a failed write goes to the error log with kind `notification`.

## Definition of done

- [x] Spec `status` updated.
- [x] `npm run check` passes, also after `npm run samples:remove`.
- [x] Acceptance criteria **AC-*** satisfied.
- [x] Tests for the service and for the calls.
- [x] Guides and rules describe it.

## Open questions

Decided on 2026-12-23: workspace, account and security events; not projects and
not new errors.
