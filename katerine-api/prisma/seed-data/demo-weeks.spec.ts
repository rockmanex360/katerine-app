import { dateKey } from '../../src/scheduling/date.util';
import { publishProblems } from '../../src/weekly-menu/weekly-menu.util';
import menu from './menu.json';
import { buildDemoWeeks } from './demo-weeks';

const mains = menu.filter((i) => i.category === 'MAIN');
const monday = new Date('2026-12-21T00:00:00Z');

describe('demo weeks', () => {
  const weeks = buildDemoWeeks(monday, mains);

  it('publishes this week and next and leaves a draft after them', () => {
    expect(weeks.map((w) => [dateKey(w.weekStart), w.published])).toEqual([
      ['2026-12-21', true],
      ['2026-12-28', true],
      ['2027-01-04', false],
    ]);
  });

  it('gives published weeks one pick in every cell, so they can be published', () => {
    for (const week of weeks.filter((w) => w.published)) {
      const dishes = week.dishes.map((d) => ({
        ...d,
        menuItem: {
          ...menu.find((i) => i.id === d.menuItemId)!,
          isAvailable: true,
        },
      }));
      expect(publishProblems(week.weekStart, dishes as never)).toEqual([]);
    }
  });

  it('offers four dishes from different cuisines per cell and varies the picks', () => {
    const week = weeks[0];
    const cuisines = new Map<string, string[]>();
    for (const d of week.dishes) {
      const key = `${dateKey(d.date)}|${d.mealPeriod}`;
      cuisines.set(key, [
        ...(cuisines.get(key) ?? []),
        mains.find((m) => m.id === d.menuItemId)!.cuisine!,
      ]);
    }
    expect(cuisines.size).toBe(10);
    for (const list of cuisines.values()) expect(new Set(list).size).toBe(4);
    const picks = week.dishes.filter((d) => d.isPick).map((d) => d.menuItemId);
    expect(new Set(picks).size).toBeGreaterThan(6);
  });

  it('only fills Monday to Wednesday of the draft', () => {
    const days = new Set(weeks[2].dishes.map((d) => dateKey(d.date)));
    expect([...days]).toEqual(['2027-01-04', '2027-01-05', '2027-01-06']);
  });

  it('starts on the next Monday when the base is a weekend', () => {
    const saturday = buildDemoWeeks(new Date('2026-12-19T00:00:00Z'), mains);
    expect(dateKey(saturday[0].weekStart)).toBe('2026-12-21');
  });
});
