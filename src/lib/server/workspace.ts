import "server-only";

import { cache } from "react";
import { cookies } from "next/headers";
import { hasWorkspaceRole, type ActiveWorkspace, type WorkspaceRole } from "@/lib/workspace-roles";
import { env } from "@/config/env";
import { listWorkspaces, WorkspaceError } from "./services/workspace.service";

const COOKIE = "workspace";

/** Once per request, however many parts of the page ask. */
export const getMyWorkspaces = cache(listWorkspaces);

/**
 * The workspace this request works in. The cookie only holds a wish. Without
 * one, or for a workspace the person is not in (any more), it is their company,
 * where the shared data is, and else their personal one.
 */
export async function getActiveWorkspace(user: { id: string }): Promise<ActiveWorkspace> {
  const [workspaces, store] = await Promise.all([getMyWorkspaces(user.id), cookies()]);
  const wanted = store.get(COOKIE)?.value;
  return (
    workspaces.find(({ id }) => id === wanted) ??
    workspaces.find(({ kind }) => kind === "company") ??
    workspaces[0]
  );
}

/** For server actions: the active company workspace, if the person has at least this role in it. */
export async function requireCompany(
  user: { id: string },
  role: WorkspaceRole
): Promise<ActiveWorkspace> {
  const workspace = await getActiveWorkspace(user);
  if (workspace.kind !== "company") throw new WorkspaceError("Switch to the company workspace first.");
  if (!hasWorkspaceRole(workspace.role, role)) {
    throw new WorkspaceError("Your role in this workspace does not allow this.");
  }
  return workspace;
}

/** Only in server actions: pages cannot set cookies. */
export async function setActiveWorkspace(id: string): Promise<void> {
  (await cookies()).set(COOKIE, id, {
    httpOnly: true,
    sameSite: "lax",
    secure: env.APP_URL.startsWith("https://"),
    path: "/",
    maxAge: 365 * 24 * 60 * 60,
  });
}
