# Adding features

**Spec-first:** For non-trivial features, start with a spec under `docs/specs/<slug>/SPEC.md`. See **[docs/specs/README.md](./specs/README.md)** (SDD workflow, `npm run generate:spec`, and prompting patterns).

The full guide for scaffolding CRUD resources, protected pages, and related patterns lives in the user guide:

**[USER_GUIDE.md §14 — Consolidated guide: adding features](../USER_GUIDE.md#14-consolidated-guide-adding-features)**

Quick commands:

- `npm run generate:spec <kebab-slug>` — copy the feature spec template into `docs/specs/<slug>/`
- `npm run generate:resource <name>` — scaffold model, Zod schema, service, API routes, dashboard pages, and nav entry
