import menu from './menu.json';
import photos from './photos.json';

describe('seed photos', () => {
  const keys: string[] = Object.values(photos);

  it('maps each original file to its own key', () => {
    expect(new Set(keys).size).toBe(keys.length);
  });

  it('has a photo for every menu item and no menu photo left over', () => {
    expect(keys.filter((k) => k.startsWith('menu/')).sort()).toEqual(
      menu.map((i) => i.image).sort(),
    );
    expect(keys).toEqual(
      expect.arrayContaining(['site/kitchen', 'site/office-lunch']),
    );
  });
});
