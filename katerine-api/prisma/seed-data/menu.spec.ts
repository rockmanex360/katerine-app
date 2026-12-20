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
});
