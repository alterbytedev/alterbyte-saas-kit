import { getAdminData } from "@/lib/server/admin-actions";
import { AdminPageClient } from "@/components/dashboard/AdminPageClient";

export default async function AdminPage() {
  const data = await getAdminData();

  return (
    <AdminPageClient
      users={data.users}
      roles={data.roles}
      siteConfig={data.siteConfig}
      currentUserId={data.currentUserId}
      canManageSite={data.canManageSite}
    />
  );
}
