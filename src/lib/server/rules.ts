import "server-only";

import { Prisma } from "@/generated/prisma";
import { prisma } from "./prisma";

export type Tx = Prisma.TransactionClient;

/** A change that a rule forbids. The message is for the user: `showRules` turns it into the answer of an action. */
export class RuleError extends Error {}

/** Prisma reports a conflict during a query as P2034, and one at the end as a driver error. */
function isWriteConflict(error: unknown): boolean {
  return (
    (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2034") ||
    (error instanceof Error && error.message === "TransactionWriteConflict")
  );
}

/**
 * For a change that is only allowed while something else stays true, such as
 * "one admin is left". Serializable: two people at the same moment cannot both
 * pass the check. A `RuleError` inside undoes everything.
 */
export async function changeWithRules<T>(change: (tx: Tx) => Promise<T>): Promise<T> {
  try {
    return await prisma.$transaction(change, { isolationLevel: "Serializable" });
  } catch (error) {
    if (isWriteConflict(error)) throw new RuleError("Someone else changed this at the same time. Try again.");
    throw error;
  }
}
