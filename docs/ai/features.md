---
read_when: A new feature, with or without its own table
---

# Building a feature

## 1. Spec

Write a spec first for new tables, APIs, dashboard areas or flows with several
steps. Skip it for fixes, text and small changes.

- `npm run generate:spec <slug>` creates `SPEC.md` and `TASKS.md` in `docs/specs/<slug>`. Asked for a spec? Always
  start with this command, also for something small. Never write the file by hand.
- The **Start** line holds the whole `generate:feature` command, or "by hand, because …". Task 1 runs that command
  as it is: the user agreed to these fields.
- `tests/unit/specs.test.ts` fails `npm run check` on a new table that no spec names, and on a spec that is not filled in.
- No spec and not a small change: draft it, then agree on scope with the user before touching `prisma/schema.prisma`.
- Build only what the spec says. If the scope changes, change the spec first.
- Each `AC-*` row is one thing to build and to check. Map tests to them.
- Set `status` and `updated` as you go: `draft`, `ready`, `implementing`, `done`.

## 2. Tasks

A spec that needs more than one session gets tasks, in `TASKS.md` next to it. The model that wrote the
spec makes them, because it knows the whole. Each one can then be done in a new session with little to
read, also by a smaller model.

- **Size:** one thing that works when it is done, and at most five files changed by hand. What the generator writes does not count.
- **Order:** the table with its list first, by the generator. Then one task for each thing the spec wants differently. The last task looks at the whole and finishes the documents.
- **Decide everything here:** names, texts, permissions, what happens when it fails. "Handle errors well" is not a task; "a number that exists shows `This number is used already.` at the field" is.
- **Point, do not copy:** the path of the closest example, and a link to one heading of `docs/ai`. Open both first: a task that says "in the menu of the row" where the example has buttons costs more than it saves.
- **Check:** one command that takes seconds and fails before the task is done.
- Does a task touch sign-in, permissions or another system? Write "strong model" next to its title.

## 3. The generator

For a list of records that belongs to a tenant. It writes everything at once, and it works:

```bash
npm run generate:feature invoice number:text customer:text amount:money "dueDate:day?" "status:open|paid" icon=Receipt
```

| Part | Rule |
| --- | --- |
| Name | One of them, in small letters: `invoice`, `purchase-order`. A strange plural: `plural=people` |
| Type | `text` (80 letters), `long` (several lines), `whole`, `money` (two decimals), `day`, `yesno`, or choices: `open\|paid` |
| `?` | At the end of the type: people may leave it empty. Not for `yesno` and choices |
| First field | `text`. It is what people call one by, in the list and in "Delete ...?" |
| `icon=` | A name of [Lucide](https://lucide.dev/icons) |

You get the table, checks, service, actions, `GET` route, page with a searchable list, forms, menu,
`invoice:read` from viewer and `invoice:edit` from operator, the activity log, unit tests and the lines
for speed. Then do the steps it prints. Wrong fields? Throw it away with git and run it again; that is
faster than changing eight files.

### After the generator

Do not read or rewrite what it made. Change only what the spec says differently:

| The spec wants | Change |
| --- | --- |
| Other roles, or a permission of its own for deleting | `actions` in `src/config/nav.ts`, then the same name in the actions file and the page. See [backend.md](./backend.md#add-a-permission) |
| A rule about a value | The schema in `src/lib/validation`. Browser and server both follow |
| No two with the same number | `@@unique([tenantId, number])` in the schema, and [a migration](./backend.md#change-the-database). Around the call in both actions, `add` and `update`: catch it, and `isDuplicate(error)` becomes a `fieldError`, as in `src/lib/server/platform-actions.ts`. Throw every other error again |
| Another table, such as the customer of an invoice | A relation in the schema. Check in the service that the chosen row is of the same tenant |
| Another text, order of columns, a filter | The `...Table.tsx` in `src/components/dashboard` |
| A button that does more than save | A function in the service, an action, a button. Several changes at once go in one transaction |
| Rows of one person instead of the tenant | Not for the generator: begin [by hand](#4-by-hand) |

Changed a field after all? It is in the schema of Prisma, the validation, the service, the table, the
forms, the unit test and both files in `tests/speed`.

## 4. By hand

What the generator cannot make goes in this order, so types exist before they are used.

| Step | Where | Notes |
| --- | --- | --- |
| 1. Model | `prisma/schema.prisma` | `tenantId`, see [backend.md](./backend.md). [Change the database](./backend.md#change-the-database) |
| 2. Validation | `src/lib/validation/<resource>.ts` | Zod schema, inferred types |
| 3. Service | `src/lib/server/services/<resource>.service.ts` | All queries. List it in `forbiddenServerOnlyImports` in `eslint.config.mjs` |
| 4. Menu and permissions | `src/config/nav.ts` | Menu and Roles page follow. See [backend.md](./backend.md) |
| 5. Action or route | `src/lib/server/<resource>-actions.ts` for forms and buttons, `src/app/api/<resources>/` for a list with paging | Thin, guarded |
| 6. Page | `src/app/dashboard/<feature>/page.tsx` | Guard, `metadata`, data, then components. See [page-patterns.md](./page-patterns.md) |
| 7. Components | `src/components/dashboard/<feature>/` | Never import from `src/app`. See [components.md](./components.md) and [forms.md](./forms.md) |
| 8. Tests | `tests/unit`, `tests/component`, `tests/speed` | See [quality.md](./quality.md) and [speed.md](./speed.md#add-something-new) |

Skip the steps a feature does not need.

## Features that are not a list of records

| Feature | Shape |
| --- | --- |
| Export | Service builds the data; route returns a `Response` with `Content-Disposition`. Rows already in the browser: `downloadCsv` in `src/lib/csv.ts` |
| Another system, an API, a webhook, Python | See [other-systems.md](./other-systems.md) |
| Form in steps | One form, `trigger` per step, one action at the end that checks everything again. Save drafts only if the spec asks |
| Work that takes longer than a few seconds | A background task, see [background-tasks.md](./background-tasks.md) |
| Action on many rows | Check permission, run in one transaction, report how many changed |
