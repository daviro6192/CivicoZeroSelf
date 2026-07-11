-- AlterEnum
ALTER TYPE "DocumentCategory" ADD VALUE 'ticket';

-- CreateTable
CREATE TABLE "ticket_message_attachments" (
    "id" UUID NOT NULL,
    "ticket_message_id" UUID NOT NULL,
    "document_id" UUID NOT NULL,
    "added_by_id" UUID NOT NULL,
    "added_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ticket_message_attachments_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "ticket_message_attachments_ticket_message_id_idx" ON "ticket_message_attachments"("ticket_message_id");

-- CreateIndex
CREATE UNIQUE INDEX "ticket_message_attachments_ticket_message_id_document_id_key" ON "ticket_message_attachments"("ticket_message_id", "document_id");

-- AddForeignKey
ALTER TABLE "ticket_message_attachments" ADD CONSTRAINT "ticket_message_attachments_ticket_message_id_fkey" FOREIGN KEY ("ticket_message_id") REFERENCES "ticket_messages"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ticket_message_attachments" ADD CONSTRAINT "ticket_message_attachments_document_id_fkey" FOREIGN KEY ("document_id") REFERENCES "documents"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ticket_message_attachments" ADD CONSTRAINT "ticket_message_attachments_added_by_id_fkey" FOREIGN KEY ("added_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
