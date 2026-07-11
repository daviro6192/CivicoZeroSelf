-- Track when a maintenance entered the in_corso status.
ALTER TABLE "maintenances"
  ADD COLUMN "started_at" TIMESTAMP(3);
