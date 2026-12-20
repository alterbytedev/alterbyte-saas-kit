import type { ReactNode } from "react";
import { requireVerifiedAuth } from "@/lib/server/auth";
import { getPermissionsForRoleAsync } from "@/lib/rbac/role-cache";
import { Sidebar, Navbar } from "@/components/layout";
import { DashboardToasts } from "@/components/dashboard/DashboardToasts";
import { Suspense } from "react";

export default async function DashboardLayout({
  children,
}: {
  children: ReactNode;
}) {
  const user = await requireVerifiedAuth();
  const userPermissions = await getPermissionsForRoleAsync(user.role);

  return (
    <div className="flex min-h-screen">
      <Suspense>
        <DashboardToasts />
      </Suspense>
      <Sidebar userPermissions={userPermissions} />
      <div className="flex min-w-0 flex-1 flex-col">
        <Navbar user={user} userPermissions={userPermissions} />
        <main className="w-full max-w-400 flex-1 p-4 md:px-5">
          {children}
        </main>
      </div>
    </div>
  );
}
