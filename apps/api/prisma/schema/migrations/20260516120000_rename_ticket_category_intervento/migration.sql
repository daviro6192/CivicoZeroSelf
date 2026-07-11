-- Rename TicketCategory enum value 'manutenzione' to 'intervento' for consistency
-- with the Interventi module (#366).

ALTER TYPE "TicketCategory" RENAME VALUE 'manutenzione' TO 'intervento';
