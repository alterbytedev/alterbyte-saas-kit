-- One switch for apps that serve a single company. Nothing changes until a super admin uses it.
ALTER TABLE "SiteConfig" ADD COLUMN "multi_tenant" BOOLEAN NOT NULL DEFAULT true;
ALTER TABLE "SiteConfig" ADD COLUMN "new_user_role" TEXT NOT NULL DEFAULT 'viewer';
