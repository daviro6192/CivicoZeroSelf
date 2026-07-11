ALTER TABLE "tickets" ADD COLUMN "assigned_supplier_id" UUID;
ALTER TABLE "tickets" ADD CONSTRAINT "tickets_assigned_supplier_id_fkey" FOREIGN KEY ("assigned_supplier_id") REFERENCES "suppliers" ("id") ON DELETE SET NULL ON UPDATE CASCADE;
CREATE INDEX "tickets_assigned_supplier_id_idx" ON "tickets" ("assigned_supplier_id");
