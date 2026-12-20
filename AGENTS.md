# Codex Instructions

This repository is **alterbyte-saas-kit**, a Next.js SaaS template for production-grade full-stack apps.

Use this file as the primary Codex contract. Treat [`.cursor/rules/repo-map.mdc`](./.cursor/rules/repo-map.mdc) as the detailed system map, and use the other `.cursor/rules/*.mdc` files for deeper rules on quality, simplicity, TypeScript/data boundaries, UI, backend security, CRUD, troubleshooting, and spec-driven work.

## Operating Principles

- Prefer the **smallest effective change** that satisfies the task.
- Reuse existing repo patterns before adding new architecture: services, validation schemas, route-handler helpers, shadcn/ui primitives, hooks, and CRUD helpers.
- Keep one concern per change. Avoid unrelated refactors, drive-by cleanup, speculative abstractions, and new dependencies unless clearly required.
- For debugging: reproduce, read the actual error/log, and fix the root cause with the simplest targeted change.
- Do not introduce new root-level folders without strong justification.

## Quality Gate

- Run `npm run check` before finishing substantive feature, API, service, Prisma, auth, UI workflow, or refactor work.
- `npm run check` is the default definition of done and runs dependency checks, `prisma generate`, ESLint, `tsc --noEmit`, Vitest, `prisma validate`, `next build`, and audit reporting.
- If a check fails, run the failing step directly and fix the underlying issue. Do not silence failures with broad suppressions, project-wide rule disables, or casual `any`.
- Documentation-only changes, such as this file, do not require `npm run check`; verify the diff manually.

## Architecture

- Prefer server-side logic with Next.js App Router: Server Components, Server Actions, and Route Handlers.
- Use client components only for interactivity, browser APIs, and complex client-side UI behavior.
- Server-only code belongs under `src/lib/server/`.
- Business logic belongs in `src/lib/server/services/`; route handlers and server actions should stay thin.
- Database access must use the Prisma singleton from `src/lib/server/prisma.ts`. Do not instantiate Prisma clients elsewhere.
- Validation belongs in `src/lib/validation/` and must use Zod at API and form boundaries.
- RBAC roles and permission strings live under `src/lib/rbac/`. Prefer `requireAllPermissions`, `withPermission`, or the existing permission helpers over ad-hoc role checks.
- This boilerplate is a single deployed app with no built-in tenant/org model. For per-user data, add row ownership such as `userId` and enforce it in every service call and handler.

## Folder Map

Respect the existing structure:

```text
src/
  app/
    home/
    login/
    dashboard/
    api/
  components/
  generated/prisma/
  lib/
    server/
      services/
    validation/
    rbac/
    types/
  config/
  hooks/
tests/
  unit/
  component/
  e2e/
```

Key locations:

- `src/app/api/` - Next.js Route Handlers.
- `src/app/dashboard/<feature>/` - dashboard feature routes.
- `src/components/ui/` - shadcn/ui primitives.
- `src/components/dashboard/` - dashboard/domain components.
- `src/lib/server/api-helpers.ts` - auth, rate-limit, body parsing, pagination, CUID helpers.
- `src/lib/server/services/` - Prisma-backed business logic.
- `src/lib/validation/` - Zod schemas and schema-derived types.
- `src/hooks/` - client data hooks such as CRUD hooks.

## API, Auth, and Security

- Protected API routes must use existing helpers such as `withAuthAndRateLimit`, `withAuthUserAndRateLimit`, `withRoleAndRateLimit`, or permission wrappers as appropriate.
- Use `parseBody(schema, body)` for request validation and `validateCuid(id)` for route params.
- CRUD APIs are global by default unless ownership is added. For protected per-user resources, never update/delete/read by `id` alone; include the ownership constraint.
- Authentication uses Better Auth and Argon2. Never store plaintext passwords, log credentials, or implement ad-hoc password checks.
- File uploads must use Cloudflare R2 helpers in `src/lib/server/r2.ts`; do not store binary blobs in PostgreSQL.
- Never commit `.env` files or expose secrets.

