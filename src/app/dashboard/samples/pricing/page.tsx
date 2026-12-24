import type { Metadata } from "next";
import { Page } from "@/components/layout/Page";
import { requirePageAccess } from "@/lib/server/auth";
import { Plans } from "./Plans";

export const metadata: Metadata = { title: "Pricing" };

export default async function PricingPage() {
  await requirePageAccess("/dashboard/samples/pricing");

  return (
    <Page title="Choose a plan" description="You can change or stop at the end of each period.">
      <Plans />
    </Page>
  );
}
