import {
  trackKey,
  type OrderState,
  type Period,
  type Person,
  type TrackKey,
} from "@/store/orderStore";
import type { Addon, CreateOrderRequest, MenuItem } from "@/lib/types";

type Draft = Pick<OrderState, "people" | "dates" | "picks" | "sameAsFirst" | "addons">;

export interface Track {
  key: TrackKey;
  person: Person;
  period: Period;
  /** "Person 1 · Dinner" */
  label: string;
}

const PERIODS: Period[] = ["LUNCH", "DINNER"];
export const periodLabel = (p: Period) => (p === "LUNCH" ? "Lunch" : "Dinner");

/** One per (person, period): person order, Lunch before Dinner. */
export function tracks(people: Person[]): Track[] {
  return people.flatMap((person) =>
    PERIODS.filter((p) => person.periods.includes(p)).map((period) => ({
      key: trackKey(person.id, period),
      person,
      period,
      label: `${person.label} · ${periodLabel(period)}`,
    })),
  );
}

export const periodsInUse = (people: Person[]): Period[] =>
  PERIODS.filter((p) => people.some((x) => x.periods.includes(p)));

export const planValid = (d: Pick<Draft, "people" | "dates">) =>
  d.dates.length > 0 && d.people.every((p) => p.periods.length > 0);

const rawPicks = (d: Draft, key: TrackKey) => d.picks[key] ?? d.dates.map(() => null);

/** Person 1's track for the same period, if this track mirrors it. */
export function mirrorSource(d: Draft, t: Track): TrackKey | null {
  const first = d.people[0];
  if (t.person.id === first.id || !first.periods.includes(t.period)) return null;
  return d.sameAsFirst[t.key] === false ? null : trackKey(first.id, t.period);
}

/** Read-time mirroring: no copy, so editing Person 1 updates everyone mirrored. */
export function effectivePicks(d: Draft, t: Track): (string | null)[] {
  return rawPicks(d, mirrorSource(d, t) ?? t.key);
}

/** Empty days across the tracks that are picked by hand. */
export function remaining(d: Draft): number {
  return tracks(d.people)
    .filter((t) => !mirrorSource(d, t))
    .reduce((sum, t) => sum + rawPicks(d, t.key).filter((v) => v === null).length, 0);
}

export const allTracksFull = (d: Draft) => d.dates.length > 0 && remaining(d) === 0;

export interface Estimate {
  mealCount: number;
  mealsMinor: number;
  addonsMinor: number;
  subtotalMinor: number;
  discountMinor: number;
  totalMinor: number;
}

/** Display estimate only; mirrors PricingService (discount on the whole subtotal, add-ons included). The server total is the truth. */
export function estimate(
  d: Draft,
  discountPercent: number,
  menuById: Map<string, MenuItem>,
  addonById: Map<string, Addon>,
): Estimate {
  let mealCount = 0;
  let mealsMinor = 0;
  for (const t of tracks(d.people)) {
    for (const id of effectivePicks(d, t)) {
      if (!id) continue;
      mealCount += 1;
      mealsMinor += menuById.get(id)?.priceMinor ?? 0;
    }
  }
  let addonsMinor = 0;
  for (const p of d.people) {
    for (const id of d.addons[p.id] ?? []) addonsMinor += (addonById.get(id)?.priceMinor ?? 0) * d.dates.length;
  }
  const subtotalMinor = mealsMinor + addonsMinor;
  const discountMinor = Math.floor((subtotalMinor * discountPercent) / 100);
  return { mealCount, mealsMinor, addonsMinor, subtotalMinor, discountMinor, totalMinor: subtotalMinor - discountMinor };
}

/** Meals total for one track, as shown in the tray and the per-person summary. */
export function trackTotal(d: Draft, t: Track, menuById: Map<string, MenuItem>): number {
  return effectivePicks(d, t).reduce<number>((sum, id) => sum + (id ? (menuById.get(id)?.priceMinor ?? 0) : 0), 0);
}

/**
 * One order per meal period in use (an order has a single period). Add-ons ride on each
 * person's first meal of the day: Lunch if they have it, else Dinner.
 */
export function toCreateOrderRequests(
  d: Draft & Pick<OrderState, "presetId" | "deliveryAddressId" | "windows">,
): CreateOrderRequest[] {
  const all = tracks(d.people);
  return periodsInUse(d.people).flatMap((period) => {
    const window = d.windows[period];
    if (!window || !d.deliveryAddressId) return [];
    const mine = all.filter((t) => t.period === period);
    return [
      {
        mode: "SUBSCRIPTION" as const,
        mealPeriod: period,
        presetId: d.presetId ?? undefined,
        deliveryAddressId: d.deliveryAddressId,
        deliveryWindow: window,
        deliverySlots: d.dates.map((deliveryDate, i) => ({
          deliveryDate,
          mealSelections: mine.map((t) => ({
            personLabel: t.person.label,
            quantity: 1,
            menuItemId: effectivePicks(d, t)[i] ?? "",
            addonIds: t.person.periods[0] === period ? (d.addons[t.person.id] ?? []) : [],
          })),
        })),
      },
    ];
  });
}
