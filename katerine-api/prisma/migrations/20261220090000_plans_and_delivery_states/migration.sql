-- CreateEnum
CREATE TYPE "PlanStatus" AS ENUM ('ACTIVE', 'PAUSED', 'ENDED');

-- CreateEnum
CREATE TYPE "MealPeriod" AS ENUM ('LUNCH', 'DINNER');

-- CreateEnum
CREATE TYPE "PlanGoal" AS ENUM ('HIGH_PROTEIN', 'SLIMMING', 'PRENATAL', 'EVERYDAY');

-- CreateEnum
CREATE TYPE "Cuisine" AS ENUM ('INDONESIAN', 'WESTERN', 'JAPANESE', 'CHINESE');

-- CreateEnum
CREATE TYPE "MenuCategory" AS ENUM ('MAIN', 'SIDE', 'DRINK');

-- CreateEnum
CREATE TYPE "ActorRole" AS ENUM ('CUSTOMER', 'ADMIN', 'SYSTEM');

-- Recreate SlotStatus instead of ALTER TYPE ... ADD VALUE, which cannot use the
-- new value inside this transaction. Skipped slots take the SKIPPED status here,
-- so the isSkipped column can be dropped without losing anything. There is no
-- BEGIN/COMMIT around it: the whole file runs as one transaction.
-- AlterEnum
CREATE TYPE "SlotStatus_new" AS ENUM ('SCHEDULED', 'LOCKED', 'PACKED', 'OUT_FOR_DELIVERY', 'DELIVERED', 'FAILED', 'SKIPPED');
ALTER TABLE "DeliverySlot" ALTER COLUMN "status" DROP DEFAULT;
ALTER TABLE "DeliverySlot" ALTER COLUMN "status" TYPE "SlotStatus_new" USING (CASE WHEN "isSkipped" THEN 'SKIPPED' ELSE "status"::text END::"SlotStatus_new");
ALTER TYPE "SlotStatus" RENAME TO "SlotStatus_old";
ALTER TYPE "SlotStatus_new" RENAME TO "SlotStatus";
DROP TYPE "SlotStatus_old";
ALTER TABLE "DeliverySlot" ALTER COLUMN "status" SET DEFAULT 'SCHEDULED';

-- AlterTable
ALTER TABLE "DeliverySlot" DROP COLUMN "isSkipped";

-- CreateTable
CREATE TABLE "Kitchen" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Kitchen_pkey" PRIMARY KEY ("id")
);

-- The one kitchen that every existing row belongs to.
INSERT INTO "Kitchen" ("id", "name") VALUES ('kit_1', 'Katerine Kitchen');

-- AlterTable
ALTER TABLE "CompanyProfile" ADD COLUMN     "kitchenId" TEXT;
UPDATE "CompanyProfile" SET "kitchenId" = 'kit_1';
ALTER TABLE "CompanyProfile" ALTER COLUMN "kitchenId" SET NOT NULL;

-- AlterTable
ALTER TABLE "MenuItem" ADD COLUMN     "kitchenId" TEXT,
ADD COLUMN     "cuisine" "Cuisine",
ADD COLUMN     "planGoal" "PlanGoal";
UPDATE "MenuItem" SET "kitchenId" = 'kit_1';
ALTER TABLE "MenuItem" ALTER COLUMN "kitchenId" SET NOT NULL;
ALTER TABLE "MenuItem" ALTER COLUMN "category" TYPE "MenuCategory" USING ("category"::"MenuCategory");

-- AlterTable
ALTER TABLE "Addon" ADD COLUMN     "kitchenId" TEXT;
UPDATE "Addon" SET "kitchenId" = 'kit_1';
ALTER TABLE "Addon" ALTER COLUMN "kitchenId" SET NOT NULL;

-- AlterTable
ALTER TABLE "BatchPreset" ADD COLUMN     "kitchenId" TEXT;
UPDATE "BatchPreset" SET "kitchenId" = 'kit_1';
ALTER TABLE "BatchPreset" ALTER COLUMN "kitchenId" SET NOT NULL;

