-- AlterTable
ALTER TABLE "CompanyProfile"
ADD COLUMN "cutoffTime" TEXT NOT NULL DEFAULT '18:00',
ADD COLUMN "leadTimeDays" INTEGER NOT NULL DEFAULT 2;

-- Keep existing settings: hours become whole days, rounded up.
UPDATE "CompanyProfile" SET "leadTimeDays" = CEIL("leadTimeHours" / 24.0)::INTEGER;

-- AlterTable
ALTER TABLE "CompanyProfile" DROP COLUMN "leadTimeHours";
