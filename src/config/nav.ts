import type { LucideIcon } from "lucide-react";
import {
  Bug,
  Building,
  Building2,
  Globe,
  KeyRound,
  LayoutDashboard,
  SlidersHorizontal,
  UserRound,
  Users,
} from "lucide-react";
import type { TenantRole } from "@/lib/rbac/roles";
// samples:start
import { samplesNav } from "@/app/dashboard/samples/nav";
// samples:end

export interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  /** Opens the page, as `resource:action`. Every page under /dashboard needs one. */
  permission?: string;
  /** Lowest role in a tenant that can open it. Higher roles can too. Left out: only tenant admins. */
  from?: TenantRole;
  /** Only for super admins, the people who run the platform. No role in a tenant opens it. */
  platform?: boolean;
  /** What people can do on the page besides opening it: permission, its name on the Roles page, and the lowest role. */
  actions?: Readonly<Record<string, { label: string; from: TenantRole }>>;
  /** Shown next to the permission on the Roles page. */
  note?: string;
}

export interface NavSection {
  /** Heading above the items; also the first step of the breadcrumb. */
  label?: string;
  items: readonly NavItem[];
}

/**
 * Every dashboard page, in menu order. Add a page here and the menu, the
 * breadcrumb, its permissions and the Roles page follow. `from` is the start:
 * super admins can change it on the Roles page. What they save points to the
 * permissions, so never rename one that is in use.
 */
const sections = [
  {
    items: [
      {
        href: "/dashboard",
        label: "Overview",
        icon: LayoutDashboard,
        permission: "app:dashboard",
        from: "viewer",
      },
    ],
  },
  {
    label: "Platform",
    items: [
      {
        href: "/dashboard/platform/tenants",
        label: "Tenants",
        icon: Building2,
        permission: "platform:tenants",
        platform: true,
      },
      {
        href: "/dashboard/platform/users",
        label: "Users",
        icon: Users,
        permission: "platform:users",
        platform: true,
      },
      {
        href: "/dashboard/platform/roles",
        label: "Roles",
        icon: KeyRound,
        permission: "platform:site",
        platform: true,
      },
      {
        href: "/dashboard/platform/site",
        label: "Site settings",
        icon: SlidersHorizontal,
        permission: "platform:site",
        platform: true,
      },
      {
        href: "/dashboard/platform/errors",
        label: "Errors",
        icon: Bug,
        permission: "platform:errors",
        platform: true,
      },
    ],
  },
  {
    label: "Account",
    items: [
      {
        href: "/dashboard/tenant",
        label: "Tenant",
        icon: Building,
        permission: "tenant:read",
        from: "viewer",
        actions: {
          "tenant:manage": { label: "Manage people with a lower role, change the name", from: "admin" },
          "tenant:activity": { label: "See who changed what", from: "admin" },
        },
      },
      {
        href: "/dashboard/settings",
        label: "Account settings",
        icon: UserRound,
        permission: "app:account",
        from: "viewer",
        note: "Without it, people cannot change their password while signed in.",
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
 * is not the current page on "/dashboard/platform/users".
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
