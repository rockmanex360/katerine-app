-- Per-portion nutrition. DEFAULT 0 keeps existing rows valid until the seed fills them.
ALTER TABLE "MenuItem"
  ADD COLUMN "caloriesKcal" INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN "proteinG" INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN "carbsG" INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN "fatG" INTEGER NOT NULL DEFAULT 0;
