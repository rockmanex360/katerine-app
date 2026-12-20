import { MealPeriod } from '@prisma/client';
import { addUtcDays, dateKey } from '../../src/scheduling/date.util';
import { weekDays, weekStartOf } from '../../src/weekly-menu/weekly-menu.util';

export interface DemoMain {
  id: string;
  cuisine: string | null;
}

export interface DemoWeek {
  id: string;
  weekStart: Date;
  published: boolean;
  dishes: {
    date: Date;
    mealPeriod: MealPeriod;
    menuItemId: string;
    isPick: boolean;
  }[];
}

const CUISINES = ['INDONESIAN', 'WESTERN', 'JAPANESE', 'CHINESE'];
const PERIODS: MealPeriod[] = ['LUNCH', 'DINNER'];

// The week of `base`, the week after it (both published) and the one after
// that as a draft with Monday to Wednesday filled in. Each cell offers one
// main from every cuisine and picks one of them, rotating through the menu so
// picks differ from day to day.
export function buildDemoWeeks(base: Date, mains: DemoMain[]): DemoWeek[] {
  const byCuisine = CUISINES.map((c) => mains.filter((m) => m.cuisine === c));
  const first = weekStartOf(base);

  return [0, 1, 2].map((week) => {
    const weekStart = addUtcDays(first, 7 * week);
    const filledDays = week === 2 ? 3 : 5;
    const dishes = weekDays(weekStart)
      .slice(0, filledDays)
      .flatMap((date, dayIndex) =>
        PERIODS.flatMap((mealPeriod, periodIndex) => {
          const slot = week * 10 + dayIndex * 2 + periodIndex;
          const pickCuisine = slot % CUISINES.length;
          return byCuisine.map((list, cuisineIndex) => ({
            date,
            mealPeriod,
            menuItemId: list[slot % list.length].id,
            isPick: cuisineIndex === pickCuisine,
          }));
        }),
      );
    return {
      id: `wm_demo_${dateKey(weekStart)}`,
      weekStart,
      published: week < 2,
      dishes,
    };
  });
}
