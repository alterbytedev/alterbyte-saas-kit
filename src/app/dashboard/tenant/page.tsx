import type { Metadata } from "next";
import { InviteMember, LeaveTenant, RenameTenant } from "@/components/dashboard/tenant/TenantForms";
import { InviteList, MemberTable } from "@/components/dashboard/tenant/MemberTable";
import { RoleGuide } from "@/components/dashboard/tenant/RoleGuide";
import { ButtonLink } from "@/components/ui";
import { ContentSection } from "@/components/layout/ContentSection";
import { PageHeader } from "@/components/layout/PageHeader";
import { requirePageAccess } from "@/lib/server/auth";
import { getPermissions } from "@/lib/server/permissions";
import { readRoleLevels } from "@/lib/server/services/role.service";
import { listInvites, listMembers } from "@/lib/server/services/tenant.service";
import { readTenantWords } from "@/lib/server/site-config";
import { getActiveTenant } from "@/lib/server/tenant";
import { isTenantAdmin } from "@/lib/rbac";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await readTenantWords()).page };
}

export default async function TenantPage() {
  const user = await requirePageAccess("/dashboard/tenant");
  const [tenant, permissions, levels, words] = await Promise.all([
    getActiveTenant(user),
    getPermissions(user),
    readRoleLevels(),
    readTenantWords(),
  ]);
  const canManage = permissions.includes("tenant:manage");
  const [members, invites] = await Promise.all([
    listMembers(tenant.id),
    canManage ? listInvites(tenant.id) : [],
  ]);

  return (
    <div className="max-w-4xl space-y-6">
      <PageHeader
        title={words.multiTenant ? tenant.name : words.page}
        description={`Your role here: ${words.roles[tenant.role]}`}
        actions={
          <>
            {permissions.includes("tenant:activity") && (
              <ButtonLink variant="outline" href="/dashboard/tenant/activity">
                Activity
              </ButtonLink>
            )}
            {canManage && <InviteMember actor={tenant.role} />}
          </>
        }
      />
      <ContentSection title="Members">
        <MemberTable members={members} currentUserId={user.id} actor={tenant.role} canManage={canManage} />
      </ContentSection>
      {invites.length > 0 && (
        <ContentSection title="Open invitations">
          <InviteList invites={invites} />
        </ContentSection>
      )}
      <ContentSection
        title="What each role can do"
        description={isTenantAdmin(tenant.role) ? undefined : "Need another role? Ask an admin in the list above."}
      >
        <RoleGuide words={words} levels={levels} current={tenant.role} />
      </ContentSection>
      {canManage && words.multiTenant && <RenameTenant name={tenant.name} />}
      {words.multiTenant && <LeaveTenant name={tenant.name} />}
    </div>
  );
}
