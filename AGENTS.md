# AGENTS.md

The starting point for every AI agent (Codex, Cursor, Claude and others) in
**alterbyte-saas-kit**, a Next.js template for business apps. People start at
[README.md](./README.md) and [docs/README.md](./docs/README.md).

## Always

1. Make the **smallest change** that does the job. One concern per change, no extra refactors.
2. **Reuse** what is here: services, Zod schemas, `api-helpers`, `src/components/ui`, hooks.
3. **Server first.** `"use client"` only for state, events or browser APIs. Never import `@/lib/server/*` into client code.
4. **Guard on the server.** Every page, API route and server action checks access itself. Hiding a link is not access control.
5. **Validate** outside input with Zod. Query per-user rows with the owner in the `where`, never by `id` alone.
6. **No `any`**, no disabled lint rules, no `@ts-ignore` to get past an error.
7. Do **not** add dependencies, frameworks or root folders without asking.
8. Never commit `.env` or print secrets.
9. Run the checks in [quality.md](./docs/ai/quality.md) before you say a task is done.

## Read before you work

Read only the files that match the task.

| Task | Read first |
| --- | --- |
| Find where something lives, add files, types or data access | [docs/ai/architecture.md](./docs/ai/architecture.md) |
| API route, server action, sign-in, permissions, uploads | [docs/ai/backend.md](./docs/ai/backend.md) |
| Any screen, component, chart or text a user sees | [docs/ai/design-system.md](./docs/ai/design-system.md) |
| A new feature, with or without its own table | [docs/ai/features.md](./docs/ai/features.md) |
| Fixing a bug, testing, finishing a task | [docs/ai/quality.md](./docs/ai/quality.md) |
| Adding or changing a rule or a document | [docs/ai/documentation.md](./docs/ai/documentation.md) |
| A feature that has a spec | `docs/specs/<slug>/SPEC.md` |

<!-- samples:start -->
Working examples of tables, charts, steps, forms, tickets and more are in
`src/app/dashboard/samples`. Copy the closest one instead of starting from zero.
App code must never import from that folder: it gets deleted.
<!-- samples:end -->

## Commands

```bash
npm run dev                                 # start the app
npx vitest run tests/unit/x.test.ts         # one test file
npm run typecheck && npm test -- --run      # quick check
npm run check                               # full check before finishing
npm run db:migrate                          # after a change to prisma/schema.prisma
npm run generate:spec <slug>                # new spec from the template
```

## New rules

A new rule for AI goes into the matching file in `docs/ai`, not here and not in
a tool's own rule file. A new file in `docs/ai` needs a row in the table above.
`tests/unit/docs.test.ts` fails when a file is missing here, a link is broken or
a rule file appears somewhere else.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
