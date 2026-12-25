---
title: "Background tasks"
slug: "background-tasks"
status: done
created: "2026-12-24"
updated: "2026-12-24"
owner: ""
---

# Background tasks

## Problem / outcome

Work of several minutes keeps people waiting at a page, and is lost when they leave it or
the server stops. Afterwards they start it, go on with something else, and hear how it went.

## Scope & non-goals

**In scope**

- A table for tasks, work in small saved steps, pause, resume, try again, cancel.
- News in the bell for done, failed and paused.
- Work that another system does, with a callback.
- A sample of ten seconds, and a guide.

**Non-goals (explicit)**

- Tasks at a set time, tasks that start other tasks, a page with the tasks of everyone.
- Trying again without a person, and work of hours by the app itself (another system can). The guide names Workflow SDK for that.

## Users & scenarios

| Actor | Scenario |
|-------|----------|
| Member | Starts a report, opens another page, and sees in the bell that it is done |
| Member | Pauses it, and lets it go on later from the same step |
| Other system | Tells how far it is with the token it was given |
| Developer | Describes the steps in one place, and gets the rest |

## Functional requirements

| ID | Requirement |
|----|-------------|
| FR-1 | Starting answers at once; the work goes on after the answer |
| FR-2 | Each finished step is saved, and a new start goes on after the last one |
| FR-3 | Pause finishes the busy step. Cancel is for good |
| FR-4 | One notification at done, failed and paused, which replaces the older one of the same task |
| FR-5 | A task that nobody works on any more is found and counts as failed |
| FR-6 | Another system can report progress, success and failure of one task only |
| FR-7 | Work of another system can take hours. A late result counts, unless the task was cancelled or started again |

## Acceptance criteria

| ID | Criterion |
|----|-----------|
| AC-1 | Every step runs once and in order, also over a pause and a failure |
| AC-2 | Two clicks on Resume start it once; an older run cannot change a newer one |
| AC-3 | Nobody sees or changes the task of someone else, or of another tenant |
| AC-4 | A wrong, old or other token changes nothing |
| AC-5 | The bell shows the news on another page within seconds |
| AC-6 | An unexpected error is in the error log, and its details are not on the screen |
| AC-7 | Waiting an hour with the page open takes less than 350 requests |
| AC-8 | A silent task is reported by the bell, also when nobody opens the page with tasks |

## Technical approach (this repo)

- **Data:** `BackgroundTask` with `runId`, which changes at every start and is in the `where` of every save.
- **Validation:** `src/lib/validation/background-task.ts`
- **Services:** `background-task.service.ts`; the loop is in `src/lib/server/task-runner.ts`
- **API:** `src/app/api/tasks`
- **UI:** `useBackgroundTasks`, `src/components/dashboard/tasks/TaskList.tsx`

## Security & access

- **Auth / roles:** each kind has its own permission, checked at the start.
- **Ownership / IDOR:** `tenantId` and `userId` of the session in every `where`.
- **Callback:** an HMAC of the task and its newest start, compared in constant time.

## Observability / errors

- **User-visible errors:** the message of a `RuleError`, or one general sentence.
- **Logging:** never the input or the token.

## Definition of done

- [x] `npm run check` passes.
- [x] Acceptance criteria satisfied, with `tests/unit/background-task.test.ts` and `tests/e2e/tasks.spec.ts`.
