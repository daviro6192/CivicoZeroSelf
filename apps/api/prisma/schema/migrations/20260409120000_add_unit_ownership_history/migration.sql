-- CreateTable
CREATE TABLE "unit_ownership_history" (
    "id" UUID NOT NULL,
    "unit_id" UUID NOT NULL,
    "old_condomino_id" UUID,
    "new_condomino_id" UUID NOT NULL,
    "transfer_date" DATE NOT NULL,
    "performed_by" UUID NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "unit_ownership_history_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "unit_ownership_history_unit_id_idx" ON "unit_ownership_history"("unit_id");

-- CreateIndex
CREATE INDEX "unit_ownership_history_transfer_date_idx" ON "unit_ownership_history"("transfer_date");

-- AddForeignKey
ALTER TABLE "unit_ownership_history" ADD CONSTRAINT "unit_ownership_history_unit_id_fkey" FOREIGN KEY ("unit_id") REFERENCES "units"("id") ON DELETE CASCADE ON UPDATE CASCADE;
