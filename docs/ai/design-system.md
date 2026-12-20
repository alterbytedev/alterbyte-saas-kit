# Design system

The rules for every screen in this product. Follow them for new pages, new
components and changes to existing ones, so a feature added next year looks
like it shipped with the first release.

The product is a working tool for business users. Screens are dense, calm and
predictable: people read tables, change records and leave. Nothing decorates.

## The five rules

1. **Use what exists.** Look in `src/components/ui` and `src/components/layout` before writing markup. The tables below say which part does which job.
2. **Use tokens only.** Colours, font sizes and corners come from `src/app/globals.css`. No hex values, no `bg-white`, no `text-blue-600`.
3. **Blue means something.** `primary` is for the main action, the current item, links and data marks. It is never decoration.
4. **Lines before boxes.** Separate content with a hairline border or a heading. Never put a card inside a card, or a card around a table.
5. **One page, one main action.** One filled button per page header or form. Every other button is `outline` or `ghost`.

## Tokens

| Use | Class | Value (light) |
| --- | --- | --- |
| Page | `bg-background` `text-foreground` | white, `#16191d` |
| Secondary text | `text-muted-foreground` | `#59616c` |
| Sidebar | `bg-sidebar` | `#f6f7f8` |
| Table header, page behind a form | `bg-muted` | `#f6f7f8` |
| Hover, empty part of a bar | `bg-accent` | `#eef1f4` |
| Main action, current item, link | `bg-primary` `text-primary` | `#005597` |
| Selected row, current menu item | `bg-primary-soft` | `#e8f1f8` |
| Lines | `border-border` | `#e2e5e9` |
| Field borders | `border-input` | `#cfd4da` |
| Good, needs attention, failed | `success` `warning` `destructive` | `#146c43` `#8a5200` `#b42318` |
| Chart series 1 to 5 | `chart-1` to `chart-5` | used by the chart components only |

Dark values are defined under `.dark` in the same file but no switch is
connected yet. Code that uses tokens only will work when it is.

To add a colour: define it in `:root` and `.dark`, expose it in `@theme inline`,
then add a row here.

### Type

IBM Plex Sans, loaded in `src/app/layout.tsx`. IBM Plex Mono is for code, keys and IDs.

| Text | Classes |
| --- | --- |
| Page title | `PageHeader` (20px, semibold) |
| Section title | `ContentSection` (13px, semibold) |
| Body, fields, table cells, buttons | `text-sm` (13px, the default) |
| Table header, hint, small label | `text-xs` (12px) |
| Homepage text | `text-base` and larger |

Write in sentence case: "Add user", not "Add User". Do not use uppercase labels.
Numbers in tables and totals use `tabular-nums`; number columns align right.

### Size and spacing

| Thing | Size |
| --- | --- |
| Top bar | 48px |
| Table header, buttons, fields, menu items | 32px |
| Table row | 36px |
| Same controls on touch screens | 36 to 44px, already built into the components |
| Corners | `rounded-lg` for panels and tables, `rounded-md` for controls |

| Gap | Class |
| --- | --- |
| Header, toolbar and table on a page | `space-y-4` |
| Sections on a page | `space-y-6` |
| Heading and its content | `space-y-2` |
| Fields in a form | `space-y-4` |
| Buttons next to each other | `gap-2` |

The dashboard layout sets the page padding. Pages do not add their own.

## Which component to use

