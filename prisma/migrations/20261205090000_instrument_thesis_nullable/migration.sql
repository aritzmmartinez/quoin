-- A thesis can be absent: an instrument nobody has classified has none, instead
-- of a CORE nobody chose. Existing values are kept as they are, because a CORE
-- chosen by hand cannot be told from the old default.
--
-- Dropping NOT NULL and the DEFAULT in SQLite takes a table rebuild, which would
-- drop the CHECK constraints that live only in migration SQL. The column is
-- copied aside, dropped and added again instead; it moves to the end of the
-- table. The thesis has no index, view or trigger, so DROP COLUMN is allowed.
--
-- BEGIN and COMMIT are explicit: Prisma does not wrap a SQLite migration in a
-- transaction, and a failure after the DROP would leave the values only in
-- "thesisPrev" (measured).
BEGIN;
ALTER TABLE "Instrument" ADD COLUMN "thesisPrev" TEXT;
UPDATE "Instrument" SET "thesisPrev" = "thesis";
ALTER TABLE "Instrument" DROP COLUMN "thesis";
ALTER TABLE "Instrument" ADD COLUMN "thesis" TEXT
    CHECK ("thesis" IN ('CORE', 'CONVICTION', 'TACTICAL'));
UPDATE "Instrument" SET "thesis" = "thesisPrev";
ALTER TABLE "Instrument" DROP COLUMN "thesisPrev";
COMMIT;
