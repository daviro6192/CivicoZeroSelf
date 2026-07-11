-- AlterEnum
ALTER TYPE "AiOperationType" ADD VALUE 'entity_extraction';

-- AlterTable
ALTER TABLE "plans" ADD COLUMN "ai_entity_extraction" INTEGER NOT NULL DEFAULT 0;

-- AlterTable
ALTER TABLE "invoices" ADD COLUMN "source_document_id" UUID;

-- AlterTable
ALTER TABLE "balance_sheets" ADD COLUMN "source_document_id" UUID;

-- AlterTable
ALTER TABLE "assemblies" ADD COLUMN "source_document_id" UUID;

-- CreateIndex
CREATE UNIQUE INDEX "invoices_source_document_id_key" ON "invoices"("source_document_id");

-- CreateIndex
CREATE UNIQUE INDEX "balance_sheets_source_document_id_key" ON "balance_sheets"("source_document_id");

-- CreateIndex
CREATE UNIQUE INDEX "assemblies_source_document_id_key" ON "assemblies"("source_document_id");

-- AddForeignKey
ALTER TABLE "invoices" ADD CONSTRAINT "invoices_source_document_id_fkey" FOREIGN KEY ("source_document_id") REFERENCES "documents"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "balance_sheets" ADD CONSTRAINT "balance_sheets_source_document_id_fkey" FOREIGN KEY ("source_document_id") REFERENCES "documents"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "assemblies" ADD CONSTRAINT "assemblies_source_document_id_fkey" FOREIGN KEY ("source_document_id") REFERENCES "documents"("id") ON DELETE SET NULL ON UPDATE CASCADE;
