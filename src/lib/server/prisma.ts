import { PrismaClient } from "@/generated/prisma";
import { PrismaNeon } from "@prisma/adapter-neon";
import { env } from "@/config/env";
import { normalizePgConnectionStringForPool } from "@/lib/server/database-url";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient;
};

const connectionString = normalizePgConnectionStringForPool(env.DATABASE_URL);
const adapter = new PrismaNeon({ connectionString });

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    adapter,
    log:
      env.NODE_ENV === "development"
        ? ["query", "error", "warn"]
        : ["error"],
  });

if (env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
