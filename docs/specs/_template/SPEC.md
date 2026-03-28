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

<!-- Align with AGENTS.md: server-first, service layer, Zod, single Prisma client. -->

- **Data:** <!-- Prisma model(s)? New migration? -->
- **Validation:** `src/lib/validation/` — <!-- schema file(s) -->
- **Services:** `src/lib/server/services/` — <!-- service module(s) -->
- **API:** `src/app/api/` — <!-- routes -->
- **UI:** `src/app/dashboard/` + `src/components/dashboard/` — <!-- pages/components -->
- **Scaffold:** <!-- `npm run generate:resource <name>` yes/no; if yes, which name -->

## Security & access

<!-- This boilerplate is single-app (no tenant/org models). Describe auth, RBAC, and row ownership (e.g. userId). -->

- **Auth / roles:** <!-- e.g. any authenticated user, admin only -->
- **Ownership / IDOR:** <!-- e.g. `where: { id, userId }` on every read/write; see AGENTS.md API Routes -->
- **Secrets / PII:** <!-- none / notes -->

## Observability / errors

- **User-visible errors:** <!-- toast, form errors — normalized `{ error: string }` from APIs -->
- **Logging:** <!-- what not to log (credentials, tokens) -->

## Definition of done

- [ ] Spec `status` updated (`implementing` → `done` when merged).
- [ ] `npm run check` passes (see `.cursor/rules/quality-gate.mdc`).
- [ ] Acceptance criteria **AC-*** satisfied or explicitly deferred in spec with reason.
- [ ] Tests added/updated for non-trivial logic (see `docs/TEST_COVERAGE.md`).

## Open questions

- <!-- unresolved decision; remove section when empty -->
