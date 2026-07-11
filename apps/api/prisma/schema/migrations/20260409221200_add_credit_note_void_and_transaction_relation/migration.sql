-- AlterTable
ALTER TABLE "credit_notes" ADD COLUMN     "voided_at" TIMESTAMP(3);

-- CreateIndex
CREATE UNIQUE INDEX "credit_notes_transaction_id_key" ON "credit_notes"("transaction_id");

-- CreateIndex
CREATE INDEX "credit_notes_building_id_idx" ON "credit_notes"("building_id");

-- CreateIndex
CREATE INDEX "credit_notes_voided_at_idx" ON "credit_notes"("voided_at");

-- AddForeignKey
ALTER TABLE "credit_notes" ADD CONSTRAINT "credit_notes_transaction_id_fkey" FOREIGN KEY ("transaction_id") REFERENCES "transactions"("id") ON DELETE SET NULL ON UPDATE CASCADE;
