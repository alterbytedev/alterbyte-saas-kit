/** Roles inside one workspace, from most to least. Not the roles of the app, see `src/lib/rbac`. */
export const WORKSPACE_ROLES = ["owner", "admin", "member"] as const;

export type WorkspaceRole = (typeof WORKSPACE_ROLES)[number];

export const WORKSPACE_ROLE_LABELS: Record<WorkspaceRole, string> = {
  owner: "Owner",
  admin: "Admin",
  member: "Member",
};

/** The workspace that a request works in. */
export interface ActiveWorkspace {
  id: string;
  name: string;
  kind: "personal" | "company";
  role: WorkspaceRole;
}

export interface WorkspaceMemberRow {
  id: string;
  name: string;
  email: string;
  role: WorkspaceRole;
}

/** An invitation as the invited person sees it. */
export interface InviteForMe {
  id: string;
  role: WorkspaceRole;
  workspaceName: string;
}

export function hasWorkspaceRole(role: WorkspaceRole, needed: WorkspaceRole): boolean {
  return WORKSPACE_ROLES.indexOf(role) <= WORKSPACE_ROLES.indexOf(needed);
}

/** Owners may change everyone. Admins may only remove members. */
export function canRemoveMember(actor: WorkspaceRole, target: WorkspaceRole): boolean {
  return actor === "owner" || (actor === "admin" && target === "member");
}

/** Set at sign-in and removed by the browser once the person has seen which workspace they are in. */
export const SIGNED_IN_COOKIE = "signed-in";
