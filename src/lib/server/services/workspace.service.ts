import "server-only";

import type { Prisma } from "@/generated/prisma";
import { prisma } from "@/lib/server/prisma";
import { daysFromNow } from "@/lib/utils";
import { isDuplicate } from "@/lib/server/prisma-errors";
import { isWriteConflict } from "@/lib/server/services/access.service";
import {
  canRemoveMember,
  type ActiveWorkspace,
  type InviteForMe,
  type WorkspaceMemberRow,
  type WorkspaceRole,
} from "@/lib/workspace-roles";

type Tx = Prisma.TransactionClient;
type Kind = ActiveWorkspace["kind"];

const INVITE_DAYS = 7;

/** A change that the rules do not allow. The message is for the user. */
export class WorkspaceError extends Error {}

const IN_COMPANY = "You are in a company workspace already. Leave it first.";

/** Unique in the database, so nobody gets two workspaces of one kind, also not with two clicks. */
const slot = (userId: string, kind: Kind) => `${userId}:${kind}`;

/** Serializable, so two owners cannot leave at the same moment. */
async function change<T>(run: (tx: Tx) => Promise<T>): Promise<T> {
  try {
    return await prisma.$transaction(run, { isolationLevel: "Serializable" });
  } catch (error) {
    if (isWriteConflict(error)) {
      throw new WorkspaceError("Someone else changed this at the same time. Try again.");
    }
    throw error;
  }
}

const memberWithWorkspace = {
  role: true,
  workspace: { select: { id: true, name: true, kind: true } },
} satisfies Prisma.WorkspaceMemberSelect;

function toActive(
  member: Prisma.WorkspaceMemberGetPayload<{ select: typeof memberWithWorkspace }>
): ActiveWorkspace {
  return { ...member.workspace, kind: member.workspace.kind as Kind, role: member.role as WorkspaceRole };
}

async function create(userId: string, name: string, kind: Kind): Promise<string> {
  const workspace = await prisma.workspace.create({
    data: { name, kind, members: { create: { userId, role: "owner", slot: slot(userId, kind) } } },
  });
  return workspace.id;
}

/**
 * The workspaces a person is in, personal first. Makes the personal one when it
 * is missing, so accounts from before workspaces and the first admin have one too.
 */
export async function listWorkspaces(userId: string): Promise<ActiveWorkspace[]> {
  const read = () =>
    prisma.workspaceMember.findMany({ where: { userId }, select: memberWithWorkspace });
  let members = await read();
  if (!members.some(({ workspace }) => workspace.kind === "personal")) {
    await create(userId, "Personal", "personal").catch((error: unknown) => {
      // Another request made it a moment ago.
      if (!isDuplicate(error)) throw error;
    });
    members = await read();
  }
  return members.map(toActive).sort((a, b) => b.kind.localeCompare(a.kind));
}

export async function createCompany(userId: string, name: string): Promise<string> {
  try {
    return await create(userId, name, "company");
  } catch (error) {
    if (isDuplicate(error)) throw new WorkspaceError(IN_COMPANY);
    throw error;
  }
}

export async function renameWorkspace(workspaceId: string, name: string): Promise<void> {
  await prisma.workspace.update({ where: { id: workspaceId }, data: { name } });
}

/** Also deletes everything in it. A personal workspace stays. */
export async function deleteCompany(workspaceId: string): Promise<void> {
  await prisma.workspace.deleteMany({ where: { id: workspaceId, kind: "company" } });
}

/** For the activity log: said before a change that makes the person or invitation vanish. */
export async function getMemberEmail(workspaceId: string, userId: string): Promise<string | undefined> {
  const member = await prisma.workspaceMember.findUnique({
    where: { workspaceId_userId: { workspaceId, userId } },
    select: { user: { select: { email: true } } },
  });
  return member?.user.email;
}

export async function getInviteEmail(workspaceId: string, id: string): Promise<string | undefined> {
  return (await prisma.workspaceInvite.findFirst({ where: { id, workspaceId }, select: { email: true } }))?.email;
}

export async function listMembers(workspaceId: string): Promise<WorkspaceMemberRow[]> {
  const members = await prisma.workspaceMember.findMany({
    where: { workspaceId },
    orderBy: { createdAt: "asc" },
    select: { role: true, user: { select: { id: true, name: true, email: true } } },
  });
  return members.map(({ role, user }) => ({ ...user, role: role as WorkspaceRole }));
}

async function findMember(tx: Tx, workspaceId: string, userId: string): Promise<WorkspaceRole> {
  const member = await tx.workspaceMember.findUnique({
    where: { workspaceId_userId: { workspaceId, userId } },
    select: { role: true },
  });
  if (!member) throw new WorkspaceError("This person is not in the workspace.");
  return member.role as WorkspaceRole;
}

async function assertOwnerLeft(tx: Tx, workspaceId: string): Promise<void> {
  if ((await tx.workspaceMember.count({ where: { workspaceId, role: "owner" } })) === 0) {
    throw new WorkspaceError("A workspace needs an owner. Make someone else owner first.");
  }
}

