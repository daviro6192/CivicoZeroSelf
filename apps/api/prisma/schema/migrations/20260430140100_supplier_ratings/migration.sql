-- Reset seeded rating values; ratings will be rebuilt from supplier_ratings table.
UPDATE "suppliers" SET "rating" = NULL;

ALTER TABLE "suppliers" ADD COLUMN "ratings_count" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "suppliers" ADD COLUMN "last_rating_notification_at" TIMESTAMP(3);

CREATE TABLE "supplier_ratings" (
  "id"          UUID NOT NULL,
  "supplier_id" UUID NOT NULL,
  "user_id"     UUID NOT NULL,
  "score"       INTEGER NOT NULL,
  "created_at"  TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at"  TIMESTAMP(3) NOT NULL,
  CONSTRAINT "supplier_ratings_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "supplier_ratings_supplier_id_user_id_key" ON "supplier_ratings"("supplier_id", "user_id");
CREATE INDEX "supplier_ratings_supplier_id_idx" ON "supplier_ratings"("supplier_id");
CREATE INDEX "supplier_ratings_user_id_idx" ON "supplier_ratings"("user_id");

ALTER TABLE "supplier_ratings"
  ADD CONSTRAINT "supplier_ratings_supplier_id_fkey"
    FOREIGN KEY ("supplier_id") REFERENCES "suppliers"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "supplier_ratings"
  ADD CONSTRAINT "supplier_ratings_user_id_fkey"
    FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "supplier_ratings"
  ADD CONSTRAINT "supplier_ratings_score_check" CHECK ("score" BETWEEN 1 AND 5);
