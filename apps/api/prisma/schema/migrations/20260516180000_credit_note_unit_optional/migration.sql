-- Allow CreditNote to omit unit (credit at building level)
ALTER TABLE "credit_notes" ALTER COLUMN "unit_id" DROP NOT NULL;
