"use client";

import { PageHeader } from "@/components/layout/PageHeader";
import { AdminSiteConfig } from "./AdminSiteConfig";
import { AdminUserTable } from "./AdminUserTable";
import { AdminRolesPanel } from "./AdminRolesPanel";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui";
import type { RoleSummary, SiteConfig, UserSummary } from "@/lib/types";

interface AdminPageClientProps {
  users: UserSummary[];
  roles: RoleSummary[];
  siteConfig: SiteConfig;
  currentUserId: string;
  canManageSite: boolean;
}

export function AdminPageClient({
  users,
  roles,
  siteConfig,
  currentUserId,
  canManageSite,
}: AdminPageClientProps) {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Dashboard admin"
        description={
          canManageSite
            ? "Manage users, roles, and site-wide configuration."
            : "Manage users. Roles and site configuration are limited to administrators."
        }
      />

      <Tabs defaultValue="users">
        <TabsList className="max-sm:w-full">
          <TabsTrigger value="users">Users</TabsTrigger>
          {canManageSite && <TabsTrigger value="roles">Roles</TabsTrigger>}
          {canManageSite && <TabsTrigger value="site">Site Config</TabsTrigger>}
        </TabsList>

        <TabsContent value="users" className="mt-4">
          <AdminUserTable
            users={users}
            currentUserId={currentUserId}
            availableRoles={roles}
          />
        </TabsContent>

        {canManageSite && (
          <TabsContent value="roles" className="mt-4">
            <AdminRolesPanel roles={roles} />
          </TabsContent>
        )}

        {canManageSite && (
          <TabsContent value="site" className="mt-4">
            <AdminSiteConfig siteConfig={siteConfig} />
          </TabsContent>
        )}
      </Tabs>
    </div>
  );
}
