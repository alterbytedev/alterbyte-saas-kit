import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { WELCOME_PATH } from "@/config/auth-paths";
import { isImpersonated, requireVerifiedAuth } from "@/lib/server/auth";
import { getPermissions } from "@/lib/server/permissions";
import { Sidebar, Navbar } from "@/components/layout";
import { QueryProvider } from "@/components/providers/query-provider";
import { TenantWordsProvider } from "@/components/providers/tenant-words-provider";
import { InvitesForMe } from "@/components/dashboard/tenant/InvitesForMe";
import { listNotifications } from "@/lib/server/services/notification.service";
import { listInvitesFor } from "@/lib/server/services/tenant.service";
import { isMultiTenant } from "@/lib/server/site-config";
import { findTenant } from "@/lib/server/tenant";
import { DashboardToasts } from "@/components/dashboard/DashboardToasts";
import { Suspense } from "react";
import { ImpersonationBanner } from "@/components/dashboard/ImpersonationBanner";

export default async function DashboardLayout({
  children,
}: {
  children: ReactNode;
}) {
  const user = await requireVerifiedAuth();
  // At the same time: every page of the dashboard waits for this.
  const [tenant, userPermissions, invites, notifications, multiTenant, impersonated] = await Promise.all([
    findTenant(user.id),
    getPermissions(user),
    listInvitesFor(user.email),
    listNotifications(user.id),
    isMultiTenant(),
    isImpersonated(),
  ]);
  if (!tenant && !user.superAdmin) redirect(WELCOME_PATH);

  return (
    <TenantWordsProvider multiTenant={multiTenant}>
      {/* Another tenant starts all of it again: nothing fetched or typed for the old one stays.
          Around the bell too, so a page can tell it that there is news. */}
      <QueryProvider key={tenant?.id ?? "none"}>
        <div className="flex min-h-screen">
          <Suspense>
            <DashboardToasts />
          </Suspense>
          <Sidebar userPermissions={userPermissions} />
          <div className="flex min-w-0 flex-1 flex-col">
            <Navbar
              user={user}
              userPermissions={userPermissions}
              tenant={tenant}
              // Dates as text, the same as from the API.
              notifications={notifications.map((row) => ({ ...row, createdAt: row.createdAt.toISOString() }))}
            />
            <main className="w-full max-w-400 flex-1 p-4 md:px-5 print:p-0">
              {impersonated && <ImpersonationBanner email={user.email} />}
              <InvitesForMe invites={invites} current={tenant?.name} />
              {children}
            </main>
          </div>
        </div>
      </QueryProvider>
    </TenantWordsProvider>
  );
}
