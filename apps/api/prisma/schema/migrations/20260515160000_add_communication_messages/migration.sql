-- Chat-style messages on communications. Admin sends the communication (with
-- email as before) but recipients can open it in app and reply, plus admin can
-- post follow-ups. Allegati per messaggio sono opzionali (document ids).

CREATE TABLE "communication_messages" (
  "id"               UUID NOT NULL,
  "communication_id" UUID NOT NULL,
  "sender_id"        UUID NOT NULL,
  "body"             TEXT NOT NULL,
  "attachment_ids"   UUID[] NOT NULL DEFAULT ARRAY[]::UUID[],
  "created_at"       TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "communication_messages_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "communication_messages_communication_id_idx" ON "communication_messages"("communication_id");

ALTER TABLE "communication_messages"
  ADD CONSTRAINT "communication_messages_communication_id_fkey"
  FOREIGN KEY ("communication_id") REFERENCES "communications"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "communication_messages"
  ADD CONSTRAINT "communication_messages_sender_id_fkey"
  FOREIGN KEY ("sender_id") REFERENCES "users"("id")
  ON DELETE RESTRICT ON UPDATE CASCADE;
