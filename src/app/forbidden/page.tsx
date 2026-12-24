import type { Metadata } from "next";
import { AuthPageLayout } from "@/components/auth/auth-page-layout";
import { ButtonLink } from "@/components/ui/button-link";
import { getAuthUser } from "@/lib/server/auth";
import { listMembers } from "@/lib/server/services/tenant.service";
import { readTenantWords } from "@/lib/server/site-config";
import { findTenant } from "@/lib/server/tenant";
import { isTenantAdmin } from "@/lib/rbac";

export const metadata: Metadata = {
  title: "Forbidden",
  description: "You do not have permission to access this page.",
};

/** Says which role the person has, and who can change it. */
async function explain(): Promise<string> {
  const user = await getAuthUser();
  const tenant = user && (await findTenant(user.id));
  if (!tenant) return "Your account does not have access to it.";
  if (user.superAdmin || isTenantAdmin(tenant.role)) return "It is only for the people who run this site.";
  const admins = (await listMembers(tenant.id)).filter(({ role }) => isTenantAdmin(role)).map(({ email }) => email);
  const { roles } = await readTenantWords();
  return `Your role is ${roles[tenant.rank]}, and it does not include this page. To get another role, ask an admin: ${admins.join(", ")}.`;
}

export default async function ForbiddenPage() {
  return (
    <AuthPageLayout
      title="You can't open this page"
      description={await explain()}
      footer={
        <ButtonLink href="/dashboard" className="w-full">
          Back to dashboard
        </ButtonLink>
      }
    />
  );
}
