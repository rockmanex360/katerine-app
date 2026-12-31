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

  it('keeps exact totals above the old 32-bit limit (Rp 100 million)', () => {
    // 2 slots x 10 packs x Rp 5,000,000 = Rp 100,000,000.00 before a 5% discount
    const slot = {
      isSkipped: false,
      mealSelections: [
        { menuItemPriceMinor: 500_000_000, quantity: 10, addons: [] },
      ],
    };
    const result = service.calculate([slot, slot], 5);
    expect(result).toEqual({
      subtotalMinor: 10_000_000_000,
      discountMinor: 500_000_000,
      totalMinor: 9_500_000_000,
    });
    expect(result.subtotalMinor).toBeGreaterThan(2 ** 31 - 1);
  });
});
