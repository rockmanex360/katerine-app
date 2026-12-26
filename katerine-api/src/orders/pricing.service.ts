import { Injectable } from '@nestjs/common';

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
    const active = slots.filter((slot) => !slot.isSkipped);
    const subtotalMinor = active.reduce(
      (slotSum, slot) => slotSum + this.slotTotal(slot),
      0,
    );
    // The plan discount applies to meals only, never to add-ons.
    const mealsMinor = active.reduce(
      (sum, slot) =>
        sum +
        slot.mealSelections.reduce(
          (s, sel) => s + sel.menuItemPriceMinor * sel.quantity,
          0,
        ),
      0,
    );

    const discountMinor = Math.floor((mealsMinor * discountPercent) / 100);
    const totalMinor = subtotalMinor - discountMinor;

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
