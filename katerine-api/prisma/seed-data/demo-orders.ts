import {
  ActorRole,
  MealPeriod,
  OrderMode,
  OrderStatus,
  PlanGoal,
  SlotStatus,
} from '@prisma/client';
import { PricingService } from '../../src/orders/pricing.service';
import { addUtcDays } from '../../src/scheduling/date.util';
import { fridayOf, shiftWorkdays, workdayRange } from './demo-dates';

interface Pick {
  menuItemId: string;
  quantity: number;
  addonIds?: string[];
}

interface Plan {
  id: string;
  userId: string;
  companyId?: string;
  addressId: string;
  mode: OrderMode;
  mealPeriod: MealPeriod;
  planGoal: PlanGoal | null;
  presetId: string | null;
  status: OrderStatus;
  // A paused plan keeps its delivered days. Every day from today on is skipped.
  paused?: boolean;
  firstDay: (base: Date) => Date;
  days: number;
  // Indexes of the days the customer skipped.
  skip?: number[];
  window: [string, string];
  meals: (day: number) => Pick[];
}

const LUNCH: [string, string] = ['11:00', '11:45'];
const DINNER: [string, string] = ['18:00', '18:45'];

const rotate = <T>(items: T[], i: number) => items[i % items.length];

const EVERYDAY = ['m3', 'm7', 'm11', 'j3', 'w3', 'c4', 'm8', 'w6', 'j5', 'c6'];
const SLIMMING = ['w1', 'm4', 'm12', 'c5', 'w7', 'j6', 'j7', 'c8', 'm16'];
const PRENATAL = ['j1', 'c3', 'm5', 'w5', 'm9', 'w9'];
const PROTEIN = ['m1', 'm2', 'j2', 'c2', 'w2', 'm13', 'm10', 'j4', 'c1', 'm15'];

const single = (mains: string[], sides: string[]) => (day: number) => [
  { menuItemId: rotate(mains, day), quantity: 1 },
  ...(day % 2 === 0 ? [{ menuItemId: rotate(sides, day), quantity: 1 }] : []),
];

