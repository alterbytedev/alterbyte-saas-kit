# Spec-Driven Development (SDD)

Non-trivial features in this repo should start from a **versioned spec** under `docs/specs/<kebab-slug>/SPEC.md`. The spec is the single source of truth for intent, scope, security, acceptance criteria, and definition of done—before and during implementation.

## Quick terms (beginners)

| Term | Meaning |
|------|---------|
| **Kebab-slug** | Lowercase name with hyphens, e.g. `project-tags`, `billing-export`. Used as the folder name under `docs/specs/`. |
| **FR-*** | **Functional requirement** — what the system must do (numbered in the spec table). |
| **AC-*** | **Acceptance criterion** — how you know a requirement is done; should be testable (manual, unit, or e2e). |
| **IDOR** | **Insecure direct object reference** — e.g. user A changing user B’s data by guessing an ID. The spec and code must say who may access which rows (often `userId` on the model). |
| **Frontmatter** | The `---` block at the top of `SPEC.md` with `title`, `status`, `updated`, etc. |

---

## Step-by-step: from idea to shipped feature

Follow these in order. Skip steps only if your team already agreed the spec elsewhere.

### Step 1 — Decide you need a spec

Use a spec when the feature is **non-trivial**: new models, APIs, dashboard areas, auth/ownership questions, or multi-step UX. Small bugfixes or one-line copy changes usually do not need a new spec.

### Step 2 — Create the file from the template

In the repo root, run (replace `your-feature-name` with your kebab-slug):

```bash
npm run generate:spec your-feature-name
```

That copies [`_template/SPEC.md`](_template/SPEC.md) to:

```text
docs/specs/your-feature-name/SPEC.md
```

Open that file in your editor. The frontmatter starts with `status: draft`.

### Step 3 — Draft the spec (still no app code)

Fill every section that applies:

1. **Problem / outcome** — Why build this? What does “done” look like for users?
2. **Scope & non-goals** — What is in and **explicitly out** of this iteration.
3. **Users & scenarios** — Who acts and what they do (short table rows).
4. **FR-*** — Numbered requirements (FR-1, FR-2, …).
5. **AC-*** — Numbered, testable criteria (AC-1, AC-2, …). These drive implementation and **Plan mode** in Cursor.
6. **Technical approach** — Where code will live (validation, services, API, dashboard), aligned with [AGENTS.md](../../AGENTS.md).
7. **Security & access** — Auth, RBAC, **row ownership** / IDOR (see AGENTS.md API Routes).
8. **Definition of done** — Checklist including `npm run check`.

Keep `status: draft` until the spec is reviewed.

### Step 4 — Review and set status to `ready`

When the spec matches team expectations and [AGENTS.md](../../AGENTS.md) (architecture, quality gate, IDOR):

- Set `status: ready` in frontmatter.
- Set `updated:` to today’s date (ISO format is fine, e.g. `2026-03-29`).

### Step 5 — Implement

- Set `status: implementing` while work is active.
- Implement **only** what the spec describes. If scope changes, **edit the spec first**, then code.
- Prefer `npm run generate:resource <name>` when the spec calls for full CRUD scaffolding (see [docs/ADDING_FEATURES.md](../ADDING_FEATURES.md)).

### Step 6 — Verify and close

1. Run `npm run check` and fix failures (see [.cursor/rules/quality-gate.mdc](../../.cursor/rules/quality-gate.mdc)).
2. Confirm each **AC-*** is satisfied (or explicitly deferred in the spec with a reason).
3. Set `status: done` and refresh `updated` in frontmatter.

---

## Example: naming and one full slug

**Bad slug:** `Project Tags` (spaces, wrong case).  
**Good slug:** `project-tags`

After `npm run generate:spec project-tags`, you work in:

```text
docs/specs/project-tags/SPEC.md
```

**Example snippet** (illustrative only—your real spec should be complete):

```markdown
## Functional requirements

| ID | Requirement |
|----|-------------|
| FR-1 | A signed-in user can add up to 20 tags per project. |
| FR-2 | Tags are unique per project (case-insensitive). |

## Acceptance criteria

| ID | Criterion |
|----|-----------|
| AC-1 | Given a project I own, when I add a tag, then it appears in the project tag list. |
| AC-2 | Given a project I do not own, when I call the tag API with that project id, then I get 403 or 404 (no IDOR). |
```

---

## Status values (frontmatter)

| Status | Meaning |
|--------|---------|
| `draft` | Still writing or reviewing the spec. |
| `ready` | Approved for implementation. |
| `implementing` | Active development against this spec. |
| `done` | Shipped; spec remains historical record. |

---

## How to prompt in Cursor (humans & AI)

1. **Attach the spec** — Use `@docs/specs/<kebab-slug>/SPEC.md`, or paste the full path in your first message so the model can read it.

2. **Use phases** — Same workflow as above, but as copy-paste prompts.

### Phase 1 — Align (no code)

Use when the spec is new or you want a sanity check before coding.

```text
@docs/specs/project-tags/SPEC.md

Compare this spec to AGENTS.md. List gaps, security or IDOR risks, and suggested edits to the spec. Do not write application code.
```

Replace `project-tags` with your folder name.

### Phase 2 — Implement

```text
@docs/specs/project-tags/SPEC.md

Implement this spec only. Follow server-first architecture, service layer for business logic, Zod at boundaries, and this repo's folder layout. Do not expand beyond the spec; if something is missing, call it out and update the spec. Track each AC-* in the spec against the code and tests.
```

### Phase 3 — Verify

```text
Run npm run check. Fix any failures without expanding scope. Update the spec frontmatter status and updated date when finished.
```

### Plan mode

Open **Plan mode** in Cursor when you want a written plan before coding. Ask for a plan **explicitly tied to each AC-*** row in your `SPEC.md`, then execute the plan step by step.

---

## Related

- [AGENTS.md](../../AGENTS.md) — architecture, quality gate, IDOR warnings.
- [docs/ADDING_FEATURES.md](../ADDING_FEATURES.md) — CRUD vs non-CRUD entry points.
- [docs/non-crud-features.md](../non-crud-features.md) — SDD and repo rules for **non-CRUD** features (workflows, exports, webhooks, custom behavior).
- `.cursor/rules/spec-driven-development.mdc` — agent behavior for spec-first work.
