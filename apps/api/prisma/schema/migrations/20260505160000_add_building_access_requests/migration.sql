-- CreateEnum
CREATE TYPE "BuildingAccessRequestStatus" AS ENUM ('pending', 'approved', 'rejected');

-- AlterEnum
ALTER TYPE "NotificationType" ADD VALUE 'building_access_request';

-- AlterTable
ALTER TABLE "buildings" ADD COLUMN "qr_token_version" INTEGER NOT NULL DEFAULT 0;

-- CreateTable
CREATE TABLE "building_access_requests" (
    "id" UUID NOT NULL,
    "building_id" UUID NOT NULL,
    "status" "BuildingAccessRequestStatus" NOT NULL DEFAULT 'pending',
    "first_name" TEXT NOT NULL,
    "last_name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "phone" TEXT,
    "codice_fiscale" TEXT,
    "unit_label" TEXT,
    "notes" TEXT,
    "processed_at" TIMESTAMP(3),
    "processed_by_id" UUID,
    "rejection_reason" TEXT,
    "created_condomino_id" UUID,
    "ip_address" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "building_access_requests_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "building_access_requests_created_condomino_id_key" ON "building_access_requests"("created_condomino_id");

-- CreateIndex
CREATE INDEX "building_access_requests_building_id_status_idx" ON "building_access_requests"("building_id", "status");

-- CreateIndex
CREATE INDEX "building_access_requests_building_id_email_idx" ON "building_access_requests"("building_id", "email");

-- CreateIndex
CREATE INDEX "building_access_requests_created_at_idx" ON "building_access_requests"("created_at");

-- AddForeignKey
ALTER TABLE "building_access_requests" ADD CONSTRAINT "building_access_requests_building_id_fkey" FOREIGN KEY ("building_id") REFERENCES "buildings"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "building_access_requests" ADD CONSTRAINT "building_access_requests_processed_by_id_fkey" FOREIGN KEY ("processed_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "building_access_requests" ADD CONSTRAINT "building_access_requests_created_condomino_id_fkey" FOREIGN KEY ("created_condomino_id") REFERENCES "condomini"("id") ON DELETE SET NULL ON UPDATE CASCADE;
