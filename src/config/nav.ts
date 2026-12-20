import type { LucideIcon } from "lucide-react";
import {
  Globe,
  KeyRound,
  LayoutDashboard,
  Lock,
  SlidersHorizontal,
  UserRound,
  Users,
} from "lucide-react";
import type { Permission } from "@/lib/rbac";

export interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  /** If set, the user must have every listed permission to see the item. */
  requiredPermissions?: Permission[];
}

export interface NavSection {
  /** Heading above the items; also the first step of the breadcrumb. */
  label?: string;
  items: NavItem[];
}

/** The dashboard menu. Add a page here and the sidebar, mobile menu and breadcrumb follow. */
export const dashboardNav: NavSection[] = [
  {
    items: [{ href: "/dashboard", label: "Overview", icon: LayoutDashboard }],
  },
  {
    label: "Administration",
    items: [
      {
        href: "/dashboard/admin",
        label: "Users",
        icon: Users,
        requiredPermissions: ["admin:users"],
      },
      {
        href: "/dashboard/admin/roles",
        label: "Roles",
        icon: KeyRound,
        requiredPermissions: ["admin:site"],
      },
      {
        href: "/dashboard/admin/site",
        label: "Site settings",
        icon: SlidersHorizontal,
        requiredPermissions: ["admin:site"],
      },
    ],
  },
  {
    label: "Account",
    items: [
      {
        href: "/dashboard/settings",
        label: "Account settings",
        icon: UserRound,
        requiredPermissions: ["app:account"],
      },
      { href: "/home", label: "Public site", icon: Globe },
    ],
  },
  {
    label: "Examples",
    items: [
      {
        href: "/dashboard/protected-example",
        label: "Protected page",
        icon: Lock,
        requiredPermissions: ["protectedpageexample:view"],
      },
    ],
  },
];

/** Keeps the items the user may open. A section left without items is dropped. */
export function getVisibleNav(
  sections: NavSection[],
  permissions: readonly Permission[]
): NavSection[] {
  return sections
    .map((section) => ({
      ...section,
      items: section.items.filter((item) =>
        (item.requiredPermissions ?? []).every((p) => permissions.includes(p))
      ),
    }))
    .filter((section) => section.items.length > 0);
}

/**
 * The current page: the item with the longest matching href, so "Overview"
 * is not the current page on "/dashboard/admin".
 */
export function getCurrentNav(
  sections: NavSection[],
  pathname: string
): { section?: string; item: NavItem } | undefined {
  return sections
    .flatMap(({ label, items }) => items.map((item) => ({ section: label, item })))
    .filter(
      ({ item }) => pathname === item.href || pathname.startsWith(`${item.href}/`)
    )
    .sort((a, b) => b.item.href.length - a.item.href.length)[0];
}
