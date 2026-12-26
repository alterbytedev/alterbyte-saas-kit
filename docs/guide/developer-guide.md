# Developer guide

How to add things to this app, with code you can copy. To install it, see the
[README](../../README.md#start-on-your-computer). To put it online: [Deployment](./deployment.md).

## How the app is built

```text
src/
  app/            pages and API routes
  components/     ui (generic), layout (page frame), dashboard (features)
  config/         settings, menu, site name
  hooks/          loading and saving data from the browser
  lib/server/     database, sign-in, business logic (never reaches the browser)
  lib/validation/ checks for forms and APIs
  lib/rbac/       permissions and roles
prisma/           database tables
```

A page or action checks who the user is and what they sent, calls a function in
`src/lib/server/services`, and that function talks to the database.

It comes with sign-in, roles, user management, site settings and
[tenants](./tenants.md), [payments](./payments.md), [background tasks](./background-tasks.md) and a link to
[other systems](./other-systems.md).

## Add a page

1. Create `src/app/dashboard/reports/page.tsx`:

   ```tsx
   import type { Metadata } from "next";
   import { Page } from "@/components/layout/Page";
   import { requirePageAccess } from "@/lib/server/auth";

   export const metadata: Metadata = { title: "Reports" };

   export default async function ReportsPage() {
     await requirePageAccess("/dashboard/reports");

     return (
       <Page title="Reports" description="Monthly figures for your team.">
         {/* Your content */}
       </Page>
     );
   }
   ```

   `Page` gives every page the same edges and spacing. Add `width="full"` for a
   table or board, and `width="narrow"` for one form. The tests refuse a page without it.

2. Add it to a section in `src/config/nav.ts`. Choose an icon from [Lucide](https://lucide.dev/icons):

   ```ts
   {
     href: "/dashboard/reports",
     label: "Reports",
     icon: ChartColumn,
     permission: "report:read",
     from: "operator",
   },
   ```

The sidebar, the phone menu, the breadcrumb and the Roles page pick it up. `from`
is the lowest role that can open it; super admins can change that under **Roles**. See
[Roles and permissions](./roles-and-permissions.md).

## Add a list people can edit

One command writes it all: the table, a page with search, forms to add and change, permissions, the
activity log and tests. Everyone sees the rows of their own tenant.

```bash
npm run generate:feature project name:text "status:planned|active|done" "dueDate:day?" "budget:money?" icon=FolderKanban
```

Give the name of **one** of them, then each field with its type:

| Type | Is |
| --- | --- |
| `text`, `long` | One line, several lines |
| `whole`, `money` | A number, an amount with two decimals |
| `day`, `yesno` | A date, a tick |
| `planned\|active\|done` | One of these. Needs quotes around it |

A `?` after the type means that people may leave it empty. The first field is a `text`: what people call it by.

Then make the table in the database, and look at it under `/dashboard/projects`:

```bash
npx prisma format && npm run db:migrate -- --name add_project
npm run dev
```

A new table also needs a [spec](../specs/README.md) that names it, or `npm run check` fails:
`npm run generate:spec project`.

<!-- samples:start -->
A complete version is in `src/app/dashboard/samples/projects`, with status, due
date, owner, edit, a detail page, search and paging in the database, and an API
at `src/app/api/samples/projects`. Its table is also called `Project`, so use
another name or remove the samples first.
<!-- samples:end -->

### What it wrote

| File | Does |
| --- | --- |
| `prisma/schema.prisma` | The table, with `tenantId`: whose row it is |
| `src/lib/validation/project.ts` | What may be filled in. The form and the server both use it |
| `src/lib/server/services/project.service.ts` | All questions to the database. Each names the tenant, so nobody reaches a row of another one by guessing its id |
| `src/lib/server/project-actions.ts` | What the buttons call. Checks the permission first |
| `src/app/api/projects/route.ts` | The list, page by page |
| `src/app/dashboard/projects/page.tsx` | The page |
| `src/components/dashboard/projects` | The table and the forms |
| `src/config/nav.ts` | The menu, and from which role on people may see and change it |
| `tests/unit/project.test.ts`, `tests/speed` | The tests |

It is your code from here on: change what you like. Changed your mind about the fields right away? Undo it
with git and run the command again. [Which file to change for what](../ai/features.md#after-the-generator).

Two working components to copy from:

- `src/components/dashboard/platform/AddUser.tsx`: a button that opens a panel with a form.
- `src/components/dashboard/platform/UserTable.tsx`: a table with search, filters and details.

[Page patterns](../ai/page-patterns.md) shows the table code, and
[Components](../ai/components.md) says which part fits which need.

## Add an API route

Pages and forms in this app do not need one. Add a route for a
download or another app. For messages of other systems there is already one, see
[Other systems](./other-systems.md). `src/app/api/projects/route.ts`:

```ts
import { NextResponse } from "next/server";
import { parseBody, withAuthUserAndRateLimit } from "@/lib/server/api-helpers";
import { createProject, listProjects } from "@/lib/server/services/project.service";
import { getActiveTenant } from "@/lib/server/tenant";
import { projectSchema } from "@/lib/validation/project";

export const GET = withAuthUserAndRateLimit(async (_request, user) => {
  const tenant = await getActiveTenant(user);
  const data = await listProjects(tenant.id);
  return NextResponse.json({ data, total: data.length });
});

export const POST = withAuthUserAndRateLimit(async (request, user) => {
  const parsed = parseBody(projectSchema, await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error }, { status: 400 });
  }
  const tenant = await getActiveTenant(user);
  return NextResponse.json({ data: await createProject(tenant.id, parsed.data) }, { status: 201 });
});
```

Answers are always `{ data }`, `{ data, total }` or `{ error }`. Each address may
make 300 requests a minute.

| Code | Meaning |
| --- | --- |
| 400 | Something in the request is wrong |
| 401 | Not signed in |
| 403 | Signed in, but not allowed |
| 404 | Not found |
| 429 | Too many requests |
| 503 | A service, such as file storage, is not set up |

The app ships with `GET /api/health`, which answers `{ "status": "ok" }`, and
`/api/auth/*`, which belongs to Better Auth. `POST /api/errors` receives errors
from the browser for the [error log](./errors.md). Also there: the routes of the bell, background tasks,
payments, webhooks and single sign-on. The ones that others may call are described at `/api/openapi.json`;
add yours to the list in `src/config/api-docs.ts`.

### Long lists

`DataTable` searches and sorts rows already in the browser, which is fine for a
few thousand. For more, use `ServerTable`. It looks the same, and the database
does the work:

```tsx
const list = useServerTable<Project>("projects", { pageSize: 20 });

<ServerTable
  list={list}
  columns={[{ key: "name", header: "Name", sortable: true, cell: (p) => p.name }]}
  getRowId={(p) => p.id}
  hasSearch
/>
```

It sends `_start`, `_end`, `_sort`, `_order` and `_search` to `/api/projects`.
A `sortable` column sends its `key`, so the route must allow that field.
The route reads them with `parseListQuery`, as `src/app/api/platform/users/route.ts` does.
An action that changes the rows calls `useRefreshList("projects")` when it is done.

## Import a CSV file

`CsvImport` lets people match the columns of their file, shows what is wrong and
in which line, and gives you the good rows:

```tsx
<CsvImport
  id="customers"
  schema={customerSchema}
  fields={[{ key: "email", label: "Email", example: "ana@example.com", aliases: ["E-mail"] }]}
  exampleName="customers-example.csv"
  onImport={importCustomers}
/>
```

Cells are text, so use `z.coerce.number()` for numbers. The action checks the
rows again, because anyone can call it:

```ts
export async function importCustomers(rows: unknown): Promise<ActionResult> {
  return withActionPermission(["customers:edit"], async (user) => {
    const parsed = z.array(customerSchema).min(1).max(1000).safeParse(rows);
    if (!parsed.success) return { error: "These rows cannot be imported." };
    const tenant = await getActiveTenant(user);
    await prisma.customer.createMany({
      data: parsed.data.map((row) => ({ ...row, tenantId: tenant.id })),
    });
    return { success: true };
  });
}
```

## Dates

Keep a day as text, such as `2027-01-31`. A `Date` is a moment, and becomes the
day before for someone in another time zone. `src/lib/dates.ts` counts with days,
`DatePicker` and `DateRangePicker` pick them, and `MonthCalendar` shows what is
planned. For the database, make the column `DateTime @db.Date` and save
`new Date(day)`.

## Print a page

Add `PrintButton`. The menu and the top bar are not printed. Give other parts
that do not belong on paper the class `print:hidden`, and rows that must stay
together `break-inside-avoid`. People save a PDF in the same dialog.

## Search with Ctrl+K

Every page in `src/config/nav.ts` is in it by itself, if the person may open it.
To add something that is not a page, such as "New invoice", add an item in
`src/components/layout/QuickSearch.tsx`.

## Ask before deleting

```tsx
<ConfirmDialog
  open={confirming}
  onOpenChange={setConfirming}
  title="Delete project"
  description={`Delete ${project.name}? This cannot be undone.`}
  confirmLabel="Delete"
  variant="destructive"
  onConfirm={() => removeProject(project.id)}
/>
```

When the action answers with an `error`, the dialog shows it and stays open.

## Connect two tables

For tasks that belong to a project, give `Task` a `projectId` with a `@relation`,
add `tasks Task[]` to `Project`, and read both at once:

```ts
prisma.task.findMany({
  where: { project: { tenantId } },
  include: { project: { select: { name: true } } },
});
```

In the form, choose the project with a `NativeSelect`. On the server, check that
the chosen project belongs to the tenant before saving.

## Store files

Files go to Cloudflare R2. Set the `R2_*` variables from
[Getting started](./getting-started.md#settings), then use
`src/lib/server/r2.ts`:

| Function | Does |
| --- | --- |
| `putObject(key, body, contentType)` | Saves a file |
| `getSignedUrlForKey(key, expiresIn)` | Makes a link that expires, for private files |
| `getPublicUrl(key)` | Address that always works, for files everyone may see. Needs `R2_PUBLIC_URL` |
| `deleteObject(key)` | Deletes a file |

In the page, `FileUpload` sends each file with progress. The route checks what
is really in it, and you save only the key in the database:

```ts
export const POST = withPermissionAndRateLimit(["documents:edit"], async (request, user) => {
  const file = await readUpload(request, { maxSize: 4_000_000, types: ["application/pdf"] });
  if (!file.ok) return NextResponse.json({ error: file.error }, { status: file.status });
  const key = await putObject(`documents/${randomUUID()}`, file.bytes, file.type);
  // Save key, file.name and the tenant in the database.
  return NextResponse.json({ data: { key } }, { status: 201 });
});
```

`FileViewer` shows a PDF, picture, CSV or text file. Give it the address of a
route that checks access and answers with the file. Vercel refuses uploads above
4.5 MB; larger files have to go to the bucket directly.

## Public pages

Pages outside `/dashboard` are open to everyone, so they check for themselves what they show. A form that anyone
may send also limits how often. The rules are in [public-pages.md](../ai/public-pages.md).

| You want | Where |
| --- | --- |
| A page in English and Indonesian | Texts in `src/lib/i18n/messages.ts`, the choice with `LocaleSwitch` |
| A page that search engines find | Add it in `src/app/sitemap.ts`. `src/app/robots.ts` keeps the private ones out |
| Another name, colour or icon for the installed app | `src/app/manifest.ts` and `public/icons`. There is no offline use |
| How fast pages open for visitors | Search the server log for `web-vital` |

## Pages that change by themselves

After saving, call `publish` from `src/lib/server/live.ts`. A route answers with `liveStream`, and the page listens
with `useLiveUpdates`. It works with one server process; [the rules](../ai/backend.md#live-updates) say what
several servers need.

## Timed jobs

Add a name, a cron pattern and the work in `src/config/cron.ts`; on Vercel also a line in `vercel.json`. See
[Background tasks](./background-tasks.md#timed-jobs).

## Add Google sign-in

It is not switched on. To add it:

1. In Google Cloud, create a web client with the redirect address `{APP_URL}/api/auth/callback/google`.
2. Add `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` to `.env` and to `src/config/env.ts`.
3. Add the provider in `src/lib/server/better-auth.ts`, as in the [Better Auth guide](https://www.better-auth.com/docs/authentication/google).
4. In a client component, make `const authClient = createAuthClient()` with `createAuthClient` from `better-auth/client`.
5. Add a button to the sign-in form that calls `authClient.signIn.social({ provider: "google" })`.

## Change the homepage

All text of `/home` is in `src/config/home.ts`: titles, features, steps, questions
and buttons. The features, one tab for each area, are in `src/config/home-features.ts`
next to it. Edit them there and the page follows.

| To | Do |
| --- | --- |
| Add, remove or reorder a feature, step or question | Change its list. A row is one block with a title and a text |
| Hide a whole part | Empty its main list: `areas: []`, `talks: []`, `steps: []`, or `items: []` for the questions |
| Change a button | Edit `actions`. The first one is filled. Links to `/signup` hide while sign-up is closed |
| Change the name, menu or GitHub link | `src/config/site.ts` |
| Change a picture of a screen | `src/components/home/ProductPreview.tsx`, and `PreviewScreens.tsx` in the same folder for those in the tabs. A new one also gets a name in `FeaturePreviews.tsx` |

Only promise what the app does. Someone who signs up will look for it.

## Change the look

Colours, text sizes and corners are in `src/app/globals.css`, the product name in
`src/config/site.ts` and the menu in `src/config/nav.ts`.
