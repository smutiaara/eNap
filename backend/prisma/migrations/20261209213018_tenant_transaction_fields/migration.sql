-- AlterTable
ALTER TABLE "transactions" ADD COLUMN     "confirmedAt" TIMESTAMP(3),
ADD COLUMN     "rejectedAt" TIMESTAMP(3),
ADD COLUMN     "rejectionReason" TEXT,
ADD COLUMN     "reminderSentAt" TIMESTAMP(3);
