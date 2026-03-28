-- Normalize legacy and retired role strings to canonical slugs
UPDATE "User"
SET "role" = 'standard'
WHERE "role" IN (
  'member',
  'user',
  'editor',
  'agent',
  'approval1',
  'approval2'
);

-- Default new users to Standard User (matches prisma/schema.prisma)
ALTER TABLE "User" ALTER COLUMN "role" SET DEFAULT 'standard';
