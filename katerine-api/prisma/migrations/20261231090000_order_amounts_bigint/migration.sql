-- Order totals are rupiah x 100; a 100 million rupiah plan overflows INTEGER (2,147,483,647).
-- Widening in place keeps every existing value exact.
ALTER TABLE "Order"
  ALTER COLUMN "subtotalMinor" SET DATA TYPE BIGINT,
  ALTER COLUMN "discountMinor" SET DATA TYPE BIGINT,
  ALTER COLUMN "totalMinor" SET DATA TYPE BIGINT;
