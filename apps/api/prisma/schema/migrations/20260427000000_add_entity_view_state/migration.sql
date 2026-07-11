-- CreateTable
CREATE TABLE "entity_view_states" (
    "user_id" UUID NOT NULL,
    "entity_type" TEXT NOT NULL,
    "entity_id" UUID NOT NULL,
    "last_viewed_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "entity_view_states_pkey" PRIMARY KEY ("user_id","entity_type","entity_id")
);

-- CreateIndex
CREATE INDEX "entity_view_states_entity_type_entity_id_idx" ON "entity_view_states"("entity_type", "entity_id");

-- AddForeignKey
ALTER TABLE "entity_view_states" ADD CONSTRAINT "entity_view_states_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
