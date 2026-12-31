import { BadRequestException, Injectable } from '@nestjs/common';

export interface SlotInput {
  isSkipped: boolean;
  mealSelections: {
    menuItemPriceMinor: number;
    quantity: number;
    addons: { priceMinor: number }[];
  }[];
}

@Injectable()
export class PricingService {
  calculate(
    slots: SlotInput[],
    discountPercent: number,
  ): { subtotalMinor: number; discountMinor: number; totalMinor: number } {
    const subtotalMinor = slots
      .filter((slot) => !slot.isSkipped)
      .reduce((slotSum, slot) => slotSum + this.slotTotal(slot), 0);

    const discountMinor = Math.floor((subtotalMinor * discountPercent) / 100);
    const totalMinor = subtotalMinor - discountMinor;

    // Order amounts are BIGINT in the database but plain numbers in the API, so
    // nothing above 2^53 may be stored: it could not be read back. The product
    // subtotal * percent is the widest value computed above, so it has to stay
    // exact too, or the floored discount would be silently off.
    const amounts = [subtotalMinor, discountMinor, totalMinor];
    if (
      !amounts.every(Number.isSafeInteger) ||
      subtotalMinor * discountPercent > Number.MAX_SAFE_INTEGER
    ) {
      throw new BadRequestException('Order total is too large');
    }

    return { subtotalMinor, discountMinor, totalMinor };
  }

  private slotTotal(slot: SlotInput): number {
    return slot.mealSelections.reduce((sum, sel) => {
      const addonsTotal = sel.addons.reduce(
        (a, addon) => a + addon.priceMinor,
        0,
      );
      return sum + (sel.menuItemPriceMinor + addonsTotal) * sel.quantity;
    }, 0);
  }
}
