"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import {
  LayoutDashboard,
  Users,
  ExternalLink,
  FileText,
  ChevronLeft,
  ChevronRight,
  Shield,
  Settings,
} from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui";

interface SidebarProps {
  userRole?: string;
}

const baseNavItems = [
  { href: "/dashboard", label: "Overview", icon: LayoutDashboard },
  { href: "/dashboard/customers", label: "Customers", icon: Users },
  { href: "/dashboard/external-data", label: "External Data", icon: ExternalLink },
  { href: "/dashboard/samples/any-user", label: "Samples", icon: FileText },
];

const adminNavItem = { href: "/dashboard/admin", label: "Administrator", icon: Shield };
const settingsNavItem = { href: "/dashboard/settings", label: "Settings", icon: Settings };

export function Sidebar({ userRole }: SidebarProps) {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);

  return (
    <aside
      className={cn(
        "flex flex-col border-r border-border bg-card transition-all duration-200",
        collapsed ? "w-16" : "w-56"
      )}
    >
      <div className="flex h-14 items-center justify-between px-4 border-b border-border">
        {!collapsed && (
          <Link href="/dashboard" className="font-semibold text-foreground">
            Dashboard
          </Link>
        )}
        <Button
          variant="ghost"
          size="icon-xs"
          onClick={() => setCollapsed(!collapsed)}
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
        >
          {collapsed ? (
            <ChevronRight className="size-4" />
          ) : (
            <ChevronLeft className="size-4" />
          )}
        </Button>
      </div>
      <nav className="flex-1 space-y-1 p-3">
        {[
          ...baseNavItems,
          ...(userRole === "admin" ? [adminNavItem] : []),
          settingsNavItem,
        ].map((item) => {
          const Icon = item.icon;
          const isActive = pathname === item.href || pathname.startsWith(item.href + "/");
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                isActive
                  ? "bg-muted text-foreground"
                  : "text-muted-foreground hover:bg-muted/50 hover:text-foreground"
              )}
            >
              <Icon className="size-4 shrink-0" />
              {!collapsed && <span>{item.label}</span>}
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}
