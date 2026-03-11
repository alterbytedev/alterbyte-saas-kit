import React from "react";

import type { ReactNode } from "react";
import { requireAuth } from "../../lib/server/auth";
import { Sidebar } from "../../components/layout/Sidebar";
import { Navbar } from "../../components/layout/Navbar";

export default async function DashboardLayout({
  children,
}: {
  children: ReactNode;
}) {
  const user = await requireAuth();

  return (
    <div className="flex min-h-screen">
      <Sidebar userRole={user.role} />
      <div className="flex flex-1 flex-col">
        <Navbar user={user} />
        <main className="flex-1 p-6">{children}</main>
      </div>
    </div>
  );
}
