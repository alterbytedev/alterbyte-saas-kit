import {
  ChartColumn,
  FileText,
  Layers,
  ListChecks,
  Lock,
  MessageSquareWarning,
  SquarePen,
  Table2,
  Ticket,
  Waypoints,
} from "lucide-react";
import type { NavSection } from "@/config/nav";

/** Menu of the sample pages. `about` is the text on the samples index. */
export const samples = [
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
  {
    href: "/dashboard/samples/wizard",
    label: "Multi-step form",
    icon: ListChecks,
    about: "A form in four steps with checks per step, a review and a final confirmation",
    uses: ["Stepper", "FormField", "Choice", "DescriptionList"],
  },
  {
    href: "/dashboard/samples/tickets",
    label: "Tickets",
    icon: Ticket,
    about: "A support queue as a list or a board, with conversation, owner, priority and due time",
    uses: ["DataTable", "DetailPanel", "Timeline", "Tabs"],
  },
  {
    href: "/dashboard/samples/record",
    label: "Record page",
    icon: FileText,
    about: "One purchase request in full: line items, approval steps, files and history",
    uses: ["PageHeader", "DescriptionList", "Stepper", "Timeline", "Tabs"],
  },
  {
    href: "/dashboard/samples/forms",
    label: "Forms",
    icon: SquarePen,
    about: "Every field type with hints and errors, and a save bar for unsaved changes",
    uses: ["FormField", "Input", "Textarea", "NativeSelect", "Choice", "Switch", "FileDrop"],
  },
  {
    href: "/dashboard/samples/feedback",
    label: "Messages and dialogs",
    icon: MessageSquareWarning,
    about: "Notes, toasts, confirmation, side panel, empty and loading states, questions and answers",
    uses: ["Callout", "ConfirmDialog", "Modal", "SidePanel", "Skeleton", "Disclosure", "Badge"],
  },
  {
    href: "/dashboard/samples/protected",
    label: "Protected page",
    icon: Lock,
    about: "A page that only roles with one specific permission can open",
    uses: ["requireVerifiedAllPermissions"],
  },
] as const;

export const samplesNav: NavSection = {
  label: "Samples",
  items: [
    { href: "/dashboard/samples", label: "All samples", icon: Layers },
    ...samples.map(({ href, label, icon }) => ({ href, label, icon })),
  ],
};
