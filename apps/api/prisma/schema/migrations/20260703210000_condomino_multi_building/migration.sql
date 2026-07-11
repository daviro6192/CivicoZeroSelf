-- A user can be condomino in multiple buildings, once per building
DROP INDEX "condomini_user_id_key";
CREATE UNIQUE INDEX "condomini_user_id_building_id_key" ON "condomini"("user_id", "building_id");
CREATE INDEX "condomini_user_id_idx" ON "condomini"("user_id");
