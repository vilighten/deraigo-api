-- CreateEnum
CREATE TYPE "PaymentPurpose" AS ENUM ('ORDER', 'MEMBERSHIP', 'WALLET_TOPUP', 'GIFT_CARD');

-- AlterTable
ALTER TABLE "payment_transactions" ADD COLUMN     "purpose" "PaymentPurpose" NOT NULL DEFAULT 'ORDER',
ADD COLUMN     "referenceId" TEXT;

-- CreateIndex
CREATE INDEX "payment_transactions_purpose_referenceId_idx" ON "payment_transactions"("purpose", "referenceId");
