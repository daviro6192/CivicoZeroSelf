-- CreateTable
CREATE TABLE "common_properties" (
    "id" UUID NOT NULL,
    "building_id" UUID NOT NULL,
    "description" TEXT NOT NULL,
    "categoria" TEXT NOT NULL,
    "rendita" DECIMAL(10,2) NOT NULL,
    "possesso_pct" DECIMAL(5,2) NOT NULL,
    "aliquota" DECIMAL(5,2) NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "common_properties_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "common_properties_building_id_idx" ON "common_properties"("building_id");

-- AddForeignKey
ALTER TABLE "common_properties" ADD CONSTRAINT "common_properties_building_id_fkey" FOREIGN KEY ("building_id") REFERENCES "buildings"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
