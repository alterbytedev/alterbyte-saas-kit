---
read_when: Work that takes longer than a few seconds, a queue, a job, progress, a callback of another system
---

# Background tasks

How to make one, with code to copy: [the guide](../guide/background-tasks.md). These are the rules.

| Part | Where |
| --- | --- |
| Describing work: `defineTask` | `src/lib/server/task-kind.ts` |
| The list of all kinds | `src/config/background-tasks.ts` |
| Doing the work, after the answer | `runInBackground` in `src/lib/server/task-runner.ts` |
| State, rights, news | `background-task.service.ts` |
| Start, list, change, callback | `src/app/api/tasks` |
| The screen | `useBackgroundTasks` from `@/hooks` with `TaskList` |

## Choose

| Work | Use |
| --- | --- |
| Below three seconds | A server action with `loading` |
| Nobody waits for it and it may be lost, such as an email | `sendInBackground`, or `after` of Next.js |
| Up to four minutes in all, or longer when people may press Try again | A background task |
| Must be finished whatever happens, or runs for hours | A background task of the kind `start`, with a workflow engine as the other system. Ask before adding one |

## Rules

- **Small steps.** One step stays far below a minute. The server can stop at any moment; only finished steps are kept.
- **Doing a step twice does no harm.** It happens when the server stops between the work and saving it. Use `upsert`, or a key made of the id of the task and the step.
- **A message for people** is a `RuleError`. Any other error is logged and shown as "Something went wrong".
- **Input is small**: ids, not files or rows. It is read again with the schema before every step, and rights are only checked at the start. So check in the step what may have changed.
- **`start` uses `callSystem`** with a `key` of the task and the attempt. It has a time limit and stops the task when the other system refuses. Otherwise the task waits an hour for nothing. See [other-systems.md](./other-systems.md).
- **Work of an hour or more** needs news every few minutes, or a higher `patience`. What the other system must do is in the guide; give that list to whoever builds it.
- **News only at done, failed and paused.** Do not call `notify` in a step.
- **Never put the callback token in an address or a log.** It goes in the `Authorization` header.
- Only the person who started a task sees it. Work for a whole team saves its result where the team can see it.
- The name of a kind is in the database. Renaming it hides older tasks.

`/api/tasks/[id]/callback` is open to the internet. It believes only the token of the newest start of that task.
A task that failed by silence (`SILENT`) wakes up when news comes after all. Any other end is final.

## Timed jobs

A job that runs on a timer is a cron pattern in `src/config/cron.ts`. `startCron` in `src/lib/server/cron.ts` starts
them once per server process, from `src/instrumentation.ts`. Each run must be safe to repeat. Turn them off on
all but one server with `CRON_ENABLED=false`. On Vercel `/api/cron/[job]` runs them: a new job also needs a line in `vercel.json`. The guide is in [background-tasks.md](../guide/background-tasks.md#timed-jobs).
