-- AlterTable
ALTER TABLE "orders"
  ADD COLUMN "stripeSessionUrl" TEXT,
  ADD COLUMN "idempotencyKey" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "orders_idempotencyKey_key" ON "orders"("idempotencyKey");
