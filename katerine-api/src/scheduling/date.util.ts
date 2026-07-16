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
