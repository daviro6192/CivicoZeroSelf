-- AlterTable
ALTER TABLE "documents" ADD COLUMN     "description" TEXT;
ALTER TABLE "documents" ADD COLUMN     "ai_summary" TEXT;
ALTER TABLE "documents" ADD COLUMN     "ai_summary_generated_at" TIMESTAMP(3);
