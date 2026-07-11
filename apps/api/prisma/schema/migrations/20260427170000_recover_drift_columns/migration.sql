-- Recovery migration: aligns migration history with columns already
-- present in the database (added via prior db push operations).
-- This file is registered as already applied via `prisma migrate resolve --applied`.

-- email_jobs.studio_id (nullable, ON DELETE SET NULL)
ALTER TABLE "email_jobs" ADD COLUMN "studio_id" UUID;
CREATE INDEX "email_jobs_studio_id_idx" ON "email_jobs"("studio_id");
ALTER TABLE "email_jobs"
  ADD CONSTRAINT "email_jobs_studio_id_fkey"
  FOREIGN KEY ("studio_id") REFERENCES "studios"("id")
  ON UPDATE CASCADE ON DELETE SET NULL;

-- studios extra columns
ALTER TABLE "studios"
  ADD COLUMN "codice_fiscale" TEXT,
  ADD COLUMN "pec" TEXT,
  ADD COLUMN "piva" TEXT,
  ADD COLUMN "website" TEXT;

-- users extra columns (email verification + pending email change)
ALTER TABLE "users"
  ADD COLUMN "email_verified_at" TIMESTAMP(3),
  ADD COLUMN "email_verify_token" TEXT,
  ADD COLUMN "email_verify_expires" TIMESTAMP(3),
  ADD COLUMN "pending_email" TEXT,
  ADD COLUMN "pending_email_token" TEXT,
  ADD COLUMN "pending_email_expires" TIMESTAMP(3);

CREATE UNIQUE INDEX "users_email_verify_token_key" ON "users"("email_verify_token");
CREATE UNIQUE INDEX "users_pending_email_token_key" ON "users"("pending_email_token");
