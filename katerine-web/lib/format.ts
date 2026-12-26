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

export function formatLeadTime(days: number): string {
  return `${days} day${days === 1 ? "" : "s"}`;
}

/** "18:00" -> "6 pm", "16:30" -> "4:30 pm". Display only. */
export function formatCutoffTime(hhmm: string): string {
  const [hours, minutes] = hhmm.split(":").map(Number);
  const hour12 = hours % 12 === 0 ? 12 : hours % 12;
  const mins = minutes ? `:${String(minutes).padStart(2, "0")}` : "";
  return `${hour12}${mins} ${hours < 12 ? "am" : "pm"}`;
}

/** When a customer can still change a day, for the order and account pages. */
export function formatEditDeadline(cutoffTime: string, isOffice: boolean): string {
  return `${formatCutoffTime(cutoffTime)} ${isOffice ? "on the working day before" : "the day before"}`;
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

const DOW_SHORT = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const DOW_LONG = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

/** "Mon 4" */
export function formatDayShort(dateInput: string): string {
  const { d, utcDate } = toUtcParts(dateInput);
  return `${DOW_SHORT[utcDate.getUTCDay()]} ${d}`;
}

/** "Mon 4 Jan" */
export function formatDayMonth(dateInput: string): string {
  const { utcDate } = toUtcParts(dateInput);
  return `${formatDayShort(dateInput)} ${MONTH[utcDate.getUTCMonth()]}`;
}

/** "Monday" */
export function formatWeekday(dateInput: string): string {
  return DOW_LONG[toUtcParts(dateInput).utcDate.getUTCDay()];
}

/** "Mon 4 – Fri 8 Jan", or "Mon 28 Dec – Fri 8 Jan" across months. */
export function formatDateRange(from: string, to: string): string {
  const a = toUtcParts(from);
  const b = toUtcParts(to);
  const left = a.m === b.m && a.y === b.y ? formatDayShort(from) : formatDayMonth(from);
  return `${left} – ${formatDayMonth(to)}`;
}

/** "−Rp 23.450" (U+2212 minus). */
export function formatDiscount(priceMinor: number): string {
  return "\u2212" + formatCurrency(priceMinor);
}
