-- CreateEnum
CREATE TYPE "F24State" AS ENUM ('to_download', 'downloaded', 'paid');

-- AlterTable
ALTER TABLE "withholding_debts" ADD COLUMN     "f24_id" UUID;

-- CreateTable
CREATE TABLE "f24_models" (
    "id" UUID NOT NULL,
    "building_id" UUID NOT NULL,
    "due_date" DATE NOT NULL,
    "state" "F24State" NOT NULL DEFAULT 'to_download',
    "total_amount" DECIMAL(12,2) NOT NULL,
    "paid_at" DATE,
    "tracciato" TEXT,
    "pdf_document_id" UUID,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "f24_models_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "f24_lines" (
    "id" UUID NOT NULL,
    "f24_id" UUID NOT NULL,
    "codice_tributo" TEXT NOT NULL,
    "reference_month" INTEGER NOT NULL,
    "reference_year" INTEGER NOT NULL,
    "amount" DECIMAL(12,2) NOT NULL,

    CONSTRAINT "f24_lines_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "f24_models_building_id_due_date_idx" ON "f24_models"("building_id", "due_date");

-- CreateIndex
CREATE INDEX "f24_models_state_due_date_idx" ON "f24_models"("state", "due_date");

-- CreateIndex
CREATE INDEX "f24_lines_f24_id_idx" ON "f24_lines"("f24_id");

-- CreateIndex
CREATE INDEX "withholding_debts_f24_id_idx" ON "withholding_debts"("f24_id");

-- AddForeignKey
ALTER TABLE "withholding_debts" ADD CONSTRAINT "withholding_debts_f24_id_fkey" FOREIGN KEY ("f24_id") REFERENCES "f24_models"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "f24_models" ADD CONSTRAINT "f24_models_building_id_fkey" FOREIGN KEY ("building_id") REFERENCES "buildings"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "f24_models" ADD CONSTRAINT "f24_models_pdf_document_id_fkey" FOREIGN KEY ("pdf_document_id") REFERENCES "documents"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "f24_lines" ADD CONSTRAINT "f24_lines_f24_id_fkey" FOREIGN KEY ("f24_id") REFERENCES "f24_models"("id") ON DELETE CASCADE ON UPDATE CASCADE;
