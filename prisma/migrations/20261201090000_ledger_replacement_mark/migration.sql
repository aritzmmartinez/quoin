-- The sync mark of a ledger row replaced by a choice between two versions of
-- it. Null on every row as imported; set only when a set-aside operation is
-- resolved, keep or take, and carried with the row so the choice travels.
--
-- Written by hand as ADD COLUMN: a rebuild of "LedgerEntry" would drop the
-- CHECK constraints that live only in migration SQL.
ALTER TABLE "LedgerEntry" ADD COLUMN "hlc" TEXT;
