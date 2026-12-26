import { addDays, isWeekend, toDateKey } from "@/lib/format";
import type { CompanyProfile, MenuItem } from "@/lib/types";

export interface WeeklyDinner {
  date: string;
  pick: MenuItem;
}

const API_URL = process.env.API_URL ?? "http://localhost:3000";
export const FALLBACK_FROM_PRICE_MINOR = 40_000 * 100;

/** Public GET on the API, cached for a minute. Any failure resolves to null. */
async function getPublic<T>(path: string): Promise<T | null> {
  try {
    const res = await fetch(`${API_URL}/api${path}`, {
      next: { revalidate: 60 },
      signal: AbortSignal.timeout(2500),
    });
    if (!res.ok) return null;
    const json = (await res.json()) as { success?: boolean; data?: T | null };
    return json.success === false ? null : (json.data ?? null);
  } catch {
    return null;
  }
}

function isPick(value: unknown): value is MenuItem {
  const v = value as MenuItem | null;
  return !!v && typeof v.id === "string" && typeof v.name === "string" && typeof v.priceMinor === "number";
}

/** The dinner pick of each weekday in the published weekly menu, or [] when nothing is published. */
export async function getWeeklyDinners(): Promise<WeeklyDinner[]> {
  const data = await getPublic<{ days?: { date?: string; dinner?: { pick?: unknown } | null }[] }>("/weekly-menu");
  if (!data || !Array.isArray(data.days)) return [];
  const dinners: WeeklyDinner[] = [];
  for (const day of data.days) {
    if (typeof day?.date !== "string" || isWeekend(day.date)) continue;
    const pick = day.dinner?.pick;
    if (isPick(pick)) dinners.push({ date: day.date, pick });
  }
  return dinners.sort((a, b) => a.date.localeCompare(b.date));
}

/** The kitchen and office photos, each null when there is none to show. */
export async function getSitePhotos(): Promise<CompanyProfile["photos"]> {
  const profile = await getPublic<Partial<CompanyProfile>>("/company-profile");
  return profile?.photos ?? { kitchen: null, officeLunch: null };
}

/** Lowest price of an available main dish, in minor units. */
export async function getFromPriceMinor(): Promise<number> {
  const items = await getPublic<MenuItem[]>("/menu");
  const prices = (Array.isArray(items) ? items : [])
    .filter((i) => i.category === "MAIN" && i.isAvailable && typeof i.priceMinor === "number")
    .map((i) => i.priceMinor);
  return prices.length > 0 ? Math.min(...prices) : FALLBACK_FROM_PRICE_MINOR;
}

/** Today in Jakarta as a date key. */
export function jakartaToday(now = new Date()): string {
  return toDateKey(new Date(now.getTime() + 7 * 60 * 60 * 1000));
}

/** The Monday of the current week; from Saturday on, the coming Monday. */
export function currentWeekStart(today = jakartaToday()): string {
  const dow = new Date(`${today}T00:00:00Z`).getUTCDay();
  if (dow === 6) return addDays(today, 2);
  if (dow === 0) return addDays(today, 1);
  return addDays(today, 1 - dow);
}

/** The next dinner to show: today on a weekday, otherwise the coming Monday. */
export function nextDinnerDate(today = jakartaToday()): string {
  return isWeekend(today) ? currentWeekStart(today) : today;
}
