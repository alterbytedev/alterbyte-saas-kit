import { Pool } from "pg";

/** Runs a query on the database of the app under test. Requires DATABASE_URL. */
async function query(sql: string, values: string[]): Promise<void> {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL is required for this e2e helper");
  }
  const pool = new Pool({ connectionString });
  try {
    await pool.query(sql, values);
  } finally {
    await pool.end();
  }
}

/** Sets email_verified, so flows that require a verified account can proceed. */
export async function markUserEmailVerified(email: string): Promise<void> {
  await query('UPDATE "User" SET email_verified = true WHERE email = $1', [email.toLowerCase()]);
}

/** Makes a tenant with this person as its admin, as if a super admin invited them and they accepted. */
export async function joinTenant(email: string, name: string): Promise<void> {
  await query(
    `WITH tenant AS (
       INSERT INTO "Tenant" (id, name, "updatedAt") VALUES ('e2e-' || md5($1), $2, now()) RETURNING id
     )
     INSERT INTO "TenantMember" (id, "tenantId", "userId", role)
     SELECT 'e2e-' || md5($1), tenant.id, "User".id, 'admin' FROM tenant, "User" WHERE "User".email = $1`,
    [email.toLowerCase(), name]
  );
}
