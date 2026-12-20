-- CreateTable
CREATE TABLE "ErrorIssue" (
    "id" TEXT NOT NULL,
    "fingerprint" TEXT NOT NULL,
    "source" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "location" TEXT,
    "route" TEXT,
    "count" INTEGER NOT NULL DEFAULT 1,
    "firstSeenAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "lastSeenAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "resolvedAt" TIMESTAMP(3),

    CONSTRAINT "ErrorIssue_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ErrorEvent" (
    "id" TEXT NOT NULL,
    "issueId" TEXT NOT NULL,
    "code" TEXT,
    "kind" TEXT NOT NULL,
    "path" TEXT,
    "method" TEXT,
    "stack" TEXT NOT NULL,
    "snippet" TEXT,
    "userId" TEXT,
    "userRole" TEXT,
    "userAgent" TEXT,
    "breadcrumbs" JSONB,
    "release" TEXT,
    "environment" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ErrorEvent_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "ErrorIssue_fingerprint_key" ON "ErrorIssue"("fingerprint");

-- CreateIndex
CREATE INDEX "ErrorIssue_lastSeenAt_idx" ON "ErrorIssue"("lastSeenAt");

-- CreateIndex
CREATE INDEX "ErrorEvent_issueId_createdAt_idx" ON "ErrorEvent"("issueId", "createdAt");

-- AddForeignKey
ALTER TABLE "ErrorEvent" ADD CONSTRAINT "ErrorEvent_issueId_fkey" FOREIGN KEY ("issueId") REFERENCES "ErrorIssue"("id") ON DELETE CASCADE ON UPDATE CASCADE;

