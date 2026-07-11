-- Multiple IBANs per condomino with optional label.
CREATE TABLE "condomino_ibans" (
    "id" UUID NOT NULL,
    "condomino_id" UUID NOT NULL,
    "iban" TEXT NOT NULL,
    "label" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "condomino_ibans_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "condomino_ibans_condomino_id_idx" ON "condomino_ibans"("condomino_id");

ALTER TABLE "condomino_ibans"
    ADD CONSTRAINT "condomino_ibans_condomino_id_fkey"
    FOREIGN KEY ("condomino_id") REFERENCES "condomini"("id")
    ON DELETE CASCADE ON UPDATE CASCADE;

-- Allow condomini to declare IBANs during the QR self-service flow; stored until admin approves.
ALTER TABLE "building_access_requests"
  ADD COLUMN "pending_ibans" JSONB;
