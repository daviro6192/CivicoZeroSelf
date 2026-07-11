-- CreateEnum
CREATE TYPE "InvoiceState" AS ENUM ('suspended', 'duplicate', 'acquired');

-- DropForeignKey
ALTER TABLE "invoices" DROP CONSTRAINT "invoices_supplier_id_fkey";

-- DropIndex
DROP INDEX "invoices_building_id_supplier_id_number_key";

-- AlterTable
ALTER TABLE "invoices" ADD COLUMN     "aliquota_iva" DECIMAL(5,2),
ADD COLUMN     "fiscal_year" INTEGER,
ADD COLUMN     "imponibile" DECIMAL(12,2),
ADD COLUMN     "iva" DECIMAL(12,2),
ADD COLUMN     "ritenuta_amount" DECIMAL(12,2),
ADD COLUMN     "ritenuta_type" INTEGER,
ADD COLUMN     "state" "InvoiceState" NOT NULL DEFAULT 'acquired',
ADD COLUMN     "supplier_cf" TEXT,
ADD COLUMN     "supplier_name" TEXT,
ADD COLUMN     "supplier_piva" TEXT,
ADD COLUMN     "xml_document_id" UUID,
ALTER COLUMN "supplier_id" DROP NOT NULL;

-- CreateIndex
CREATE INDEX "invoices_state_idx" ON "invoices"("state");

-- CreateIndex
CREATE INDEX "invoices_supplier_id_number_fiscal_year_idx" ON "invoices"("supplier_id", "number", "fiscal_year");

-- CreateIndex
CREATE INDEX "invoices_xml_document_id_idx" ON "invoices"("xml_document_id");

-- AddForeignKey
ALTER TABLE "invoices" ADD CONSTRAINT "invoices_supplier_id_fkey" FOREIGN KEY ("supplier_id") REFERENCES "suppliers"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "invoices" ADD CONSTRAINT "invoices_xml_document_id_fkey" FOREIGN KEY ("xml_document_id") REFERENCES "documents"("id") ON DELETE SET NULL ON UPDATE CASCADE;
