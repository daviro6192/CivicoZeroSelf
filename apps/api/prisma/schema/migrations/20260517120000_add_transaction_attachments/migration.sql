CREATE TABLE "transaction_attachments" (
  "id" UUID NOT NULL,
  "transaction_id" UUID NOT NULL,
  "document_id" UUID NOT NULL,
  "added_by_id" UUID NOT NULL,
  "added_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "transaction_attachments_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "transaction_attachments_transaction_id_document_id_key" ON "transaction_attachments" ("transaction_id", "document_id");
CREATE INDEX "transaction_attachments_transaction_id_idx" ON "transaction_attachments" ("transaction_id");

ALTER TABLE "transaction_attachments" ADD CONSTRAINT "transaction_attachments_transaction_id_fkey" FOREIGN KEY ("transaction_id") REFERENCES "transactions" ("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "transaction_attachments" ADD CONSTRAINT "transaction_attachments_document_id_fkey" FOREIGN KEY ("document_id") REFERENCES "documents" ("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "transaction_attachments" ADD CONSTRAINT "transaction_attachments_added_by_id_fkey" FOREIGN KEY ("added_by_id") REFERENCES "users" ("id") ON DELETE RESTRICT ON UPDATE CASCADE;
