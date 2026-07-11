-- CreateIndex
CREATE UNIQUE INDEX "buildings_studio_id_name_active_key" ON "buildings"("studio_id", "name") WHERE "is_active" = true;
