import { Pool } from "pg";

/**
 * Sets email_verified for e2e so flows that require a verified account can proceed.
 * Requires DATABASE_URL (same as the app under test).
 */
export async function markUserEmailVerified(email: string): Promise<void> {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL is required for this e2e helper");
  }
  const pool = new Pool({ connectionString });
  try {
    await pool.query(
      'UPDATE "User" SET email_verified = true WHERE email = $1',
      [email.toLowerCase()]
    );
  } finally {
    await pool.end();
  }
}
