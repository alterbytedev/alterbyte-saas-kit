import { PrismaClient } from "@/generated/prisma";
import { PrismaNeon } from "@prisma/adapter-neon";
import { PrismaPg } from "@prisma/adapter-pg";
import { env } from "@/config/env";
import { normalizePgConnectionStringForPool } from "@/lib/server/database-url";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient;
};

const connectionString = normalizePgConnectionStringForPool(env.DATABASE_URL);

// Neon uses a WebSocket-based driver, while a local PostgreSQL instance needs
// the native pg driver. Using the Neon adapter for localhost causes seed and
// other server-side database operations to fail with a network error.
function isNeonConnection(urlString: string): boolean {
  try {
    return new URL(urlString).hostname.endsWith(".neon.tech");
  } catch {
    return false;
  }
}

const adapter = isNeonConnection(connectionString)
  ? new PrismaNeon({ connectionString })
  : new PrismaPg({ connectionString });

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
