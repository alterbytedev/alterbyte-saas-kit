import type { ReactNode } from "react";
import { requireAuth } from "@/lib/server/auth";
import { Sidebar, Navbar } from "@/components/layout";
import { VerifyEmailBanner } from "@/components/dashboard/VerifyEmailBanner";
import { DashboardToasts } from "@/components/dashboard/DashboardToasts";
import { Suspense } from "react";

export default async function DashboardLayout({
  children,
}: {
  children: ReactNode;
}) {
  const user = await requireAuth();

  return (
    <div className="flex min-h-screen">
      <Suspense>
        <DashboardToasts />
      </Suspense>
      <Sidebar userRole={user.role} />
      <div className="flex flex-1 flex-col">
        {!user.emailVerified && <VerifyEmailBanner />}
        <Navbar user={user} />
        <main className="flex-1 p-6">{children}</main>
      </div>
    </div>
  );
}
