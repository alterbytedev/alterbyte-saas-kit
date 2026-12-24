import type { Metadata } from "next";
import { Page } from "@/components/layout/Page";
import { requirePageAccess } from "@/lib/server/auth";
import { SignAgreement } from "./SignAgreement";

export const metadata: Metadata = { title: "Signing" };

export default async function SigningPage() {
  await requirePageAccess("/dashboard/samples/signing");

  return (
    <Page width="full" title="Service agreement" description="From Northwind Logistics, for Acme Ltd. Draw your signature or type your name.">
      <SignAgreement />
    </Page>
  );
}
