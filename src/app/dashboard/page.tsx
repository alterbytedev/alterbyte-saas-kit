import type { Metadata } from "next";
import { prisma } from "@/lib/server/prisma";
import { MetricCard } from "@/components/dashboard/MetricCard";
import { ActivityTable } from "@/components/dashboard/ActivityTable";
import { formatRelativeTime } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Overview",
  description: "Dashboard overview and recent activity",
};

export default async function DashboardPage() {
  const [customerCount, userCount, recentCustomers] = await Promise.all([
    prisma.customer.count(),
    prisma.user.count(),
    prisma.customer.findMany({
      take: 5,
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        name: true,
        createdAt: true,
      },
    }),
  ]);

  const activityItems = recentCustomers.map((c) => ({
    id: c.id,
    name: c.name,
    action: "Customer created",
    time: formatRelativeTime(c.createdAt),
  }));

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Overview</h1>
        <p className="mt-1 text-muted-foreground">
          Welcome to your dashboard. Here&apos;s what&apos;s happening.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <MetricCard
          title="Total Customers"
          value={customerCount}
          description="All time"
        />
        <MetricCard
          title="Active Users"
          value={userCount}
          description="Registered users"
        />
        <MetricCard
          title="Pending Approvals"
          value={0}
          description="Awaiting action"
        />
      </div>

      <div className="space-y-4">
        <h2 className="text-lg font-semibold">Recent Activity</h2>
        {activityItems.length > 0 ? (
          <ActivityTable items={activityItems} />
        ) : (
          <div className="rounded-xl border border-border p-12 text-center text-muted-foreground">
            No recent activity yet.
          </div>
        )}
      </div>
    </div>
  );
}
