import { dateChipParts, earliestValidDeliveryDate, todayDateKey } from "./format";
import type { MenuItem, Order, DeliverySlot, OrderStatus } from "./types";

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  PENDING_PAYMENT: "Pending Payment",
  CONFIRMED: "Confirmed",
  IN_PROGRESS: "In Progress",
  COMPLETED: "Completed",
  CANCELLED: "Cancelled",
};

export function packsPerDay(order: Order): number {
  const firstActive = order.slots.find((s) => !s.isSkipped);
  if (!firstActive) return 0;
  return firstActive.mealSelections.reduce((sum, m) => sum + m.quantity, 0);
}

export function nextDeliveryLine(order: Order): string {
  if (order.status === "CANCELLED") return "Order cancelled";

  const today = todayDateKey();
  const activeSlots = order.slots.filter((s) => !s.isSkipped);
  const upcoming = activeSlots
    .filter((s) => s.deliveryDate.slice(0, 10) >= today)
    .sort((a, b) => a.deliveryDate.localeCompare(b.deliveryDate))[0];

  if (upcoming) {
    const { dow, day, month } = dateChipParts(upcoming.deliveryDate);
    return `Next delivery: ${dow}, ${day} ${month} · ${order.deliveryStart}–${order.deliveryEnd}`;
  }
  return `All ${activeSlots.length} deliveries completed`;
}

export function slotStatusLabel(order: Order, slot: DeliverySlot): string {
  if (order.status === "CANCELLED") return "Cancelled";
  if (slot.isSkipped) return "Skipped";
  if (slot.status === "DELIVERED") return "Delivered";
  return "Upcoming";
}

/**
 * Server is still the source of truth (PATCH rejects past-cutoff edits) —
 * this only avoids showing Edit/Skip controls the server would reject.
 */
export function slotIsEditable(
  order: Order,
  slot: DeliverySlot,
  leadTimeHours: number,
  operatingDays: string[],
): boolean {
  if (order.status === "CANCELLED" || slot.status === "DELIVERED") return false;
  const cutoffDate = earliestValidDeliveryDate(new Date(), leadTimeHours, operatingDays);
  return slot.deliveryDate.slice(0, 10) >= cutoffDate;
}

export function slotMealSummary(slot: DeliverySlot, menuById: Map<string, MenuItem>): string {
  if (slot.mealSelections.length === 0) return "—";
  if (slot.mealSelections.length === 1) {
    const sel = slot.mealSelections[0];
    const name = menuById.get(sel.menuItemId)?.name ?? "Meal";
    return sel.quantity > 1 ? `${sel.quantity} × ${name}` : name;
  }
  const total = slot.mealSelections.reduce((sum, m) => sum + m.quantity, 0);
  return `${total} meals`;
}
