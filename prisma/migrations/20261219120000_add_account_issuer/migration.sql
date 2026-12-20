-- The Prisma schema defines Account.issuer (used by Better Auth), but no
-- migration created the column. Queries that select the Account row fail with
-- ColumnNotFound, which breaks seeding and email/password sign-in.
ALTER TABLE "Account" ADD COLUMN IF NOT EXISTS "issuer" TEXT;
