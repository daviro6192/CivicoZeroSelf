-- CreateTable
CREATE TABLE "withholding_debts" (
    "id" UUID NOT NULL,
    "building_id" UUID NOT NULL,
    "invoice_id" UUID NOT NULL,
    "supplier_id" UUID,
    "amount" DECIMAL(12,2) NOT NULL,
    "ritenuta_type" INTEGER NOT NULL,
    "payment_date" DATE NOT NULL,
    "fiscal_year" INTEGER NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "withholding_debts_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "withholding_debts_invoice_id_key" ON "withholding_debts"("invoice_id");

-- CreateIndex
CREATE INDEX "withholding_debts_building_id_payment_date_idx" ON "withholding_debts"("building_id", "payment_date");

-- CreateIndex
CREATE INDEX "withholding_debts_building_id_fiscal_year_idx" ON "withholding_debts"("building_id", "fiscal_year");

-- AddForeignKey
ALTER TABLE "withholding_debts" ADD CONSTRAINT "withholding_debts_building_id_fkey" FOREIGN KEY ("building_id") REFERENCES "buildings"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "withholding_debts" ADD CONSTRAINT "withholding_debts_invoice_id_fkey" FOREIGN KEY ("invoice_id") REFERENCES "invoices"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "withholding_debts" ADD CONSTRAINT "withholding_debts_supplier_id_fkey" FOREIGN KEY ("supplier_id") REFERENCES "suppliers"("id") ON DELETE SET NULL ON UPDATE CASCADE;
