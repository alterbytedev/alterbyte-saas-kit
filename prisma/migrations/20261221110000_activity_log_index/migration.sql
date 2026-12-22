-- DropIndex
DROP INDEX "ActivityLog_workspaceId_createdAt_idx";

-- CreateIndex
CREATE INDEX "ActivityLog_workspaceId_createdAt_id_idx" ON "ActivityLog"("workspaceId", "createdAt" DESC, "id" DESC);
