-- AlterTable
ALTER TABLE "suppliers"
  ADD COLUMN "user_id" UUID;

-- CreateIndex
CREATE UNIQUE INDEX "suppliers_user_id_key" ON "suppliers"("user_id");

-- AddForeignKey
ALTER TABLE "suppliers"
  ADD CONSTRAINT "suppliers_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