-- AlterTable
ALTER TABLE "Holiday" ADD COLUMN     "kitchenId" TEXT;
UPDATE "Holiday" SET "kitchenId" = 'kit_1';
ALTER TABLE "Holiday" ALTER COLUMN "kitchenId" SET NOT NULL;

-- AlterTable
ALTER TABLE "Order" ADD COLUMN     "kitchenId" TEXT,
ADD COLUMN     "mealPeriod" "MealPeriod" NOT NULL DEFAULT 'LUNCH',
ADD COLUMN     "planGoal" "PlanGoal",
ADD COLUMN     "planStatus" "PlanStatus" NOT NULL DEFAULT 'ACTIVE',
ADD COLUMN     "startDate" DATE;
UPDATE "Order" SET "kitchenId" = 'kit_1';
-- First active slot, else first slot, else the day the order was made.
UPDATE "Order" o SET "startDate" = COALESCE(
    (SELECT MIN(s."deliveryDate") FROM "DeliverySlot" s WHERE s."orderId" = o."id" AND s."status" <> 'SKIPPED'),
    (SELECT MIN(s."deliveryDate") FROM "DeliverySlot" s WHERE s."orderId" = o."id"),
    o."createdAt"
)::date;
UPDATE "Order" SET "planStatus" = 'ENDED' WHERE "status" IN ('COMPLETED', 'CANCELLED');
ALTER TABLE "Order" ALTER COLUMN "kitchenId" SET NOT NULL;
ALTER TABLE "Order" ALTER COLUMN "startDate" SET NOT NULL;

-- CreateTable
CREATE TABLE "StatusEvent" (
    "id" TEXT NOT NULL,
    "orderId" TEXT NOT NULL,
    "slotId" TEXT,
    "actorId" TEXT,
    "actorRole" "ActorRole" NOT NULL,
    "fromStatus" TEXT,
    "toStatus" TEXT NOT NULL,
    "reason" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "StatusEvent_pkey" PRIMARY KEY ("id")
);

-- Starting point of the log for orders that already exist.
INSERT INTO "StatusEvent" ("id", "orderId", "actorRole", "fromStatus", "toStatus", "reason", "createdAt")
SELECT gen_random_uuid()::text, "id", 'SYSTEM', NULL, "status"::text, 'Existing order at migration', "createdAt"
FROM "Order";

-- CreateIndex
CREATE INDEX "MenuItem_kitchenId_idx" ON "MenuItem"("kitchenId");

-- CreateIndex
CREATE INDEX "Addon_kitchenId_idx" ON "Addon"("kitchenId");

-- CreateIndex
CREATE INDEX "Holiday_kitchenId_idx" ON "Holiday"("kitchenId");

-- CreateIndex
CREATE INDEX "Order_kitchenId_idx" ON "Order"("kitchenId");

-- CreateIndex
CREATE INDEX "StatusEvent_orderId_idx" ON "StatusEvent"("orderId");

-- AddForeignKey
ALTER TABLE "CompanyProfile" ADD CONSTRAINT "CompanyProfile_kitchenId_fkey" FOREIGN KEY ("kitchenId") REFERENCES "Kitchen"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MenuItem" ADD CONSTRAINT "MenuItem_kitchenId_fkey" FOREIGN KEY ("kitchenId") REFERENCES "Kitchen"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Addon" ADD CONSTRAINT "Addon_kitchenId_fkey" FOREIGN KEY ("kitchenId") REFERENCES "Kitchen"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BatchPreset" ADD CONSTRAINT "BatchPreset_kitchenId_fkey" FOREIGN KEY ("kitchenId") REFERENCES "Kitchen"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Holiday" ADD CONSTRAINT "Holiday_kitchenId_fkey" FOREIGN KEY ("kitchenId") REFERENCES "Kitchen"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Order" ADD CONSTRAINT "Order_kitchenId_fkey" FOREIGN KEY ("kitchenId") REFERENCES "Kitchen"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StatusEvent" ADD CONSTRAINT "StatusEvent_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "Order"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StatusEvent" ADD CONSTRAINT "StatusEvent_slotId_fkey" FOREIGN KEY ("slotId") REFERENCES "DeliverySlot"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
