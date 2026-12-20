"use client";

import { useState } from "react";
import { PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { Button, Link } from "@/components/ui";
import { siteConfig } from "@/config/site";
import type { Permission } from "@/lib/rbac";
import { cn } from "@/lib/utils";
import { SidebarNav } from "./SidebarNav";

interface SidebarProps {
  userPermissions: readonly Permission[];
}

/** Desktop sidebar. Below `md` the Navbar shows the same menu in a panel. */
export function Sidebar({ userPermissions }: SidebarProps) {
  const [collapsed, setCollapsed] = useState(false);

  return (
    <aside
      className={cn(
        "sticky top-0 hidden h-dvh shrink-0 flex-col border-r border-border bg-card transition-[width] duration-200 md:flex",
        collapsed ? "w-16" : "w-60"
      )}
    >
      <div
        className={cn(
          "flex h-14 shrink-0 items-center border-b border-border px-4",
          collapsed ? "justify-center" : "justify-between"
        )}
      >
        {!collapsed && (
          <Link href="/dashboard" className="truncate font-semibold">
            {siteConfig.name}
          </Link>
        )}
        <Button
          variant="ghost"
          size="icon"
          onClick={() => setCollapsed(!collapsed)}
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
        >
          {collapsed ? <PanelLeftOpen /> : <PanelLeftClose />}
        </Button>
      </div>
      <SidebarNav
        userPermissions={userPermissions}
        collapsed={collapsed}
        onExpand={() => setCollapsed(false)}
      />
    </aside>
  );
}
