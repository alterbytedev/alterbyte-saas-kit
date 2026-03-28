import type { LucideIcon } from "lucide-react";
import type { Role } from "@/lib/validation/user";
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
  Layers,
} from "lucide-react";

export interface NavItem {
  href?: string;
  label: string;
  icon: LucideIcon;
  /** Resource name for CRUD (e.g. "customers") - used by scaffold script */
  resource?: string;
  /** Show only for these roles. If omitted, visible to all authenticated users. */
  roles?: Role[];
  /** Nested nav items (used for groups such as example features) */
  children?: NavItem[];
}

export const dashboardNavItems: NavItem[] = [
  
  { href: "/dashboard", label: "Overview", icon: LayoutDashboard },
  {
    label: "Example Features",
    icon: Layers,
    children: [
      {
        href: "/dashboard/example-features/customers",
        label: "Customers",
        icon: Users,
        resource: "customers",
      },
      {
        href: "/dashboard/example-features/products",
        label: "Products",
        icon: Package,
        resource: "products",
      },
      {
        href: "/dashboard/example-features/external-data",
        label: "External Data",
        icon: ExternalLink,
      },
      {
        href: "/dashboard/example-features/upload",
        label: "File Upload",
        icon: Upload,
      },
      {
        href: "/dashboard/example-features/samples/any-user",
        label: "Samples",
        icon: FileText,
      },
    ],
  },
  { href: "/dashboard/admin", label: "Dashboard Admin", icon: Shield, roles: ["admin"] },
  { href: "/dashboard/settings", label: "Account Settings", icon: Settings },
  { href: "/Back to Homepage", label: "Home", icon: House },
];
