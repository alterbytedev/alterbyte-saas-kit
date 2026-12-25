-- AlterTable
ALTER TABLE "Session" ADD COLUMN     "ssoSession" TEXT;

-- CreateIndex
CREATE INDEX "Account_providerId_accountId_idx" ON "Account"("providerId", "accountId");

-- CreateIndex
CREATE INDEX "Session_ssoSession_idx" ON "Session"("ssoSession");
