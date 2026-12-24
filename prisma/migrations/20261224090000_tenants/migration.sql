-- One tenant per person, fixed roles in it, and a super admin flag for the platform.

-- People who are in a company lose their personal workspace, with everything in it.
DELETE FROM "Workspace" w USING "WorkspaceMember" m
WHERE m."workspaceId" = w."id" AND w."kind" = 'personal'
  AND EXISTS (
    SELECT 1 FROM "WorkspaceMember" c JOIN "Workspace" cw ON cw."id" = c."workspaceId"
    WHERE c."userId" = m."userId" AND cw."kind" = 'company'
  );

-- For everyone else it becomes their tenant.
UPDATE "Workspace" w
SET "name" = left(coalesce(nullif(regexp_replace(u."name", '[/<>]', '', 'g'), ''), 'My'), 45) || '''s tenant'
FROM "WorkspaceMember" m JOIN "User" u ON u."id" = m."userId"
WHERE m."workspaceId" = w."id" AND w."kind" = 'personal';

DELETE FROM "Workspace" w WHERE NOT EXISTS (SELECT 1 FROM "WorkspaceMember" m WHERE m."workspaceId" = w."id");

DROP INDEX "WorkspaceMember_slot_key";
DROP INDEX "WorkspaceMember_userId_idx";
ALTER TABLE "WorkspaceMember" DROP COLUMN "slot";
ALTER TABLE "Workspace" DROP COLUMN "kind";
CREATE UNIQUE INDEX "WorkspaceMember_userId_key" ON "WorkspaceMember"("userId");

UPDATE "Notification" SET "href" = '/dashboard/tenant' WHERE "href" = '/dashboard/workspace';

-- Owner and admin become one role, and member is called operator.
UPDATE "WorkspaceMember" SET "role" = CASE "role" WHEN 'owner' THEN 'admin' WHEN 'member' THEN 'operator' ELSE "role" END;
UPDATE "WorkspaceInvite" SET "role" = CASE "role" WHEN 'owner' THEN 'admin' WHEN 'member' THEN 'operator' ELSE "role" END;

-- Administrators of the app run the platform. The other app roles are gone.
ALTER TABLE "User" ADD COLUMN "superAdmin" BOOLEAN NOT NULL DEFAULT false;
UPDATE "User" SET "superAdmin" = true WHERE "role" = 'admin';
ALTER TABLE "User" DROP CONSTRAINT IF EXISTS "User_role_fkey";
ALTER TABLE "User" DROP COLUMN "role";

DROP TABLE "RolePermission";
DROP TABLE "Permission";
DROP TABLE "Role";

CREATE TABLE "RoleAccess" (
    "permission" TEXT NOT NULL,
    "role" TEXT NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "RoleAccess_pkey" PRIMARY KEY ("permission")
);

-- One word in the code, the database and on the screens.
ALTER TABLE "Workspace" RENAME TO "Tenant";
ALTER TABLE "WorkspaceMember" RENAME TO "TenantMember";
ALTER TABLE "WorkspaceInvite" RENAME TO "TenantInvite";
ALTER TABLE "TenantMember" RENAME COLUMN "workspaceId" TO "tenantId";
ALTER TABLE "TenantInvite" RENAME COLUMN "workspaceId" TO "tenantId";
ALTER TABLE "ActivityLog" RENAME COLUMN "workspaceId" TO "tenantId";
ALTER TABLE "Notification" RENAME COLUMN "workspaceId" TO "tenantId";
ALTER TABLE "Project" RENAME COLUMN "workspaceId" TO "tenantId";

ALTER TABLE "Tenant" RENAME CONSTRAINT "Workspace_pkey" TO "Tenant_pkey";
ALTER TABLE "TenantInvite" RENAME CONSTRAINT "WorkspaceInvite_pkey" TO "TenantInvite_pkey";
ALTER TABLE "TenantMember" RENAME CONSTRAINT "WorkspaceMember_pkey" TO "TenantMember_pkey";
ALTER TABLE "ActivityLog" RENAME CONSTRAINT "ActivityLog_workspaceId_fkey" TO "ActivityLog_tenantId_fkey";
ALTER TABLE "Notification" RENAME CONSTRAINT "Notification_workspaceId_fkey" TO "Notification_tenantId_fkey";
ALTER TABLE "Project" RENAME CONSTRAINT "Project_workspaceId_fkey" TO "Project_tenantId_fkey";
ALTER TABLE "TenantInvite" RENAME CONSTRAINT "WorkspaceInvite_workspaceId_fkey" TO "TenantInvite_tenantId_fkey";
ALTER TABLE "TenantMember" RENAME CONSTRAINT "WorkspaceMember_userId_fkey" TO "TenantMember_userId_fkey";
ALTER TABLE "TenantMember" RENAME CONSTRAINT "WorkspaceMember_workspaceId_fkey" TO "TenantMember_tenantId_fkey";
ALTER INDEX "ActivityLog_workspaceId_createdAt_id_idx" RENAME TO "ActivityLog_tenantId_createdAt_id_idx";
ALTER INDEX "Notification_workspaceId_idx" RENAME TO "Notification_tenantId_idx";
ALTER INDEX "Project_workspaceId_createdAt_idx" RENAME TO "Project_tenantId_createdAt_idx";
ALTER INDEX "WorkspaceInvite_email_idx" RENAME TO "TenantInvite_email_idx";
ALTER INDEX "WorkspaceInvite_workspaceId_email_key" RENAME TO "TenantInvite_tenantId_email_key";
ALTER INDEX "WorkspaceMember_userId_key" RENAME TO "TenantMember_userId_key";
ALTER INDEX "WorkspaceMember_workspaceId_userId_key" RENAME TO "TenantMember_tenantId_userId_key";
