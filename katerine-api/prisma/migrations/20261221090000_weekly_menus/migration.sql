-- CreateEnum
CREATE TYPE "WeeklyMenuStatus" AS ENUM ('DRAFT', 'PUBLISHED');

-- CreateTable
CREATE TABLE "WeeklyMenu" (
    "id" TEXT NOT NULL,
    "kitchenId" TEXT NOT NULL,
    "weekStart" DATE NOT NULL,
    "status" "WeeklyMenuStatus" NOT NULL DEFAULT 'DRAFT',
    "publishedAt" TIMESTAMP(3),

    CONSTRAINT "WeeklyMenu_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "WeeklyMenuDish" (
    "id" TEXT NOT NULL,
    "menuId" TEXT NOT NULL,
    "date" DATE NOT NULL,
    "mealPeriod" "MealPeriod" NOT NULL,
    "menuItemId" TEXT NOT NULL,
    "isPick" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "WeeklyMenuDish_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "WeeklyMenu_kitchenId_weekStart_key" ON "WeeklyMenu"("kitchenId", "weekStart");

-- CreateIndex
CREATE INDEX "WeeklyMenuDish_menuItemId_idx" ON "WeeklyMenuDish"("menuItemId");

-- CreateIndex
CREATE UNIQUE INDEX "WeeklyMenuDish_menuId_date_mealPeriod_menuItemId_key" ON "WeeklyMenuDish"("menuId", "date", "mealPeriod", "menuItemId");

-- AddForeignKey
ALTER TABLE "WeeklyMenu" ADD CONSTRAINT "WeeklyMenu_kitchenId_fkey" FOREIGN KEY ("kitchenId") REFERENCES "Kitchen"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WeeklyMenuDish" ADD CONSTRAINT "WeeklyMenuDish_menuId_fkey" FOREIGN KEY ("menuId") REFERENCES "WeeklyMenu"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WeeklyMenuDish" ADD CONSTRAINT "WeeklyMenuDish_menuItemId_fkey" FOREIGN KEY ("menuItemId") REFERENCES "MenuItem"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
