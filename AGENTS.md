# Project Identity

This repository is **nextjs-saas-boilerplate-ts**, a Next.js SaaS boilerplate designed for modern full-stack web applications.

The goal is to produce **enterprise-grade SaaS software** with architecture similar to modern production systems.

Example quality targets:

* Vercel dashboard
* Linear
* Stripe dashboard
* GitHub

AI agents contributing to this repository must follow the rules defined in this file.

**Source of truth:** Treat this file ([AGENTS.md](./AGENTS.md)) and [`.cursor/rules/repo-map.mdc`](./.cursor/rules/repo-map.mdc) as the primary map of where systems live and how to extend them. **`src/app/dashboard/example-features/`** is entirely demo UI—safe to remove (see [Example dashboard UI](#example-dashboard-ui-example-features)). **Do not** add new production features under that path; real features get their own routes (e.g. `src/app/dashboard/customers/`). Before copying or extending the example CRUD/API patterns, read **Resource access (IDOR)** under [API Routes](#9-api-routes) (demo product/customer APIs are intentionally global; add ownership for multi-tenant or per-user data).

These rules ensure:

* consistent architecture
* predictable folder structure
* high UI quality
* secure backend patterns
* maintainable code
* maintenance .gitignore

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

lib/
  server/
    services/
  validation/
  types/

config/
hooks/

tests/
  unit/
  component/
  e2e/
```

- `lib/server/` – server-only code (auth, prisma, r2, api-helpers, rate-limit)
- `lib/server/services/` – business logic (example services such as product.service and customer.service power the demo features; run `npm run remove:examples` to delete them, then keep user.service + crud-factory)
- `lib/validation/` – Zod schemas and CRUD entity types
- `lib/types/` – feature-specific shared types (e.g. `types/external.ts` supports the example external-data page; it is removed by `npm run remove:examples`)
- `config/` – nav, site config
- `hooks/` – useCrudList, useCrudSingle, useCrudCreate, useCrudUpdate, useCrudDelete

### Example dashboard UI (example-features)

- **Deletable demo bundle:** Everything under this path (products, customers, upload, external-data, samples, index, and any sub-routes) is **example-only** UI shipped with the boilerplate. The entire directory is **intended to be removed** when you drop the demo. Run `npm run remove:examples` to delete it together with related APIs, dashboard components, services, validation, and Prisma models (`scripts/remove-examples.ts` is the checklist).
- **Not for new real features:** Do **not** add production or long-lived features inside `example-features/`. If you build a real Customers module (or any first-class feature), place it under its **own** route tree—for example `src/app/dashboard/customers/` or `src/app/dashboard/<feature>/`—and wire services, APIs, and nav there. Copy patterns from the example pages if useful; keep new code **outside** `example-features/`.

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
  product.service.ts
  customer.service.ts
  user.service.ts
  crud-factory.ts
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

API routes handling uploads must live in:

```
src/app/api/
```

Example (part of the Example Features bundle):

```
src/app/api/upload/route.ts
```

Run `npm run remove:examples` to delete the upload API when you replace it with your own storage flow.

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

**Resource access (IDOR):** The built-in products and customers APIs (used by `/dashboard/example-features`) are **global**: any authenticated user can read, update, or delete any product or customer by ID. This is intentional for the default single-tenant dashboard and is part of the demo bundle. For multi-tenant or per-user data, see [USER_GUIDE.md §17](./USER_GUIDE.md#17-consolidated-guide-multi-tenant--ownership). Agents must add ownership (e.g. `userId` or `tenantId` on the model) and enforce it in every handler (e.g. `where: { id, userId: user.id }`). Run `npm run remove:examples` to drop the global demo APIs if you never need them in production.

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
* `dashboard` → domain components (MetricCard, ActivityTable, ProductForm, AdminSiteConfig, etc.)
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

```bash
npm run generate:resource <resource-name>
```

This creates: Prisma model, Zod schema, service (via crud-factory), API routes, pages, form component, nav entry. See [USER_GUIDE.md §14](./USER_GUIDE.md#14-consolidated-guide-adding-features).

For manual creation, follow the service-layer pattern: business logic in `lib/server/services/{resource}.service.ts`, route handlers as thin wrappers.

---

# Documentation References

| Doc | Purpose |
|-----|---------|
| [USER_GUIDE.md](./USER_GUIDE.md) | Setup, TypeScript, patterns, R2, OAuth |
| [USER_GUIDE.md §14](./USER_GUIDE.md#14-consolidated-guide-adding-features) | CRUD scaffold, protected pages |
| [USER_GUIDE.md §15](./USER_GUIDE.md#15-consolidated-guide-api-reference) | API endpoints reference |
| [USER_GUIDE.md §16](./USER_GUIDE.md#16-consolidated-guide-architecture-overview) | Request flow, component hierarchy |
| [USER_GUIDE.md §17](./USER_GUIDE.md#17-consolidated-guide-multi-tenant--ownership) | Ownership / multi-tenant pattern |
| [USER_GUIDE.md §18](./USER_GUIDE.md#18-consolidated-guide-prisma-relationships) | One-to-many relationships |
| [CONTRIBUTING.md](./CONTRIBUTING.md) | Dev setup, conventions |
| [`.cursor/rules/repo-map.mdc`](./.cursor/rules/repo-map.mdc) | Short repository map (server vs client, where to add code) |

---

# Agent Behavior Contract

AI agents contributing code must follow these rules:

1. Follow the existing architecture.
2. Avoid introducing new frameworks.
3. Prefer minimal dependencies.
4. Maintain production-grade UI quality.
5. Keep code maintainable and predictable.
6. Use the service layer for business logic; keep route handlers thin.
7. Use `ConfirmDialog` instead of `window.confirm`; use `toast` (sonner) for feedback.
8. Add `dashboard/error.tsx` or `ErrorBoundary` for error handling where appropriate.

If uncertain, prioritize:

simplicity
clarity
maintainability.
