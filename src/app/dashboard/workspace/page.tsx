import type { Metadata } from "next";
import {
  CreateCompany,
  InviteMember,
  LeaveOrDelete,
  RenameCompany,
} from "@/components/dashboard/workspace/CompanyForms";
import { InviteList, MemberTable } from "@/components/dashboard/workspace/MemberTable";
import { ButtonLink } from "@/components/ui";
import { ContentSection } from "@/components/layout/ContentSection";
import { PageHeader } from "@/components/layout/PageHeader";
import { getPermissionsForRoleAsync } from "@/lib/rbac/role-cache";
import { requirePageAccess } from "@/lib/server/auth";
import { listInvites, listMembers } from "@/lib/server/services/workspace.service";
import { getActiveWorkspace, getMyWorkspaces } from "@/lib/server/workspace";
import { hasWorkspaceRole, WORKSPACE_ROLE_LABELS } from "@/lib/workspace-roles";

export const metadata: Metadata = { title: "Workspace" };

export default async function WorkspacePage() {
  const user = await requirePageAccess("/dashboard/workspace");
  const [workspace, workspaces, permissions] = await Promise.all([
    getActiveWorkspace(user),
    getMyWorkspaces(user.id),
    getPermissionsForRoleAsync(user.role),
  ]);
  const mayManage = permissions.includes("workspace:manage");

  if (workspace.kind === "personal") {
    const company = workspaces.find(({ kind }) => kind === "company");
    return (
      <div className="max-w-4xl space-y-6">
        <PageHeader title="Personal workspace" description="Only you can see what is in here." />
        {company ? (
          <p className="text-muted-foreground">
            To manage {company.name}, switch to it in the top bar.
          </p>
        ) : (
          mayManage && <CreateCompany />
        )}
      </div>
    );
  }

  const isAdmin = mayManage && hasWorkspaceRole(workspace.role, "admin");
  const [members, invites] = await Promise.all([
    listMembers(workspace.id),
    isAdmin ? listInvites(workspace.id) : [],
  ]);

  return (
    <div className="max-w-4xl space-y-6">
      <PageHeader
        title={workspace.name}
        description={`Your role here: ${WORKSPACE_ROLE_LABELS[workspace.role]}`}
        actions={
          isAdmin && (
            <>
              <ButtonLink variant="outline" href="/dashboard/workspace/activity">
                Activity
              </ButtonLink>
              <InviteMember />
            </>
          )
        }
      />
      <ContentSection title="Members">
        <MemberTable
          members={members}
          currentUserId={user.id}
          actor={isAdmin ? workspace.role : undefined}
        />
      </ContentSection>
      {invites.length > 0 && (
        <ContentSection title="Open invitations">
          <InviteList invites={invites} />
        </ContentSection>
      )}
      {isAdmin && <RenameCompany name={workspace.name} />}
      <LeaveOrDelete workspace={workspace} canDelete={mayManage && workspace.role === "owner"} />
    </div>
  );
}