## TypeScript and Data

- The project uses strict TypeScript.
- Derive request/input types from Zod with `z.infer`.
- Prefer Prisma-derived entity types, such as `Prisma.XGetPayload<...>`, instead of duplicating database shapes manually.
- Avoid `any`; prefer `unknown` plus narrowing or explicit generics.
- Never import `@/lib/server/*` from client components, hooks, or client bundles.

## UI Standards

Read [docs/DESIGN_SYSTEM.md](./docs/DESIGN_SYSTEM.md) before adding or changing any screen or component. It holds the tokens, sizes, page patterns and the table of which component to use. New UI must follow it, and new shared components must be added to it.

- Build enterprise-grade SaaS UI in the style of Vercel, Linear, Stripe, and GitHub: dense, clear, restrained, and predictable.
- Use Tailwind utilities and shadcn/ui tokens such as `bg-background`, `text-muted-foreground`, and `border-border`.
- Prefer existing shadcn/ui components from `src/components/ui/*`.
- Build every page mobile-first and check it at 360px and 1280px. Reuse `PageHeader`, `ContentSection`, `DataTable`, `FormField`, `SidePanel` and `DetailPanel` instead of writing one-off styles.
- Navigate with `Link` or `ButtonLink` from `@/components/ui` (they show the loading bar; ESLint blocks direct `next/link` imports) and submit forms with `SubmitButton`.
- Use React Hook Form plus Zod resolver for non-trivial forms.
- Use `toast` from `sonner` for feedback and `ConfirmDialog` for destructive confirmations; do not use `window.alert` or `window.confirm`.
- Avoid hardcoded pure black/white colors, excessive shadows, oversized UI, and conflicting Tailwind width constraints.
- Use canonical Tailwind CSS variable syntax such as `bg-(--var-name)/opacity`, not `bg-[var(--var-name)]/opacity`.

## Specs and Tests

- Non-trivial features, new models, APIs, dashboard areas, multi-step UX, exports, webhooks, or custom workflows should start with a spec at `docs/specs/<kebab-slug>/SPEC.md`.
- Generate specs with `npm run generate:spec <slug>` and follow `docs/specs/README.md`.
- For CRUD-heavy work, follow the repo order: Prisma -> validation -> service -> API -> UI -> tests.
- Add or update unit tests for changed services or business logic under `tests/unit/`.
- Add component tests for fragile UI behavior under `tests/component/`.
- Consider Playwright e2e tests for critical user journeys under `tests/e2e/`.

## References

- [docs/DESIGN_SYSTEM.md](./docs/DESIGN_SYSTEM.md) - design rules for every screen.
- [`.cursor/rules/repo-map.mdc`](./.cursor/rules/repo-map.mdc) - detailed repository map.
- [`.cursor/rules/simplicity.mdc`](./.cursor/rules/simplicity.mdc) - smallest effective solution.
- [`.cursor/rules/quality-gate.mdc`](./.cursor/rules/quality-gate.mdc) - definition of done.
- [`.cursor/rules/typescript-data.mdc`](./.cursor/rules/typescript-data.mdc) - TypeScript, Zod, and Prisma boundaries.
- [`.cursor/rules/backend-security.mdc`](./.cursor/rules/backend-security.mdc) - auth, API, IDOR, and upload security.
- [`.cursor/rules/ui-components.mdc`](./.cursor/rules/ui-components.mdc) - UI generation rules.
- [`.cursor/rules/spec-driven-development.mdc`](./.cursor/rules/spec-driven-development.mdc) - spec-first feature workflow.
- [USER_GUIDE.md](./USER_GUIDE.md) - setup and implementation guides.
- [docs/non-crud-features.md](./docs/non-crud-features.md) - non-CRUD feature shape.

<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
