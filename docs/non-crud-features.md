# Non-CRUD features: SDD and repo rules

Use this guide when you are adding a **new capability that is not** a standard list/create/edit/delete resource scaffold. Examples: a multi-step workflow, a data export, a webhook receiver, a settings area with custom server actions, an integration that calls external APIs, or a dashboard that composes existing data in a new way.

**CRUD-heavy features** (new entity with generated APIs and dashboard CRUD pages) should follow [USER_GUIDE.md §14](../USER_GUIDE.md#14-consolidated-guide-adding-features) and `npm run generate:resource` after the spec is ready. This document is for everything else.

### Prompting an AI agent from the spec

Treat **`docs/specs/<slug>/SPEC.md`** as the main attachment. In Cursor, use **`@`** on that file (and this doc when the feature is non-CRUD) so the agent follows scope and ACs.

**Copy-paste** (replace `your-slug`; set spec `status: ready` before implementation):

```text
@docs/specs/your-slug/SPEC.md
@docs/non-crud-features.md
@AGENTS.md

Implement this spec only. This is a non-CRUD feature: do not use generate:resource as the primary scaffold unless the spec explicitly adds a standard CRUD resource. Follow Technical approach and Security & access in SPEC.md. Map each AC-* to code and tests. Run npm run check when done.
```

Full agent workflow (minimal vs phased prompts, Plan mode, follow-ups): **[docs/specs/README.md](./specs/README.md)** → *Working with an AI agent (Cursor)*.

---

## 1. Spec-Driven Development (same prerequisite as CRUD)

Non-trivial non-CRUD work still needs a **spec** so scope, security, and acceptance criteria stay explicit.

| Step | Action |
|------|--------|
| 1 | Run `npm run generate:spec <kebab-slug>` → creates `docs/specs/<slug>/SPEC.md`. |
| 2 | Fill the template: problem, scope, **FR-*** and **AC-***, technical approach, **Security & access** (auth, RBAC, ownership / IDOR). |
| 3 | Set `status: ready` when aligned; `implementing` while coding; `done` after ship. |

Step-by-step SDD (human workflow): **[docs/specs/README.md](./specs/README.md)**.

In **Technical approach**, set **Scaffold** to **no** (or describe partial reuse). Describe *where* code will live (see section 3 below) so reviewers and agents do not assume `generate:resource`.

---

## 2. How non-CRUD differs from generated CRUD

| Topic | CRUD (generator) | Non-CRUD (this guide) |
|--------|------------------|------------------------|
| Scaffold | Often start with `npm run generate:resource <name>` | **Do not** use the generator as the main step unless you intentionally add a standard resource alongside the feature. |
| APIs | Often REST-shaped list/create/get/update/delete | May be **Server Actions**, a **single** POST route, streaming, file download, webhook, etc. |
| Data | New Prisma model + migration | May use **only** existing tables, **or** new tables—whatever the spec requires. |
| UI | List + form patterns, CRUD hooks | Custom pages, wizards, buttons that trigger actions—still under `dashboard/` and `components/`. |

**Unchanged:** [AGENTS.md](../AGENTS.md) still applies: server-first layout, **service layer** for business logic, **Zod** at boundaries, single Prisma client, **no** `lib/server` in client components, and **`npm run check`** before you call the feature done.

---

## 3. Suggested implementation order

Order is flexible, but this avoids broken types and scattered logic:

1. **Spec** — `status: ready`; technical approach lists files and routes.
2. **Database** — If the spec adds tables or columns: `prisma/schema.prisma`, then migrate / push; `npx prisma generate`.
3. **Validation** — New inputs → Zod in `src/lib/validation/` (new or existing file names that match the domain).
4. **Services** — Business logic and external calls in `src/lib/server/services/` (new module(s) or extend existing ones). Route handlers and Server Actions stay thin.
5. **HTTP / actions** — `src/app/api/...` route handlers and/or `"use server"` actions: auth + rate limiting via [`api-helpers`](../src/lib/server/api-helpers.ts), `parseBody`, `validateCuid` for `[id]` params as in AGENTS.md.
6. **UI** — Routes under `src/app/dashboard/<feature>/`, reusable pieces under `src/components/dashboard/` (and `src/components/ui/` for primitives).
7. **Tests** — Unit tests under `tests/unit/` for non-trivial service logic; component/e2e when the spec calls for it.
8. **Quality gate** — `npm run check` (see [.cursor/rules/quality-gate.mdc](../.cursor/rules/quality-gate.mdc)).

Prefer **Server Actions** when the flow is form-driven and you do not need a public HTTP contract; use **route handlers** for webhooks, downloads, or clients that are not your React app.

---

## 4. Rules checklist (quick)

Use this as a pre-merge self-review with [AGENTS.md](../AGENTS.md) open.

- [ ] **Server-first** — Data loading and mutations go through Server Components, Server Actions, or route handlers—not a client `fetch` to your own API unless there is a clear reason.
- [ ] **Services** — No complex Prisma or external API orchestration inside route files; put it in `src/lib/server/services/`.
- [ ] **Zod** — Validate request bodies and external payloads at the boundary.
- [ ] **Auth / RBAC** — Use `withAuthUserAndRateLimit`, `withRoleAndRateLimit`, or permission helpers from [`src/lib/server/auth.ts`](../src/lib/server/auth.ts) and [`src/lib/rbac/`](../src/lib/rbac/) as appropriate.
- [ ] **IDOR** — Any access by resource `id` must enforce **ownership** or role rules (`where: { id, userId }` pattern); see [USER_GUIDE.md §17](../USER_GUIDE.md#17-ownership-and-scoped-data).
- [ ] **Client boundary** — Client components must not import `@/lib/server/*`.
- [ ] **UX** — Use `ConfirmDialog` (not `window.confirm`) and `toast` for feedback where applicable.
- [ ] **Done** — Spec `status` / `updated`; ACs satisfied; `npm run check` green.

---

## 5. Small examples (intent, not copy-paste)

These illustrate how you might phrase **Technical approach** in the spec:

| Feature type | Spec might say | Implementation sketch |
|--------------|------------------|------------------------|
| **Export** | FR: user downloads CSV of their rows. | Service builds CSV from Prisma; route returns `Response` with `Content-Disposition` or R2 signed URL via [`r2` patterns in USER_GUIDE](../USER_GUIDE.md). |
| **Webhook** | FR: partner POSTs events; we verify signature. | Route handler → Zod for payload shape → service verifies HMAC / secret, idempotent insert. |
| **Stepped wizard** | FR: save progress between steps. | Server Action per step calling one service; optional `WizardSession` model if persisted. |
| **Admin bulk action** | FR: admin runs action on filtered set. | `withRoleAndRateLimit`; service runs in transaction; ACs cover audit and failure cases. |

---

## Related

- [docs/specs/README.md](./specs/README.md) — SDD workflow and status lifecycle.
- [docs/ADDING_FEATURES.md](./ADDING_FEATURES.md) — Entry point: spec + CRUD generator.
- [AGENTS.md](../AGENTS.md) — Architecture, API patterns, quality gate.
- [.cursor/rules/spec-driven-development.mdc](../.cursor/rules/spec-driven-development.mdc) — Agent behavior for spec-first work.
