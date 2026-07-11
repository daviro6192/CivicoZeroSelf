-- AlterTable: make building_id nullable to support studio-wide documents
ALTER TABLE "documents" ALTER COLUMN "building_id" DROP NOT NULL;
