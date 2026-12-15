-- CreateEnum
CREATE TYPE "StripeSyncOperation" AS ENUM ('SYNC', 'ARCHIVE');

-- CreateEnum
CREATE TYPE "StripeSyncStatus" AS ENUM ('PENDING', 'DONE', 'FAILED');

-- CreateTable
CREATE TABLE "stripe_sync_outbox" (
    "id" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "operation" "StripeSyncOperation" NOT NULL,
    "status" "StripeSyncStatus" NOT NULL DEFAULT 'PENDING',
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "lastError" TEXT,
    "nextAttemptAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "stripe_sync_outbox_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "stripe_sync_outbox_status_nextAttemptAt_idx" ON "stripe_sync_outbox"("status", "nextAttemptAt");

-- CreateIndex
CREATE INDEX "stripe_sync_outbox_productId_idx" ON "stripe_sync_outbox"("productId");
