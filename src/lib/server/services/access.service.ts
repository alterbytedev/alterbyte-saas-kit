import "server-only";

import { Prisma } from "@/generated/prisma";
import { canManage } from "@/lib/rbac";
import { prisma } from "@/lib/server/prisma";

type Tx = Prisma.TransactionClient;

/** A change that the rules do not allow. The message is for the user. */
export class AccessError extends Error {}

/** People who can do everything: manage users and decide what roles allow. */
function countFullAdmins(tx: Tx) {
  const has = (key: string) => ({ permissions: { some: { permission: { key } } } });
  return tx.user.count({
    where: { emailVerified: true, roleRef: { AND: [has("admin:users"), has("admin:site")] } },
  });
}

/** Prisma reports a conflict during a query as P2034, and one at the end as a driver error. */
export function isWriteConflict(error: unknown): boolean {
  return (
    (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2034") ||
    (error instanceof Error && error.message === "TransactionWriteConflict")
  );
}

/**
 * Runs a change to users or roles and undoes it when it would leave nobody in
 * charge. Serializable, so two admins cannot remove each other at the same time.
 */
export async function changeAccess<T>(change: (tx: Tx) => Promise<T>): Promise<T> {
  try {
    return await prisma.$transaction(
      async (tx) => {
        const before = await countFullAdmins(tx);
        const result = await change(tx);
        if (before > 0 && (await countFullAdmins(tx)) === 0) {
          throw new AccessError("Someone must be able to manage users and settings. Give another person that access first.");
        }
        return result;
      },
      { isolationLevel: "Serializable" }
    );
  } catch (error) {
    if (isWriteConflict(error)) {
      throw new AccessError("Someone else changed access at the same time. Try again.");
    }
    throw error;
  }
}

async function permissionsOf(tx: Tx, roleName: string): Promise<string[]> {
  const role = await tx.role.findUnique({
    where: { name: roleName },
    include: { permissions: { include: { permission: true } } },
  });
  if (!role) throw new AccessError("Role not found");
  return role.permissions.map((entry) => entry.permission.key);
}

/** Throws unless the actor may give out this role. */
export async function assertCanGive(tx: Tx, actor: { role: string }, roleName: string) {
  if (!canManage(await permissionsOf(tx, actor.role), await permissionsOf(tx, roleName))) {
    throw new AccessError("You cannot give a role that allows more than your own.");
  }
}

/** Throws unless the actor may change this person. */
export async function assertCanManageUser(tx: Tx, actor: { role: string }, userId: string) {
  const user = await tx.user.findUnique({ where: { id: userId }, select: { role: true } });
  if (!user) throw new AccessError("User not found");
  if (!canManage(await permissionsOf(tx, actor.role), await permissionsOf(tx, user.role))) {
    throw new AccessError("You cannot change someone who has more access than you.");
  }
}
