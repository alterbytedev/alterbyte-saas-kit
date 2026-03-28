# Adding features

**Spec-first:** For non-trivial features, start with a spec under `docs/specs/<slug>/SPEC.md`. See **[docs/specs/README.md](./specs/README.md)** (SDD workflow, `npm run generate:spec`, and **how to `@` the spec and prompt AI agents**).

**AI-assisted implementation:** Attach `@docs/specs/<slug>/SPEC.md` (and `@AGENTS.md`; for non-CRUD also `@docs/non-crud-features.md`)—see *Working with an AI agent* in [docs/specs/README.md](./specs/README.md).

### CRUD vs non-CRUD

| You are building… | Follow |
|-------------------|--------|
| Standard resource (list, create, edit, delete) | **[USER_GUIDE.md §14 — Adding features](../USER_GUIDE.md#14-consolidated-guide-adding-features)** and `npm run generate:resource <name>` after the spec is ready. |
| Workflows, exports, webhooks, custom dashboard behavior, integrations—**not** a generated CRUD scaffold | **[docs/non-crud-features.md](./non-crud-features.md)** — SDD plus service layer, APIs or Server Actions, and repo rules without relying on `generate:resource`. |

Quick commands:

- `npm run generate:spec <kebab-slug>` — copy the feature spec template into `docs/specs/<slug>/`
- `npm run generate:resource <name>` — scaffold model, Zod schema, service, API routes, dashboard pages, and nav entry (CRUD-shaped features)
