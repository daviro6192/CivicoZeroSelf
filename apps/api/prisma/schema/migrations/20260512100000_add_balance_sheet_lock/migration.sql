-- Lock a balance sheet after approval (manual via admin or via assembly conclude hook).
ALTER TABLE "balance_sheets"
  ADD COLUMN "locked_at" TIMESTAMP(3),
  ADD COLUMN "locked_by_id" UUID,
  ADD COLUMN "locked_reason" TEXT;
