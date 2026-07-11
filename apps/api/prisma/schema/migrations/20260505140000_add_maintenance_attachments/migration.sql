-- CreateEnum
CREATE TYPE "MaintenanceAttachmentType" AS ENUM ('preventivo', 'rapporto', 'foto', 'certificato', 'fattura', 'ricevuta', 'altro');

-- CreateTable
CREATE TABLE "maintenance_attachments" (
    "id" UUID NOT NULL,
    "maintenance_id" UUID NOT NULL,
    "document_id" UUID NOT NULL,
    "type" "MaintenanceAttachmentType" NOT NULL DEFAULT 'altro',
    "added_by_id" UUID NOT NULL,
    "added_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "maintenance_attachments_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "maintenance_attachments_maintenance_id_document_id_key" ON "maintenance_attachments"("maintenance_id", "document_id");

-- CreateIndex
CREATE INDEX "maintenance_attachments_maintenance_id_type_idx" ON "maintenance_attachments"("maintenance_id", "type");

-- AddForeignKey
ALTER TABLE "maintenance_attachments" ADD CONSTRAINT "maintenance_attachments_maintenance_id_fkey" FOREIGN KEY ("maintenance_id") REFERENCES "maintenances"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "maintenance_attachments" ADD CONSTRAINT "maintenance_attachments_document_id_fkey" FOREIGN KEY ("document_id") REFERENCES "documents"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "maintenance_attachments" ADD CONSTRAINT "maintenance_attachments_added_by_id_fkey" FOREIGN KEY ("added_by_id") REFERENCES "users"("id") ON DELETE NO ACTION ON UPDATE CASCADE;
