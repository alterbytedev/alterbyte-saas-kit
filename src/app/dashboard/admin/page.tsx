import type { Metadata } from "next";
import { AdminAddUser } from "@/components/dashboard/AdminAddUser";
import { AdminUserTable } from "@/components/dashboard/AdminUserTable";
import { PageHeader } from "@/components/layout/PageHeader";
import { canManage } from "@/lib/rbac";
import { getPermissionsForRoleAsync } from "@/lib/rbac/role-cache";
import { requirePageAccess } from "@/lib/server/auth";
import { getRolesWithCounts } from "@/lib/server/services/role.service";

export const metadata: Metadata = { title: "Users" };

export default async function UsersPage() {
  const user = await requirePageAccess("/dashboard/admin");
  const [roles, permissions] = await Promise.all([getRolesWithCounts(), getPermissionsForRoleAsync(user.role)]);
  const currentUser = { id: user.id, permissions };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Users"
        description="People who can sign in and what they can do."
        actions={<AdminAddUser availableRoles={roles.filter((role) => canManage(currentUser.permissions, role.permissions))} />}
      />
      <AdminUserTable
        currentUser={currentUser}
        availableRoles={roles}
      />
    </div>
  );
}
