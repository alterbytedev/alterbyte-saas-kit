import type { Metadata } from "next";
import { PageHeader } from "@/components/layout/PageHeader";
import { requirePageAccess } from "@/lib/server/auth";
import { SignAgreement } from "./SignAgreement";

export const metadata: Metadata = { title: "Signing" };

export default async function SigningPage() {
  await requirePageAccess("/dashboard/samples/signing");

  return (
    <div className="space-y-4">
      <PageHeader title="Service agreement" description="From Northwind Logistics, for Acme Ltd. Draw your signature or type your name." />
      <SignAgreement />
    </div>
  );
}
