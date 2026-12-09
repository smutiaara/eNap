-- CreateEnum
CREATE TYPE "CancelledBy" AS ENUM ('USER', 'TENANT', 'SYSTEM');

-- AlterTable
ALTER TABLE "transactions" ADD COLUMN     "cancelledAt" TIMESTAMP(3),
ADD COLUMN     "cancelledBy" "CancelledBy",
ADD COLUMN     "priceBreakdown" JSONB,
ADD COLUMN     "proofUploadedAt" TIMESTAMP(3);

-- AlterTable
ALTER TABLE "users" ADD COLUMN     "bankAccountName" TEXT,
ADD COLUMN     "bankAccountNumber" TEXT,
ADD COLUMN     "bankName" TEXT;
