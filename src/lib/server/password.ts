import * as argon2 from "argon2";

// Also used by prisma/seed.ts, which runs outside Next.js: no "server-only" here.

/** The one way passwords are stored. Better Auth and the seed must agree on it. */
export const hashPassword = (password: string) => argon2.hash(password, { type: argon2.argon2id });

export const verifyPassword = ({ password, hash }: { password: string; hash: string }) =>
  argon2.verify(hash, password);
