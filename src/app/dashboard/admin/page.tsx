import type { Metadata } from "next";
import { AdminAddUser } from "@/components/dashboard/AdminAddUser";
import { AdminUserTable } from "@/components/dashboard/AdminUserTable";
import { PageHeader } from "@/components/layout/PageHeader";
import { getAdminData } from "@/lib/server/admin-actions";

export const metadata: Metadata = { title: "Users" };

export default async function UsersPage() {
  const { users, roles, currentUserId } = await getAdminData();

  return (
    <div className="space-y-4">
      <PageHeader
        title="Users"
        description="People who can sign in and what they can do."
        actions={<AdminAddUser availableRoles={roles} />}
      />
      <AdminUserTable
        users={users}
        currentUserId={currentUserId}
        availableRoles={roles}
      />
    </div>
  );
}
