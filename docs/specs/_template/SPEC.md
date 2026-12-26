---
title: "{{TITLE}}"
slug: "{{SLUG}}"
status: draft
created: "{{DATE}}"
updated: "{{DATE}}"
owner: ""
---

# {{TITLE}}

## Problem / outcome

<!-- Why this exists and what success looks like for users and the business. -->

## Scope & non-goals

**In scope**

- <!-- bullet -->

**Non-goals (explicit)**

- <!-- what we are not building in this iteration -->

## Users & scenarios

| Actor | Scenario |
|-------|----------|
| <!-- e.g. signed-in user --> | <!-- short flow --> |

## Functional requirements

| ID | Requirement |
|----|-------------|
| FR-1 | <!-- concise, verifiable statement --> |
| FR-2 | <!-- ... --> |

## Acceptance criteria

Each AC should be testable (manual, unit, or e2e). Map tests in the PR or in `tests/` when relevant.

| ID | Criterion |
|----|-----------|
| AC-1 | <!-- Given / When / Then or checklist --> |
| AC-2 | <!-- ... --> |

## Technical approach (this repo)

<!-- Follow the order in docs/ai/features.md. -->

- **Data:** <!-- Each new table between backticks, such as `Invoice`: `npm run check` looks for it here. Or none -->
- **Validation:** `src/lib/validation/` — <!-- schema file(s) -->
- **Services:** `src/lib/server/services/` — <!-- service module(s) -->
- **API:** `src/app/api/` — <!-- routes -->
- **UI:** `src/app/dashboard/` + `src/components/dashboard/` — <!-- pages/components -->
- **Start:** <!-- the whole `npm run generate:feature` command for a list of a tenant, or: by hand, because ... -->

## Security & access

<!-- Rows belong to a tenant (`tenantId`). Describe permissions, from which role on, and row ownership. -->

- **Auth / roles:** <!-- e.g. from viewer, from admin, super admins only -->
- **Ownership / IDOR:** <!-- e.g. `where: { id, tenantId }` on every read/write; see docs/ai/backend.md -->
- **Secrets / PII:** <!-- none / notes -->

## Observability / errors

- **User-visible errors:** <!-- toast, form errors — normalized `{ error: string }` from APIs -->
- **Logging:** <!-- what not to log (credentials, tokens) -->

## Definition of done

- [ ] Spec `status` updated (`implementing` → `done` when merged).
- [ ] `npm run check` passes.
- [ ] Acceptance criteria **AC-*** satisfied or explicitly deferred in spec with reason.
- [ ] Tests added/updated for non-trivial logic (see `docs/ai/quality.md`).

## Open questions

- <!-- unresolved decision; remove section when empty -->
