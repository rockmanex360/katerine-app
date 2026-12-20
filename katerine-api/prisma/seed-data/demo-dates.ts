import { addUtcDays, jakartaToday } from '../../src/scheduling/date.util';

const isWeekend = (d: Date) => d.getUTCDay() === 0 || d.getUTCDay() === 6;

// The day the demo is anchored on: today in Jakarta, or the next Monday when
// today is a weekend. Everything in the demo is placed relative to it.
export function demoBase(now: Date): Date {
  let day = jakartaToday(now);
  while (isWeekend(day)) day = addUtcDays(day, 1);
  return day;
}

// Moves a weekday forward or back by whole working days, skipping weekends.
export function shiftWorkdays(from: Date, workdays: number): Date {
  const step = workdays < 0 ? -1 : 1;
  let day = from;
  for (let left = Math.abs(workdays); left > 0; ) {
    day = addUtcDays(day, step);
    if (!isWeekend(day)) left--;
  }
  return day;
}

// `count` consecutive working days starting at `start`, which must be a weekday.
export function workdayRange(start: Date, count: number): Date[] {
  return Array.from({ length: count }, (_, i) => shiftWorkdays(start, i));
}

// The Friday of the week that `day` (a weekday) falls in.
export function fridayOf(day: Date): Date {
  return addUtcDays(day, 5 - day.getUTCDay());
}
