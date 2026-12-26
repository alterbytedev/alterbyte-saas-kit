# Other systems

This app is what people see. Behind it, other systems can do part of the work: your own, such as
automation in Python, or tools of others. This guide says how they talk to each other.

```text
                 ── quick question ──►   waits for the answer
   this app      ── long work ───────►   your Python service
                 ◄─ how far it is ────   (services/automation)
                 ◄─ news ─────────────   or a tool of others
```

## Which way to use

| You want | Use | Why |
| --- | --- | --- |
| An answer within a few seconds: a calculation, a check | A call with `callSystem` | Simple, and the person sees the answer at once |
| Work of minutes or hours: a report, an import, a model | A [background task](./background-tasks.md) | Nobody has to wait, and the bell tells when it is done |
| To hear about something: a payment, stock that runs out, a script that ran at night | A message to `/api/webhooks/…` | The app does not have to keep asking |

All three are plain HTTP with JSON (a REST API). Everything can speak it, you can try it with
`curl`, and it works on every host.

### Is there nothing faster?

The network is almost never what is slow; the work itself is. These are worth it only when you
measured that you need them:

| Instead | Worth it when | What it costs |
| --- | --- | --- |
| A queue (Vercel Queues, SQS, RabbitMQ) | Hundreds of jobs a minute, or work that must wait while Python is off | One more thing to run and watch |
| gRPC | Thousands of small calls a second between your own servers | Harder to try and to read, does not fit well on Vercel |
| One database for both | Never for writing | Python goes around the rules for tenants and roles, and a change of a table breaks both |
| A file in storage | More than a few MB | Nothing much: put it in [file storage](./getting-started.md#settings) and send its key |

Moving to a queue later changes how a job gets to Python. The background task, the screen and the
bell stay the same.

## Start the Python service

The short way, with one `.env` for both sides, is in the [README](../../README.md#connect-your-python-service-fastapi).

You need Python 3.11 or newer. Do this once:

1. Make a secret. Both sides get the same one:

   ```bash
   echo "whsec_$(openssl rand -base64 32)"
   ```

2. In `.env`:

   ```bash
   AUTOMATION_URL=http://localhost:8000
   AUTOMATION_SECRET=whsec_...
   ```

3. Install and start it, in a second terminal:

   ```bash
   cd services/automation
   python3 -m venv .venv
   .venv/bin/pip install -r requirements-dev.txt
   AUTOMATION_SECRET=whsec_... APP_URL=http://localhost:3000 .venv/bin/uvicorn main:app --port 8000
   ```

4. Start the app again, so it reads the settings.

<!-- samples:start -->
Try all three ways at `/dashboard/samples/systems`.
<!-- samples:end -->

| File | Holds |
| --- | --- |
| `main.py` | The addresses, and who may call them |
| `jobs.py` | The work itself. **Yours goes here** |
| `app_client.py` | Everything it tells the app: `report` and `send_event` |
| `signing.py` | The signature, the same as in the app |
| `test_automation.py` | The tests: `npm run test:automation` |

## Add a quick question

1. The work, in `jobs.py`:

   ```python
   def delivery_days(country: str, kilos: float) -> int:
       return 1 if country == "NL" and kilos < 20 else 4
   ```

2. Its address, in `main.py`. `SignedId` is what keeps strangers out:

   ```python
   class Parcel(BaseModel):
       country: str
       kilos: float = Field(gt=0)

   @app.post("/delivery-days")
   def delivery_days(_: SignedId, parcel: Parcel) -> dict[str, int]:
       return {"days": jobs.delivery_days(parcel.country, parcel.kilos)}
   ```

3. Ask it, in a service of the app:

   ```ts
   const { days } = await callSystem(automation, "/delivery-days", {
     answer: z.object({ days: z.number() }),
     body: { country, kilos },
   });
   ```

When Python does not answer, people read "Automation does not answer now. Try again later." and you
find the reason under **Errors**.

## Add long work

1. The work in `jobs.py`, with a function that hears how far it is:

   ```python
   def clean_customers(rows: list[dict], on_progress: Callable[[int], None]) -> None:
       for index, row in enumerate(rows, start=1):
           ...
           on_progress(index * 100 // len(rows))
   ```

2. Its address answers at once and goes on after that. Copy `start_job` in `main.py`: `start_long` runs
   the work in a thread of its own, and `run_task` sends the progress, the end and a failure to the app.

3. In the app, [a background task](./background-tasks.md) with `start`:

   ```ts
   start: async ({ id, attempt, input, callback }) => {
     await callSystem(automation, "/customers/clean", {
       answer: z.object({ accepted: z.literal(true) }),
       body: { rows: await listRows(input.importId), callback },
       key: `task-${id}-${attempt}`,
     });
   },
   ```

`key` makes trying again safe: Python does the same key once.

### Seconds or hours

Short and long work are built the same: `run_for` in `jobs.py` stands in for your work, and takes the number
of seconds it gets.

<!-- samples:start -->
| Button at `/dashboard/samples/systems` | Takes | News |
| --- | --- | --- |
| Short | 5 seconds | Every second |
| Medium | 10 seconds | Every second |
| Long | 20 seconds | Every second |

The same task runs for hours when you give it the seconds, and then tells how far it is every minute:

```ts
start("sample-long", { seconds: 3 * 60 * 60 });
```
<!-- samples:end -->

For work of hours, `run_task` already does what is needed:

- Its own thread, so the service keeps answering.
- News at least once a minute. The app only gives up after an hour **without** news.
- The app not reachable, for example while it is deployed? The work goes on, and the end is sent again for half an hour.
- **Cancel** in the app stops it at the next news.

The work runs inside the service. When that restarts, the work is lost; the app notices after an hour
without news and offers **Try again**. Is that not good enough? Then let the service put its work in a queue of its own.

## Let Python tell the app something

For example a script that runs every night. In Python:

```python
from app_client import send_event

send_event("order.shipped", {"tenantId": tenant_id, "orderId": order_id}, event_id=f"shipped-{order_id}")
```

The same `event_id` counts once, so sending it again is safe. In the app, next to your feature:

```ts
export const orderShipped = defineEvent({
  data: z.object({ tenantId: z.string(), orderId: z.string() }),
  handle: async ({ tenantId, orderId }, tx) => {
    // Both, so an order of another tenant is never touched.
    await tx.order.updateMany({ where: { id: orderId, tenantId }, data: { status: "shipped" } });
    return () => notifyManagers(tenantId, "", { title: "An order was shipped", href: "/dashboard/orders" });
  },
});
```

Give it a name in `src/config/webhooks.ts`: `"order.shipped": orderShipped`. What is saved with `tx` and the
note "this message was handled" go together, so it happens once. What you return runs after that.

## Let Python read from the app

Usually you do not need this: send along what it needs. If a script really has to ask, make a route
for that one question, which checks the same signature:

```ts
export const POST = withRateLimit(async (request: NextRequest) => {
  const body = await request.text();
  if (!automation || !readSignedId(automation.secret, request.headers, body)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { tenantId } = z.object({ tenantId: z.string() }).parse(JSON.parse(body));
  return NextResponse.json({ data: await listOpenOrders(tenantId) });
});
```

## A tool of others

The same three ways. Only who proves what is different.

| | Your own system | A tool of others |
| --- | --- | --- |
| The app calls it with | A signature, by `secret` | Its API key, by `headers` |
| It proves itself with | The same signature | Its own signature; every tool does it differently |
| When it changes | You change both sides | It changes without asking. Read only the fields you use |
| When it is down | You fix it | You wait. Let the rest of your app go on working |
| It may know | What the work needs | Less: check what your customers agreed to |

1. Put its key in `src/config/env.ts` and `.env.example`, and describe it in `src/config/systems.ts`:

   ```ts
   export const github: System | null = env.GITHUB_TOKEN
     ? { name: "GitHub", url: "https://api.github.com", headers: { Authorization: `Bearer ${env.GITHUB_TOKEN}` } }
     : null;
   ```

2. Write one service around it, with functions in your own words. When you change to another tool,
   only that file changes.

3. Does it send messages? Add it to `src/config/webhooks.ts`, with its own way to sign:

   ```ts
   github: {
     read: (headers, body) => {
       const expected = `sha256=${createHmac("sha256", secret).update(body).digest("hex")}`;
       if (!isSameSecret(headers.get("x-hub-signature-256") ?? "", expected)) return null;
       return { id: headers.get("x-github-delivery")!, type: headers.get("x-github-event")!, data: JSON.parse(body) };
     },
     events: { issues: issueChanged },
   },
   ```

   Then give the tool the address `https://your-app.com/api/webhooks/github`.

## Put Python online

It is a normal container: `services/automation/Dockerfile`. It runs on any host for containers (Railway, Render,
Fly.io, Google Cloud Run) or on a server of your own.

1. Make a service from this repository, with `services/automation` as its folder.
2. Give it `AUTOMATION_SECRET` and `APP_URL`, the address of the app.
3. Let it run all the time and as **one** process. A host that sleeps or stops between requests stops long work too.
4. Set `AUTOMATION_URL` (https) and the same `AUTOMATION_SECRET` in Vercel and deploy the app again.
   Give Preview another service and secret, or none.

Quick questions alone also work as a second project on Vercel, but long work does not: a function there is
stopped after some minutes.

**A new secret, without a stop:** put both in the setting with a space between them, the new one first.
Do that on both sides, and then take the old one out.

## Problems

| You see | Try |
| --- | --- |
| "Automation does not answer now" | Is it running, and is `AUTOMATION_URL` right? The reason is under **Errors** |
| Python answers 401 | The secret differs, or a clock is more than five minutes wrong |
| Long work stays at 0% | Python cannot reach `APP_URL`. Look in its log |
| News does not arrive | The type is not in `src/config/webhooks.ts`, or it answered 400: see **Errors** |

## The API document

`/api/openapi.json` describes the routes that other systems may call, in OpenAPI 3.1. Add a route to the
list in `src/config/api-docs.ts` when someone starts calling it. Import it into Postman, Insomnia or a code generator.
