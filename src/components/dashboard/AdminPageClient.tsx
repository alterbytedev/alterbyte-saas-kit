"use client";

import { AdminSiteConfig } from "./AdminSiteConfig";
import { AdminUserTable } from "./AdminUserTable";
import type { SiteConfig, UserSummary } from "@/lib/types";

interface AdminPageClientProps {
  users: UserSummary[];
  siteConfig: SiteConfig;
  currentUserId: string;
}

export function AdminPageClient({
  users,
  siteConfig,
  currentUserId,
}: AdminPageClientProps) {
  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold">Administrator</h1>
        <p className="text-muted-foreground mt-1">
          Manage users and dashboard configuration.
        </p>
      </div>

      <AdminSiteConfig siteConfig={siteConfig} />

      <AdminUserTable users={users} currentUserId={currentUserId} />
    </div>
  );
}
