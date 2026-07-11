-- Track fiscal year of each transaction so admins can reconcile across fiscal periods
-- that may differ from the calendar year (driven by Building.fiscalYearStartMonth).
ALTER TABLE "transactions" ADD COLUMN "fiscal_year" INTEGER;

CREATE INDEX "transactions_fiscal_year_idx" ON "transactions"("fiscal_year");
