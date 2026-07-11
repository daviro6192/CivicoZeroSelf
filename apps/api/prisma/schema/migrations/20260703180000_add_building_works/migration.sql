-- CreateTable
CREATE TABLE "building_works" (
    "id" UUID NOT NULL,
    "building_id" UUID NOT NULL,
    "description" TEXT NOT NULL,
    "aliquota" INTEGER NOT NULL,
    "fiscal_year" INTEGER NOT NULL,
    "amount_paid" DECIMAL(12,2) NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "building_works_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "building_work_payments" (
    "id" UUID NOT NULL,
    "work_id" UUID NOT NULL,
    "unit_id" UUID NOT NULL,
    "amount" DECIMAL(12,2) NOT NULL,
    "paid_date" DATE NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "building_work_payments_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "building_works_building_id_fiscal_year_idx" ON "building_works"("building_id", "fiscal_year");

-- CreateIndex
CREATE INDEX "building_work_payments_work_id_idx" ON "building_work_payments"("work_id");

-- CreateIndex
CREATE INDEX "building_work_payments_unit_id_idx" ON "building_work_payments"("unit_id");

-- AddForeignKey
ALTER TABLE "building_works" ADD CONSTRAINT "building_works_building_id_fkey" FOREIGN KEY ("building_id") REFERENCES "buildings"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "building_work_payments" ADD CONSTRAINT "building_work_payments_work_id_fkey" FOREIGN KEY ("work_id") REFERENCES "building_works"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "building_work_payments" ADD CONSTRAINT "building_work_payments_unit_id_fkey" FOREIGN KEY ("unit_id") REFERENCES "units"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
