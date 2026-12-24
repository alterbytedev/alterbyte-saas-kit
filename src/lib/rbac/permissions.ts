import { dashboardNav, type Permission } from "@/config/nav";
import type { TenantRole } from "./roles";

export type { Permission };

/** A permission that opens one or more pages, with what people can do there. */
export interface PermissionGroup {
  permission: Permission;
  label: string;
  section?: string;
  note?: string;
  /** Only for super admins, whatever the role in a tenant. */
  platform: boolean;
  /** Lowest role that has it, unless the Roles page says otherwise. */
  from: TenantRole;
  pages: { label: string; href: string }[];
  actions: { permission: Permission; label: string; from: TenantRole }[];
}

function buildGroups(): PermissionGroup[] {
  const groups = new Map<string, PermissionGroup>();
  for (const { label: section, items } of dashboardNav) {
    for (const item of items) {
      if (!item.permission) continue;
      const group: PermissionGroup = groups.get(item.permission) ?? {
        permission: item.permission as Permission,
        label: item.label,
        section,
        platform: item.platform ?? false,
        from: item.from ?? "admin",
        pages: [],
        actions: [],
      };
      groups.set(item.permission, group);
      group.pages.push({ label: item.label, href: item.href });
      group.note ??= item.note;
      for (const [permission, { label, from }] of Object.entries(item.actions ?? {})) {
        group.actions.push({ permission: permission as Permission, label, from });
      }
      // Two pages are named in full. More go by the first one.
      if (group.pages.length === 2) {
        group.label = group.pages.map((page) => page.label).join(" and ");
      } else {
        group.label = group.pages[0]?.label ?? item.label;
      }
    }
  }
  return [...groups.values()];
}

/** Everything the app can allow, read from the pages in `src/config/nav.ts`. */
export const PERMISSION_GROUPS: readonly PermissionGroup[] = buildGroups();

/** What roles in a tenant decide about. The rest is for super admins. */
export const ROLE_GROUPS = PERMISSION_GROUPS.filter(({ platform }) => !platform);

const keysOf = (groups: readonly PermissionGroup[]) =>
  groups.flatMap(({ permission, actions }) => [permission, ...actions.map((action) => action.permission)]);

export const PERMISSIONS: readonly Permission[] = keysOf(PERMISSION_GROUPS);
export const PLATFORM_PERMISSIONS: readonly Permission[] = keysOf(
  PERMISSION_GROUPS.filter(({ platform }) => platform)
);

/** Whether these permissions are enough: all of the needed ones, or at least one. */
export function isAllowed(own: readonly string[], needed: readonly Permission[], mode: "all" | "any" = "all"): boolean {
  const has = (permission: Permission) => own.includes(permission);
  return mode === "all" ? needed.every(has) : needed.some(has);
}
