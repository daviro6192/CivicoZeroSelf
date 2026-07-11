-- AlterTable
ALTER TABLE "suppliers" ADD COLUMN     "codice_destinatario" TEXT,
ADD COLUMN     "codice_fiscale" TEXT,
ADD COLUMN     "default_expense_account_code" TEXT,
ADD COLUMN     "pec" TEXT,
ADD COLUMN     "regime_fiscale" TEXT,
ADD COLUMN     "ritenuta_type" INTEGER NOT NULL DEFAULT 0;
