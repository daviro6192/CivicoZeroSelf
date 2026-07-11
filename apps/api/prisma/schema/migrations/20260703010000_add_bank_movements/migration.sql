-- CreateTable
CREATE TABLE "bank_movements" (
    "id" UUID NOT NULL,
    "date" DATE NOT NULL,
    "amount" DECIMAL(12,2) NOT NULL,
    "sign" "TransactionType" NOT NULL,
    "description" TEXT NOT NULL,
    "counterpart" TEXT,
    "iban" TEXT,
    "reconciled" BOOLEAN NOT NULL DEFAULT false,
    "import_batch" UUID NOT NULL,
    "file_name" TEXT,
    "fingerprint" TEXT NOT NULL,
    "studio_id" UUID NOT NULL,
    "building_id" UUID,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "bank_movements_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "bank_movements_building_id_reconciled_idx" ON "bank_movements"("building_id", "reconciled");

-- CreateIndex
CREATE INDEX "bank_movements_studio_id_building_id_idx" ON "bank_movements"("studio_id", "building_id");

-- CreateIndex
CREATE INDEX "bank_movements_import_batch_idx" ON "bank_movements"("import_batch");

-- CreateIndex
CREATE UNIQUE INDEX "bank_movements_studio_id_fingerprint_key" ON "bank_movements"("studio_id", "fingerprint");

-- AddForeignKey
ALTER TABLE "bank_movements" ADD CONSTRAINT "bank_movements_studio_id_fkey" FOREIGN KEY ("studio_id") REFERENCES "studios"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bank_movements" ADD CONSTRAINT "bank_movements_building_id_fkey" FOREIGN KEY ("building_id") REFERENCES "buildings"("id") ON DELETE SET NULL ON UPDATE CASCADE;
