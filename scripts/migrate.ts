/**
 * Updates the database during a build: `npm run db:deploy`.
 *
 * `prisma migrate deploy` always waits for a lock, also when there is nothing to
 * do. One lock left behind by an earlier build then stops every later one. So
 * this asks for the lock only when there are new migrations, and first releases
 * it when the connection that holds it has stopped working.
 */
import "dotenv/config";
import { spawnSync } from "node:child_process";
import { Client } from "pg";
import { normalizePgConnectionStringForPool, toDirectConnection } from "../src/lib/server/database-url";

/** The number Prisma Migrate always uses for its lock. */
const PRISMA_LOCK = 72707369;
const WAIT_MS = 60_000;

const prisma = (...args: string[]) =>
  spawnSync("npx", ["prisma", "migrate", ...args], { stdio: "inherit" }).status ?? 1;

/** Waits until no one holds the lock. A running migration is never idle for ten seconds. */
async function freeLock(connectionString: string) {
  const client = new Client({ connectionString });
  await client.connect();
  try {
    for (const end = Date.now() + WAIT_MS; Date.now() < end; ) {
      const { rows } = await client.query<{ pid: number; stale: boolean }>(
        `SELECT l.pid, a.state = 'idle' AND a.state_change < now() - interval '10 seconds' AS stale
         FROM pg_locks l JOIN pg_stat_activity a USING (pid)
         WHERE l.locktype = 'advisory' AND l.granted AND l.objid = $1
           AND l.database = (SELECT oid FROM pg_database WHERE datname = current_database())`,
        [PRISMA_LOCK]
      );
      if (rows.length === 0) return;
      for (const { pid } of rows.filter((row) => row.stale)) {
        console.log("Releasing a migration lock that an earlier build left behind.");
        await client.query("SELECT pg_terminate_backend($1)", [pid]);
      }
      await new Promise((resolve) => setTimeout(resolve, 2000));
    }
  } finally {
    await client.end();
  }
}

async function main() {
  if (prisma("status") === 0) return;

  const url = process.env.DATABASE_URL;
  if (url) await freeLock(normalizePgConnectionStringForPool(toDirectConnection(url)));
  process.exitCode = prisma("deploy");
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
