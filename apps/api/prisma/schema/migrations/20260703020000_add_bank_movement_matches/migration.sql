-- CreateTable
CREATE TABLE "bank_movement_matches" (
    "id" UUID NOT NULL,
    "movement_id" UUID NOT NULL,
    "invoice_id" UUID,
    "rate_id" UUID,
    "account_code" TEXT,
    "amount" DECIMAL(12,2) NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "bank_movement_matches_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "bank_movement_matches_movement_id_idx" ON "bank_movement_matches"("movement_id");

-- CreateIndex
CREATE INDEX "bank_movement_matches_invoice_id_idx" ON "bank_movement_matches"("invoice_id");

-- CreateIndex
CREATE INDEX "bank_movement_matches_rate_id_idx" ON "bank_movement_matches"("rate_id");

-- AddForeignKey
ALTER TABLE "bank_movement_matches" ADD CONSTRAINT "bank_movement_matches_movement_id_fkey" FOREIGN KEY ("movement_id") REFERENCES "bank_movements"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bank_movement_matches" ADD CONSTRAINT "bank_movement_matches_invoice_id_fkey" FOREIGN KEY ("invoice_id") REFERENCES "invoices"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bank_movement_matches" ADD CONSTRAINT "bank_movement_matches_rate_id_fkey" FOREIGN KEY ("rate_id") REFERENCES "rates"("id") ON DELETE SET NULL ON UPDATE CASCADE;
