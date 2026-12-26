import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { CreateMenuItemDto } from './create-menu-item.dto';
import { UpdateMenuItemDto } from './update-menu-item.dto';

describe('menu item imagePath', () => {
  const base = {
    name: 'x',
    description: 'y',
    category: 'MAIN',
    priceMinor: 1,
    tags: [],
  };
  const errorsFor = async (imagePath: unknown) => {
    const results = await Promise.all([
      validate(plainToInstance(CreateMenuItemDto, { ...base, imagePath })),
      validate(plainToInstance(UpdateMenuItemDto, { imagePath })),
    ]);
    return results.map((errors) => errors.map((e) => e.property));
  };

  it('accepts a relative key, or none', async () => {
    for (const value of ['menu/gyudon', 'site/office-lunch', null]) {
      expect(await errorsFor(value)).toEqual([[], []]);
    }
  });

  it('rejects URLs, parent paths, leading slashes and unsafe characters', async () => {
    for (const value of [
      'http://x.test/a',
      'HTTPS://x.test/a',
      '//x.test/a',
      '/menu/a',
      'menu/../a',
      'menu/a b',
      'data:image/png',
      '',
      5,
    ]) {
      expect(await errorsFor(value)).toEqual([['imagePath'], ['imagePath']]);
    }
  });
});
