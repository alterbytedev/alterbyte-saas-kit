# AGENTS.md

The starting point for every AI agent (Codex, Cursor, Claude and others) in **alterbyte-saas-kit**, a Next.js
template for business apps. People start at [README.md](./README.md) and [docs/README.md](./docs/README.md).

## Always

1. Make the **smallest change** that does the job. One concern per change, no extra refactors.
2. **Reuse** what is here: services, Zod schemas, `api-helpers`, `src/components/ui`, hooks.
3. **Server first.** `"use client"` only for state, events or browser APIs. Never import `@/lib/server/*` into client code.
4. **Guard on the server.** Every page, API route and server action checks access itself. Hiding a link is not access control.
5. **Validate** outside input with Zod. Every form uses `Form` with a schema, and its action `parseForm`. Query rows with the tenant in the `where` (`getActiveTenant`), never by `id` alone.
6. **Let unexpected errors throw**: they are logged by themselves. A `catch` that swallows one calls `reportError`.
7. **No `any`**, no disabled lint rules, no `@ts-ignore` to get past an error.
8. Do **not** add dependencies, frameworks or root folders without asking.
9. Never commit `.env` or print secrets.
10. **Docs follow code.** In the same change, update every document the change makes untrue, and add the rule a future agent needs. Use the list in [documentation.md](./docs/ai/documentation.md#after-every-change).
11. **Easy to maintain, for years.** One word for one thing, one place for each rule, nothing left behind. Follow [maintainability.md](./docs/ai/maintainability.md); `tests/unit/maintainability.test.ts` checks what a test can see. What a tool makes goes in `.gitignore`, see [Keep the repository clean](./docs/ai/maintainability.md#keep-the-repository-clean).
12. **Tidy screens.** Every dashboard page is a `Page` with one of its three widths, and its parts fill it. Follow [page-patterns.md](./docs/ai/page-patterns.md#every-page-is-tidy) and look at the result.
13. **Fast, also with thousands of rows.** `npm run speed` measures every page, list and service function, on demand, and `tests/unit/growth.test.tsx` finds work that explodes with the number of items. Something is slow? Find the cause and fix it, never raise the limit. Two ways to do it? Compare them with `npm run compare`, do not guess. Follow [speed.md](./docs/ai/speed.md).
14. **Everyone can use it**, with a keyboard, a screen reader or a thumb. Do the main task of a new screen yourself. Follow [usability.md](./docs/ai/usability.md).
15. Run the automatic checks in [quality.md](./docs/ai/quality.md#how-much-to-run) before you say a task is done. The long ones run **on demand**: name those that suit the change, and run them only when the user says so. The same problem after two tries? [Stop](./docs/ai/quality.md#when-it-fails-twice).

## Start with a skill

A skill is the steps from the first question to the last check. Choose one yourself, also when nobody names it, and follow it to the end.

| Work | Skill |
| --- | --- |
| Add or change something people see or use | [build-feature](./.agents/skills/build-feature/SKILL.md) |
| The next task of a feature that has a `TASKS.md` | [next-task](./.agents/skills/next-task/SKILL.md) |
| Python, an API or tool of others, a webhook | [connect-system](./.agents/skills/connect-system/SKILL.md) |
| Something is broken, slow or looks wrong | [fix-bug](./.agents/skills/fix-bug/SKILL.md) |
| Look over a change before it is pushed | [review-change](./.agents/skills/review-change/SKILL.md) |

## Read before you work

Read only the files that match the task.

<!-- rules:start: written by `npm run docs:sync`, do not edit -->
| Task | Read first |
| --- | --- |
| Finding where something lives, adding files, types or data access | [docs/ai/architecture.md](./docs/ai/architecture.md) |
| API route, server action, sign-in, single sign-on, permissions, uploads, rows of a tenant, the activity log, notifications | [docs/ai/backend.md](./docs/ai/backend.md) |
| Work that takes longer than a few seconds, a queue, a job, progress, a callback of another system | [docs/ai/background-tasks.md](./docs/ai/background-tasks.md) |
| Choosing, changing or adding a component or a chart | [docs/ai/components.md](./docs/ai/components.md) |
| Any screen or text a user sees | [docs/ai/design-system.md](./docs/ai/design-system.md) |
| Adding or changing a rule or a document | [docs/ai/documentation.md](./docs/ai/documentation.md) |
| Catching or logging an error, reading the error log, a report from "Copy Error Context" | [docs/ai/errors.md](./docs/ai/errors.md) |
| A new feature, with or without its own table | [docs/ai/features.md](./docs/ai/features.md) |
| Any form, field or input check | [docs/ai/forms.md](./docs/ai/forms.md) |
| Writing or changing any code | [docs/ai/maintainability.md](./docs/ai/maintainability.md) |
| Calling another system or API, receiving a webhook, work in Python or another language, connecting a tool of others | [docs/ai/other-systems.md](./docs/ai/other-systems.md) |
| Building or rearranging a whole page, adding it to the menu | [docs/ai/page-patterns.md](./docs/ai/page-patterns.md) |
| Public pages and forms without sign-in, a survey, a form for visitors | [docs/ai/public-pages.md](./docs/ai/public-pages.md) |
| Fixing a bug, testing, finishing a task | [docs/ai/quality.md](./docs/ai/quality.md) |
| Text with formatting, an editor, an article, pasting, pictures from other websites | [docs/ai/rich-text.md](./docs/ai/rich-text.md) |
| Reading data, a loop over a list, a pattern, a new page, service function or table, choosing between two ways, anything slow | [docs/ai/speed.md](./docs/ai/speed.md) |
| A new screen, form, button or flow, or a test of usability that fails | [docs/ai/usability.md](./docs/ai/usability.md) |
<!-- rules:end -->

<!-- samples:start -->
Working examples of every component and of whole screens are in `src/app/dashboard/samples`. Copy the closest one; never import from it, it gets deleted.
<!-- samples:end -->

## Commands

```bash
npm run dev                                 # start the app
npx vitest run tests/unit/x.test.ts         # one test file
npm run check                               # automatic checks, before finishing
npm run db:migrate                          # after a change to prisma/schema.prisma
npm run generate:feature <name> <fields>    # a list with table, page, forms, access and tests
npm run generate:spec <slug>                # new spec and tasks from the template
npm run docs:sync                           # after a change in .agents/skills or a new file in docs/ai
```

## New rules

Asked to add a rule? Put it in the matching file in `docs/ai`, never here, in a skill or in a tool's own
rule file. How, and when to make a new file: [documentation.md](./docs/ai/documentation.md).

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
