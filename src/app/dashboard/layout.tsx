import type { ReactNode } from "react";
import { requireVerifiedAuth } from "@/lib/server/auth";
import { Sidebar, Navbar } from "@/components/layout";
import { DashboardToasts } from "@/components/dashboard/DashboardToasts";
import { Suspense } from "react";

export default async function DashboardLayout({
  children,
}: {
  children: ReactNode;
}) {
  const user = await requireVerifiedAuth();

  return (
    <div className="flex min-h-screen">
      <Suspense>
        <DashboardToasts />
      </Suspense>
      <Sidebar userRole={user.role} />
      <div className="flex flex-1 flex-col">
        <Navbar user={user} />
        <main className="flex-1 p-6">{children}</main>
      </div>
    </div>
  );
}
