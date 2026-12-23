import "server-only";

import { Prisma } from "@/generated/prisma";

const hasCode = (error: unknown, code: string) =>
  error instanceof Prisma.PrismaClientKnownRequestError && error.code === code;

/** Another row has the same unique value. Two requests at once get past a check made before. */
export const isDuplicate = (error: unknown) => hasCode(error, "P2002");

/** Other rows still point to the one being deleted. */
export const isStillUsed = (error: unknown) => hasCode(error, "P2003");
