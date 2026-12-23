import type { ReactNode } from "react";
import { cookies } from "next/headers";
import { SIGNED_IN_COOKIE } from "@/lib/workspace-roles";
import { requireVerifiedAuth } from "@/lib/server/auth";
import { getPermissionsForRoleAsync } from "@/lib/rbac/role-cache";
import { Sidebar, Navbar } from "@/components/layout";
import { QueryProvider } from "@/components/providers/query-provider";
import { InvitesForMe } from "@/components/dashboard/workspace/InvitesForMe";
import { listNotifications } from "@/lib/server/services/notification.service";
import { listInvitesFor } from "@/lib/server/services/workspace.service";
import { getActiveWorkspace, getMyWorkspaces } from "@/lib/server/workspace";
import { DashboardToasts } from "@/components/dashboard/DashboardToasts";
import { Suspense } from "react";

export default async function DashboardLayout({
  children,
}: {
  children: ReactNode;
}) {
  const user = await requireVerifiedAuth();
  const [userPermissions, workspaces, activeWorkspace, invites, notifications] = await Promise.all([
    getPermissionsForRoleAsync(user.role),
    getMyWorkspaces(user.id),
    getActiveWorkspace(user),
    listInvitesFor(user.email),
    listNotifications(user.id),
  ]);

  const justSignedIn = (await cookies()).has(SIGNED_IN_COOKIE);

  return (
    <div className="flex min-h-screen">
      <Suspense>
        <DashboardToasts />
      </Suspense>
      <Sidebar userPermissions={userPermissions} />
      <div className="flex min-w-0 flex-1 flex-col">
        <Navbar
          user={user}
          userPermissions={userPermissions}
          workspaces={workspaces}
          activeWorkspace={activeWorkspace}
          justSignedIn={justSignedIn}
          // Dates as text, the same as from the API.
          notifications={notifications.map((row) => ({ ...row, createdAt: row.createdAt.toISOString() }))}
        />
        <main className="w-full max-w-400 flex-1 p-4 md:px-5 print:p-0">
          <InvitesForMe invites={invites} />
          {/* A new workspace starts the page again: nothing fetched or typed for the old one stays. */}
          <QueryProvider key={activeWorkspace.id}>{children}</QueryProvider>
        </main>
      </div>
    </div>
  );
}
