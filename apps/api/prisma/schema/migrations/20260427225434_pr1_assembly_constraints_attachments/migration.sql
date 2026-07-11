-- CreateEnum
CREATE TYPE "AssemblyAttachmentKind" AS ENUM ('pre', 'post', 'verbale_firmato', 'altro');

-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "AssemblyStatus" ADD VALUE 'annullata';
ALTER TYPE "AssemblyStatus" ADD VALUE 'deserta';

-- AlterTable
ALTER TABLE "email_jobs" ADD COLUMN     "entity_id" UUID,
ADD COLUMN     "entity_type" TEXT,
ADD COLUMN     "recipient_user_id" UUID;

-- CreateTable
CREATE TABLE "assembly_attachments" (
    "id" UUID NOT NULL,
    "assembly_id" UUID NOT NULL,
    "document_id" UUID NOT NULL,
    "kind" "AssemblyAttachmentKind" NOT NULL DEFAULT 'altro',
    "order" INTEGER NOT NULL DEFAULT 0,
    "added_by_id" UUID NOT NULL,
    "added_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "assembly_attachments_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "assembly_attachments_assembly_id_kind_idx" ON "assembly_attachments"("assembly_id", "kind");

-- CreateIndex
CREATE UNIQUE INDEX "assembly_attachments_assembly_id_document_id_key" ON "assembly_attachments"("assembly_id", "document_id");

-- CreateIndex
CREATE INDEX "email_jobs_entity_type_entity_id_idx" ON "email_jobs"("entity_type", "entity_id");

-- AddForeignKey
ALTER TABLE "assembly_attachments" ADD CONSTRAINT "assembly_attachments_assembly_id_fkey" FOREIGN KEY ("assembly_id") REFERENCES "assemblies"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "assembly_attachments" ADD CONSTRAINT "assembly_attachments_document_id_fkey" FOREIGN KEY ("document_id") REFERENCES "documents"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "assembly_attachments" ADD CONSTRAINT "assembly_attachments_added_by_id_fkey" FOREIGN KEY ("added_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
