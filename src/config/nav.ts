import type { LucideIcon } from "lucide-react";
import { LayoutDashboard, Shield, Settings, SendToBack, Lock } from "lucide-react";
import type { Permission } from "@/lib/rbac";

export interface NavItem {
  href?: string;
  label: string;
  icon: LucideIcon;
  resource?: string;
  /** If set, the user must have every listed permission to see the item. */
  requiredPermissions?: Permission[];
  children?: NavItem[];
}

export const dashboardNavItems: NavItem[] = [
  { href: "/dashboard", label: "Overview", icon: LayoutDashboard },
  {
    href: "/dashboard/admin",
    label: "Dashboard Admin",
    icon: Shield,
    requiredPermissions: ["admin:users"],
  },
  {
    href: "/dashboard/settings",
    label: "Account Settings",
    icon: Settings,
    requiredPermissions: ["app:account"],
  },
  { href: "/home", label: "Home Page", icon: SendToBack },
  {
    label: "Example Submenu",
    icon: Shield,
    requiredPermissions: ["admin:users"],
    children: [
      { href: "/dashboard/settings", label: "Dashboard Settings", icon: Shield },
      {
        href: "/dashboard/protected-example",
        label: "Example Protected (free to delete)",
        icon: Lock,
        requiredPermissions: ["protectedpageexample:view"],
      },
    ],
  },
];

/** Keeps the items the user may open. A group left without children is dropped. */
export function getVisibleNavItems(
  items: NavItem[],
  permissions: readonly Permission[]
): NavItem[] {
  return items.flatMap((item) => {
    const allowed = (item.requiredPermissions ?? []).every((p) =>
      permissions.includes(p)
    );
    if (!allowed) return [];
    if (!item.children) return [item];
    const children = getVisibleNavItems(item.children, permissions);
    return children.length > 0 ? [{ ...item, children }] : [];
  });
}

/**
 * The href to highlight: the longest one that matches the path, so
 * "/dashboard" is not highlighted on "/dashboard/admin".
 */
export function getActiveHref(
  items: NavItem[],
  pathname: string
): string | undefined {
  return items
    .flatMap((item) => [item.href, ...(item.children ?? []).map((c) => c.href)])
    .filter((href) => href !== undefined)
    .filter((href) => pathname === href || pathname.startsWith(`${href}/`))
    .sort((a, b) => b.length - a.length)[0];
}
