const DOW = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"];
const MONTH = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

const STANDARD_WEEKDAYS = ["MON", "TUE", "WED", "THU", "FRI"];
const DAY_LABEL: Record<string, string> = {
  MON: "Mon",
  TUE: "Tue",
  WED: "Wed",
  THU: "Thu",
  FRI: "Fri",
  SAT: "Sat",
  SUN: "Sun",
};

export function formatOperatingDays(days: string[]): string {
  if (days.length === STANDARD_WEEKDAYS.length && STANDARD_WEEKDAYS.every((d) => days.includes(d))) {
    return "Mon–Fri";
  }
  return days.map((d) => DAY_LABEL[d] ?? d).join(", ");
}

export function formatLeadTime(hours: number): string {
  if (hours % 24 === 0) {
    const days = hours / 24;
    return `${days} day${days === 1 ? "" : "s"}`;
  }
  return `${hours} hour${hours === 1 ? "" : "s"}`;
}

export function formatAmount(priceMinor: number): string {
  return Math.round(priceMinor / 100).toLocaleString("id-ID");
}

export function formatCurrency(priceMinor: number): string {
  return "Rp " + formatAmount(priceMinor);
}

/** Date-only string ("2026-07-27" or an ISO datetime prefix) -> UTC y/m/d, avoiding local-timezone day shifts. */
function toUtcParts(dateInput: string) {
  const [y, m, d] = dateInput.slice(0, 10).split("-").map(Number);
  return { y, m, d, utcDate: new Date(Date.UTC(y, m - 1, d)) };
}

/** "MON 22 Jul" mono style used for slot/checkout dates. */
export function formatMonoDate(dateInput: string): string {
  const { d, utcDate } = toUtcParts(dateInput);
  return `${DOW[utcDate.getUTCDay()]} ${d} ${MONTH[utcDate.getUTCMonth()]}`;
}

/** "22 Jul" without the weekday, e.g. for compact chip lines. */
export function formatShortDate(dateInput: string): string {
  const { d, utcDate } = toUtcParts(dateInput);
  return `${d} ${MONTH[utcDate.getUTCMonth()]}`;
}

export interface DateChipParts {
  dow: string;
  day: number;
  month: string;
}

export function dateChipParts(dateInput: string): DateChipParts {
  const { d, utcDate } = toUtcParts(dateInput);
  return {
    dow: DOW[utcDate.getUTCDay()],
    day: d,
    month: MONTH[utcDate.getUTCMonth()].toUpperCase(),
  };
}

function dayOfWeek(dateInput: string): number {
  return toUtcParts(dateInput).utcDate.getUTCDay();
}

export function isWeekend(dateInput: string): boolean {
  const day = dayOfWeek(dateInput);
  return day === 0 || day === 6;
}

/** Rolls a weekend date forward to the following Monday; weekdays pass through unchanged. */
export function snapWeekendToMonday(dateKey: string): string {
  const day = dayOfWeek(dateKey);
  if (day === 6) return addDays(dateKey, 2);
  if (day === 0) return addDays(dateKey, 1);
  return dateKey;
}

/** Every date strictly between two date keys (exclusive), in order. */
export function datesBetween(startKey: string, endKey: string): string[] {
  const dates: string[] = [];
  let cursor = addDays(startKey, 1);
  while (cursor < endKey) {
    dates.push(cursor);
    cursor = addDays(cursor, 1);
  }
  return dates;
}

/** "SAT 25 – SUN 26 JUL" style label for a skipped date range (weekend or holiday gap). */
export function formatSkippedRange(dates: string[]): string {
  if (dates.length === 0) return "";
  const first = dateChipParts(dates[0]);
  const last = dateChipParts(dates[dates.length - 1]);
  if (dates.length === 1) return `${first.dow} ${first.day} ${first.month}`;
  return `${first.dow} ${first.day} – ${last.dow} ${last.day} ${last.month}`;
}

/** yyyy-mm-dd for the given date, in UTC (matches the backend's date-key convention). */
export function toDateKey(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export function todayDateKey(): string {
  return toDateKey(new Date());
}

/** Add whole days to a yyyy-mm-dd date key, staying in UTC. */
export function addDays(dateKey: string, days: number): string {
  const { utcDate } = toUtcParts(dateKey);
  utcDate.setUTCDate(utcDate.getUTCDate() + days);
  return toDateKey(utcDate);
}

/**
 * Mirrors LeadTimeValidatorService.earliestValidDate() exactly: rounds the
 * lead-time threshold up to the next UTC midnight (since delivery dates are
 * compared as midnight timestamps), then advances to the next operating day.
 * Day-count approximations (today + N days) drift by a day depending on the
 * current time-of-day — this doesn't.
 */
export function earliestValidDeliveryDate(now: Date, leadTimeHours: number, operatingDays: string[]): string {
  const thresholdMs = now.getTime() + leadTimeHours * 60 * 60 * 1000;
  const threshold = new Date(thresholdMs);
  const thresholdMidnight = new Date(
    Date.UTC(threshold.getUTCFullYear(), threshold.getUTCMonth(), threshold.getUTCDate()),
  );
  let candidate =
    thresholdMidnight.getTime() >= thresholdMs ? thresholdMidnight : new Date(thresholdMidnight.getTime() + 86400000);

  while (!operatingDays.includes(DOW[candidate.getUTCDay()])) {
    candidate = new Date(candidate.getTime() + 86400000);
  }
  return toDateKey(candidate);
}
