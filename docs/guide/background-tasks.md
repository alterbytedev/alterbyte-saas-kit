# Background tasks

For work that takes longer than people want to wait: a report, an import, a
thousand emails. They start it, go on with something else, and the bell tells them when it is done,
failed or paused.

Why not just let it run? On Vercel a request is stopped after five minutes, and a new version
of the app stops everything at once. So the work is cut into small steps, and each finished step is
saved in the database. After a stop, it goes on from there.

```text
Start ──► the API saves the task and answers at once
          the server does step 1, 2, 3 … and saves each one
Page  ──► asks how far it is: every second at first, every 15 seconds in the end
End   ──► one notification: done, failed or paused
```

## Make one

1. Describe the work, next to your feature: `src/app/dashboard/reports/kinds.ts`

   ```ts
   export const yearReport = defineTask({
     title: "Year report",
     permission: "reports:create",
     href: "/dashboard/reports",
     input: z.object({ year: z.number() }),
     steps: 12,
     run: async (step, { input, tenantId }) => {
       const orders = await listOrdersOfMonth(tenantId, input.year, step);
       if (!orders) throw new RuleError("The orders of this month are missing.");
       await saveMonth(tenantId, input.year, step, orders);
     },
   });
   ```

2. Give it a name in `src/config/background-tasks.ts`: `"year-report": yearReport`

3. Show it:

   ```tsx
   const { start, ...list } = useBackgroundTasks();

   <Button onClick={() => start("year-report", { year: 2027 })}>Make the report</Button>
   <TaskList {...list} />
   ```

Progress, pause, resume, try again, cancel and the notifications are there by themselves. The
number of steps can depend on the input: `steps: (input) => Math.ceil(input.rows / 100)`.

## When another system does the work

Use `start` instead of `run`, and give it the address and the token:

```ts
start: async ({ id, attempt, input, callback }) => {
  await callSystem(videoService, "/jobs", {
    answer: z.object({ accepted: z.literal(true) }),
    body: { video: input.videoId, callback },
    key: `task-${id}-${attempt}`,
  });
},
```

When it refuses or does not answer, the task fails at once and the person can try again.
[Other systems](./other-systems.md) explains `callSystem`, and has a Python service that does the other side.

It calls back whenever there is news:

```bash
curl https://your-app.com/api/tasks/<id>/callback \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{ "status": "running", "done": 40 }'
```

| `status` | Also send | What people see |
| --- | --- | --- |
| `running` | `done`: how much is finished in all | The bar moves |
| `succeeded` | | Done, and a notification |
| `failed` | `error`: one sentence for people | Failed with that sentence, and a notification |

The answer 409 means that the task is over, was cancelled or was started again: stop working on it.
Such a task cannot be paused, and **Try again** starts it from the beginning.
For work on your own computer, the other system has to reach `APP_URL`.

### Work of an hour or more

[The Python service](./other-systems.md#seconds-or-hours) has an example of seconds and of hours.
This app does not wait for it, so the time does not matter and the token stays good until the task is
over. What the other system has to do:

- **Send news every few minutes**, also when there is no progress: `{ "status": "running" }`. A task
  counts as failed after an hour *without news*, however long it takes in all.
- **If it cannot do that**, set `patience` in `defineTask` well above the longest it can take: `patience: 180` is three hours.
- **Send the news again** when this app does not answer, or answers with 429 or 500 and up. Above all the last one.
- **Stop at 409.**
- **Run where an hour is allowed:** a server, a container or a workflow engine. Not a Vercel function.

A result that comes after the task counted as failed is still accepted, unless the person
cancelled it or tried again.

## How long can it take?

| Total | What happens |
| --- | --- |
| Up to 4 minutes | It just runs |
| Longer | It stops in time and says so. **Try again** goes on after the last finished step |
| Always longer, or nobody is there to press the button | Let another system do it, with `start` |

For the last one, [Workflow SDK](https://workflow-sdk.dev) fits Next.js and Vercel well. It repeats steps by
itself and survives new versions. The table, the screen and the notifications stay the same.

## Good to know

- Three tasks per person at the same time. Finished ones are deleted after 30 days, when the person starts something new.
- When the server stops halfway, the task counts as failed after two minutes without news. The bell finds that out within a minute or so, on any page.
- Pause finishes the step that is busy.

<!-- samples:start -->
Try it at `/dashboard/samples/tasks`: one that works, one that fails halfway, and one that another
system does.
<!-- samples:end -->

## Timed jobs

Work on a timer (cron pattern) is in `src/config/cron.ts`, by name. Each one runs in the
server process, once per process, and never twice at once. The cleanup of old rate-limit counts runs every ten minutes.

- Make every job safe to repeat: it can run again after a restart.
- Errors go to the error log and the next run tries again.
- With several servers, each runs the jobs: turn `CRON_ENABLED` off on all but one.
- Vercel keeps no process alive, so the timers are off there. `vercel.json` has one line per job, which Vercel asks for at
  `/api/cron/<name>`. Set `CRON_SECRET` there, or it is refused. The free plan of Vercel runs a job once a day at most.
- Another host without a running server: let its scheduler ask for the same address, with `Authorization: Bearer <CRON_SECRET>`.
