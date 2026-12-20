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

// Delivery dates are calendar dates stored as UTC midnight. Cutoffs and lead
// time are judged in Jakarta (UTC+7, no DST), whatever the server timezone is.
const JAKARTA_OFFSET_MS = 7 * 60 * 60 * 1000;
const MONTH_NAMES = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

// Today's calendar date in Jakarta as a UTC-midnight Date.
export function jakartaToday(now: Date): Date {
  return toUtcMidnight(new Date(now.getTime() + JAKARTA_OFFSET_MS));
}

// The instant when it is "HH:MM" in Jakarta on the given calendar day.
export function atJakartaTime(day: Date, hhmm: string): Date {
  const [hours, minutes] = hhmm.split(':').map(Number);
  return new Date(
    day.getTime() + (hours * 60 + minutes) * 60 * 1000 - JAKARTA_OFFSET_MS,
  );
}

// "18:00 on Tue 22 Dec", in Jakarta time.
export function formatJakartaTime(instant: Date): string {
  const local = new Date(instant.getTime() + JAKARTA_OFFSET_MS);
  const time = local.toISOString().slice(11, 16);
  const weekday = DAY_NAMES[local.getUTCDay()];
  const dayName = weekday[0] + weekday.slice(1).toLowerCase();
  return `${time} on ${dayName} ${local.getUTCDate()} ${MONTH_NAMES[local.getUTCMonth()]}`;
}
