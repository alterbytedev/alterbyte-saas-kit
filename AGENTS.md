# Project Identity

This repository is **nextjs-saas-boilerplate-ts**, a Next.js SaaS boilerplate designed for modern full-stack web applications.

The goal is to produce **enterprise-grade SaaS software** with architecture similar to modern production systems.

Example quality targets:

* Vercel dashboard
* Linear
* Stripe dashboard
* GitHub

AI agents contributing to this repository must follow the rules defined in this file.

**Source of truth:** Treat this file ([AGENTS.md](./AGENTS.md)) and [`.cursor/rules/repo-map.mdc`](./.cursor/rules/repo-map.mdc) as the primary map of where systems live and how to extend them. **New dashboard features** belong under their own route trees (e.g. `src/app/dashboard/projects/`). Read **Resource access (IDOR)** under [API Routes](#9-api-routes): CRUD APIs default to **global** rows (any authenticated user can access a record by id); add ownership for per-user data. **RBAC:** roles and permission strings live under [`src/lib/rbac/`](./src/lib/rbac/); prefer `requireAllPermissions` / `withPermission` over ad-hoc role checks for new code.

These rules ensure:

* consistent architecture
* predictable folder structure
* high UI quality
* secure backend patterns
* maintainable code
* sensible `.gitignore` patterns for secrets and build artifacts

---

# Simplicity and stability (non-negotiable)

**Enterprise-grade** in this repo means **predictable, boring, maintainable** systems—readable by the next contributor, stable in production.

- Prefer the **smallest change** that satisfies the task; reuse existing patterns (services, validation, shadcn/ui, CRUD factory, route-handler helpers) before adding new architecture.
- Avoid speculative abstractions, framework-within-a-framework designs, and premature optimization.
- Keep **one concern per change**—no unrelated refactors or scope creep unless explicitly requested.
- Add dependencies or new subsystems only when clearly needed.
- When **debugging**, use the simplest effective fix: reproduce, read the real error/log, address the root cause—do not rewrite large areas without evidence.

Authoritative Cursor rule (always on): [`.cursor/rules/simplicity.mdc`](./.cursor/rules/simplicity.mdc).

---

# Quality gate and maintainability

Long-term stability depends on a consistent **definition of done**. Treat **[`npm run check`](./package.json)** as the default bar before considering feature work complete. It runs [`scripts/test-deploy-clean.sh`](./scripts/test-deploy-clean.sh), which in order: verifies dependency resolution and peer dependencies, runs `prisma generate`, **ESLint**, **`tsc --noEmit`**, **Vitest** (`--run`), **`prisma validate`**, **`CI=true next build`**, and reports **`npm audit`** (high/critical). If a step is genuinely inapplicable, document why in the PR or task; do not skip checks silently.

**CI note:** GitHub Actions runs `npm run build` (includes Prisma migrate, seed, and Next build per `package.json`). Local `npm run check` uses `next build` only in the script’s build step—both validate that the app compiles; align your expectations when debugging CI-only failures.

## Type safety and validation

The project uses **`strict`** TypeScript ([`tsconfig.json`](./tsconfig.json)). Prefer **Zod** at API and form boundaries and **Prisma**-derived types for entities (see [Type Definition Placement](#7-type-definition-placement)). Avoid casual `any` and broad suppressions. See [`.cursor/rules/typescript-data.mdc`](./.cursor/rules/typescript-data.mdc).

## Styling consistency

Use **Tailwind** utilities and **shadcn/ui** tokens (`bg-background`, `text-muted-foreground`, etc.—see [`.cursor/rules/ui-components.mdc`](./.cursor/rules/ui-components.mdc)). **ESLint** is the lint gate; this repo does not ship Prettier—do not introduce conflicting formatters unless the project explicitly adds them.

### Tailwind class rules

- **Never use conflicting width constraints**: `max-w-[90vw] max-w-md` creates a conflict. Use `max-w-[min(90vw,28rem)]` for responsive clamping instead.
- **Use canonical CSS variable syntax** in Tailwind: `hover:border-(--home-accent)/20` not `hover:border-[var(--home-accent)]/20`. The arbitrary `var()` syntax triggers lint warnings.
- **Arbitrary values with CSS variables** must use the canonical form: `bg-(--var-name)/opacity` is valid; `bg-[var(--var-name)]/opacity` is not.

## Dependencies

Prefer **minimal** new dependencies. When adding one, run **`npm run check`** afterward and note security or peer-dependency impact.

---

# Technology Stack

Frontend / Framework

* Next.js (App Router)
* TanStack Query
* React Hook Form

UI System

* TailwindCSS
* shadcn/ui

Backend

* PostgreSQL
* Prisma ORM

Authentication

* Better Auth
* Argon2 password hashing
* Google OAuth (optional) – see [USER_GUIDE.md §13](./USER_GUIDE.md#13-adding-google-sign-in)

Validation

* Zod

File Storage

* Cloudflare R2

Deployment

* Render.com

---

# Architecture Principles

**Data model:** This boilerplate targets a **single deployed app** with **no built-in tenant or organization tables**. Isolate customer data with **per-user row ownership** (for example `userId`) and **RBAC**; add your own org/team models only if your product needs them.

## 1. Server-First Architecture

Prefer **server-side logic**.

Use:

* Server Components
* Server Actions
* Route Handlers

Avoid unnecessary `"use client"` usage.

Client components must only be used for:

* interactivity
* browser APIs
* complex UI interactions.

---

## 2. Folder Structure Contract

The following folder structure **must be respected**.

```
src/

app/
  home/
  login/
  dashboard/
  api/

components/

generated/
  prisma/        # Prisma client (schema generator output)

lib/
  server/
    services/
  validation/
  rbac/
  types/         # optional: feature-specific shared types (when not in validation)

config/
hooks/

tests/
  unit/
  component/
  e2e/
```

- `lib/server/` – server-only code (auth, prisma, Better Auth wiring, api-helpers, rate-limit, email, R2, site config)
- `lib/rbac/` – permission catalog and role → permission mapping (used with `requireAllPermissions`, `withPermission*`)
- `lib/server/services/` – business logic (`user.service.ts`, `crud-factory.ts`, plus resources you add)
- `lib/validation/` – Zod schemas and CRUD entity types
- `lib/types/` – feature-specific shared types (e.g. `src/lib/types/feature-name.ts` when a type is shared outside validation)
- `config/` – nav, site config
- `hooks/` – useCrudList, useCrudSingle, useCrudCreate, useCrudUpdate, useCrudDelete

### Dashboard features

- Place each feature under **`src/app/dashboard/<feature>/`** (list, create, edit routes as needed). The resource generator creates `src/app/dashboard/<plural>/` plus APIs and services—adjust paths if you prefer nested layouts.
- Keep domain components in `src/components/dashboard/` (e.g. `ProjectForm.tsx` from the generator).

### Spec-driven features

- Non-trivial work (new models, APIs, dashboard areas, or multi-step UX) should have a spec at **`docs/specs/<kebab-slug>/SPEC.md`** before implementation. Use **`npm run generate:spec <slug>`** to copy the template; set `status: ready` when the spec is agreed.
- Specs capture scope, **FR-** / **AC-** rows, security and access control (including IDOR), and definition of done. The quality gate remains **`npm run check`** (see [Quality gate and maintainability](#quality-gate-and-maintainability)).
- Workflow and copy-paste prompts: [docs/specs/README.md](./docs/specs/README.md). Agent rule: `.cursor/rules/spec-driven-development.mdc`.
- Features that are **not** a generated CRUD resource (workflows, exports, webhooks, custom dashboard behavior): same SDD, but follow **[docs/non-crud-features.md](./docs/non-crud-features.md)** for implementation shape and when to use Server Actions vs route handlers.

Agents must **not introduce new root-level folders** without strong justification.

---

## 3. Server Code Isolation

All server-only logic must live in:

```
src/lib/server/
```

Examples:

```
src/lib/server/prisma.ts
src/lib/server/auth.ts
src/lib/server/auth-actions.ts
src/lib/server/api-helpers.ts
src/lib/server/rate-limit.ts
src/lib/server/r2.ts
src/lib/server/services/
```

Server code must **never be imported inside client components**.

---

## 4. Database Access

Database access must use **Prisma ORM**.

There must be only **one Prisma client instance**.

Location:

```
src/lib/server/prisma.ts
```

Agents must not instantiate Prisma clients inside route handlers or components.

---

## 4b. Service Layer

Business logic must live in **services**, not in route handlers or server actions.

Location:

```
src/lib/server/services/
  user.service.ts
  crud-factory.ts
  <resource>.service.ts   # for CRUD resources
```

- Route handlers and server actions call services; they handle HTTP/form concerns only.
- Use `createCrudService` from `crud-factory.ts` for new CRUD resources (see [USER_GUIDE.md §14](./USER_GUIDE.md#14-consolidated-guide-adding-features)).
- Services encapsulate Prisma queries and enable unit testing without HTTP.

---

## 5. Authentication System

Authentication must use:

* Better Auth
* Argon2 password hashing

Password rules:

* never store plaintext passwords
* always hash using Argon2
* never log credentials

---

## 6. Validation Layer

All validation must use **Zod**.

Schemas must live in:

```
src/lib/validation/
```

Example:

```
src/lib/validation/user.ts
src/lib/validation/project.ts
```

---

## 7. Type Definition Placement

Types must be placed according to their purpose. See [USER_GUIDE.md §10](./USER_GUIDE.md#10-type-definition-placement-guide) for the full guide.

| Type of data | Location |
|--------------|----------|
| CRUD entity (Prisma model) | `src/lib/validation/{resource}.ts` |
| Schema-derived input | Same file as validation (`z.infer`) |
| Shared across features | `src/lib/types.ts` |
| API response wrapper | `src/lib/api-types.ts` |
| Feature-specific, shared | `src/lib/types/{feature}.ts` |
| Component props | Same file as component |
| Config shape | Same file as config |

Agents must not put types in random files. Use `Prisma.XGetPayload<{}>` for entity types; avoid duplicating Prisma shapes manually.

---

## 8. File Upload System

All file uploads must use **Cloudflare R2**.

Upload logic must live in:

```
src/lib/server/r2.ts
```

Use the provided helpers: `putObject`, `deleteObject`, `getSignedUrlForKey`. See [USER_GUIDE.md](./USER_GUIDE.md) for R2 setup.

API routes handling uploads must live under:

```
src/app/api/
```

Implement a route handler that reads multipart form data, calls `putObject` from `r2.ts`, and returns `{ data: { key, url } }`. See [USER_GUIDE.md](./USER_GUIDE.md) (R2 section) for env vars and security notes.

---

## 9. API Routes

API endpoints must use **Next.js Route Handlers**.

Example:

```
src/app/api/projects/route.ts
```

**Patterns:**
- Use `withAuthAndRateLimit` from `@/lib/server/api-helpers` for CRUD routes (auth + rate limiting).
- Use `withAuthUserAndRateLimit` when the handler needs the session user (e.g. ownership); use `withRoleAndRateLimit` for role-restricted APIs (403 if wrong role). `withAuthUser` / `withRole` exist without rate limiting when needed.
- Use `parseBody(schema, body)` for request validation; returns `{ success, data }` or `{ success: false, error: string }`.
- Use `validateCuid(id)` for `[id]` params before querying.
- Use `parsePagination(searchParams)` for list endpoints.
- Business logic belongs in `lib/server/services/`; route handlers are thin wrappers.

Prefer **Server Actions** over APIs when possible.

**Resource access (IDOR):** CRUD APIs use `withAuthAndRateLimit` and are **global** by default (any authenticated user can read, update, or delete a row by id). For per-user data, see [USER_GUIDE.md §17](./USER_GUIDE.md#17-ownership-and-scoped-data). Add ownership (e.g. `userId` on the model) and enforce it in every service call and handler (e.g. `where: { id, userId: user.id }`).

---

# UI Architecture

## Component Locations

Reusable UI components must live in:

```
src/components/
```

Example components:

```
Sidebar.tsx
Navbar.tsx
MetricCard.tsx
ActivityTable.tsx
```

Avoid duplicating UI logic inside pages.

---

## shadcn/ui Usage

Use shadcn/ui components whenever possible.

Recommended structure:

```
components/
  ui/
  layout/
  dashboard/
  providers/
```

* `ui` → primitive components (Button, Input, Card, DataTable, Skeleton, ConfirmDialog, ErrorBoundary, etc.)
* `layout` → structural components (Sidebar, Navbar)
* `dashboard` → domain components (MetricCard, ActivityTable, `*Form` from generated CRUD, AdminSiteConfig, etc.)
* `providers` → QueryProvider, Toaster

---

# UI/UX Quality Standards

This project must produce **enterprise-grade SaaS UI**.

Acceptable design references:

* Vercel
* Linear
* Stripe
* GitHub

Generated UI must not feel like:

* generic templates
* AI-generated dashboards
* overly symmetric layouts.

---

# Design Principles

1. Minimal and intentional
2. Clear visual hierarchy
3. Clean spacing system
4. Professional typography
5. Accessible interactions
6. Consistent design system

---

# Layout Patterns

Dashboards must follow this structure:

```
Sidebar
Top Navigation Bar
Main Content Area
```

Spacing rhythm:

```
8px
12px
16px
24px
32px
48px
```

Whitespace is intentional.

---

# Component Quality Rules

Components must ensure:

* consistent padding
* consistent border radius
* proper alignment
* readable spacing
* subtle hover states

Avoid:

* inconsistent spacing
* random Tailwind classes
* excessive shadows
* oversized UI elements.

---

# Tables

Tables must follow professional SaaS patterns.

Requirements:

* aligned columns
* subtle row separators
* hover highlights
* readable density

Table design should resemble:

* Vercel
* Stripe
* GitHub.

---

# Interaction Design

Interactive elements must support:

* hover states
* focus states
* keyboard navigation
* accessible roles.

---

# Dark Mode

Dark mode must avoid:

* pure black backgrounds
* low contrast text
* unreadable UI elements.

Prefer modern SaaS dark palettes.

---

# Code Style Rules

Agents must:

* prefer composition over large components
* keep files under ~200 lines when possible
* use clear naming conventions
* use Tailwind utility classes.

Avoid inline styles.

---

# Security Rules

Never:

* commit `.env` files
* expose secrets
* log passwords
* store plaintext credentials.

Passwords must always be hashed using **Argon2**.

**Implemented security measures:**
- CSP and Permissions-Policy headers (proxy)
- CORS for `/api/*` routes
- Rate limiting on auth actions (login, signup) and CRUD APIs (100 req/15 min per IP)
- Session invalidation on password change (all sessions logged out)
- CUID validation for `[id]` params
- Error responses normalized to `{ error: string }`; never leak raw Zod or stack traces

---

# Performance Rules

Prefer:

* Server Components
* Server Actions
* SSR data loading

Avoid unnecessary client-side fetching.

---

# Testing

Testing stack:

* Vitest
* Testing Library
* Playwright

Tests must live in:

```
tests/
  unit/
  component/
  e2e/
```

**Expectations for new features:** When you add or change **services** or non-trivial business logic, add or update **unit** tests under `tests/unit/` where practical. For UI regressions or complex client behavior, add **component** tests under `tests/component/`. For critical user journeys (auth, checkout-style flows), consider **e2e** tests under `tests/e2e/`. **`npm run check`** runs Vitest in CI mode (`--run`); keep that green when you ship.

---

# Commit Guidelines

Use **conventional commits**.

Examples:

```
feat: add login page UI
fix: dashboard layout hydration issue
refactor: improve sidebar component
chore: update eslint configuration
```

---

# File Size Rule

Files should remain under **200–300 lines**.

Large components must be split into smaller modules.

---

# New CRUD Resources

Use the generator to scaffold a full CRUD resource:

Follow the service-layer pattern: business logic in `lib/server/services/{resource}.service.ts`, route handlers as thin wrappers. See [USER_GUIDE.md §14](./USER_GUIDE.md#14-consolidated-guide-adding-features) for the manual CRUD checklist.

---

# Documentation References

| Doc | Purpose |
|-----|---------|
| [USER_GUIDE.md](./USER_GUIDE.md) | Setup, TypeScript, patterns, R2, OAuth |
| [USER_GUIDE.md §14](./USER_GUIDE.md#14-consolidated-guide-adding-features) | CRUD scaffold, protected pages |
| [USER_GUIDE.md §15](./USER_GUIDE.md#15-consolidated-guide-api-reference) | API endpoints reference |
| [USER_GUIDE.md §16](./USER_GUIDE.md#16-consolidated-guide-architecture-overview) | Request flow, component hierarchy |
| [USER_GUIDE.md §17](./USER_GUIDE.md#17-ownership-and-scoped-data) | Per-user ownership / IDOR pattern |
| [`src/lib/rbac/`](./src/lib/rbac/) | Permission catalog and role → permission mapping |
| [USER_GUIDE.md §18](./USER_GUIDE.md#18-consolidated-guide-prisma-relationships) | One-to-many relationships |
| [CONTRIBUTING.md](./CONTRIBUTING.md) | Dev setup, conventions |
| [docs/specs/README.md](./docs/specs/README.md) | Spec-Driven Development workflow, `generate:spec`, prompting patterns |
| [docs/non-crud-features.md](./docs/non-crud-features.md) | SDD + repo rules for non-CRUD features |
| [`.cursor/rules/repo-map.mdc`](./.cursor/rules/repo-map.mdc) | Short repository map (server vs client, where to add code) |
| [`.cursor/rules/spec-driven-development.mdc`](./.cursor/rules/spec-driven-development.mdc) | Spec-first feature work, AC-* checklist |
| [`.cursor/rules/quality-gate.mdc`](./.cursor/rules/quality-gate.mdc) | Always-on: run `npm run check` before finishing substantive work |
| [`.cursor/rules/simplicity.mdc`](./.cursor/rules/simplicity.mdc) | Always-on: simplicity, stability, minimal surface area, simple effective fixes |
| [`.cursor/rules/typescript-data.mdc`](./.cursor/rules/typescript-data.mdc) | TypeScript, Zod, Prisma boundaries |

---

# Agent Behavior Contract

AI agents contributing code must follow these rules:

1. Follow the existing architecture.
2. Prefer the **smallest effective** solution; avoid unnecessary abstraction and scope creep.
3. When **debugging**, prefer simple targeted fixes over large rewrites unless the evidence demands a structural change.
4. Run **`npm run check`** after substantive feature or refactor work and fix failures before declaring the task complete.
5. Avoid introducing new frameworks.
6. Prefer minimal dependencies.
7. Maintain production-grade UI quality.
8. Keep code maintainable and predictable.
9. Use the service layer for business logic; keep route handlers thin.
10. Add or update **tests** when changing business logic or fragile UI (see [Testing](#testing)).
11. Use `ConfirmDialog` instead of `window.confirm`; use `toast` (sonner) for feedback.
12. Add `dashboard/error.tsx` or `ErrorBoundary` for error handling where appropriate.
13. For **non-trivial features**, use a spec under `docs/specs/<slug>/SPEC.md` per [Spec-driven features](#spec-driven-features) and [docs/specs/README.md](./docs/specs/README.md).

If uncertain, prioritize:

simplicity
clarity
maintainability.
