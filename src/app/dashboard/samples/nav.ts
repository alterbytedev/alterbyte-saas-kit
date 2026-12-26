import {
  AppWindow,
  CalendarDays,
  CalendarRange,
  BadgeEuro,
  Cable,
  ArrowDownToLine,
  ChartColumn,
  ClipboardList,
  FileStack,
  FileText,
  FileUp,
  FolderKanban,
  FolderOpen,
  GalleryHorizontal,
  Hourglass,
  Kanban,
  Layers,
  MessagesSquare,
  ReceiptText,
  Signature,
  ListChecks,
  Lock,
  MessageSquareWarning,
  MousePointerClick,
  Newspaper,
  PanelTop,
  PenLine,
  SquarePen,
  Table2,
  TextCursorInput,
  Ticket,
  Type,
  Waypoints,
  // samples:start
  CreditCard,
  Shapes,
  // samples:end
} from "lucide-react";
import type { NavItem, NavSection } from "@/config/nav";

/** Building blocks, one page per kind. `about` is the text on the samples index. */
export const sampleComponents = [
  {
    href: "/dashboard/samples/buttons",
    label: "Buttons",
    icon: MousePointerClick,
    about: "Variants, sizes, icons, loading, groups, menus, on and off",
    uses: ["Button", "ButtonGroup", "SegmentedControl", "DropdownMenu", "Spinner"],
  },
  {
    href: "/dashboard/samples/text",
    label: "Text",
    icon: Type,
    about: "Headings, paragraphs, lists, quotes, pictures, code, text sizes, on-this-page links",
    uses: ["Prose", "Lead", "CodeBlock", "Kbd", "SectionNav"],
  },
  {
    href: "/dashboard/samples/headers",
    label: "Headers and navigation",
    icon: PanelTop,
    about: "Page, section and website headers, footer, breadcrumb, page numbers, tabs, notifications, search",
    uses: ["Page", "Breadcrumbs", "PageNumbers", "Tabs", "NotificationMenu", "CommandPalette"],
  },
  {
    href: "/dashboard/samples/cards",
    label: "Cards, lists and carousel",
    icon: GalleryHorizontal,
    about: "Cards, lists of links or choices, a list to put in order, a tree, carousel, people",
    uses: ["Card", "ListGroup", "SortableList", "Tree", "Carousel", "Avatar"],
  },
  {
    href: "/dashboard/samples/dialogs",
    label: "Dialogs and panels",
    icon: AppWindow,
    about: "Centred, full screen, from every edge, confirmation, popover, tooltip",
    uses: ["Modal", "SidePanel", "ConfirmDialog", "Popover", "Tooltip"],
  },
  {
    href: "/dashboard/samples/inputs",
    label: "Inputs",
    icon: TextCursorInput,
    about: "Fields with icons and units, search in a list, numbers, slider, password, code",
    uses: ["InputGroup", "Combobox", "MultiCombobox", "NumberInput", "Slider", "CodeInput", "PasswordInput", "Chip"],
  },
  {
    href: "/dashboard/samples/writing",
    label: "Writing",
    icon: PenLine,
    about: "One line, a few sentences, text with formatting, a whole article: which field for how much text",
    uses: ["Input", "Textarea", "RichTextField", "RichText", "FormField"],
  },
  {
    href: "/dashboard/samples/dates",
    label: "Dates",
    icon: CalendarRange,
    about: "Pick a day or a period, ready-made periods, days that cannot be chosen",
    uses: ["DatePicker", "DateRangePicker", "Calendar"],
  },
  {
    href: "/dashboard/samples/files",
    label: "Files",
    icon: FileStack,
    about: "Upload with progress, show a PDF, picture, CSV or text, pictures that open large",
    uses: ["FileUpload", "FileViewer", "ImageGallery", "uploadFile", "readUpload"],
  },
  {
    href: "/dashboard/samples/feedback",
    label: "Messages",
    icon: MessageSquareWarning,
    about: "Notes, short messages, comments, status and tags, empty and loading states, questions and answers",
    uses: ["Callout", "toast", "Comments", "Status", "Badge", "EmptyState", "Skeleton", "Disclosure"],
  },
  {
    href: "/dashboard/samples/tables",
    label: "Tables",
    icon: Table2,
    about: "Bulk actions, export, groups with subtotals, expandable rows, inline editing, empty and loading states",
    uses: ["DataTable", "Table", "Status", "EmptyState"],
  },
  {
    href: "/dashboard/samples/charts",
    label: "Charts",
    icon: ChartColumn,
    about: "Key figures with trends, lines, columns, parts of a total, funnel, usage against a limit",
    uses: ["StatGroup", "LineChart", "BarChart", "DonutChart", "BarList", "Progress"],
  },
  {
    href: "/dashboard/samples/progress",
    label: "Steps and progress",
    icon: Waypoints,
    about: "Numbered steps with a moving line, failed steps, progress bars and rings",
    uses: ["Stepper", "Progress", "ProgressRing"],
  },
] as const;

