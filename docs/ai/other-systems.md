---
read_when: Calling another system or API, receiving a webhook, work in Python or another language, connecting a tool of others
---

# Other systems

Why and how, with code to copy: [the guide](../guide/other-systems.md). These are the rules.

## Choose the way

| Need | Use | Example |
| --- | --- | --- |
| Ask something, answer within ten seconds | `callSystem` | `src/config/systems.ts` has the systems |
| Work that takes longer | A background task with `start`, see [background-tasks.md](./background-tasks.md) | It calls `callSystem`; the other one reports to `callback` |
| The other one has news | `defineEvent`, listed in `src/config/webhooks.ts` | `/api/webhooks/<sender>` |
| Python, or packages Node.js does not have | An endpoint in `services/automation` | `jobs.py` for the work, `main.py` for the address |

It can be done well in TypeScript? Then do it here, without a second system. HTTP with JSON is
the way between systems. A queue, gRPC or a second database needs a measured reason: ask first.

## Every system

- **One place per system.** Address and key in `env.ts`, the `System` in `src/config/systems.ts`, null while it is not set up. Say so on the screen; never crash.
- **Never call `fetch` yourself** for this. `callSystem` in `src/lib/server/call-system.ts` has the time limit, the signature or key, trying again, the check of the answer, the log and the message for people.
- **`answer` names only what you use**, so an extra field there breaks nothing here.
- **`key` when it changes something** and the other side does the same key once: the id of our own row, such as `invoice-42`, never a random one. Then it is tried again. Without `key` a change is sent once.
- **Put ids of people in the address with `encodeURIComponent`.** Never build the address from what a person typed.
- **Not in a loop, not in a transaction.** Many items go in one request, or in a background task.
- **Send as little as possible**: ids and the fields it needs, no passwords, no whole rows.

## Our own system

- Both sides sign with one secret: `signature.ts` here, `services/automation/signing.py` there. The same example is in both tests. Change both or none.
- **It never touches our database.** Send what it needs along, or give it an answer in a route that checks `readSignedId`. Else the rules of tenants and roles are passed by.
- **It is a second front door.** Every address there depends on `signed`, except `/health`.
- Long work goes through `start_long` in `main.py`, a thread of its own, never `BackgroundTasks`: that uses the threads that answer requests. It reports at least once a minute, goes on when the app is away for a moment, and sends the end again until it arrives.
- Python: the work in `jobs.py` without anything about the web, types everywhere, a Pydantic model for what comes in, everything it tells the app through `app_client.py`. A new package gets a fixed version in `requirements.txt`; ask first.

## A tool of others

- Its key goes in `headers` of the `System`, and is only used on the server. One key per environment, with as few rights as possible.
- Write one service, `src/lib/server/services/<tool>.service.ts`, with functions in our words (`sendInvoice`, not `postV2Documents`). The rest of the app does not know which tool it is, so it can be replaced.
- Its webhook: `read` checks its signature as its documents say, compares with `isSameSecret`, and returns `id`, `type` and `data`. An example for GitHub is in the guide.
- Its own package only when signing or sending is really complicated. Ask first.
- Read its current documents for addresses, limits and signatures. Do not write them from memory.

## Messages that come in

- **`handle` saves with its `tx`**, and returns what may wait, such as `notify`. So it happens once, also when the message comes twice or the server stops halfway.
- **Fast.** Below a second. Long work: save a row and start a background task.
- **Messages come late, twice and in another order.** Do not count on the order; look at what is in the database.
- **An id in it is not a right.** Query with `tenantId` and the id together. From a tool of others, find the tenant by an id that we saved, never by one it sends.
- A type without an event is accepted and ignored. Data that does not fit is in the error log.

## Payments

- Two providers: **Stripe** (dollars, one-time payments and subscriptions) and **Xendit** (rupiah, one-time payments only, through an invoice). The admin picks one in Site settings (`paymentProvider`). The keys are in the environment, never in the database: `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `XENDIT_SECRET_KEY`, `XENDIT_CALLBACK_TOKEN`. `providerKeysSet` only tells whether they are there.
- Plans are in `src/config/payments.ts`. Each has a dollar price in cents and a rupiah price.
- `startPayment` in `payment.service.ts` makes a `Payment` row first, then asks the provider for a page to pay on. The reference it sends is `<tenantId>.<random>`, so each message from the provider names the tenant: every change to a row carries `tenantId` in its `where`.
- Messages come in at `POST /api/payments/stripe` (checked by the signature) and `POST /api/payments/xendit` (checked by the callback token). Both have no session and no rate limit, on purpose: the check is what lets them in.
- Stripe subscriptions: `checkout.session.completed` activates one, `customer.subscription.updated` and `deleted` keep its status. `canceled` is final, because messages can come in the wrong order. Xendit has no subscriptions here.
- Status of a `Payment`: `pending`, `paid`, `active`, `ending` (runs until the paid month is over), `past_due` (the card failed, Stripe tries again), `canceled`, `failed`. A running subscription (`LIVE_SUBSCRIPTION`) cannot be bought twice, and its tenant cannot be deleted before `cancelSubscription`.
- The user guide for the keys and the webhook addresses: [Payments](../guide/payments.md).

## Tests

| What | Where |
| --- | --- |
| A call: the answer, a refusal, no answer | Mock `callSystem` in the test of your service. How it repeats and signs is tested in `tests/unit/systems.test.ts` |
| A message: what `handle` saves, for the right tenant | A unit test of the event |
| Python | `services/automation/test_automation.py`, with `npm run test:automation` |
| Both together | `tests/e2e`, with the real Python service. Playwright starts it |

## Describe the API

The routes other systems call are listed in `src/config/api-docs.ts`. `/api/openapi.json` builds an
OpenAPI 3.1 document from that list, with the Zod schemas for query and body. A route that is not in the
list is not in the document: add it when another system starts to call it. Sign-in is noted as a session cookie.
