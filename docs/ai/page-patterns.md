---
read_when: Building or rearranging a whole page, adding it to the menu
---

# Page patterns

Pick the closest one. The parts are explained in [components.md](./components.md).

## Every page is tidy

Going from page to page, only the content changes: the title, the left edge and
the space between parts stay. `Page` from `@/components/layout` takes care of that.

```tsx
<Page title="Projects" description="Work your team is tracking." actions={<AddProject />} width="full">
  <ProjectTable projects={projects} />
</Page>
```

| `width` | For | Used by |
| --- | --- | --- |
| `regular` (default) | Settings, one record, a mix of sections | Account settings, Tenant, Roles |
| `full` | Data that people compare | Users, Errors, Projects, board, calendar, charts |
| `narrow` | One task and nothing beside it | A long form, steps, an import, an invoice |

- **Never set a width yourself** (`max-w-…`) on a page, a section or a form. Pick one of the three. Unsure: `regular`.
- **Every part fills the page.** Its lines, tables and frames end at the same right edge.
- **No empty right half.** Put short fields in two columns (`grid gap-4 sm:grid-cols-2`), short sections next to each other (`grid gap-6 lg:grid-cols-2`), and settings in `SettingsSection`. Still empty? Then it is a `narrow` page.
- **A value stands next to its label.** `DescriptionList` does this; do not push things apart with `justify-between` over the whole page. Only a control or a number belongs at the far right, in a row with a line or frame.
- **One rhythm.** `Page` puts the space between its parts. Do not add margins or padding around them.
- **Look at it** at 1600, 1280, 768 and 360 pixels before you say it is done, next to a page that exists already. Same edges, no large hole, nothing scrolls sideways?

`tests/unit/layout.test.ts` refuses a page without `Page`, a second title and
widths of your own. `tests/e2e/pages.spec.ts` opens every page in `nav.ts` and
measures the edges, so a new page is checked by itself. Whether it looks good, only
you can see.

## List page

Used by Users and Errors. Header, toolbar, table, pager, in that order.

```tsx
// src/app/dashboard/projects/page.tsx (server: checks access, reads data)
export const metadata: Metadata = { title: "Projects" };

export default async function ProjectsPage() {
  await requirePageAccess("/dashboard/projects");
  const projects = await listProjects();

  return (
    <Page
      width="full"
      title="Projects"
      description="Work your team is tracking."
      actions={<AddProject />}
    >
      <ProjectTable projects={projects} />
    </Page>
  );
}
```

```tsx
// src/components/dashboard/ProjectTable.tsx ("use client")
const columns: DataTableColumn<Project>[] = [
  { key: "name", header: "Name", mobile: "title",
    sortValue: (p) => p.name, cell: (p) => p.name },
  { key: "status", header: "Status", mobile: "end",
    cell: (p) => <Status tone="success">{p.status}</Status> },
  { key: "created", header: "Created", mobile: "subtitle",
    sortValue: (p) => p.createdAt.getTime(), cell: (p) => formatDate(p.createdAt) },
];

<DataTable
  columns={columns}
  data={projects}
  getRowId={(p) => p.id}
  emptyMessage="No projects yet."
  searchText={(p) => p.name}
  searchPlaceholder="Search projects"
  pageSize={20}
  onRowSelect={(p) => setSelectedId(p.id)}
  selectedId={selectedId}
/>
```

- `mobile` places a column in the two-line phone row. Give one column `title`; columns you leave out are hidden on phones.
- `searchText`, `filters`, `sortValue` and `pageSize` work on rows already in the browser. That suits lists up to a few thousand rows. For longer lists use `ServerTable`.
- Selecting a row opens a `DetailPanel` to read and act, or a `SidePanel` to edit. Put row actions there, not in a column of icons.
- Keep the selected **id** in state and find the record in the props, so the panel shows fresh data after a save.

## Record page

One record in full. `Page` with the state and its actions, a `Stepper` if
it moves through approval, then details beside history (`lg:grid-cols-[3fr_2fr]`).

## Form in steps

For forms too long for a `SidePanel`. `width="narrow"`, `Stepper` on top, one group of fields per
step, Back and Continue below, a review as the last step. Check each step before
the next one opens and keep what was typed when going back.

## Settings page

Used by Site settings, Account settings and the end of the Tenant page. One
`SettingsSection` per subject: what it is about on the left, the settings in a frame
on the right. On a phone they stand below each other.

```tsx
<SettingsSection title="Accounts" description="How people get in.">
  <SettingsRow title="User signups" description="Anyone can create an account.">
    <Switch aria-label="User signups" checked={open} onCheckedChange={save} />
  </SettingsRow>
</SettingsSection>
```

- One setting with a switch, select or button: `SettingsRow`. A form: `SettingsBody` around it, with its button at the right. Facts: `DescriptionList isFramed`.
- Switches save at once and confirm with a toast; text fields have a save button.

## Overview page

Used by the dashboard home. One `StatGroup`, then a wide table beside narrower
summaries (`lg:grid-cols-[3fr_2fr]`). Show only figures someone acts on, and
link each block to the page where they do it.

A longer dashboard goes from the whole to the details: figures and charts of one
period, the list people work on, short summaries side by side, and plans last.
Blocks in one row are about as tall. A period chosen at the top changes only what
stands right below it; every other block names its own period. Use the blocks of
`src/components/ui`, and make no new ones for one dashboard.

## Homepage

Text lives in `src/config/home.ts` only, and the features in `home-features.ts` next
to it, never in the components of `src/components/home`. A new kind of block gets a field in `HomeContent` and a
component that takes it as `content` and shows nothing when its list is empty.
Pictures of the product are built from the real components with sample data, as
one `role="img"` with a label. The homepage names every feature: add a new one as an item in the area it belongs to,
and take a removed one out. About eight tabs is the limit; more items in a tab is better
than another tab. Text in a closed tab stays in the page (`keepMounted`).

## Sign-in and message page

`AuthPageLayout` with a title, one sentence and one form or button.

## Adding a page to the menu

Add it to a section in `src/config/nav.ts` with its `permission`, `from` and `actions`.
The sidebar, phone menu, breadcrumb, Ctrl+K search and Roles page read from there.
Hiding a link is not access control: the page must also call a guard from
`src/lib/server/auth.ts`.