export async function changeMemberRole(
  workspaceId: string,
  userId: string,
  role: WorkspaceRole
): Promise<void> {
  await change(async (tx) => {
    await findMember(tx, workspaceId, userId);
    await tx.workspaceMember.update({
      where: { workspaceId_userId: { workspaceId, userId } },
      data: { role },
    });
    await assertOwnerLeft(tx, workspaceId);
  });
}

/** Removes someone, or lets a person leave when `actorId` and `userId` are the same. */
export async function removeMember(workspaceId: string, actorId: string, userId: string): Promise<void> {
  await change(async (tx) => {
    const target = await findMember(tx, workspaceId, userId);
    if (actorId !== userId && !canRemoveMember(await findMember(tx, workspaceId, actorId), target)) {
      throw new WorkspaceError("Only an owner can remove this person.");
    }
    await tx.workspaceMember.deleteMany({
      where: { workspaceId, userId, workspace: { kind: "company" } },
    });
    await assertOwnerLeft(tx, workspaceId);
  });
}

/**
 * Before an account is deleted. Workspaces where the person is alone go with it,
 * and a workspace that would lose its only owner stops the deletion.
 */
export async function leaveAllWorkspaces(tx: Tx, userId: string): Promise<void> {
  const memberships = await tx.workspaceMember.findMany({
    where: { userId },
    select: { workspaceId: true },
  });
  await tx.workspaceMember.deleteMany({ where: { userId } });
  for (const { workspaceId } of memberships) {
    const left = await tx.workspaceMember.findMany({ where: { workspaceId }, select: { role: true } });
    if (left.length === 0) {
      await tx.workspace.delete({ where: { id: workspaceId } });
    } else if (!left.some(({ role }) => role === "owner")) {
      throw new WorkspaceError("This person is the only owner of a company workspace. They must hand it over first.");
    }
  }
}

export function listInvites(workspaceId: string) {
  return prisma.workspaceInvite.findMany({
    where: { workspaceId, expiresAt: { gt: new Date() } },
    orderBy: { createdAt: "desc" },
    select: { id: true, email: true, role: true, expiresAt: true },
  });
}

/** Invitations for a person. Call it with the verified email of the session only. */
export async function listInvitesFor(email: string): Promise<InviteForMe[]> {
  const invites = await prisma.workspaceInvite.findMany({
    where: { email: email.toLowerCase(), expiresAt: { gt: new Date() } },
    orderBy: { createdAt: "desc" },
    select: { id: true, role: true, workspace: { select: { name: true } } },
  });
  return invites.map(({ id, role, workspace }) => ({
    id,
    role: role as WorkspaceRole,
    workspaceName: workspace.name,
  }));
}

/** Inviting the same address again renews the invitation. Returns its id. */
export async function createInvite(
  workspaceId: string,
  email: string,
  role: "admin" | "member"
): Promise<string> {
  const member = await prisma.workspaceMember.findFirst({
    where: { workspaceId, user: { email } },
    select: { id: true },
  });
  if (member) throw new WorkspaceError("This person is in the workspace already.");
  // Expired addresses are personal data without a purpose.
  await prisma.workspaceInvite.deleteMany({ where: { expiresAt: { lt: new Date() } } });

  const expiresAt = daysFromNow(INVITE_DAYS);
  const { id } = await prisma.workspaceInvite.upsert({
    where: { workspaceId_email: { workspaceId, email } },
    create: { workspaceId, email, role, expiresAt },
    update: { role, expiresAt },
    select: { id: true },
  });
  return id;
}

export async function deleteInvite(workspaceId: string, id: string): Promise<void> {
  await prisma.workspaceInvite.deleteMany({ where: { id, workspaceId } });
}

/** Returns the workspace. The email must be the verified one of the session. */
export async function acceptInvite(id: string, user: { id: string; email: string }): Promise<string> {
  const mine = { id, email: user.email.toLowerCase() };
  try {
    return await change(async (tx) => {
      const invite = await tx.workspaceInvite.findFirst({
        where: { ...mine, expiresAt: { gt: new Date() } },
      });
      if (!invite) throw new WorkspaceError("This invitation has expired or was withdrawn.");
      await tx.workspaceMember.create({
        data: {
          workspaceId: invite.workspaceId,
          userId: user.id,
          role: invite.role,
          slot: slot(user.id, "company"),
        },
      });
      await tx.workspaceInvite.delete({ where: { id } });
      return invite.workspaceId;
    });
  } catch (error) {
    if (isDuplicate(error)) throw new WorkspaceError(IN_COMPANY);
    throw error;
  }
}

/** False when it was not theirs. */
export async function declineInvite(id: string, email: string): Promise<boolean> {
  const { count } = await prisma.workspaceInvite.deleteMany({ where: { id, email: email.toLowerCase() } });
  return count > 0;
}
