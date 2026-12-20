"use client";

import { useState } from "react";
import { usePathname } from "next/navigation";
import { ChevronDown } from "lucide-react";
import { Link } from "@/components/ui/link";
import {
  dashboardNavItems,
  getActiveHref,
  getVisibleNavItems,
  type NavItem,
} from "@/config/nav";
import type { Permission } from "@/lib/rbac";
import { cn } from "@/lib/utils";

function navItemClass(active: boolean) {
  return cn(
    "flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm font-medium transition-colors pointer-coarse:py-3",
    active
      ? "bg-muted text-foreground"
      : "text-muted-foreground hover:bg-muted/50 hover:text-foreground"
  );
}

function NavItemContent({
  item,
  collapsed,
}: {
  item: NavItem;
  collapsed: boolean;
}) {
  const Icon = item.icon;
  return (
    <>
      <Icon className="size-4 shrink-0" aria-hidden="true" />
      <span className={collapsed ? "sr-only" : "min-w-0 flex-1"}>
        {item.label}
      </span>
    </>
  );
}

interface SidebarNavProps {
  userPermissions: readonly Permission[];
  /** Icons only. Labels stay available to screen readers and as tooltips. */
  collapsed?: boolean;
  /** Called when a group is clicked while collapsed. */
  onExpand?: () => void;
}

/** Dashboard menu list, shared by the desktop sidebar and the mobile menu. */
export function SidebarNav({
  userPermissions,
  collapsed = false,
  onExpand,
}: SidebarNavProps) {
  const pathname = usePathname();
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({});

  const items = getVisibleNavItems(dashboardNavItems, userPermissions);
  const activeHref = getActiveHref(items, pathname);

  const renderLink = (item: NavItem) => {
    const active = item.href === activeHref;
    return (
      <Link
        key={item.label}
        href={item.href ?? "/dashboard"}
        title={collapsed ? item.label : undefined}
        aria-current={active ? "page" : undefined}
        className={navItemClass(active)}
      >
        <NavItemContent item={item} collapsed={collapsed} />
      </Link>
    );
  };

  return (
    <nav aria-label="Dashboard" className="flex-1 space-y-1 overflow-y-auto p-3">
      {items.map((item) => {
        if (!item.children) return renderLink(item);

        const childActive = item.children.some((c) => c.href === activeHref);
        const expanded = !collapsed && (openGroups[item.label] ?? childActive);
        return (
          <div key={item.label} className="space-y-1">
            <button
              type="button"
              title={collapsed ? item.label : undefined}
              aria-expanded={expanded}
              onClick={() => {
                setOpenGroups((prev) => ({ ...prev, [item.label]: !expanded }));
                if (collapsed) onExpand?.();
              }}
              className={navItemClass(collapsed && childActive)}
            >
              <NavItemContent item={item} collapsed={collapsed} />
              {!collapsed && (
                <ChevronDown
                  aria-hidden="true"
                  className={cn(
                    "size-4 shrink-0 transition-transform",
                    expanded && "rotate-180"
                  )}
                />
              )}
            </button>
            {expanded && (
              <div className="ml-5 space-y-1 border-l border-border pl-2">
                {item.children.map(renderLink)}
              </div>
            )}
          </div>
        );
      })}
    </nav>
  );
}
