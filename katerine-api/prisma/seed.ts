import * as dotenv from 'dotenv';
import * as path from 'path';
dotenv.config({ path: path.join(__dirname, '../.env') });

import { Cuisine, MealPeriod, MenuCategory, PlanGoal, PlanStatus, PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import { Pool } from 'pg';
import * as bcrypt from 'bcryptjs';
import * as data from '../sample-data.json';

const pool = new Pool({ connectionString: process.env['DATABASE_URL'] });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

// Orders seeded by an earlier revision of sample-data.json (MealLane-branded
// placeholder content) — purged so they don't linger alongside the current
// Katerine demo orders in usr_1's My Orders list.
const LEGACY_ORDER_IDS = ['ord_1001', 'ord_2002'];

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
      leadTimeHours: cp.deliveryCutoff.leadTimeHours,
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
      leadTimeHours: cp.deliveryCutoff.leadTimeHours,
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
  for (const item of data.menuItems) {
    await prisma.menuItem.upsert({
      where: { id: item.id },
      create: {
        id: item.id,
        kitchenId: kitchen.id,
        name: item.name,
        description: item.description,
        category: item.category as MenuCategory,
        cuisine: (item as { cuisine?: Cuisine }).cuisine ?? null,
        planGoal: (item as { planGoal?: PlanGoal }).planGoal ?? null,
        priceMinor: item.priceMinor,
        imageUrl: item.imageUrl,
        tags: item.tags,
        isAvailable: item.isAvailable,
      },
      update: {
        name: item.name,
        description: item.description,
        category: item.category as MenuCategory,
        cuisine: (item as { cuisine?: Cuisine }).cuisine ?? null,
        planGoal: (item as { planGoal?: PlanGoal }).planGoal ?? null,
        priceMinor: item.priceMinor,
        imageUrl: item.imageUrl,
        tags: item.tags,
        isAvailable: item.isAvailable,
      },
    });
  }
  await prisma.menuItem.deleteMany({
    where: { id: { notIn: data.menuItems.map((i) => i.id) } },
  });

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
  await prisma.addon.deleteMany({
    where: { id: { notIn: data.addons.items.map((a) => a.id) } },
  });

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
  for (const company of data.companies) {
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
  for (const user of data.users) {
    await prisma.user.upsert({
      where: { id: user.id },
      create: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role as 'CUSTOMER' | 'ADMIN',
        companyId: user.companyId ?? undefined,
        passwordHash,
        createdAt: new Date(user.createdAt),
      },
      update: {
        email: user.email,
        name: user.name,
        role: user.role as 'CUSTOMER' | 'ADMIN',
        companyId: user.companyId ?? undefined,
      },
    });
  }

  // Purge orders from the legacy MealLane-branded seed revision
  for (const legacyId of LEGACY_ORDER_IDS) {
    await deleteOrderCascade(legacyId);
  }

  // Orders
  for (const order of data.orders) {
    // Delete existing nested data to avoid duplicates on re-seed
    await deleteOrderCascade(order.id);

    const firstActive =
      order.deliverySlots.find((slot) => !slot.isSkipped) ?? order.deliverySlots[0];
    const orderStatus = order.status as 'PENDING_PAYMENT' | 'CONFIRMED' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED';

    await prisma.order.create({
      data: {
        id: order.id,
        kitchenId: kitchen.id,
        userId: order.userId,
        companyId: order.companyId ?? undefined,
        mode: order.mode as 'SUBSCRIPTION' | 'BULK' | 'CUSTOM',
        mealPeriod: order.mealPeriod as MealPeriod,
        planGoal: (order.planGoal as PlanGoal | null) ?? null,
        startDate: new Date(firstActive.deliveryDate.slice(0, 10)),
        presetId: order.presetId ?? undefined,
        deliveryAddressId: order.deliveryAddressId,
        deliveryStart: order.deliveryWindow.start,
        deliveryEnd: order.deliveryWindow.end,
        status: orderStatus,
        planStatus: (['COMPLETED', 'CANCELLED'].includes(orderStatus) ? 'ENDED' : 'ACTIVE') as PlanStatus,
        currency: order.currency,
        subtotalMinor: order.subtotalMinor,
        discountMinor: order.discountMinor,
        totalMinor: order.totalMinor,
        createdAt: new Date(order.createdAt),
        slots: {
          create: order.deliverySlots.map((slot) => ({
            id: slot.id,
            deliveryDate: new Date(slot.deliveryDate),
            status: slot.isSkipped ? 'SKIPPED' : (slot.status as 'SCHEDULED' | 'OUT_FOR_DELIVERY' | 'DELIVERED'),
            mealSelections: {
              create: slot.mealSelections.map((sel) => ({
                id: sel.id,
                personLabel: sel.personLabel ?? undefined,
                quantity: (sel as { quantity?: number }).quantity ?? 1,
                menuItemId: sel.menuItemId,
                menuItemPriceMinor: sel.menuItemPriceMinor,
                addons: {
                  create: sel.addons.map((a) => ({
                    addonId: a.addonId,
                    priceMinor: a.priceMinor,
                  })),
                },
              })),
            },
          })),
        },
        statusEvents: {
          create: {
            actorRole: 'SYSTEM',
            fromStatus: null,
            toStatus: orderStatus,
            reason: 'Seed data',
            createdAt: new Date(order.createdAt),
          },
        },
      },
    });
  }

  // co_acme was the legacy seed's only company; usr_1/addr_1 have been
  // reassigned to co_havona above, so it's safe to drop now.
  await prisma.company.deleteMany({
    where: { id: { notIn: data.companies.map((c) => c.id) } },
  });

  console.log('Seed complete');
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(async () => { await prisma.$disconnect(); await pool.end(); });