| Need | Use |
| --- | --- |
| Title and main action of a page | `PageHeader` |
| Titled block inside a page | `ContentSection` |
| Any list of records | `DataTable` |
| Fixed comparison or matrix | `Table` inside a `rounded-lg border` box |
| Act on several rows at once | `DataTable` with `bulkActions` |
| Export rows on screen | `downloadCsv` from `src/lib/csv.ts` |
| A few headline figures | `StatGroup`, once per page at most; `change` and `trend` for movement |
| Charts | see [Charts](#charts) |
| Label and value pairs | `DescriptionList` |
| State of a record | `Status` |
| Short category tag | `Badge`; `Chip` when it can be removed |
| A few things with a title and detail, links or one choice | `ListGroup` with `ListGroupItem` |
| One thing that stands on its own | `Card`, never inside another card |
| Pictures or optional reading to step through | `Carousel`. Never for something people must see |
| Position in a process with named steps | `Stepper` |
| How much is done, or used of a limit | `Progress`, `ProgressRing` in tight spaces |
| What happened, newest first; comments | `Timeline` |
| A place with no records yet | `EmptyState` |
| Loading | `Skeleton` in the shape of the content; `Spinner` for a short wait in a small spot |
| Questions and answers, optional detail | `Disclosure` |
| Details of the selected row | `DetailPanel` |
| Create or edit form | `SidePanel` |
| One short question or field | `Modal`, `size` from `sm` to `xl` |
| Work that needs the whole screen | `Modal` with `side="full"` |
| Quick choices on a phone | `Modal` with `side="bottom"` |
| Buttons that stay in view under long content | `footer` of `Modal` |
| Short explanation or a few options next to a button | `Popover` |
| Name of an icon button | `Tooltip` plus `aria-label` |
| Confirm something destructive | `ConfirmDialog` |
| Field with label, hint and error | `FormField` around `Input`, `Textarea` or `NativeSelect` |
| Field with an icon, unit or button at its end | `InputGroup` with `InputGroupText` |
| One choice of a few, or several choices | `Choice` with `type="radio"` or `"checkbox"` |
| One choice of many, with search | `Combobox`; `MultiCombobox` for several |
| Choice that applies at once, two to five short options | `SegmentedControl` |
| Small amount, rough amount | `NumberInput`, `Slider` with its value shown |
| Password, one-time code | `PasswordInput`, `CodeInput` |
| Setting that applies at once | `Switch` |
| Pick files | `FileDrop` |
| Submit button | `SubmitButton` |
| Button that waits for something | `loading` on `Button` |
| Buttons that belong together, or a button with a menu | `ButtonGroup`, with `DropdownMenu` |
| Button that is on or off | `aria-pressed` on an `outline` button |
| Note the reader must not miss | `Callout` |
| Result of an action | `toast` from `sonner` |
| Navigation | `Link` or `ButtonLink`, never `next/link` |
| Path to a page below a menu entry | `Breadcrumbs` |
| Jump to a page of results | `PageNumbers`; `DataTable` has its own pager |
| Parts of one thing | `Tabs` |
| Article, help page, terms | `Prose`, with `SectionNav` when long |

## Page patterns

### List page

Used by Users and Roles. Header, toolbar, table, pager, in that order.

```tsx
// src/app/dashboard/projects/page.tsx (server: checks access, reads data)
export const metadata: Metadata = { title: "Projects" };

export default async function ProjectsPage() {
  await requireVerifiedAllPermissions("projects:view");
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
- `searchText`, `filters`, `sortValue` and `pageSize` work on rows already in the browser. That suits lists up to a few thousand rows. For longer lists, page in the API and pass one page.
- Selecting a row opens a `DetailPanel` to read and act, or a `SidePanel` to edit. Put row actions there, not in a column of icons.
- Keep the selected **id** in state and find the record in the props, so the panel shows fresh data after a save.

### Record page

One record in full. `PageHeader` with the state and its actions, a `Stepper` if
it moves through approval, then details beside history (`lg:grid-cols-[3fr_2fr]`).

### Form in steps

For forms too long for a `SidePanel`. `Stepper` on top, one group of fields per
step, Back and Continue below, a review as the last step. Check each step before
the next one opens and keep what was typed when going back.

### Settings page

Used by Site settings and Account settings. `max-w-3xl`, then one bordered list
of rows (title, explanation, control) or `ContentSection` blocks. Switches save
at once and confirm with a toast; text fields have a save button.

### Overview page

Used by the dashboard home. One `StatGroup`, then a wide table beside narrower
summaries (`lg:grid-cols-[3fr_2fr]`). Show only figures someone acts on, and
link each block to the page where they do it.

### Sign-in and message page

`AuthPageLayout` with a title, one sentence and one form or button.

## Charts

From `@/components/ui/charts`. They share axes, legend, read-out on hover or
arrow keys, and a button to see the same numbers as a table.

| Question | Use |
| --- | --- |
| How did it change over time? | `LineChart` (`area` for one series, `target` for a goal) |
| How do periods or groups compare? | `BarChart` (`layout="grouped"` or `"stacked"`) |
| Which is largest? Where do people drop out? | `BarList` |
| How is one total divided? | `DonutChart`, five parts at most |
| Which way is a headline figure going? | `trend` in `StatGroup` |
| How much of a limit is used? | `Progress` |

- The title says what is measured, the description the unit and period.
- Five series at most. Put the rest in "Other" or make a second chart.
- A series keeps its place in `series`, so it keeps its colour when others are filtered out.
- One value axis. Two units means two charts.
- Chart colours tell series apart. For good and bad use `success` and `destructive`, with a word.
- No chart library: these components cover the need. Ask before adding one.

<!-- samples:start -->
## Samples

Parts and finished screens to copy from, at `/dashboard/samples` in the running app:

| Need | Folder in `src/app/dashboard/samples` |
| --- | --- |
| Button variants, icons, loading, groups, menus | `buttons` |
| Headings, paragraphs, lists, quotes, code | `text` |
| Page, section and website headers, footer, breadcrumb, tabs | `headers` |
| Cards, lists, carousel, people | `cards` |
| Dialogs of every size, full screen, every edge, popover, tooltip | `dialogs` |
| Search in a list, numbers, slider, password, code | `inputs` |
| Bulk actions, export, subtotals, expandable rows, edit in place | `tables` |
| Every chart and figure | `charts` |
| Steps, live progress, bars | `progress` |
| Form in steps | `wizard` |
| List, board and details side by side | `tickets` |
| Record page with approval | `record` |
| Every field type, save bar | `forms` |
| Messages, notes, empty and loading states | `feedback` |
| Page behind a permission | `protected` |

Copy a sample into your feature folder and change it there. Never import from
`samples`.
<!-- samples:end -->

## Adding a page to the menu

Add it to a section of `dashboardNav` in `src/config/nav.ts` with its
`requiredPermissions`. The sidebar, phone menu and breadcrumb read from there.
Hiding a link is not access control: the page must also call a guard from
`src/lib/server/auth.ts`.

## Adding a component

Write a new one only when nothing above fits and it will be used at least twice.

- Generic parts go in `src/components/ui` and are exported from its `index.ts`. Page frame parts go in `src/components/layout`. Feature parts go in `src/components/dashboard`.
- Accept content through props. No data loading, no feature names and no fixed copy in `ui`.
- Leave outer margin to the parent.
- Stay a server component unless it needs state or events.
- Add it to the table above in the same change.

### Anything that pops up

Draw it inside the open dialog, or it is hidden behind it: pass
`container={usePopupContainer()}` to the Base UI `Portal`, as `tooltip.tsx` does.

## Words

- Name things the way users do: "Email status", not "isVerified".
- A button says what happens: "Add user", "Save changes". The toast confirms it: "User added".
- Errors say what went wrong and what to do next.
- An empty table says what is missing: "No projects yet."

## Access for everyone

- Colour never carries meaning alone. `Status` pairs the dot with a word.
- Icon-only buttons have an `aria-label`.
- Every action works from the keyboard and shows the focus ring. Do not remove `focus-visible` styles.
- Text contrast is at least 4.5:1. The tokens above meet it on `bg-background` and `bg-muted`.

## Avoid

- Rows of icon cards, gradients, glows and large rounded boxes
- Shadows on anything that does not float above the page
- Centred text in the dashboard
- Coloured badges for every value in a table
- A page that is only links to other pages
- `MetricCard` and `ActivityTable` from earlier versions: use `StatGroup` and `DataTable`

## Before you finish

- [ ] No horizontal page scroll at 360px, 768px and 1280px
- [ ] Only tokens, no hardcoded colours
- [ ] One filled button per view
- [ ] Empty, loading and error states exist
- [ ] Works with the keyboard alone
- [ ] `npm run lint`, `npm run typecheck` and the tests pass
