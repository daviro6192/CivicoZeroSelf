-- CreateEnum
CREATE TYPE "SupplierLinkStatus" AS ENUM ('pending', 'accepted', 'rejected', 'expired');

-- DropIndex (drop unique constraint on suppliers.user_id to allow multi-studio)
DROP INDEX IF EXISTS "suppliers_user_id_key";

-- CreateIndex (non-unique replacement)
CREATE INDEX "suppliers_user_id_idx" ON "suppliers"("user_id");

-- CreateIndex (composite unique: one supplier per studio per user)
CREATE UNIQUE INDEX "suppliers_studio_id_user_id_key" ON "suppliers"("studio_id", "user_id");

-- CreateTable
CREATE TABLE "supplier_link_requests" (
    "id" UUID NOT NULL,
    "from_studio_id" UUID NOT NULL,
    "to_user_id" UUID NOT NULL,
    "company" TEXT NOT NULL,
    "contact" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "piva" TEXT NOT NULL,
    "iban" TEXT,
    "address" TEXT,
    "category" "SupplierCategory" NOT NULL,
    "building_ids" UUID[],
    "status" "SupplierLinkStatus" NOT NULL DEFAULT 'pending',
    "requested_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "responded_at" TIMESTAMP(3),
    "expires_at" TIMESTAMP(3) NOT NULL,
    "created_supplier_id" UUID,

    CONSTRAINT "supplier_link_requests_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "supplier_link_requests_created_supplier_id_key" ON "supplier_link_requests"("created_supplier_id");

-- CreateIndex
CREATE INDEX "supplier_link_requests_to_user_id_status_idx" ON "supplier_link_requests"("to_user_id", "status");

-- CreateIndex
CREATE INDEX "supplier_link_requests_from_studio_id_idx" ON "supplier_link_requests"("from_studio_id");

-- AddForeignKey
ALTER TABLE "supplier_link_requests" ADD CONSTRAINT "supplier_link_requests_from_studio_id_fkey" FOREIGN KEY ("from_studio_id") REFERENCES "studios"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "supplier_link_requests" ADD CONSTRAINT "supplier_link_requests_to_user_id_fkey" FOREIGN KEY ("to_user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "supplier_link_requests" ADD CONSTRAINT "supplier_link_requests_created_supplier_id_fkey" FOREIGN KEY ("created_supplier_id") REFERENCES "suppliers"("id") ON DELETE SET NULL ON UPDATE CASCADE;
