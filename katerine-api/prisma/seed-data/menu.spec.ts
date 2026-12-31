import menu from './menu.json';

describe('seed menu', () => {
  const count = (category: string) =>
    menu.filter((i) => i.category === category).length;

  it('has 40 mains, 18 sides and 17 drinks with unique ids', () => {
    expect([count('MAIN'), count('SIDE'), count('DRINK')]).toEqual([
      40, 18, 17,
    ]);
    expect(new Set(menu.map((i) => i.id)).size).toBe(menu.length);
  });

  it('tags every item Halal and describes it', () => {
    for (const item of menu) {
      expect(item.tags).toContain('Halal');
      expect(item.description.length).toBeGreaterThan(0);
    }
  });

  it('gives only mains a cuisine and a plan goal', () => {
    for (const item of menu) {
      const isMain = item.category === 'MAIN';
      expect(item.cuisine !== null).toBe(isMain);
      expect(item.planGoal !== null).toBe(isMain);
    }
  });

  it('has plausible, energy-consistent macros for every item', () => {
    for (const i of menu) {
      const { caloriesKcal: kcal, proteinG, carbsG, fatG } = i;
      expect(Number.isInteger(kcal) && kcal > 0 && kcal <= 1000).toBe(true);
      for (const g of [proteinG, carbsG, fatG]) {
        expect(Number.isInteger(g) && g >= 0 && g <= 150).toBe(true);
      }
      // 4/4/9 kcal per g, ±15 % (10 kcal floor for near-zero drinks like tea)
      const energy = 4 * proteinG + 4 * carbsG + 9 * fatG;
      expect(Math.abs(energy - kcal)).toBeLessThanOrEqual(
        Math.max(0.15 * kcal, 10),
      );
    }
  });
});
