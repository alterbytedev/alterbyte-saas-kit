---
name: build-feature
description: Builds or changes a feature of this app, from the spec to the last test, including its screen, data, access and background work. Use it when someone asks for a spec, to split one into tasks, or to add, make, extend, redesign or change something people see or use, also when they do not name this skill. Not for something that is broken (fix-bug) or for talking to another system (connect-system).
---

# Build a feature

These are the steps. The rules are in `docs/ai`, and win when something here differs.

## 1. Understand it

1. Say in one sentence who does what with it, and why.
2. Look for what is there already: `src/config/nav.ts` for pages, `src/lib/server/services` for logic, `docs/specs` for what was agreed.
3. Choose:

| It needs | Do |
| --- | --- |
| Someone asked for a spec ("make a spec for …") | Step 2, however small it is |
| No new table, page, permission or flow of several steps | Go to step 3. No spec |
| Any of these, or you doubt | Step 2 |

## 2. Write the spec, then stop

1. **First** run `npm run generate:spec <slug>`. Never write `SPEC.md` by hand, and no code before it is there. Then fill in every part, as [features.md](../../../docs/ai/features.md) says.
2. Decide what the rules already decide. Ask only what changes the result, three questions at most, each with your proposal.
3. It must say: which role may see and change it, whose rows they are (tenant or person), what people see when it is empty or fails, which existing screen it will look like, and what you will not build.
4. Run `npx vitest run tests/unit/specs.test.ts` and repair what it says.
5. **Stop.** Show a short summary with the questions, and wait. No code and no change to `prisma/schema.prisma` before the user agrees. Then set `status: ready`.

Already a spec with `status: ready`? The user agreed. Go on.

**After the yes: split it.** A plain "OK" is enough, do not wait to be asked. Fill in `TASKS.md` next to the spec, as [Tasks](../../../docs/ai/features.md#2-tasks) says, and
**stop** again. Tell the user: each task goes in a new session with the words "next task of <slug>", and a
smaller model can do it. Only one task, or the user wants it all now? Then go on here.

## 3. Build it, in this order

A list of a tenant, with add, change and delete? `npm run generate:feature` makes all of it, tested. Then
read only [After the generator](../../../docs/ai/features.md#after-the-generator), change what the spec says differently, and go to item 4 of step 4.

Everything else follows [the order in features.md](../../../docs/ai/features.md#4-by-hand). Read the file before the step, and do not go on before the check is true.

| Step | Read | Check |
| --- | --- | --- |
| Data | [backend.md](../../../docs/ai/backend.md) | Every query has the tenant or the person in its `where` |
| Access | [backend.md](../../../docs/ai/backend.md#add-a-permission) | Page, action and route each refuse someone without the permission |
| Logic | [speed.md](../../../docs/ai/speed.md) | In a service, with unit tests that pass: allowed, refused, a row of another tenant, wrong input. The table and functions have [their lines for speed](../../../docs/ai/speed.md#add-something-new) |
| Work longer than a few seconds | [background-tasks.md](../../../docs/ai/background-tasks.md) | Doing a step twice does no harm |
| Another system | The skill [connect-system](../connect-system/SKILL.md) | |
| Screen | Step 4 | |

## 4. Make the screen

1. Read [page-patterns.md](../../../docs/ai/page-patterns.md), [design-system.md](../../../docs/ai/design-system.md) and [components.md](../../../docs/ai/components.md). With fields also [forms.md](../../../docs/ai/forms.md).
2. Open the code of the closest screen that exists: a sample (`AGENTS.md` says where), else a page of the menu. Start from its structure, not from an empty file: which part is the page and which the component, and where each button is.
3. Use the components that are there. A new one only when no row in components.md fits; say so in the report.
4. Run `PAGES=/the/page npx playwright test pages`. Fix the cause, never the test. It also makes four pictures in `test-results/pages`: phone and large, light and dark, without rows.
5. **Look at it.** Open those pictures. Then do the main task once yourself in the browser, with a small Playwright script outside the repository (`npm run dev`, the local admin of the README), and make a picture with rows and one with an error. Next to the screen of step 2: same edges, same spacing, no empty half.
6. Delete the rows you made, and go through [what only you can see](../../../docs/ai/usability.md#what-only-you-can-see).

## 5. Finish

The same problem still there after two tries? Follow [When it fails twice](../../../docs/ai/quality.md#when-it-fails-twice).

1. Go through every `AC-*` row of the spec: which test or which look proves it?
2. A main journey, sign-in or access changed? Add or extend a test in `tests/e2e`, and run that file once.
3. Do [Done means](../../../docs/ai/quality.md#done-means), all four parts.
4. Report: what people can do now, what you ran and what came out, which tests [on demand](../../../README.md#on-demand) suit it, the documents row by row as in [After every change](../../../docs/ai/documentation.md#after-every-change), and what you did not test. Say when the database changes. Commit or push only when the user asked.
