import type { Metadata } from "next";
import { PageHeader } from "@/components/layout/PageHeader";
import { requirePageAccess } from "@/lib/server/auth";
import { Plans } from "./Plans";

export const metadata: Metadata = { title: "Pricing" };

export default async function PricingPage() {
  await requirePageAccess("/dashboard/samples/pricing");

  return (
    <div className="max-w-5xl space-y-6">
      <PageHeader title="Choose a plan" description="You can change or stop at the end of each period." />
      <Plans />
    </div>
  );
}
