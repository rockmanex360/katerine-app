import { MealPeriod, MenuItem } from '@prisma/client';
import { addUtcDays, dateKey } from '../scheduling/date.util';

export const MEAL_PERIODS: readonly MealPeriod[] = ['LUNCH', 'DINNER'];

export interface WeekDish {
  date: Date;
  mealPeriod: MealPeriod;
  isPick: boolean;
  menuItem: MenuItem;
}

export interface MenuCell {
  pick: MenuItem | null;
  dishes: MenuItem[];
}

export interface MenuDay {
  date: string;
  lunch: MenuCell;
  dinner: MenuCell;
}

export interface CellProblem {
  date: string;
  mealPeriod: MealPeriod;
  reason: 'NO_PICK' | 'MULTIPLE_PICKS' | 'UNAVAILABLE_DISH';
  dish?: string;
}

// Strict YYYY-MM-DD to a UTC-midnight Date, or null when it is not a real day.
export function parseDateKey(value: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const date = new Date(`${value}T00:00:00Z`);
  return Number.isNaN(date.getTime()) || dateKey(date) !== value ? null : date;
}

// Monday of the week a day belongs to. Saturday and Sunday belong to the
// week that starts next.
export function weekStartOf(day: Date): Date {
  const dow = day.getUTCDay();
  return addUtcDays(day, dow === 0 ? 1 : dow === 6 ? 2 : 1 - dow);
}

export function weekDays(weekStart: Date): Date[] {
  return [0, 1, 2, 3, 4].map((i) => addUtcDays(weekStart, i));
}

const cellOf = (dishes: WeekDish[], date: Date, period: MealPeriod) =>
  dishes.filter(
    (d) => d.mealPeriod === period && dateKey(d.date) === dateKey(date),
  );

// Every weekday of the week, with its lunch and dinner. `show` hides dishes
// the caller must not see; a hidden pick leaves the cell without one.
export function buildDays(
  weekStart: Date,
  dishes: WeekDish[],
  show: (item: MenuItem) => boolean = () => true,
): MenuDay[] {
  const cell = (date: Date, period: MealPeriod): MenuCell => {
    const shown = cellOf(dishes, date, period).filter((d) => show(d.menuItem));
    return {
      pick: shown.find((d) => d.isPick)?.menuItem ?? null,
      dishes: shown
        .map((d) => d.menuItem)
        .sort((a, b) => a.name.localeCompare(b.name)),
    };
  };
  return weekDays(weekStart).map((date) => ({
    date: dateKey(date),
    lunch: cell(date, 'LUNCH'),
    dinner: cell(date, 'DINNER'),
  }));
}

// What stops a week from being published: a cell without exactly one pick,
// or a dish that has been hidden since it was added.
export function publishProblems(
  weekStart: Date,
  dishes: WeekDish[],
): CellProblem[] {
  const problems: CellProblem[] = [];
  for (const date of weekDays(weekStart)) {
    for (const mealPeriod of MEAL_PERIODS) {
      const cell = cellOf(dishes, date, mealPeriod);
      const picks = cell.filter((d) => d.isPick).length;
      if (picks !== 1) {
        problems.push({
          date: dateKey(date),
          mealPeriod,
          reason: picks === 0 ? 'NO_PICK' : 'MULTIPLE_PICKS',
        });
      }
      for (const d of cell.filter((d) => !d.menuItem.isAvailable)) {
        problems.push({
          date: dateKey(date),
          mealPeriod,
          reason: 'UNAVAILABLE_DISH',
          dish: d.menuItem.name,
        });
      }
    }
  }
  return problems;
}

const dishKey = (d: WeekDish) =>
  `${dateKey(d.date)}|${d.mealPeriod}|${d.menuItem.id}`;

// Dishes that are in `before` and no longer in `after`.
export function removedDishes(before: WeekDish[], after: WeekDish[]) {
  const kept = new Set(after.map(dishKey));
  return before.filter((d) => !kept.has(dishKey(d)));
}
