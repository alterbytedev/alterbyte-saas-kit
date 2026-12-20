import type { Metadata } from "next";
import { AdminAddUser } from "@/components/dashboard/AdminAddUser";
import { AdminUserTable } from "@/components/dashboard/AdminUserTable";
import { PageHeader } from "@/components/layout/PageHeader";
import { canManage } from "@/lib/rbac";
import { getAdminData } from "@/lib/server/admin-actions";
import { requirePageAccess } from "@/lib/server/auth";

export const metadata: Metadata = { title: "Users" };

export default async function UsersPage() {
  await requirePageAccess("/dashboard/admin");
  const { users, roles, currentUser } = await getAdminData();

  return (
    <div className="space-y-4">
      <PageHeader
        title="Users"
        description="People who can sign in and what they can do."
        actions={<AdminAddUser availableRoles={roles.filter((role) => canManage(currentUser.permissions, role.permissions))} />}
      />
      <AdminUserTable
        users={users}
        currentUser={currentUser}
        availableRoles={roles}
      />
    </div>
  );
}
