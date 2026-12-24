import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { Client } from "pg";

export const ADMIN = { email: "admin@example.com", password: "speed-test-only" };

/** A database of its own next to the one in DATABASE_URL, thrown away and made again every time. */
export function getSpeedDatabase(): string {
  const url = new URL(process.env.DATABASE_URL ?? "postgresql://postgres:postgres@localhost:5432/nextjs_saas");
  // It is deleted and filled with thousands of rows. Never near real data.
  if (!["localhost", "127.0.0.1", "[::1]"].includes(url.hostname)) {
    throw new Error(`npm run speed only works with a PostgreSQL on this computer, not with ${url.hostname}. Set DATABASE_URL to the one of docker-compose.yml.`);
  }
  url.pathname = "/speed_check";
  url.search = "";
  return url.href;
}

async function run(connectionString: string, sql: string[]) {
  const client = new Client({ connectionString });
  await client.connect();
  try {
    for (const statement of sql) await client.query(statement);
  } finally {
    await client.end();
  }
}

export default async function setup() {
  const url = getSpeedDatabase();
  await run(process.env.DATABASE_URL!, ["DROP DATABASE IF EXISTS speed_check WITH (FORCE)", "CREATE DATABASE speed_check"]);
  const env = { ...process.env, DATABASE_URL: url, ADMIN_EMAIL: ADMIN.email, ADMIN_PASSWORD: ADMIN.password };
  for (const command of [["prisma", "migrate", "deploy"], ["prisma", "db", "seed"]]) {
    const { status, stdout, stderr } = spawnSync("npx", command, { env, encoding: "utf8" });
    if (status !== 0) throw new Error(`npx ${command.join(" ")} failed:\n${stdout}\n${stderr}`);
  }
  await run(url, [readFileSync(new URL("./fill.sql", import.meta.url), "utf8")]);
  // Reads the tables once, so the first test does not measure the disk.
  await run(url, ["VACUUM ANALYZE"]);
}