/** Finished screens made from them. */
export const samplePages = [
  {
    href: "/dashboard/samples/infinite",
    label: "Infinite scroll",
    icon: ArrowDownToLine,
    about: "A list that loads the next page as you scroll, with a button for the keyboard",
    uses: ["InfiniteList", "useInfiniteList"],
  },
  {
    href: "/dashboard/samples/wizard",
    label: "Multi-step form",
    icon: ListChecks,
    about: "A form in four steps with checks per step, a review and a final confirmation",
    uses: ["Stepper", "FormField", "Choice", "DescriptionList"],
  },
  {
    href: "/dashboard/samples/article",
    label: "Article",
    icon: Newspaper,
    about: "An empty page to write on, that saves by itself. Paste text with pictures from a website",
    uses: ["ArticleEditor", "RichText", "useAutoSave", "fetchPicture"],
  },
  {
    href: "/dashboard/samples/tasks",
    label: "Background tasks",
    icon: Hourglass,
    about: "Work that goes on when you leave the page: progress, pause, try again, and news in the bell",
    uses: ["TaskList", "useBackgroundTasks", "defineTask", "Progress"],
  },
  {
    href: "/dashboard/samples/systems",
    label: "Other systems",
    icon: Cable,
    about: "Python works for this app: a quick answer, long work with progress, and news in the bell",
    uses: ["callSystem", "defineEvent", "defineTask", "TaskList"],
  },
  {
    href: "/dashboard/samples/tickets",
    label: "Tickets",
    icon: Ticket,
    about: "A support queue as a list or a board, with conversation, owner, priority and due time",
    uses: ["DataTable", "DetailPanel", "Timeline", "Tabs"],
  },
  {
    href: "/dashboard/samples/calendar",
    label: "Calendar",
    icon: CalendarDays,
    about: "A month with appointments, deadlines and absences, to add and remove",
    uses: ["MonthCalendar", "DatePicker", "SidePanel", "Form"],
  },
  {
    href: "/dashboard/samples/board",
    label: "Board",
    icon: Kanban,
    about: "Cards that people drag between columns, with a limit per column",
    uses: ["Board", "moveItem", "Badge", "Avatar"],
  },
  {
    href: "/dashboard/samples/import",
    label: "Import",
    icon: FileUp,
    about: "Customers from a CSV file: match the columns, see what is wrong, then import",
    uses: ["CsvImport", "Stepper", "FileDrop"],
  },
  {
    href: "/dashboard/samples/documents",
    label: "File manager",
    icon: FolderOpen,
    about: "Folders as a list or a grid, search, preview, upload, move and delete",
    uses: ["DataTable", "FileViewer", "FileUpload", "SegmentedControl", "Modal"],
  },
  {
    href: "/dashboard/samples/invoice",
    label: "Invoice",
    icon: ReceiptText,
    about: "A page that is ready to print or save as PDF, with a code to pay",
    uses: ["PrintButton", "QrCode", "Table"],
  },
  {
    href: "/dashboard/samples/signing",
    label: "Signing",
    icon: Signature,
    about: "Read a PDF and sign it, by drawing or typing",
    uses: ["SignaturePad", "FileViewer", "Form"],
  },
  {
    href: "/dashboard/samples/inbox",
    label: "Inbox",
    icon: MessagesSquare,
    about: "Conversations beside the messages, one at a time on a phone",
    uses: ["Chat", "Avatar"],
  },
  {
    href: "/dashboard/samples/pricing",
    label: "Pricing",
    icon: BadgeEuro,
    about: "Plans by month or year, and a table to compare them",
    uses: ["SegmentedControl", "Badge", "Table"],
  },
  {
    href: "/dashboard/samples/record",
    label: "Record page",
    icon: FileText,
    about: "One purchase request in full: line items, approval steps, files and history",
    uses: ["Page", "DescriptionList", "Stepper", "Timeline", "Tabs"],
  },
  {
    href: "/dashboard/samples/forms",
    label: "Forms",
    icon: SquarePen,
    about: "Every field type with hints and errors, and a save bar for unsaved changes",
    uses: ["FormField", "Input", "Textarea", "NativeSelect", "Choice", "Switch", "FileDrop"],
  },
] as const;

/** Saves to the database, so it has a permission for changes. */
export const projectsSample = {
  href: "/dashboard/samples/projects",
  label: "Projects",
  icon: FolderKanban,
  permission: "samples:projects",
  from: "viewer",
  actions: { "samples:projects-edit": { label: "Add, change and delete projects", from: "operator" } },
} as const;

/** Has its own permissions, so it is easy to see what a role changes. */
export const protectedSample = {
  href: "/dashboard/samples/protected",
  label: "Protected page",
  icon: Lock,
  permission: "samples:protected",
  from: "operator",
  actions: { "samples:run": { label: "Use the button on the protected page", from: "admin" } },
} as const;

// samples:start
/** Small pieces: accordion, stars, banner */
export const componentsSample = {
  href: "/dashboard/samples/components",
  label: "Components",
  icon: Shapes,
  permission: "samples:view",
  from: "viewer",
} as const;
// samples:end

// samples:start
/** Pays for a plan, with the provider chosen in the site settings. See src/config/payments.ts */
export const billingSample = {
  href: "/dashboard/samples/billing",
  label: "Payments",
  icon: CreditCard,
  permission: "samples:billing",
  from: "operator",
} as const;
// samples:end

/** A public page: anyone can open the form without signing in. This page shows its answers to the team. */
export const surveySample = {
  href: "/dashboard/samples/survey",
  label: "Customer survey",
  icon: ClipboardList,
  permission: "samples:survey",
  from: "viewer",
} as const;

const permission = "samples:view" as const;
const from = "viewer" as const;

const toItem = <Href extends string>({ href, label, icon }: Pick<NavItem, "label" | "icon"> & { href: Href }) => ({
  href,
  label,
  icon,
  permission,
  from,
});

export const samplesNav = [
  {
    label: "Sample components",
    items: [
      { href: "/dashboard/samples", label: "All samples", icon: Layers, permission, from },
      ...sampleComponents.map(toItem),
    ],
  },
  {
    label: "Sample pages",
    items: [
      projectsSample,
      // samples:start
      billingSample,
      componentsSample,
      // samples:end
      ...samplePages.map(toItem),
      protectedSample,
    ],
  },
  { label: "Public pages", items: [surveySample] },
] as const satisfies readonly NavSection[];
