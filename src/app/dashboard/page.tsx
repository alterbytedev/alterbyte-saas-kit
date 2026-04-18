import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Overview",
  description: "Dashboard",
};

import { requireVerifiedAllPermissions } from "@/lib/server/auth";
import { getPermissionsForRoleAsync } from "@/lib/rbac/role-cache";

export default async function DashboardPage() {
  const user = await requireVerifiedAllPermissions("app:dashboard");
  const userPerms = await getPermissionsForRoleAsync(user.role);
  const canAccessAdmin = userPerms.includes("admin:users");

  return (
    <section className="flex flex-col items-center justify-center min-h-[60vh] bg-background">
      <div className="w-full max-w-2xl px-6 py-12 bg-card rounded-2xl shadow-lg border border-border text-center">
        <h1 className="text-4xl font-bold tracking-tight mb-4 text-foreground">
          Welcome to your Dashboard
        </h1>
        <p className="text-muted-foreground text-lg mb-8">
          The central hub for your SaaS operations.<br />
          Add features with{" "}
          <code className="rounded bg-muted px-1.5 py-0.5 text-sm font-mono text-foreground">
            npm run generate:resource
          </code>
          , manage users from admin, and tune your account here.
        </p>
        <div className="flex flex-wrap gap-4 justify-center">
          <a
            className="inline-flex items-center px-5 py-2.5 bg-primary text-primary-foreground font-medium rounded-lg transition hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            href="/home"
          >
            Home
          </a>
          <a
            className="inline-flex items-center px-5 py-2.5 bg-secondary text-secondary-foreground font-medium rounded-lg transition hover:bg-secondary/90"
            href="/dashboard/settings"
          >
            Account settings
          </a>
          {canAccessAdmin && (
            <a
              className="inline-flex items-center px-5 py-2.5 border border-border text-muted-foreground rounded-lg hover:bg-muted transition"
              href="/dashboard/admin"
            >
              Dashboard admin
            </a>
          )}
        </div>
      </div>
    </section>
  );
}
