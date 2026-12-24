"use client";

import { useState } from "react";
import { PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { Button } from "@/components/ui";
import type { Permission } from "@/lib/rbac";
import { cn } from "@/lib/utils";
import { Brand } from "./Brand";
import { SidebarNav } from "./SidebarNav";

interface SidebarProps {
  userPermissions: readonly Permission[];
}

/** Desktop sidebar. Below `md` the Navbar shows the same menu in a panel. */
export function Sidebar({ userPermissions }: SidebarProps) {
  const [collapsed, setCollapsed] = useState(false);

  return (
    <aside
      aria-label="Sidebar"
      className={cn(
        "sticky top-0 hidden h-dvh shrink-0 flex-col border-r border-border bg-sidebar transition-[width] duration-200 md:flex print:hidden",
        collapsed ? "w-13" : "w-58"
      )}
    >
      <div
        className={cn(
          "flex h-12 shrink-0 items-center border-b border-border px-2.5 pl-5",
          collapsed ? "justify-center px-0 pl-0" : "justify-between"
        )}
      >
        {!collapsed && (
          <Brand href="/dashboard" />
        )}
        <Button
          variant="ghost"
          size="icon-sm"
          onClick={() => setCollapsed(!collapsed)}
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
        >
          {collapsed ? <PanelLeftOpen /> : <PanelLeftClose />}
        </Button>
      </div>
      <SidebarNav userPermissions={userPermissions} collapsed={collapsed} />
    </aside>
  );
}
