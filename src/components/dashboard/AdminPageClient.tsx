"use client";

import { useState } from "react";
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
  users: initialUsers,
  roles,
  siteConfig,
  currentUserId,
  canManageSite,
}: AdminPageClientProps) {
  const [users, setUsers] = useState(initialUsers);

  function handleRoleChange(userId: string, newRole: string) {
    setUsers((prev) =>
      prev.map((u) => (u.id === userId ? { ...u, role: newRole } : u))
    );
  }

  function handleUserAdded(user: UserSummary) {
    setUsers((prev) => [...prev, user].sort((a, b) => a.email.localeCompare(b.email)));
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Dashboard admin</h1>
        <p className="text-muted-foreground mt-1">
          {canManageSite
            ? "Manage users, roles, and site-wide configuration."
            : "Manage users. Roles and site configuration are limited to administrators."}
        </p>
      </div>

      <Tabs defaultValue="users">
        <TabsList>
          <TabsTrigger value="users">Users</TabsTrigger>
          {canManageSite && <TabsTrigger value="roles">Roles</TabsTrigger>}
          {canManageSite && <TabsTrigger value="site">Site Config</TabsTrigger>}
        </TabsList>

        <TabsContent value="users" className="mt-4">
          <AdminUserTable
            users={users}
            currentUserId={currentUserId}
            availableRoles={roles}
            onRoleChange={handleRoleChange}
            onUserAdded={handleUserAdded}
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
