-- Add roles array column to users for multi-role support
ALTER TABLE "users" ADD COLUMN "roles" "Role"[] NOT NULL DEFAULT ARRAY[]::"Role"[];

-- Backfill existing users: roles starts as the current single role
UPDATE "users" SET "roles" = ARRAY["role"]::"Role"[];
