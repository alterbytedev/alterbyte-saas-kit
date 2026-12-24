---
read_when: Building or rearranging a whole page, adding it to the menu
---

# Page patterns

Pick the closest one. The parts are explained in [components.md](./components.md).

## List page

Used by Users and Errors. Header, toolbar, table, pager, in that order.

```tsx
// src/app/dashboard/projects/page.tsx (server: checks access, reads data)
export const metadata: Metadata = { title: "Projects" };

export default async function ProjectsPage() {
  await requirePageAccess("/dashboard/projects");
  const projects = await listProjects();

  return (
    <div className="space-y-4">
      <PageHeader
        title="Projects"
        description="Work your team is tracking."
        actions={<AddProject />}
      />
      <ProjectTable projects={projects} />
    </div>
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

One record in full. `PageHeader` with the state and its actions, a `Stepper` if
it moves through approval, then details beside history (`lg:grid-cols-[3fr_2fr]`).

## Form in steps

For forms too long for a `SidePanel`. `Stepper` on top, one group of fields per
step, Back and Continue below, a review as the last step. Check each step before
the next one opens and keep what was typed when going back.

## Settings page

Used by Site settings and Account settings. `max-w-3xl`, then one bordered list
of rows (title, explanation, control) or `ContentSection` blocks. Switches save
at once and confirm with a toast; text fields have a save button.

## Overview page

Used by the dashboard home. One `StatGroup`, then a wide table beside narrower
summaries (`lg:grid-cols-[3fr_2fr]`). Show only figures someone acts on, and
link each block to the page where they do it.

## Homepage

Text lives in `src/config/home.ts` only, never in the components of
`src/components/home`. A new kind of block gets a field in `HomeContent` and a
component that takes it as `content` and shows nothing when its list is empty.
Pictures of the product are built from the real components with sample data, as
one `role="img"` with a label. When a feature is added or removed, check whether
this text is still true.

## Sign-in and message page

`AuthPageLayout` with a title, one sentence and one form or button.

## Adding a page to the menu

Add it to a section in `src/config/nav.ts` with its `permission`, `from` and `actions`.
The sidebar, phone menu, breadcrumb, Ctrl+K search and Roles page read from there.
Hiding a link is not access control: the page must also call a guard from
`src/lib/server/auth.ts`.
