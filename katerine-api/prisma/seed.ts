import * as dotenv from 'dotenv';
import * as path from 'path';
dotenv.config({ path: path.join(__dirname, '../.env') });

import { Cuisine, MenuCategory, PlanGoal, PlanStatus, PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import { Pool } from 'pg';
import * as bcrypt from 'bcryptjs';
import * as data from '../sample-data.json';
import menu from './seed-data/menu.json';
import demo from './seed-data/demo-customers.json';
import { DEMO_PLANS, expandPlan } from './seed-data/demo-orders';
import { demoBase } from './seed-data/demo-dates';
import { buildDemoWeeks } from './seed-data/demo-weeks';
import { jakartaToday } from '../src/scheduling/date.util';

const pool = new Pool({ connectionString: process.env['DATABASE_URL'] });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

// Orders seeded by an earlier revision of sample-data.json (MealLane-branded
// placeholder content) — purged so they don't linger alongside the current
// Katerine demo orders in usr_1's My Orders list.
const LEGACY_ORDER_IDS = ['ord_1001', 'ord_2002'];

// Ids from earlier revisions of the demo data. They are removed only when
// nothing references them, and nothing else is ever deleted: menu items, add-ons
// and companies created outside the seed are left alone.
const LEGACY_MENU_ITEM_IDS = [
  'menu_nasi_ayam',
  'menu_nasi_rendang',
  'menu_gado',
];
const LEGACY_ADDON_IDS = ['addon_dessert_pudding', 'addon_drink_tea'];
const LEGACY_COMPANY_IDS = ['co_acme'];

interface SeedUser {
  id: string;
  email: string;
  name: string;
  role: 'CUSTOMER' | 'ADMIN';
  companyId?: string | null;
  createdAt?: string;
}

async function deleteOrderCascade(orderId: string) {
  const existing = await prisma.order.findUnique({ where: { id: orderId }, select: { id: true } });
  if (!existing) return;
  await prisma.statusEvent.deleteMany({ where: { orderId } });
  const slotIds = (await prisma.deliverySlot.findMany({ where: { orderId }, select: { id: true } })).map((s) => s.id);
  const selIds = (await prisma.mealSelection.findMany({ where: { slotId: { in: slotIds } }, select: { id: true } })).map((s) => s.id);
  await prisma.selectionAddon.deleteMany({ where: { mealSelectionId: { in: selIds } } });
  await prisma.mealSelection.deleteMany({ where: { slotId: { in: slotIds } } });
  await prisma.deliverySlot.deleteMany({ where: { orderId } });
  await prisma.order.delete({ where: { id: orderId } });
}

async function main() {
  const passwordHash = await bcrypt.hash('password123', 10);

  // Kitchen (the migration already inserts this row)
  const kitchen = data.kitchen;
  await prisma.kitchen.upsert({
    where: { id: kitchen.id },
    create: { id: kitchen.id, name: kitchen.name },
    update: { name: kitchen.name },
  });

  // CompanyProfile
  const cp = data.companyProfile;
  await prisma.companyProfile.upsert({
    where: { id: cp.id },
    create: {
      id: cp.id,
      kitchenId: kitchen.id,
      name: cp.name,
      tagline: cp.tagline,
      description: cp.description,
      benefits: cp.benefits,
      pricing: cp.pricing,
      address: cp.address,
      contact: cp.contact,
      operatingDays: cp.operatingDays,
      leadTimeDays: cp.deliveryCutoff.leadTimeDays,
      cutoffTime: cp.deliveryCutoff.cutoffTime,
    },
    update: {
      name: cp.name,
      tagline: cp.tagline,
      description: cp.description,
      benefits: cp.benefits,
      pricing: cp.pricing,
      address: cp.address,
      contact: cp.contact,
      operatingDays: cp.operatingDays,
      leadTimeDays: cp.deliveryCutoff.leadTimeDays,
      cutoffTime: cp.deliveryCutoff.cutoffTime,
    },
  });

  // Testimonials
  for (const t of data.testimonials) {
    await prisma.testimonial.upsert({
      where: { id: t.id },
      create: {
        id: t.id,
        authorName: t.authorName,
        authorRole: t.authorRole,
        rating: t.rating,
        text: t.text,
        avatarUrl: t.avatarUrl,
        isPublished: t.isPublished,
        createdAt: new Date(t.createdAt),
      },
      update: {
        authorName: t.authorName,
        authorRole: t.authorRole,
        rating: t.rating,
        text: t.text,
        avatarUrl: t.avatarUrl,
        isPublished: t.isPublished,
      },
    });
  }

  // Menu items
  for (const item of menu) {
    const fields = {
      name: item.name,
      description: item.description,
      category: item.category as MenuCategory,
      cuisine: (item.cuisine as Cuisine | null) ?? null,
      planGoal: (item.planGoal as PlanGoal | null) ?? null,
      priceMinor: item.price * 100,
      imagePath: item.image,
      tags: item.tags,
      caloriesKcal: item.caloriesKcal,
      proteinG: item.proteinG,
      carbsG: item.carbsG,
      fatG: item.fatG,
      isAvailable: true,
    };
    await prisma.menuItem.upsert({
      where: { id: item.id },
      create: { id: item.id, kitchenId: kitchen.id, ...fields },
      update: fields,
    });
  }

  // Addons
  for (const addon of data.addons.items) {
    await prisma.addon.upsert({
      where: { id: addon.id },
      create: {
        id: addon.id,
        kitchenId: kitchen.id,
        name: addon.name,
        priceMinor: addon.priceMinor,
        category: addon.category,
        isAvailable: addon.isAvailable,
      },
      update: {
        name: addon.name,
        priceMinor: addon.priceMinor,
        category: addon.category,
        isAvailable: addon.isAvailable,
      },
    });
  }

  // Batch presets
  for (const preset of data.batchPresets.items) {
    await prisma.batchPreset.upsert({
      where: { id: preset.id },
      create: {
        id: preset.id,
        kitchenId: kitchen.id,
        label: preset.label,
        workingDays: preset.workingDays,
        discountPercent: preset.discountPercent,
        minPacksPerSlot: preset.minPacksPerSlot,
      },
      update: {
        label: preset.label,
        workingDays: preset.workingDays,
        discountPercent: preset.discountPercent,
        minPacksPerSlot: preset.minPacksPerSlot,
      },
    });
  }

  // Companies + addresses
  for (const company of [...data.companies, ...demo.companies]) {
    await prisma.company.upsert({
      where: { id: company.id },
      create: { id: company.id, name: company.name },
      update: { name: company.name },
    });

    for (const addr of company.savedAddresses) {
      await prisma.address.upsert({
        where: { id: addr.id },
        create: {
          id: addr.id,
          label: addr.label,
          line1: addr.line1,
          city: addr.city,
          postalCode: addr.postalCode,
          lat: addr.lat,
          lng: addr.lng,
          isDefault: addr.isDefault,
          companyId: company.id,
        },
        update: {
          label: addr.label,
          line1: addr.line1,
          city: addr.city,
          postalCode: addr.postalCode,
          lat: addr.lat,
          lng: addr.lng,
          isDefault: addr.isDefault,
          companyId: company.id,
        },
      });
    }
  }

  // Users
  const users: SeedUser[] = [
    ...(data.users as SeedUser[]),
    ...demo.users.map((u) => ({ ...u, role: 'CUSTOMER' as const })),
  ];
  for (const user of users) {
    await prisma.user.upsert({
      where: { id: user.id },
      create: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        companyId: user.companyId ?? undefined,
        passwordHash,
        ...(user.createdAt && { createdAt: new Date(user.createdAt) }),
      },
      update: {
        email: user.email,
        name: user.name,
        role: user.role,
        companyId: user.companyId ?? undefined,
      },
    });
  }

  for (const addr of demo.userAddresses) {
    const { id, ...fields } = addr;
    await prisma.address.upsert({
      where: { id },
      create: { id, ...fields },
      update: fields,
    });
  }

  // Purge orders from the legacy MealLane-branded seed revision
  for (const legacyId of LEGACY_ORDER_IDS) {
    await deleteOrderCascade(legacyId);
  }

  // Orders: rebuilt on every run, relative to today in Jakarta
  const now = new Date();
  const ctx = {
    base: demoBase(now),
    today: jakartaToday(now),
    now,
    itemPriceMinor: new Map(menu.map((i) => [i.id, i.price * 100])),
    addonPriceMinor: new Map(
      data.addons.items.map((a) => [a.id, a.priceMinor]),
    ),
  };
  const discounts = new Map(
    data.batchPresets.items.map((p) => [p.id, p.discountPercent]),
  );
  for (const plan of DEMO_PLANS) {
    await deleteOrderCascade(plan.id);
    const { startDay, created, slots, totals, events } = expandPlan(plan, {
      ...ctx,
      discountPercent: plan.presetId ? discounts.get(plan.presetId)! : 0,
    });
    const orderStatus = plan.status;

    await prisma.order.create({
      data: {
        id: plan.id,
        kitchenId: kitchen.id,
        userId: plan.userId,
        companyId: plan.companyId,
        mode: plan.mode,
        mealPeriod: plan.mealPeriod,
        planGoal: plan.planGoal,
        startDate: startDay,
        presetId: plan.presetId,
        deliveryAddressId: plan.addressId,
        deliveryStart: plan.window[0],
        deliveryEnd: plan.window[1],
        status: orderStatus,
        planStatus: (['COMPLETED', 'CANCELLED'].includes(orderStatus)
          ? 'ENDED'
          : plan.paused
            ? 'PAUSED'
            : 'ACTIVE') as PlanStatus,
        subtotalMinor: totals.subtotalMinor,
        discountMinor: totals.discountMinor,
        totalMinor: totals.totalMinor,
        createdAt: created,
        slots: {
          create: slots.map((slot) => ({
            id: slot.id,
            deliveryDate: slot.date,
            status: slot.status,
            mealSelections: {
              create: slot.selections.map((sel) => ({
                id: sel.id,
                quantity: sel.quantity,
                menuItemId: sel.menuItemId,
                menuItemPriceMinor: sel.menuItemPriceMinor,
                addons: { create: sel.addons },
              })),
            },
          })),
        },
      },
    });
    await prisma.statusEvent.createMany({
      data: events.map((e) => ({ orderId: plan.id, ...e })),
    });
  }

  // Weekly menus: this week and next published, the one after as a draft. The
  // seed rebuilds only its own rows (ids wm_demo_*). A week that someone else
  // created on the same Monday is left as it is.
  for (const week of buildDemoWeeks(
    ctx.base,
    menu.filter((i) => i.category === 'MAIN'),
  )) {
    const taken = await prisma.weeklyMenu.findUnique({
      where: { kitchenId_weekStart: { kitchenId: kitchen.id, weekStart: week.weekStart } },
    });
    if (taken && taken.id !== week.id) continue;
    await prisma.weeklyMenuDish.deleteMany({ where: { menuId: week.id } });
    await prisma.weeklyMenu.upsert({
      where: { id: week.id },
      create: {
        id: week.id,
        kitchenId: kitchen.id,
        weekStart: week.weekStart,
        status: week.published ? 'PUBLISHED' : 'DRAFT',
        publishedAt: week.published ? now : null,
      },
      update: {
        status: week.published ? 'PUBLISHED' : 'DRAFT',
        publishedAt: week.published ? now : null,
      },
    });
    await prisma.weeklyMenuDish.createMany({
      data: week.dishes.map((d) => ({ ...d, menuId: week.id })),
    });
  }

  // Remove what earlier demo data created and nothing uses any more
  const used = async (n: Promise<number>) => (await n) > 0;
  for (const id of LEGACY_MENU_ITEM_IDS) {
    if (
      !(await used(prisma.mealSelection.count({ where: { menuItemId: id } })))
    ) {
      await prisma.menuItem.deleteMany({ where: { id } });
    }
  }
  for (const id of LEGACY_ADDON_IDS) {
    if (
      !(await used(prisma.selectionAddon.count({ where: { addonId: id } })))
    ) {
      await prisma.addon.deleteMany({ where: { id } });
    }
  }
  for (const id of LEGACY_COMPANY_IDS) {
    const refs =
      (await prisma.user.count({ where: { companyId: id } })) +
      (await prisma.address.count({ where: { companyId: id } })) +
      (await prisma.order.count({ where: { companyId: id } }));
    if (refs === 0) await prisma.company.deleteMany({ where: { id } });
  }

  console.log('Seed complete');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
    await pool.end();
  });
