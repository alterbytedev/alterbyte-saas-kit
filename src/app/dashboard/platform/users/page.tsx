import type { Metadata } from "next";
import { AddUser } from "@/components/dashboard/platform/AddUser";
import { UserTable } from "@/components/dashboard/platform/UserTable";
import { Page } from "@/components/layout/Page";
import { requirePageAccess } from "@/lib/server/auth";

export const metadata: Metadata = { title: "Users" };

export default async function UsersPage() {
  const user = await requirePageAccess("/dashboard/platform/users");

  return (
    <Page
      width="full"
      title="Users"
      description="Everyone with an account, and their role."
      actions={<AddUser />}
    >
      <UserTable currentUserId={user.id} />
    </Page>
  );
}
