# Spec-Driven Development (SDD)

Non-trivial features in this repo should start from a **versioned spec** under `docs/specs/<kebab-slug>/SPEC.md`. The spec is the single source of truth for intent, scope, security, acceptance criteria, and definition of done—before and during implementation.

## Workflow

1. **Create a spec** — `npm run generate:spec <kebab-slug>` copies the template from [`_template/SPEC.md`](_template/SPEC.md) into `docs/specs/<kebab-slug>/SPEC.md`.
2. **Draft** — Fill problem/outcome, scope, non-goals, FR-* and AC-*, technical approach, security and access (auth, ownership, IDOR). Set frontmatter `status: draft`.
3. **Ready** — When aligned with [AGENTS.md](../../AGENTS.md), set `status: ready` and `updated` in frontmatter.
4. **Implement** — Set `status: implementing` while work is active. Implement only what the spec describes; if scope changes, update the spec first.
5. **Done** — After `npm run check` passes and ACs are met, set `status: done` and refresh `updated`.

Pair this with Cursor **Plan mode** when you want a structured plan: the plan should trace to **AC-*** items.

## Status values (frontmatter)

| Status | Meaning |
|--------|---------|
| `draft` | Still writing or reviewing the spec. |
| `ready` | Approved for implementation. |
| `implementing` | Active development against this spec. |
| `done` | Shipped; spec remains historical record. |

## How to prompt (humans & AI)

Attach the spec in Cursor with `@docs/specs/<slug>/SPEC.md`, or paste the path in your first message so the model can read it.

### Phase 1 — Align (no code)

Use when the spec is new or you want a sanity check before coding.

```text
@docs/specs/<slug>/SPEC.md

Compare this spec to AGENTS.md. List gaps, security or IDOR risks, and suggested edits to the spec. Do not write application code.
```

### Phase 2 — Implement

```text
@docs/specs/<slug>/SPEC.md

Implement this spec only. Follow server-first architecture, service layer for business logic, Zod at boundaries, and this repo's folder layout. Do not expand beyond the spec; if something is missing, call it out and update the spec. Track each AC-* in the spec against the code and tests.
```

### Phase 3 — Verify

```text
Run npm run check. Fix any failures without expanding scope. Update the spec frontmatter status and updated date when finished.
```

### Plan mode

Ask for an implementation plan **explicitly tied to AC-*** rows in the spec, then execute the plan step by step.

## Related

- [AGENTS.md](../../AGENTS.md) — architecture, quality gate, IDOR warnings.
- [docs/ADDING_FEATURES.md](../ADDING_FEATURES.md) — generator and feature entry points.
- `.cursor/rules/spec-driven-development.mdc` — agent behavior for spec-first work.
