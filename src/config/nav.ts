import type { LucideIcon } from "lucide-react";
import { LayoutDashboard, Shield, Settings, SendToBack,Lock } from "lucide-react";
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
    { href: "/dashboard/protected-example", label: "Example Protected (free to delete)", icon: Lock },
  ],
}
];
