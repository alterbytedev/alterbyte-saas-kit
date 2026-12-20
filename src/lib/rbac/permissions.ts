import { dashboardNav, type Permission } from "@/config/nav";

export type { Permission };

/** A permission that opens one or more pages, with what people can do there. */
export interface PermissionGroup {
  permission: Permission;
  label: string;
  section?: string;
  note?: string;
  pages: { label: string; href: string }[];
  actions: { permission: Permission; label: string }[];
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
        pages: [],
        actions: [],
      };
      groups.set(item.permission, group);
      group.pages.push({ label: item.label, href: item.href });
      group.note ??= item.note;
      for (const [permission, label] of Object.entries(item.actions ?? {})) {
        group.actions.push({ permission: permission as Permission, label });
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

export const PERMISSION_LABELS = Object.fromEntries(
  PERMISSION_GROUPS.flatMap(({ permission, label, actions }) => [
    [permission, label],
    ...actions.map((action) => [action.permission, `${label}: ${action.label}`]),
  ])
) as Record<Permission, string>;

export const PERMISSIONS = Object.keys(PERMISSION_LABELS) as readonly Permission[];
