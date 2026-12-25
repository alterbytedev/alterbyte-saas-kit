-- CreateTable
CREATE TABLE "WebhookMessage" (
    "sender" TEXT NOT NULL,
    "id" TEXT NOT NULL,
    "receivedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "WebhookMessage_pkey" PRIMARY KEY ("sender","id")
);

-- CreateIndex
CREATE INDEX "WebhookMessage_receivedAt_idx" ON "WebhookMessage"("receivedAt");

