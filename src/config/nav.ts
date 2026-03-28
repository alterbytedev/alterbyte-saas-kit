import type { LucideIcon } from "lucide-react";
import { LayoutDashboard, Shield, Settings, House } from "lucide-react";

export interface NavItem {
  href?: string;
  label: string;
  icon: LucideIcon;
  resource?: string;
  roles?: string[];
  children?: NavItem[];
}

export const dashboardNavItems: NavItem[] = [
  { href: "/home", label: "Home", icon: House },
  { href: "/dashboard", label: "Overview", icon: LayoutDashboard },
  { href: "/dashboard/admin", label: "Dashboard Admin", icon: Shield, roles: ["admin"] },
  { href: "/dashboard/settings", label: "Account Settings", icon: Settings },
];
