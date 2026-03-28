"use client";

import { AdminSiteConfig } from "./AdminSiteConfig";
import { AdminUserTable } from "./AdminUserTable";
import type { SiteConfig, UserSummary } from "@/lib/types";

interface AdminPageClientProps {
  users: UserSummary[];
  siteConfig: SiteConfig;
  currentUserId: string;
  canManageSite: boolean;
}

export function AdminPageClient({
  users,
  siteConfig,
  currentUserId,
  canManageSite,
}: AdminPageClientProps) {
  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold">Dashboard admin</h1>
        <p className="text-muted-foreground mt-1">
          {canManageSite
            ? "Manage users and site-wide configuration."
            : "Manage users. Site-wide configuration is limited to administrators."}
        </p>
      </div>

      {canManageSite ? <AdminSiteConfig siteConfig={siteConfig} /> : null}

      <AdminUserTable users={users} currentUserId={currentUserId} />
    </div>
  );
}
