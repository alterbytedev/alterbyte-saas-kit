import type { Metadata } from "next";
import { Home, Settings, Shield } from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";
import { ButtonLink } from "@/components/ui/button-link";
import {
  Card,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { requireVerifiedAllPermissions } from "@/lib/server/auth";
import { getPermissionsForRoleAsync } from "@/lib/rbac/role-cache";

export const metadata: Metadata = {
  title: "Overview",
  description: "Dashboard",
};

const shortcuts = [
  {
    href: "/dashboard/admin",
    icon: Shield,
    title: "Dashboard admin",
    description: "Manage users, roles and site configuration.",
    permission: "admin:users",
  },
  {
    href: "/dashboard/settings",
    icon: Settings,
    title: "Account settings",
    description: "Change your password and security preferences.",
    permission: "app:account",
  },
  {
    href: "/home",
    icon: Home,
    title: "Home page",
    description: "Open the public site your visitors see.",
    permission: null,
  },
] as const;

export default async function DashboardPage() {
  const user = await requireVerifiedAllPermissions("app:dashboard");
  const permissions = await getPermissionsForRoleAsync(user.role);
  const visible = shortcuts.filter(
    ({ permission }) => !permission || permissions.includes(permission)
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="Welcome to your Dashboard"
        description="The central hub for your SaaS operations."
      />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {visible.map(({ href, icon: Icon, title, description }) => (
          <Card key={href}>
            <CardHeader className="flex-1">
              <CardTitle className="flex items-center gap-2">
                <Icon
                  className="size-4 text-muted-foreground"
                  aria-hidden="true"
                />
                {title}
              </CardTitle>
              <CardDescription>{description}</CardDescription>
            </CardHeader>
            <CardFooter>
              <ButtonLink
                href={href}
                variant="outline"
                aria-label={`Open ${title}`}
              >
                Open
              </ButtonLink>
            </CardFooter>
          </Card>
        ))}
      </div>
    </div>
  );
}
