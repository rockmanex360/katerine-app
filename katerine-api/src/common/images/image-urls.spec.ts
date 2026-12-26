import { imageSource, withImageUrls } from './image-urls';

describe('image URLs', () => {
  const original = process.env.IMAGE_BASE_URL;
  beforeEach(() => {
    process.env.IMAGE_BASE_URL = 'https://cdn.test/images';
  });
  afterAll(() => {
    if (original === undefined) delete process.env.IMAGE_BASE_URL;
    else process.env.IMAGE_BASE_URL = original;
  });

  const expected = {
    src: 'https://cdn.test/images/menu/gyudon-960.webp',
    srcSet:
      'https://cdn.test/images/menu/gyudon-480.webp 480w, https://cdn.test/images/menu/gyudon-960.webp 960w',
  };

  it('builds the 960 URL and both widths', () => {
    expect(imageSource('menu/gyudon')).toEqual(expected);
  });

  it('does not double the slash after the base URL', () => {
    process.env.IMAGE_BASE_URL = 'https://cdn.test/images/';
    expect(imageSource('menu/gyudon')).toEqual(expected);
  });

  it('is null without a key or without a base URL', () => {
    expect(imageSource(null)).toBeNull();
    delete process.env.IMAGE_BASE_URL;
    expect(imageSource('menu/gyudon')).toBeNull();
    expect(withImageUrls({ imagePath: 'menu/gyudon' })).toEqual({
      imagePath: 'menu/gyudon',
      imageUrl: null,
      imageSrcSet: null,
    });
  });

  it('adds the URLs to menu items wherever they are nested', () => {
    const date = new Date('2026-12-28T00:00:00Z');
    const result = withImageUrls({
      date,
      days: [{ lunch: { pick: { imagePath: 'menu/gyudon' }, dishes: [] } }],
      other: [{ imagePath: null }, { name: 'x' }],
    });
    expect(result).toEqual({
      date,
      days: [
        {
          lunch: {
            pick: {
              imagePath: 'menu/gyudon',
              imageUrl: expected.src,
              imageSrcSet: expected.srcSet,
            },
            dishes: [],
          },
        },
      ],
      other: [
        { imagePath: null, imageUrl: null, imageSrcSet: null },
        { name: 'x' },
      ],
    });
  });
});
