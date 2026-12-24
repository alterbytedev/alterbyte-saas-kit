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

/** Makes a tenant that waits for this person as its admin, as a super admin does. */
export async function inviteToNewTenant(email: string, name: string): Promise<void> {
  await query(
    `WITH tenant AS (
       INSERT INTO "Tenant" (id, name, "updatedAt") VALUES ('e2e-' || md5($1), $2, now()) RETURNING id
     )
     INSERT INTO "TenantInvite" (id, "tenantId", email, role, "expiresAt")
     SELECT 'e2e-' || md5($1), tenant.id, $1, 'admin', now() + interval '1 day' FROM tenant`,
    [email.toLowerCase(), name]
  );
}

/** The default. A developer may have opened it on their own computer. */
export async function closeSignup(): Promise<void> {
  await query('UPDATE "SiteConfig" SET signup_enabled = false', []);
}

/** So a test can open the pages under Platform too. Delete the account afterwards. */
export async function makeSuperAdmin(email: string): Promise<void> {
  await query('UPDATE "User" SET "superAdmin" = true WHERE email = $1', [email.toLowerCase()]);
}

/** With the tenant that `inviteToNewTenant` made. */
export async function deleteUser(email: string): Promise<void> {
  await query(`DELETE FROM "Tenant" WHERE id = 'e2e-' || md5($1)`, [email.toLowerCase()]);
  await query('DELETE FROM "User" WHERE email = $1', [email.toLowerCase()]);
}