export const DEMO_PLANS: Plan[] = [
  // Havona Studio, the existing demo office. Same ids as before, dates now relative.
  {
    id: 'ORD-2437',
    userId: 'usr_1',
    companyId: 'co_havona',
    addressId: 'addr_1',
    mode: 'SUBSCRIPTION',
    mealPeriod: 'LUNCH',
    planGoal: 'EVERYDAY',
    presetId: 'preset_20day',
    status: 'IN_PROGRESS',
    firstDay: (b) => shiftWorkdays(b, -9),
    days: 20,
    window: ['12:00', '12:45'],
    meals: () => [
      { menuItemId: 'm3', quantity: 4 },
      { menuItemId: 'm8', quantity: 4 },
    ],
  },
  {
    id: 'ORD-2451',
    userId: 'usr_1',
    companyId: 'co_havona',
    addressId: 'addr_1',
    mode: 'SUBSCRIPTION',
    mealPeriod: 'LUNCH',
    planGoal: 'HIGH_PROTEIN',
    presetId: 'preset_10day',
    status: 'CONFIRMED',
    firstDay: (b) => shiftWorkdays(b, 5),
    days: 10,
    window: LUNCH,
    meals: (day) => [
      {
        menuItemId: 'm1',
        quantity: 4,
        addonIds: day === 0 ? ['addon_egg'] : [],
      },
      { menuItemId: 'm2', quantity: 4 },
      { menuItemId: 'm13', quantity: 4 },
    ],
  },
  {
    id: 'ORD-2462',
    userId: 'usr_1',
    companyId: 'co_havona',
    addressId: 'addr_1',
    mode: 'BULK',
    mealPeriod: 'DINNER',
    planGoal: null,
    presetId: 'preset_bulk',
    status: 'PENDING_PAYMENT',
    firstDay: (b) => shiftWorkdays(b, 20),
    days: 1,
    window: DINNER,
    meals: () => [{ menuItemId: 'm1', quantity: 45 }],
  },
  {
    id: 'ORD-2390',
    userId: 'usr_1',
    companyId: 'co_havona',
    addressId: 'addr_1',
    mode: 'SUBSCRIPTION',
    mealPeriod: 'LUNCH',
    planGoal: null,
    presetId: 'preset_5day',
    status: 'COMPLETED',
    firstDay: (b) => shiftWorkdays(b, -15),
    days: 5,
    window: LUNCH,
    meals: () => [
      { menuItemId: 'm1', quantity: 4 },
      { menuItemId: 'm3', quantity: 4 },
      { menuItemId: 'm6', quantity: 4 },
    ],
  },
  {
    id: 'ORD-2371',
    userId: 'usr_1',
    companyId: 'co_havona',
    addressId: 'addr_1',
    mode: 'SUBSCRIPTION',
    mealPeriod: 'LUNCH',
    planGoal: null,
    presetId: 'preset_10day',
    status: 'CANCELLED',
    firstDay: (b) => shiftWorkdays(b, 8),
    days: 10,
    window: LUNCH,
    meals: () => [
      { menuItemId: 'm4', quantity: 3 },
      { menuItemId: 'm6', quantity: 3 },
    ],
  },
  // Active plan, about halfway through, with one skipped day behind and one ahead.
  {
    id: 'ORD-3101',
    userId: 'usr_demo_rina',
    addressId: 'addr_demo_rina',
    mode: 'SUBSCRIPTION',
    mealPeriod: 'LUNCH',
    planGoal: 'EVERYDAY',
    presetId: 'preset_10day',
    status: 'IN_PROGRESS',
    firstDay: (b) => shiftWorkdays(b, -4),
    days: 10,
    skip: [2, 7],
    window: LUNCH,
    meals: single(EVERYDAY, ['s1', 'sw3', 'sj1', 'sc1', 's4']),
  },
  // Paused plan: six days delivered, nothing delivered from today.
  {
    id: 'ORD-3102',
    userId: 'usr_demo_bayu',
    addressId: 'addr_demo_bayu',
    mode: 'SUBSCRIPTION',
    mealPeriod: 'LUNCH',
    planGoal: 'SLIMMING',
    presetId: 'preset_20day',
    status: 'IN_PROGRESS',
    paused: true,
    firstDay: (b) => shiftWorkdays(b, -6),
    days: 20,
    window: LUNCH,
    meals: single(SLIMMING, ['s3', 'sj2', 'd12', 'sc2']),
  },
  // Plan whose last delivery is this week's Friday.
  {
    id: 'ORD-3103',
    userId: 'usr_demo_maya',
    addressId: 'addr_demo_maya',
    mode: 'SUBSCRIPTION',
    mealPeriod: 'DINNER',
    planGoal: 'PRENATAL',
    presetId: 'preset_10day',
    status: 'IN_PROGRESS',
    firstDay: (b) => shiftWorkdays(fridayOf(b), -9),
    days: 10,
    window: DINNER,
    meals: single(PRENATAL, ['sw2', 'sj3', 's2']),
  },
  // Paid, first delivery in a few working days.
  {
    id: 'ORD-3104',
    userId: 'usr_demo_dewi',
    addressId: 'addr_demo_dewi',
    mode: 'SUBSCRIPTION',
    mealPeriod: 'LUNCH',
    planGoal: 'HIGH_PROTEIN',
    presetId: 'preset_10day',
    status: 'CONFIRMED',
    firstDay: (b) => shiftWorkdays(b, 3),
    days: 10,
    window: LUNCH,
    meals: single(PROTEIN, ['sj4', 'sc3', 'sw1']),
  },
  // Office client: 18 packs a day for four weeks. Order totals are an Int in
  // minor units, so one order cannot go much past Rp21 million.
  {
    id: 'ORD-3105',
    userId: 'usr_demo_hendra',
    companyId: 'co_nusantara',
    addressId: 'addr_nd_1',
    mode: 'SUBSCRIPTION',
    mealPeriod: 'LUNCH',
    planGoal: null,
    presetId: 'preset_20day',
    status: 'IN_PROGRESS',
    firstDay: (b) => shiftWorkdays(b, -7),
    days: 20,
    skip: [12],
    window: LUNCH,
    meals: (day) =>
      day % 2 === 0
        ? [
            { menuItemId: 'm11', quantity: 6 },
            { menuItemId: 'm14', quantity: 4 },
            { menuItemId: 'j3', quantity: 4 },
            { menuItemId: 'w6', quantity: 4 },
          ]
        : [
            { menuItemId: 'm8', quantity: 6 },
            { menuItemId: 'c7', quantity: 4 },
            { menuItemId: 'w3', quantity: 4 },
            { menuItemId: 'j5', quantity: 4, addonIds: ['addon_egg'] },
          ],
  },
];

type Actor = { actorId: string | null; actorRole: ActorRole };

export interface DemoEvent {
  slotId: string | null;
  actorId: string | null;
  actorRole: ActorRole;
  fromStatus: string | null;
  toStatus: string;
  reason?: string;
  createdAt: Date;
}

const HOUR = 60 * 60 * 1000;
const pricing = new PricingService();

// Jakarta wall-clock time on a calendar day, as an instant.
function localTime(day: Date, hhmm: string): Date {
  const [h, m] = hhmm.split(':').map(Number);
  return new Date(day.getTime() + (h - 7) * HOUR + m * 60 * 1000);
}

