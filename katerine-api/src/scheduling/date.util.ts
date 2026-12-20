export const DAY_NAMES = [
  'SUN',
  'MON',
  'TUE',
  'WED',
  'THU',
  'FRI',
  'SAT',
] as const;

const DAY_MS = 24 * 60 * 60 * 1000;

// UTC-based so calendar-day math doesn't depend on server timezone or DST.
export function toUtcMidnight(date: Date): Date {
  return new Date(
    Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()),
  );
}

export function addUtcDays(date: Date, days: number): Date {
  return new Date(date.getTime() + days * DAY_MS);
}

export function dateKey(date: Date): string {
  return date.toISOString().slice(0, 10);
}

const JAKARTA_OFFSET_MS = 7 * 60 * 60 * 1000;

// Today's calendar date in Jakarta (UTC+7, no DST) as a UTC-midnight Date.
export function jakartaToday(now: Date): Date {
  return toUtcMidnight(new Date(now.getTime() + JAKARTA_OFFSET_MS));
}
