-- Optional supplier link on balance sheet line.
ALTER TABLE "balance_sheet_lines"
  ADD COLUMN "supplier_id" UUID;

ALTER TABLE "balance_sheet_lines"
  ADD CONSTRAINT "balance_sheet_lines_supplier_id_fkey"
  FOREIGN KEY ("supplier_id") REFERENCES "suppliers"("id") ON DELETE SET NULL ON UPDATE CASCADE;

CREATE INDEX "balance_sheet_lines_supplier_id_idx" ON "balance_sheet_lines"("supplier_id");
