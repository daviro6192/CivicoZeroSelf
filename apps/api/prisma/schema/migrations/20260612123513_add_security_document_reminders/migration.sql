-- AlterEnum
ALTER TYPE "DocumentCategory" ADD VALUE 'sicurezza';

-- AlterTable: RAS security document expiry and recurring reminder config
ALTER TABLE "documents" ADD COLUMN     "expiration_date" TIMESTAMP(3),
ADD COLUMN     "reminder_advance_days" INTEGER,
ADD COLUMN     "recurrence_months" INTEGER,
ADD COLUMN     "last_reminder_sent_at" TIMESTAMP(3);
