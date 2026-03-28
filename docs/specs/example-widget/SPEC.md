---
title: "Example widget counter"
slug: "example-widget"
status: done
created: "2026-03-29"
updated: "2026-03-29"
owner: ""
---

# Example widget counter

**Illustration only.** This spec shows how FR-*, AC-*, and repo-specific sections look when filled. Replace with real features under `docs/specs/<your-slug>/`.

## Problem / outcome

Dashboard users want a small widget that shows a per-session click counter so we can demonstrate SDD end-to-end without touching production data.

## Scope & non-goals

**In scope**

- Display a counter on a single dashboard page section.
- Increment only in the browser for the demo (no persistence).

**Non-goals**

- No new Prisma models or APIs for this example.
- No billing or persistent admin configuration for this demo.

## Users & scenarios

| Actor | Scenario |
|-------|----------|
| Signed-in user | Opens the demo page and clicks “increment”; the number increases. |

## Functional requirements

| ID | Requirement |
|----|-------------|
| FR-1 | The UI shows a non-negative integer counter starting at 0. |
| FR-2 | A primary action increases the counter by 1 per click. |

## Acceptance criteria

| ID | Criterion |
|----|-----------|
| AC-1 | Counter displays 0 on first load. |
| AC-2 | Each click increases the displayed value by exactly 1. |
| AC-3 | No server-only secrets or credentials appear in client bundles for this demo. |

## Technical approach (this repo)

- **Data:** None for this teaching example.
- **Validation:** N/A.
- **Services:** N/A.
- **API:** N/A.
- **UI:** Optional `src/components/dashboard/` widget + a route under `src/app/dashboard/` if implemented.
- **Scaffold:** No `generate:resource` for this example.

## Security & access

- **Auth / roles:** Same as parent dashboard (authenticated).
- **Ownership / IDOR:** N/A (no CRUD by id).
- **Secrets / PII:** None.

## Observability / errors

- **User-visible errors:** N/A for happy path demo.
- **Logging:** Do not log PII.

## Definition of done

- [x] Spec status reflects lifecycle.
- [x] `npm run check` passes when code ships.
- [x] AC-1–AC-3 demonstrably met.

## Open questions

- None for this example.
