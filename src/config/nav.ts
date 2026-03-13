import type { LucideIcon } from "lucide-react";
import {
  LayoutDashboard,
  Users,
  ExternalLink,
  FileText,
  Shield,
  Settings,
  Package,
  House,
  Upload,
} from "lucide-react";

export interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  /** Resource name for CRUD (e.g. "customers") - used by scaffold script */
  resource?: string;
  /** Show only for these roles. If omitted, visible to all authenticated users. */
  roles?: string[];
}

export const dashboardNavItems: NavItem[] = [
  { href: "/home", label: "Home", icon: House },
  { href: "/dashboard", label: "Overview", icon: LayoutDashboard },
  { href: "/dashboard/customers", label: "Customers", icon: Users, resource: "customers" },
  { href: "/dashboard/external-data", label: "External Data", icon: ExternalLink },
  { href: "/dashboard/upload", label: "File Upload", icon: Upload },
  { href: "/dashboard/samples/any-user", label: "Samples", icon: FileText },
  { href: "/dashboard/products", label: "Products", icon: Package, resource: "products" },
  { href: "/dashboard/admin", label: "Dashboard Admin", icon: Shield, roles: ["admin"] },
  { href: "/dashboard/settings", label: "Account Settings", icon: Settings },
];
