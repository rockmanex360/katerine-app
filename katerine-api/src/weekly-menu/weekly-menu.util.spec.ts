import { MenuItem } from '@prisma/client';
import { dateKey } from '../scheduling/date.util';
import {
  WeekDish,
  buildDays,
  parseDateKey,
  publishProblems,
  removedDishes,
  weekDays,
  weekStartOf,
} from './weekly-menu.util';

const day = (s: string) => new Date(`${s}T00:00:00Z`);
const monday = day('2026-12-21');

const item = (id: string, isAvailable = true) =>
  ({ id, name: `Dish ${id}`, isAvailable }) as MenuItem;
const dish = (
  date: string,
  mealPeriod: 'LUNCH' | 'DINNER',
  id: string,
  isPick = false,
  isAvailable = true,
): WeekDish => ({
  date: day(date),
  mealPeriod,
  isPick,
  menuItem: item(id, isAvailable),
});

// Every cell of the week with one pick.
const fullWeek = () =>
  weekDays(monday).flatMap((d) =>
    (['LUNCH', 'DINNER'] as const).map((p) => dish(dateKey(d), p, 'a', true)),
  );

describe('weekStartOf', () => {
  it.each([
    ['2026-12-21', '2026-12-21'], // Monday
    ['2026-12-23', '2026-12-21'], // Wednesday
    ['2026-12-25', '2026-12-21'], // Friday
    ['2026-12-26', '2026-12-28'], // Saturday rolls to next week
    ['2026-12-27', '2026-12-28'], // Sunday rolls to next week
    ['2026-12-28', '2026-12-28'],
  ])('%s belongs to the week of %s', (input, expected) => {
    expect(dateKey(weekStartOf(day(input)))).toBe(expected);
  });
});

describe('parseDateKey', () => {
  it('accepts real days only', () => {
    expect(parseDateKey('2026-12-21')).toEqual(monday);
    expect(parseDateKey('2026-02-31')).toBeNull();
    expect(parseDateKey('2026-12-21T10:00:00Z')).toBeNull();
    expect(parseDateKey('tomorrow')).toBeNull();
  });
});

describe('publishProblems', () => {
  it('has none for a complete week', () => {
    expect(publishProblems(monday, fullWeek())).toEqual([]);
  });

  it('lists every cell without a pick', () => {
    const dishes = fullWeek().filter(
      (d) => !(dateKey(d.date) === '2026-12-23' && d.mealPeriod === 'DINNER'),
    );
    dishes.push(dish('2026-12-24', 'LUNCH', 'b')); // a dish but no pick
    const withoutPick = dishes.filter(
      (d) =>
        !(
          dateKey(d.date) === '2026-12-24' &&
          d.mealPeriod === 'LUNCH' &&
          d.isPick
        ),
    );
    expect(publishProblems(monday, withoutPick)).toEqual([
      { date: '2026-12-23', mealPeriod: 'DINNER', reason: 'NO_PICK' },
      { date: '2026-12-24', mealPeriod: 'LUNCH', reason: 'NO_PICK' },
    ]);
  });

  it('rejects two picks in one cell', () => {
    const dishes = [...fullWeek(), dish('2026-12-21', 'LUNCH', 'b', true)];
    expect(publishProblems(monday, dishes)).toEqual([
      { date: '2026-12-21', mealPeriod: 'LUNCH', reason: 'MULTIPLE_PICKS' },
    ]);
  });

  it('flags a dish that has been hidden since it was added', () => {
    const dishes = [
      ...fullWeek(),
      dish('2026-12-22', 'DINNER', 'h', false, false),
    ];
    expect(publishProblems(monday, dishes)).toEqual([
      {
        date: '2026-12-22',
        mealPeriod: 'DINNER',
        reason: 'UNAVAILABLE_DISH',
        dish: 'Dish h',
      },
    ]);
  });
});

describe('buildDays', () => {
  it('returns all five weekdays, each with a lunch and a dinner', () => {
    const days = buildDays(monday, []);
    expect(days.map((d) => d.date)).toEqual([
      '2026-12-21',
      '2026-12-22',
      '2026-12-23',
      '2026-12-24',
      '2026-12-25',
    ]);
    expect(days[0].lunch).toEqual({ pick: null, dishes: [] });
  });

  it('includes the pick among the dishes and can hide unavailable ones', () => {
    const dishes = [
      dish('2026-12-21', 'LUNCH', 'a', true),
      dish('2026-12-21', 'LUNCH', 'b'),
      dish('2026-12-21', 'DINNER', 'h', true, false),
      dish('2026-12-21', 'DINNER', 'c'),
    ];
    const [first] = buildDays(monday, dishes, (i) => i.isAvailable);
    expect(first.lunch.pick?.id).toBe('a');
    expect(first.lunch.dishes.map((i) => i.id)).toEqual(['a', 'b']);
    expect(first.dinner.pick).toBeNull();
    expect(first.dinner.dishes.map((i) => i.id)).toEqual(['c']);
  });
});

describe('removedDishes', () => {
  it('returns the dishes that are gone, per day and meal', () => {
    const before = [
      dish('2026-12-21', 'LUNCH', 'a', true),
      dish('2026-12-21', 'LUNCH', 'b'),
      dish('2026-12-21', 'DINNER', 'b'),
    ];
    const after = [
      dish('2026-12-21', 'LUNCH', 'a', true),
      dish('2026-12-21', 'DINNER', 'b'),
    ];
    expect(
      removedDishes(before, after).map(
        (d) => `${d.mealPeriod}:${d.menuItem.id}`,
      ),
    ).toEqual(['LUNCH:b']);
  });
});
