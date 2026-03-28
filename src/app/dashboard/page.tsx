import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Overview",
  description: "Dashboard",
};

import { requireRole } from "@/lib/server/auth";


export default async function DashboardPage() {
  const user = await requireRole(["editor", "admin","user"]);
  return (
    <div>
      <h1 className="text-2xl font-semibold tracking-tight">Hello world</h1>
    </div>
  );
}
