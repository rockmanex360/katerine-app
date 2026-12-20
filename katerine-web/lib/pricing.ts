import type { Addon, CreateOrderRequest, DeliveryWindow, MenuItem, OrderMode } from "@/lib/types";
import type { OrderSlot } from "@/store/orderStore";

export interface EstimatedTotal {
  subtotalMinor: number;
  discountMinor: number;
  totalMinor: number;
  activeSlotCount: number;
  mealCount: number;
}

/**
 * Client-side display estimate only — mirrors PricingService.calculate() so the
 * builder/summary can show a live number, but the authoritative total always
 * comes from the server at POST /api/orders.
 */
export function estimateTotal(
  slots: OrderSlot[],
  menuById: Map<string, MenuItem>,
  addonById: Map<string, Addon>,
  discountPercent: number,
): EstimatedTotal {
  const activeSlots = slots.filter((slot) => !slot.isSkipped);

  let subtotalMinor = 0;
  let mealCount = 0;
  for (const slot of activeSlots) {
    for (const sel of slot.selections) {
      const menuPrice = menuById.get(sel.menuItemId)?.priceMinor ?? 0;
      const addonsTotal = sel.addonIds.reduce(
        (sum, id) => sum + (addonById.get(id)?.priceMinor ?? 0),
        0,
      );
      subtotalMinor += (menuPrice + addonsTotal) * sel.quantity;
      mealCount += sel.quantity;
    }
  }

  const discountMinor = Math.floor((subtotalMinor * discountPercent) / 100);
  return {
    subtotalMinor,
    discountMinor,
    totalMinor: subtotalMinor - discountMinor,
    activeSlotCount: activeSlots.length,
    mealCount,
  };
}

export function toCreateOrderRequest(
  mode: OrderMode,
  presetId: string | null,
  slots: OrderSlot[],
  deliveryAddressId: string,
  deliveryWindow: DeliveryWindow,
): CreateOrderRequest {
  return {
    mode,
    presetId: presetId ?? undefined,
    deliveryAddressId,
    deliveryWindow,
    deliverySlots: slots.map((slot) => ({
      deliveryDate: slot.deliveryDate,
      isSkipped: slot.isSkipped,
      mealSelections: slot.selections.map((s) => ({
        personLabel: mode === "BULK" ? undefined : s.personLabel,
        quantity: s.quantity,
        menuItemId: s.menuItemId,
        addonIds: s.addonIds,
      })),
    })),
  };
}
