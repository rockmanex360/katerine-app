import { PricingService } from './pricing.service';

describe('PricingService', () => {
  const service = new PricingService();

  it('sums menu item price + addons, per quantity, across non-skipped slots', () => {
    const result = service.calculate(
      [
        {
          isSkipped: false,
          mealSelections: [
            {
              menuItemPriceMinor: 4500000,
              quantity: 2,
              addons: [{ priceMinor: 500000 }],
            },
          ],
        },
        {
          isSkipped: false,
          mealSelections: [
            { menuItemPriceMinor: 3800000, quantity: 1, addons: [] },
          ],
        },
      ],
      0,
    );
    // (4500000 + 500000) * 2 = 10000000, + 3800000 = 13800000
    expect(result).toEqual({
      subtotalMinor: 13800000,
      discountMinor: 0,
      totalMinor: 13800000,
    });
  });

  it('excludes skipped slots from the subtotal', () => {
    const result = service.calculate(
      [
        {
          isSkipped: true,
          mealSelections: [
            { menuItemPriceMinor: 999999, quantity: 5, addons: [] },
          ],
        },
        {
          isSkipped: false,
          mealSelections: [
            { menuItemPriceMinor: 1000000, quantity: 1, addons: [] },
          ],
        },
      ],
      0,
    );
    expect(result.subtotalMinor).toBe(1000000);
  });

  it('includes add-ons in the discount base', () => {
    const result = service.calculate(
      [
        {
          isSkipped: false,
          mealSelections: [
            {
              menuItemPriceMinor: 4690000,
              quantity: 1,
              addons: [{ priceMinor: 1200000 }],
            },
          ],
        },
      ],
      5,
    );
    // (4690000 meal + 1200000 add-on) * 5% = 294500; meals-only would give 234500
    expect(result).toEqual({
      subtotalMinor: 5890000,
      discountMinor: 294500,
      totalMinor: 5595500,
    });
  });

  it('floors the discount instead of rounding', () => {
    const result = service.calculate(
      [
        {
          isSkipped: false,
          mealSelections: [
            { menuItemPriceMinor: 100001, quantity: 1, addons: [] },
          ],
        },
      ],
      10,
    );
    // 100001 * 10% = 10000.1 -> floor to 10000
    expect(result.discountMinor).toBe(10000);
    expect(result.totalMinor).toBe(90001);
  });
});
