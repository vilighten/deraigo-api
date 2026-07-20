-- AlterTable
ALTER TABLE "settings" ADD COLUMN     "enabledPaymentMethods" TEXT[] DEFAULT ARRAY['COD']::TEXT[];
