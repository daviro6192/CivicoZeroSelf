-- AlterTable
ALTER TABLE "documents" ADD COLUMN "condomino_id" UUID;

-- CreateIndex
CREATE INDEX "documents_building_id_condomino_id_idx" ON "documents"("building_id", "condomino_id");

-- AddForeignKey
ALTER TABLE "documents" ADD CONSTRAINT "documents_condomino_id_fkey" FOREIGN KEY ("condomino_id") REFERENCES "condomini"("id") ON DELETE SET NULL ON UPDATE CASCADE;
