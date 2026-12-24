"use client";

import { usePathname } from "next/navigation";
import { useTenantWords } from "@/components/providers/tenant-words-provider";
import { Link } from "@/components/ui/link";
import { dashboardNav, getCurrentNav, getVisibleNav } from "@/config/nav";
import type { Permission } from "@/lib/rbac";
import { getPageName } from "@/lib/tenant-words";
import { cn } from "@/lib/utils";

interface SidebarNavProps {
  userPermissions: readonly Permission[];
  /** Icons only. Labels stay available to screen readers and as tooltips. */
  collapsed?: boolean;
}

/** Dashboard menu list, shared by the desktop sidebar and the mobile menu. */
export function SidebarNav({
  userPermissions,
  collapsed = false,
}: SidebarNavProps) {
  const words = useTenantWords();
  const pathname = usePathname();
  const sections = getVisibleNav(dashboardNav, userPermissions);
  const currentHref = getCurrentNav(sections, pathname)?.item.href;

  return (
    <nav aria-label="Dashboard" className="flex-1 overflow-y-auto p-2.5">
      {sections.map(({ label, items }, index) => (
        <div
          key={label ?? index}
          className={cn(
            collapsed && index > 0 && "mt-2 border-t border-border pt-2"
          )}
        >
          {label && (
            <p
              className={cn(
                "px-2.5 pt-4 pb-1 text-xs text-muted-foreground",
                collapsed && "sr-only"
              )}
            >
              {label}
            </p>
          )}
          <ul className="space-y-px">
            {items.map((item) => {
              const { href, icon: Icon } = item;
              const itemLabel = getPageName(item, words);
              const current = href === currentHref;
              return (
                <li key={href}>
                  <Link
                    href={href}
                    title={collapsed ? itemLabel : undefined}
                    aria-current={current ? "page" : undefined}
                    className={cn(
                      "flex h-8 items-center gap-2.5 rounded-md px-2.5 outline-none focus-visible:ring-2 focus-visible:ring-ring pointer-coarse:h-11",
                      current
                        ? "bg-primary-soft font-medium text-primary"
                        : "hover:bg-accent"
                    )}
                  >
                    <Icon className="size-4 shrink-0" aria-hidden="true" />
                    <span className={collapsed ? "sr-only" : "truncate"}>
                      {itemLabel}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}
