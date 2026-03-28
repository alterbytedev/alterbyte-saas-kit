/*
  Warnings:

  - You are about to drop the column `default_tenant_id` on the `User` table. All the data in the column will be lost.
  - You are about to drop the `Tenant` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `TenantInvitation` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `TenantMembership` table. If the table is not empty, all the data it contains will be lost.

*/
-- Normalize legacy role strings to canonical RBAC roles (admin unchanged; all others -> member)
UPDATE "User"
SET "role" = 'member'
WHERE "role" IN ('user', 'editor', 'agent', 'approval1', 'approval2');

-- DropForeignKey
ALTER TABLE "TenantInvitation" DROP CONSTRAINT "TenantInvitation_invited_by_user_id_fkey";

-- DropForeignKey
ALTER TABLE "TenantInvitation" DROP CONSTRAINT "TenantInvitation_tenant_id_fkey";

-- DropForeignKey
ALTER TABLE "TenantMembership" DROP CONSTRAINT "TenantMembership_tenant_id_fkey";

-- DropForeignKey
ALTER TABLE "TenantMembership" DROP CONSTRAINT "TenantMembership_user_id_fkey";

-- DropForeignKey
ALTER TABLE "User" DROP CONSTRAINT "User_default_tenant_id_fkey";

-- DropIndex
DROP INDEX "User_default_tenant_id_idx";

-- AlterTable
ALTER TABLE "User" DROP COLUMN "default_tenant_id",
ALTER COLUMN "role" SET DEFAULT 'member';

-- DropTable
DROP TABLE "Tenant";

-- DropTable
DROP TABLE "TenantInvitation";

-- DropTable
DROP TABLE "TenantMembership";

-- DropEnum
DROP TYPE "InvitationStatus";

-- DropEnum
DROP TYPE "TenantRole";
