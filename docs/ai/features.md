---
read_when: A new feature, with or without its own table
---

# Building a feature

## 1. Spec

Write a spec first for new tables, APIs, dashboard areas or flows with several
steps. Skip it for fixes, text and small changes.

- `npm run generate:spec <slug>` creates `docs/specs/<slug>/SPEC.md`.
- No spec and not a small change: draft it, then agree on scope with the user before touching `prisma/schema.prisma`.
- Build only what the spec says. If the scope changes, change the spec first.
- Each `AC-*` row is one thing to build and to check. Map tests to them.
- Set `status` and `updated` as you go: `draft`, `ready`, `implementing`, `done`.

## 2. Order

Follow this order so types exist before they are used.

| Step | Where | Notes |
| --- | --- | --- |
| 1. Model | `prisma/schema.prisma` | `tenantId`, see [backend.md](./backend.md). `npm run db:migrate` |
| 2. Validation | `src/lib/validation/<resource>.ts` | Zod schema, inferred types |
| 3. Service | `src/lib/server/services/<resource>.service.ts` | All queries. List it in `forbiddenServerOnlyImports` in `eslint.config.mjs` |
| 4. Menu and permissions | `src/config/nav.ts` | Menu and Roles page follow. See [backend.md](./backend.md) |
| 5. Action or route | `src/lib/server/<resource>-actions.ts` for forms and buttons, `src/app/api/<resources>/` for a list with paging | Thin, guarded |
| 6. Page | `src/app/dashboard/<feature>/page.tsx` | Guard, `metadata`, data, then components. See [page-patterns.md](./page-patterns.md) |
| 7. Components | `src/components/dashboard/<feature>/` | Never import from `src/app`. See [components.md](./components.md) and [forms.md](./forms.md) |
| 8. Tests | `tests/unit`, `tests/component`, `tests/speed` | See [quality.md](./quality.md) and [speed.md](./speed.md#add-something-new) |

Skip the steps a feature does not need.

## Features that are not a list of records

| Feature | Shape |
| --- | --- |
| Export | Service builds the data; route returns a `Response` with `Content-Disposition`. Rows already in the browser: `downloadCsv` in `src/lib/csv.ts` |
| Another system, an API, a webhook, Python | See [other-systems.md](./other-systems.md) |
| Form in steps | One form, `trigger` per step, one action at the end that checks everything again. Save drafts only if the spec asks |
| Work that takes longer than a few seconds | A background task, see [background-tasks.md](./background-tasks.md) |
| Action on many rows | Check permission, run in one transaction, report how many changed |
