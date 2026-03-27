# AI Developer Manual & Prompting Guide

Welcome to the `nextjs-saas-boilerplate-ts` AI Quickstart Guide. This document will walk you through setting up your AI tool (Cursor, GitHub Copilot, Windsurf) and executing complex tasks using specific prompt templates.

---

## 🚀 Beginner Step-by-Step Quickstart Workflow

Follow this sequence if you are jumping into the project for the first time.

### Step 1: Environment Setup
1. Open this repository in your IDE of choice (e.g., Cursor).
2. The AI is already equipped with context via the `.cursorrules` and `.cursor/rules/*.mdc` files.
3. Your database must be running (see `README.md`).

### Step 2: Generating Your First Feature
Use the **"Creating a completely new feature/resource"** prompt template below.
1. Copy the template.
2. Replace `[Entity Name]` with your desired table (e.g. `Invoice`, `Project`, `Task`).
3. Fire the prompt. The AI will read the specific `.cursor/rules/create-crud.mdc` guardrails and scaffold everything across the Prisma model, validation layers, server actions, and frontend tables.
4. Run `npm run db:push` to sync the newly generated database table.

### Step 3: Polishing the UI
Sometimes the AI generates a functional but "boring" or slightly unaligned layout.
Use the **"Fixing messy UI, layout misalignment, or spacing regressions"** template below. The AI will strictly follow `ui-components.mdc` to bring the component up to Vercel/Linear/Stripe standards.

### Step 4: Troubleshooting
If the Next.js compiler throws an error or the terminal shows a 500 Route Handler fail, use the **"Troubleshooting a backend bug or server error"** template. The AI knows how to fetch and parse internal API helper files to fix it properly.

---

## 📚 Prompt Template Gallery

Copy and paste these directly into your AI assistant for the absolute best, bug-free results.

### 1. Creating a completely new feature/resource (CRUD)
```text
I need to add a new CRUD resource called [Entity Name]. 
Please follow the rules in `.cursor/rules/create-crud.mdc`.
1. Add it to `prisma/schema.prisma` with fields: [Field 1: String, Field 2: Date, etc.] 
2. Ensure you add `userId` for IDOR protection.
3. Build the Zod schema in `src/lib/validation`.
4. Create the Service layer methods (using the service pattern) and API route handlers.
5. Create the Dashboard List view and Create/Edit forms using shadcn/ui components.
Do not proceed until you've verified you are using the `withAuthAndRateLimit` wrapper for the APIs.
```

### 2. Creating a Complex / Non-CRUD Feature
```text
I need to build a new interactive feature: [Describe Feature, e.g., 'A multi-step onboarding wizard' OR 'A dashboard analytics widget fetching from an external API'].
This feature does NOT require a standard database CRUD table. 
Please implement it using:
1. A Server Action (for business logic/API calls) located in `src/lib/server/services/`.
2. A main Client Component for interactivity located in `src/components/dashboard/...`.
3. Strict adherence to `.cursor/rules/ui-components.mdc` for the visual layout.
4. If exposing an API endpoint instead of a Server Action, ensure it is protected via `withAuthAndRateLimit`.
Do not generate unnecessary Prisma models. Focus on a high-quality, Vercel-like UI state.
```

### 3. Refactoring a UI Component to Match Enterprise SaaS Standards
```text
Refactor the [Component Name] component in `src/components/...`.
Please consult `.cursor/rules/ui-components.mdc` for our aesthetic rules.
Make it look like a modern Vercel or Linear dashboard element:
- Use consistent `gap-4`, `p-6` spacing patterns.
- Ensure subtle borders (`border-border`) and muted secondary prose.
- Integrate micro-interactions on buttons/links (`hover:bg-accent`).
- Do not use random pixel values or messy nested divs.
```

### 3. Adding a New Server Action / Component Connection
```text
I need a new Server Action inside `src/lib/server/services/...` that does [describe action, e.g., 'Approves a user request'].
Follow the `backend-security.mdc` rule for ensuring database writes check the tenant ID and User roles.
Once the backend logic validates, wire it up to the [Component Name] using an asynchronous onClick event and render a success/failure notification using our `sonner` toast system.
```

### 4. Troubleshooting a Backend Bug or Server Error
```text
I am getting a [500 Server Error / Prisma Migration Crash / Failed Fetch] when trying to [Describe action].
Here is the error log:
[Paste Log Here]
Please review `.cursor/rules/troubleshooting.mdc` and `.cursor/rules/backend-security.mdc`.
Focus on checking if there is a missing `await` on the database call, a malformed `Zod` payload failing early without a helpful error message, or a missing CUID validation script. Fix the root cause.
```

### 5. Fixing Messy UI, Layout Misalignment, or Spacing Regressions
```text
The layout in [Path/To/Page or Component] looks messy and the alignment is totally off.
[Describe issue, e.g., 'The form inputs are squeezed together and the table runs off the screen'].
Consult `.cursor/rules/ui-components.mdc` and `.cursor/rules/troubleshooting.mdc`.
Please reorganize the HTML flow. Use clean `flex flex-col gap-6` wrappers instead of arbitrary paddings. Ensure responsive constraints using standard Tailwind break points (`md:`, `lg:`). Provide the diff edit to fix it.
```

---

## ⚠️ Best Practices for AI Prompting & Hallucination Avoidance

1. **Be granular**: The AI performs best when modifying one component/route at a time. If doing a massive update, give it one prompt per file/phase.
2. **Never ask to "rebuild the auth system"**: The authentication and core layout is heavily customized and secured. Referencing new frameworks (e.g., "Switch to NextAuth") will cause cascade failures. Use `lucia`.
3. **Reference the correct files**: Next.js App Router causes AI confusion. Explicitly mention `page.tsx`, `route.ts`, or the `/components/` folder to prevent the AI from generating old Pages Router logic (`pages/api`).
4. **Enforce Checksums**: If you modify `schema.prisma` via AI, ALWAYS run `npx prisma db push` or `npx prisma generate` yourself in the terminal. The AI cannot sync database types dynamically without it.
