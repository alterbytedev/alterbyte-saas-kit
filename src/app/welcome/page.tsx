import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthPageLayout } from "@/components/auth/auth-page-layout";
import { SignOutButton } from "@/components/auth/sign-out-button";
import { InvitesForMe } from "@/components/dashboard/tenant/InvitesForMe";
import { TenantWordsProvider } from "@/components/providers/tenant-words-provider";
import { requireVerifiedAuth } from "@/lib/server/auth";
import { listInvitesFor } from "@/lib/server/services/tenant.service";
import { isMultiTenant } from "@/lib/server/site-config";
import { findTenant } from "@/lib/server/tenant";

export const metadata: Metadata = { title: "Welcome" };

/** For someone who is in no tenant: answer an invitation, or read how to get one. */
export default async function WelcomePage() {
  const user = await requireVerifiedAuth();
  if (user.superAdmin || (await findTenant(user.id))) redirect("/dashboard");
  const invites = await listInvitesFor(user.email);

  return (
    <AuthPageLayout
      title={invites.length > 0 ? "You are invited" : "Waiting for an invitation"}
      description={
        invites.length > 0
          ? "Accept to start working."
          : `Your account is ready, but you were not added yet. Ask the admin of your team to invite ${user.email}, then open this page again.`
      }
      footer={
        <div className="flex items-center justify-between gap-2 text-muted-foreground">
          <p className="min-w-0 truncate">{user.email}</p>
          <SignOutButton />
        </div>
      }
    >
      {invites.length > 0 && (
        <TenantWordsProvider multiTenant={await isMultiTenant()}>
          <InvitesForMe invites={invites} />
        </TenantWordsProvider>
      )}
    </AuthPageLayout>
  );
}
