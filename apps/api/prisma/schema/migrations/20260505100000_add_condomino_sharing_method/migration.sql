-- CreateEnum
CREATE TYPE "SharingMethod" AS ENUM ('email', 'cartaceo');

-- AlterTable
ALTER TABLE "condomini" ADD COLUMN "sharing_method" "SharingMethod" NOT NULL DEFAULT 'email';
