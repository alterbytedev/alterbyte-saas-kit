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
Page  ──► asks how far it is, every second while something runs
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
start: async ({ input, callback }) => {
  await fetch("https://render.example.com/jobs", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ video: input.videoId, callback }),
  });
},
```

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
Such a task cannot be paused, and counts as failed after an hour without news (`patience` changes that).
For work on your own computer, the other system has to reach `APP_URL`.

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
- When the server stops halfway, the task counts as failed after two minutes without news, as soon as the person looks.
- Pause finishes the step that is busy.

<!-- samples:start -->
Try it at `/dashboard/samples/tasks`: one that works, one that fails halfway, and one that another
system does.
<!-- samples:end -->
