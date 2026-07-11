-- CreateTable
CREATE TABLE "cu_certifications" (
    "id" UUID NOT NULL,
    "building_id" UUID NOT NULL,
    "supplier_id" UUID NOT NULL,
    "year" INTEGER NOT NULL,
    "gross_amount" DECIMAL(12,2) NOT NULL,
    "withholding_amount" DECIMAL(12,2) NOT NULL,
    "sent_at" TIMESTAMP(3),
    "sent_to" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "cu_certifications_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "cu_certifications_building_id_year_idx" ON "cu_certifications"("building_id", "year");

-- CreateIndex
CREATE UNIQUE INDEX "cu_certifications_building_id_supplier_id_year_key" ON "cu_certifications"("building_id", "supplier_id", "year");

-- AddForeignKey
ALTER TABLE "cu_certifications" ADD CONSTRAINT "cu_certifications_building_id_fkey" FOREIGN KEY ("building_id") REFERENCES "buildings"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "cu_certifications" ADD CONSTRAINT "cu_certifications_supplier_id_fkey" FOREIGN KEY ("supplier_id") REFERENCES "suppliers"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
