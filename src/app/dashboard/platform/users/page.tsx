import type { Metadata } from "next";
import { AddUser } from "@/components/dashboard/platform/AddUser";
import { UserTable } from "@/components/dashboard/platform/UserTable";
import { PageHeader } from "@/components/layout/PageHeader";
import { requirePageAccess } from "@/lib/server/auth";

export const metadata: Metadata = { title: "Users" };

export default async function UsersPage() {
  const user = await requirePageAccess("/dashboard/platform/users");

  return (
    <div className="space-y-4">
      <PageHeader
        title="Users"
        description="Everyone with an account, and the tenant they are in."
        actions={<AddUser />}
      />
      <UserTable currentUserId={user.id} />
    </div>
  );
}
