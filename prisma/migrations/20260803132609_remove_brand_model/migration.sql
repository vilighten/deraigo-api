/*
  Warnings:

  - You are about to drop the column `brandId` on the `products` table. All the data in the column will be lost.
  - You are about to drop the `brands` table. If the table is not empty, all the data it contains will be lost.

*/
-- DropForeignKey
ALTER TABLE "products" DROP CONSTRAINT "products_brandId_fkey";

-- DropIndex
DROP INDEX "products_brandId_status_featured_idx";

-- AlterTable
ALTER TABLE "products" DROP COLUMN "brandId",
ADD COLUMN     "brand" TEXT,
ADD COLUMN     "tags" TEXT[];

-- DropTable
DROP TABLE "brands";

-- CreateIndex
CREATE INDEX "products_status_featured_idx" ON "products"("status", "featured");
