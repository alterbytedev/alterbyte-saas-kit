---
read_when: Choosing, changing or adding a component or a chart
---

# Components

Everything comes from `@/components/ui`, except `Page`, `SettingsSection` and `ContentSection`
from `@/components/layout`, the charts and the two editors from `@/components/ui/editor`. How it should look is in
[design-system.md](./design-system.md).

## Which component to use

| Need | Use |
| --- | --- |
| A whole page: title, main action, width and spacing | `Page`, see [page-patterns.md](./page-patterns.md#every-page-is-tidy) |
| Settings of one subject, with their explanation beside them | `SettingsSection` with `SettingsRow` or `SettingsBody` |
| Titled block inside a page | `ContentSection` |
| Any list of records | `DataTable` |
| A list that grows to thousands of rows, searched and paged by the server | `ServerTable` with `useServerTable`: same columns as `DataTable`, with `sortable` instead of `sortValue`. Backend: [backend.md](./backend.md#route-handlers) |
| Fixed comparison or matrix | `Table` inside a `rounded-lg border` box |
| Questions and answers that open one by one | `Accordion`, plain `details` and `summary`: works without script |
| Stars from 1 to 5 for a rating, also in a `Form` | `StarRating`, radio buttons under the stars |
| A line above the page that stays closed once a person closes it | `Banner` with an `id` for its own memory in the browser |
| A button that takes the person back to the top of a long page | `BackToTop`, already in the root layout. Cookie line: `CookieNotice` in `src/components/layout` |
| Act on several rows at once | `DataTable` with `bulkActions` |
| Export rows on screen | `downloadCsv` from `src/lib/csv.ts` |
| A few headline figures | `StatGroup`, once per page at most; `change` and `trend` for movement |
| Charts | see [Charts](#charts) |
| Label and value pairs | `DescriptionList`, with `isFramed` inside a border |
| State of a record | `Status` |
| Short category tag | `Badge`; `Chip` when it can be removed |
| A few things with a title and detail, links or one choice | `ListGroup` with `ListGroupItem` |
| One thing that stands on its own | `Card`, never inside another card |
| Pictures or optional reading to step through | `Carousel`. Never for something people must see |
| Position in a process with named steps | `Stepper` |
| Work that goes on in the background | `TaskList` with `useBackgroundTasks`, see [background-tasks.md](./background-tasks.md) |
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
| Any form | `Form` with a Zod schema, see [forms.md](./forms.md) |
| Field with label, hint and error | `FormField` around one control: `Input`, `Textarea`, `NativeSelect` or another |
| Text of one line: a name, a title | `Input`, with `showCount` on its `FormField` when the length matters |
| A few plain sentences: a reason, a summary | `Textarea`, the same |
| Some paragraphs with lists and links, in a form | `RichTextField`, see [rich-text.md](./rich-text.md) |
| A whole article with pictures, on a page of its own | `ArticleEditor`, see [rich-text.md](./rich-text.md) |
| Show what these two saved | `RichText`, with `size="sm"` between other things |
| Copy a text | `CopyButton` |
| Field with an icon, unit or button at its end | `InputGroup` with `InputGroupText` |
| One choice of a few, or several choices | `Choice` with `type="radio"` or `"checkbox"` |
| One choice of up to about ten | `NativeSelect`; `Select` only when options need icons or groups |
| One choice of many, with search | `Combobox`; `MultiCombobox` for several |
| Choice that applies at once, two to five short options | `SegmentedControl` |
| Small amount, rough amount | `NumberInput`, `Slider` with its value shown |
| Password, one-time code | `PasswordInput`, `CodeInput` |
| Setting that applies at once | `Switch` |
| One day, or a period | `DatePicker`, `DateRangePicker`; `Input type="date"` for a date far away. Days are text, `Day` in `@/lib/dates`, never a `Date` |
| Appointments and deadlines by month | `MonthCalendar` |
| Work that moves through states | `Board`, with `moveItem` from `@/lib/reorder` |
| List that people put in order | `SortableList` |
| Folders, departments, categories inside each other | `Tree` |
| Many records from a file | `CsvImport`, with the schema that the server action checks again |
| Go to a page or do something by typing | `CommandPalette`. The dashboard has one for every page of the menu (Ctrl+K) |
| Paper: invoice, delivery note, report | `PrintButton`. The menu and top bar are not printed; give other parts `print:hidden`, rows `break-inside-avoid` |
| Address for a phone camera | `QrCode` |
| Signature | `SignaturePad` in a `FormField`. Save who signed, when and which version too |
| Messages back and forth | `Chat` |
| Remarks on a record | `Comments` |
| What happened while someone was away | The bell of the dashboard, filled by `notify` on the server; `NotificationMenu` is its look |
| Pick files that go with a form | `FileDrop` |
| Send files at once, with progress, cancel and retry | `FileUpload` with `uploadFile` from `@/lib/upload`. The route reads them with `readUpload` |
| Show a PDF, picture, CSV or text file | `FileViewer`, with a height. `FileIcon` next to a file name |
| Several pictures that open large | `ImageGallery` |
| Submit button | `SubmitButton` |
| Button that waits for something | `loading` on `Button` |
| Button, switch or menu that runs a server action | `useServerAction` from `@/hooks`: shows the error, success or lost connection. Never your own `useTransition` with a toast |
| Buttons that belong together, or a button with a menu | `ButtonGroup`, with `DropdownMenu` |
| Button that is on or off | `aria-pressed` on an `outline` button |
| Person or account | `Avatar`, `AvatarGroup` for several |
| Code, a key on the keyboard | `CodeBlock` or `InlineCode`, `Kbd` |
| Line between two groups in a menu or bar | `Separator` |
| Note the reader must not miss | `Callout` |
| Result of an action | `toast` from `sonner` |
| Navigation | `Link` or `ButtonLink`, never `next/link` |
| Path to a page below a menu entry | `Breadcrumbs` |
| Jump to a page of results | `PageNumbers`; `DataTable` has its own pager |
| A list that loads more as you scroll, with a button for the keyboard | `InfiniteList` with `useInfiniteList`, cursor API. It takes functions, so use it from a client component. Sample: `infinite` |
| Parts of one thing | `Tabs` |
| Article, help page, terms | `Prose`, with `SectionNav` when long |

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
| A whole dashboard: figures, charts, orders, approvals, board, calendar. The app shows it on `/dashboard` | `overview` |
| Button variants, icons, loading, groups, menus | `buttons` |
| Headings, paragraphs, lists, quotes, code | `text` |
| Page, section and website headers, footer, breadcrumb, tabs, notifications | `headers` |
| Cards, lists, a list to put in order, a tree, carousel, people | `cards` |
| Dialogs of every size, full screen, every edge, popover, tooltip | `dialogs` |
| Search in a list, numbers, slider, password, code | `inputs` |
| Bulk actions, export, subtotals, expandable rows, edit in place | `tables` |
| Every chart and figure | `charts` |
| Steps, live progress, bars | `progress` |
| Form in steps | `wizard` |
| Work in the background: progress, pause, try again | `tasks` |
| Ask another system, let it work, hear its news | `systems` |
| List, board and details side by side | `tickets` |
| Record page with approval | `record` |
| Every field type, save bar | `forms` |
| Messages, notes, comments, empty and loading states | `feedback` |
| Which field for how much text, with formatting | `writing` |
| Write an article that saves by itself, paste text with pictures | `article` |
| Pick a day or a period | `dates` |
| Month with appointments | `calendar` |
| Cards to drag between columns | `board` |
| Rows from a CSV file | `import` |
| Page to print, code to pay | `invoice` |
| Read and sign a document | `signing` |
| Conversations | `inbox` |
| Plans and prices | `pricing` |
| Upload, file viewer, pictures | `files` |
| Folders with preview, move and delete | `documents` |
| Page behind a permission | `protected` |
| A whole feature: server paging and search through an API, add, edit, detail page, per tenant | `projects` |
| A list that loads more as you scroll, with a button for the keyboard | `infinite` |
| A public form that anyone sends without signing in, and its answers for the team | `survey` |
| Plans, payment with the provider the admin chose, and the payments of the tenant | `billing` |
| Accordion, star rating and banner | `components` |

Copy a sample into your feature folder and change it there. Never import from
`samples`.
<!-- samples:end -->

## Good to know

- `FileViewer` draws a PDF as a picture: people cannot select its text yet, and a PDF without its own Chinese, Japanese or Korean letters shows gaps. Offer the download next to it.
- `QrCode` holds about 200 letters. Give it a short address, not the data.
- `Board` and `SortableList` only say what moved. Save the new place in a server action, and put it back when that fails.
- The bell in the top bar is there already: put something in it with `notify`, see [backend.md](./backend.md). `NotificationMenu` is only what it looks like.

## Adding a component

Write a new one only when nothing above fits and it will be used at least twice.

- Generic parts go in `src/components/ui` and are exported from its `index.ts`. Page frame parts go in `src/components/layout`. Feature parts go in `src/components/dashboard`.
- Accept content through props. No data loading, no feature names and no fixed copy in `ui`.
- Leave outer margin to the parent.
- Stay a server component unless it needs state or events.
- Add it to the first table in the same change. A test checks this.
- Do nothing while the file loads: no listeners, no global state. `sideEffects` in `package.json` promises that, so a page only downloads the components it uses. A file that has to do something on loading is listed there.

## Anything that pops up

Draw it inside the open dialog, or it is hidden behind it: pass
`container={usePopupContainer()}` to the Base UI `Portal`, as `tooltip.tsx` does.
