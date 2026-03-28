-- AlterTable
ALTER TABLE "SiteConfig" ADD COLUMN IF NOT EXISTS "forgot_password_enabled" BOOLEAN NOT NULL DEFAULT true;
