-- CreateTable
CREATE TABLE "ai_quota_overrides" (
    "id" UUID NOT NULL,
    "studio_id" UUID NOT NULL,
    "operation_type" "AiOperationType" NOT NULL,
    "new_quota" INTEGER NOT NULL,
    "reason" TEXT,
    "effective_from" TIMESTAMP(3) NOT NULL,
    "created_by_id" UUID NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ai_quota_overrides_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "ai_quota_overrides_studio_id_operation_type_idx" ON "ai_quota_overrides"("studio_id", "operation_type");

-- AddForeignKey
ALTER TABLE "ai_quota_overrides" ADD CONSTRAINT "ai_quota_overrides_studio_id_fkey" FOREIGN KEY ("studio_id") REFERENCES "studios"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ai_quota_overrides" ADD CONSTRAINT "ai_quota_overrides_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
