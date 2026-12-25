---
title: "Other systems"
slug: "other-systems"
status: done
created: "2026-12-25"
updated: "2026-12-25"
owner: ""
---

# Other systems

## Problem / outcome

Part of the work belongs in other systems: automation in Python that we run ourselves, and tools of
others. Without one way to do it, every feature invents its own security, time limits and repeats.
Afterwards there is one way for each kind of work, with a Python service to start from.

## Scope & non-goals

**In scope**

- Asking another system something, with a signature or a key.
- Messages of other systems, handled once.
- A Python service with an example of each way, tests on both sides, a sample page and a guide.

**Non-goals (explicit)**

- A queue, gRPC, or Python in our database. The guide says when a queue is worth it.
- Settings of other systems on a page, or per tenant.
- A ready connection with one tool of others. The guide has an example.

## Users & scenarios

| Actor | Scenario |
|-------|----------|
| Member | Gets an answer of Python without knowing that it is Python |
| Member | Sees a clear message when the other system does not answer |
| Developer | Adds a function in Python and calls it with a few lines |
| Script at night | Tells the app something, and it counts once |

## Functional requirements

| ID | Requirement |
|----|-------------|
| FR-1 | A call has a time limit, and its answer is checked |
| FR-2 | A call is only repeated when that cannot do harm |
| FR-3 | Our own systems sign every request, in both directions |
| FR-4 | A message is handled once, and again when handling it failed |
| FR-5 | The app works without any other system |
| FR-6 | A secret can be replaced without a stop |

## Acceptance criteria

| ID | Criterion |
|----|-----------|
| AC-1 | Both languages make the signature of the example of Standard Webhooks |
| AC-2 | A changed text, id or time, another secret, and a message older than five minutes are refused |
| AC-3 | Without a key, a change is sent once; with one it is repeated under the same id |
| AC-4 | The same message twice changes something once |
| AC-5 | People read one clear sentence; the reason is in the error log, without personal data |
| AC-6 | All three ways work in a browser with the real Python service |

## Technical approach (this repo)

- **Data:** `WebhookMessage` with the sender and id of each message that was handled, for 30 days.
- **Settings:** `AUTOMATION_URL`, `AUTOMATION_SECRET`, read by `src/config/systems.ts`.
- **Services:** `call-system.ts`, `signature.ts`, `webhook-kind.ts` and `webhook.service.ts`.
- **API:** `src/app/api/webhooks/[sender]`
- **Python:** `services/automation`, with FastAPI.

## Security & access

- **Auth:** HMAC over the id, the time and the text, compared in constant time.
- **Ownership / IDOR:** an id in a message is not a right; the tenant is in the `where`.
- **Leaving the app:** no redirects are followed, so a key does not go to another address.

## Observability / errors

- **User-visible errors:** "… does not answer now. Try again later."
- **Logging:** the address without its question part, and the status. Never the body, the answer or the key.

## Definition of done

- [x] `npm run check` passes.
- [x] Acceptance criteria satisfied, with `tests/unit/systems.test.ts`, the browser test of the sample and `services/automation/test_automation.py`.
