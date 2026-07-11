/*
  Warnings:

  - Added the required column `studio_id` to the `ai_jobs` table without a default value. This is not possible if the table is not empty.

*/
-- DropForeignKey
ALTER TABLE "ai_quota_overrides" DROP CONSTRAINT "ai_quota_overrides_studio_id_fkey";

-- AlterTable
ALTER TABLE "ai_jobs" ADD COLUMN     "attempts" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "model_used" TEXT,
ADD COLUMN     "request_payload" JSONB,
ADD COLUMN     "studio_id" UUID NOT NULL,
ADD COLUMN     "tokens_used" INTEGER NOT NULL DEFAULT 0,
ALTER COLUMN "status" SET DEFAULT 'queued';

-- CreateIndex
CREATE INDEX "ai_jobs_studio_id_status_idx" ON "ai_jobs"("studio_id", "status");

-- AddForeignKey
ALTER TABLE "ai_jobs" ADD CONSTRAINT "ai_jobs_studio_id_fkey" FOREIGN KEY ("studio_id") REFERENCES "studios"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ai_quota_overrides" ADD CONSTRAINT "ai_quota_overrides_studio_id_fkey" FOREIGN KEY ("studio_id") REFERENCES "studios"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
