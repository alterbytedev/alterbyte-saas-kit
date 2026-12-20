import type { LucideIcon } from "lucide-react";
import {
  Bug,
  Building2,
  Globe,
  KeyRound,
  LayoutDashboard,
  SlidersHorizontal,
  UserRound,
  Users,
} from "lucide-react";
// samples:start
import { samplesNav } from "@/app/dashboard/samples/nav";
// samples:end

export interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  /** Opens the page, as `resource:action`. Every page under /dashboard needs one. */
  permission?: string;
  /** What people can do on the page besides opening it: permission and its name on the Roles page. */
  actions?: Readonly<Record<string, string>>;
  /** Shown next to the permission when an admin gives it to a role. */
  note?: string;
}

export interface NavSection {
  /** Heading above the items; also the first step of the breadcrumb. */
  label?: string;
  items: readonly NavItem[];
}

/**
 * Every dashboard page, in menu order. Add a page here and the menu, the
 * breadcrumb, its permissions and the Roles page follow. Saved roles point to
 * the permissions, so never rename one that is in use.
 */
const sections = [
  {
    items: [
      {
        href: "/dashboard",
        label: "Overview",
        icon: LayoutDashboard,
        permission: "app:dashboard",
      },
    ],
  },
  {
    label: "Administration",
    items: [
      {
        href: "/dashboard/admin",
        label: "Users",
        icon: Users,
        permission: "admin:users",
      },
      {
        href: "/dashboard/admin/roles",
        label: "Roles",
        icon: KeyRound,
        permission: "admin:site",
        note: "Full control: decides what every role can do.",
      },
      {
        href: "/dashboard/admin/site",
        label: "Site settings",
        icon: SlidersHorizontal,
        permission: "admin:site",
      },
      {
        href: "/dashboard/admin/errors",
        label: "Errors",
        icon: Bug,
        permission: "admin:errors",
        note: "Shows who had an error and parts of the source code.",
      },
    ],
  },
  {
    label: "Account",
    items: [
      {
        href: "/dashboard/workspace",
        label: "Workspace",
        icon: Building2,
        permission: "workspace:read",
        actions: { "workspace:manage": "Create a company and manage its members" },
      },
      {
        href: "/dashboard/settings",
        label: "Account settings",
        icon: UserRound,
        permission: "app:account",
      },
      { href: "/home", label: "Public site", icon: Globe },
    ],
  },
  // samples:start
  ...samplesNav,
  // samples:end
] as const satisfies readonly NavSection[];

export const dashboardNav: readonly NavSection[] = sections;

type Item = (typeof sections)[number]["items"][number];
type DashboardItem = Extract<Item, { permission: string }>;
type ActionOf<T> = T extends { actions: infer Actions } ? keyof Actions & string : never;

/** Everything a role can allow. */
export type Permission = DashboardItem["permission"] | ActionOf<DashboardItem>;

/** Address of a page in the menu. */
export type DashboardPath = DashboardItem["href"];

/** Keeps the items the user may open. A section left without items is dropped. */
export function getVisibleNav(
  sections: readonly NavSection[],
  permissions: readonly string[]
): NavSection[] {
  return sections
    .map((section) => ({
      ...section,
      items: section.items.filter(
        ({ permission }) => !permission || permissions.includes(permission)
      ),
    }))
    .filter((section) => section.items.length > 0);
}

/**
 * The current page: the item with the longest matching href, so "Overview"
 * is not the current page on "/dashboard/admin".
 */
export function getCurrentNav(
  sections: readonly NavSection[],
  pathname: string
): { section?: string; item: NavItem } | undefined {
  return sections
    .flatMap(({ label, items }) => items.map((item) => ({ section: label, item })))
    .filter(
      ({ item }) => pathname === item.href || pathname.startsWith(`${item.href}/`)
    )
    .sort((a, b) => b.item.href.length - a.item.href.length)[0];
}
