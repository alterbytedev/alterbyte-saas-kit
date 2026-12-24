"use client";

import { usePathname } from "next/navigation";
import { ChevronRight } from "lucide-react";
import { useTenantWords } from "@/components/providers/tenant-words-provider";
import { dashboardNav, getCurrentNav } from "@/config/nav";
import { getPageName } from "@/lib/tenant-words";

/** Where the user is, read from the menu in `config/nav.ts`. */
export function Breadcrumb() {
  const words = useTenantWords();
  const current = getCurrentNav(dashboardNav, usePathname());
  if (!current) return null;

  return (
    <p className="flex min-w-0 items-center gap-1.5 text-muted-foreground">
      {current.section && (
        <>
          <span className="max-sm:hidden">{current.section}</span>
          <ChevronRight className="size-3.5 max-sm:hidden" aria-hidden="true" />
        </>
      )}
      <span className="truncate text-foreground">{getPageName(current.item, words)}</span>
    </p>
  );
}