export function expandPlan(
  plan: Plan,
  ctx: {
    base: Date;
    today: Date;
    now: Date;
    itemPriceMinor: Map<string, number>;
    addonPriceMinor: Map<string, number>;
    discountPercent: number;
  },
) {
  const { today, now } = ctx;
  const days = workdayRange(plan.firstDay(ctx.base), plan.days);

  const slots = days.map((date, i) => {
    const skipped =
      plan.skip?.includes(i) ||
      (plan.paused && date.getTime() >= today.getTime());
    const status: SlotStatus = skipped
      ? 'SKIPPED'
      : date.getTime() < today.getTime()
        ? 'DELIVERED'
        : 'SCHEDULED';
    const id = `${plan.id}-s${i + 1}`;
    const selections = plan.meals(i).map((pick, j) => {
      const price = ctx.itemPriceMinor.get(pick.menuItemId);
      if (price === undefined)
        throw new Error(`Unknown menu item ${pick.menuItemId}`);
      return {
        id: `${id}-${String.fromCharCode(97 + j)}`,
        menuItemId: pick.menuItemId,
        quantity: pick.quantity,
        menuItemPriceMinor: price,
        addons: (pick.addonIds ?? []).map((addonId) => ({
          addonId,
          priceMinor: ctx.addonPriceMinor.get(addonId)!,
        })),
      };
    });
    return { id, date, status, selections };
  });

  const totals = pricing.calculate(
    slots.map((s) => ({
      isSkipped: s.status === 'SKIPPED',
      mealSelections: s.selections,
    })),
    ctx.discountPercent,
  );

  // Events never lie in the future and never go backwards.
  const cap = now.getTime() - 60 * 1000;
  const events: DemoEvent[] = [];
  let last = 0;
  const log = (e: Omit<DemoEvent, 'createdAt'>, at: Date) => {
    last = Math.max(last, Math.min(at.getTime(), cap));
    events.push({ ...e, createdAt: new Date(last) });
  };
  const byUser: Actor = { actorId: plan.userId, actorRole: 'CUSTOMER' };
  const bySystem: Actor = { actorId: null, actorRole: 'SYSTEM' };

  const startDay = (slots.find((s) => s.status !== 'SKIPPED') ?? slots[0]).date;
  const created = new Date(
    Math.min(
      addUtcDays(startDay, -7).getTime(),
      addUtcDays(today, -1).getTime(),
    ) +
      3 * HOUR,
  );
  const orderEvent = (
    from: string | null,
    to: string,
    at: Date,
    who = byUser,
  ) => log({ slotId: null, ...who, fromStatus: from, toStatus: to }, at);

  orderEvent(null, 'PENDING_PAYMENT', created);
  if (plan.status !== 'PENDING_PAYMENT') {
    orderEvent(
      'PENDING_PAYMENT',
      'CONFIRMED',
      new Date(created.getTime() + HOUR),
    );
  }
  if (plan.status === 'IN_PROGRESS' || plan.status === 'COMPLETED') {
    orderEvent(
      'CONFIRMED',
      'IN_PROGRESS',
      new Date(localTime(startDay, plan.window[0]).getTime() - 18 * HOUR),
      bySystem,
    );
  }
  if (plan.status === 'COMPLETED') {
    const lastDay = slots[slots.length - 1].date;
    orderEvent(
      'IN_PROGRESS',
      'COMPLETED',
      new Date(localTime(lastDay, plan.window[1]).getTime() + HOUR),
      bySystem,
    );
  }
  if (plan.status === 'CANCELLED') {
    orderEvent(
      'CONFIRMED',
      'CANCELLED',
      new Date(created.getTime() + 24 * HOUR),
    );
  }

  // Slot events come after the order events, so sort the whole log at the end.
  for (const slot of slots) {
    const start = localTime(slot.date, plan.window[0]).getTime();
    const slotEvent = (from: string, to: string, at: number, who = bySystem) =>
      events.push({
        slotId: slot.id,
        ...who,
        fromStatus: from,
        toStatus: to,
        createdAt: new Date(Math.min(at, cap)),
      });
    if (slot.status === 'SKIPPED') {
      const paused = plan.paused && slot.date.getTime() >= today.getTime();
      const at = paused
        ? addUtcDays(today, -1).getTime() + 3 * HOUR
        : addUtcDays(slot.date, -3).getTime() + 3 * HOUR;
      slotEvent('SCHEDULED', 'SKIPPED', at, byUser);
      if (paused) events[events.length - 1].reason = 'Plan paused';
    } else if (slot.status === 'DELIVERED') {
      slotEvent('SCHEDULED', 'LOCKED', start - 18 * HOUR);
      slotEvent('LOCKED', 'PACKED', start - 3 * HOUR);
      slotEvent('PACKED', 'OUT_FOR_DELIVERY', start - 30 * 60 * 1000);
      slotEvent('OUT_FOR_DELIVERY', 'DELIVERED', start + 30 * 60 * 1000);
    }
  }
  events.sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime());

  return { plan, startDay, created, slots, totals, events };
}
