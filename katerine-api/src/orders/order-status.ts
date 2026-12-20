import { OrderStatus, PlanStatus, SlotStatus } from '@prisma/client';

export const ORDER_TRANSITIONS: Record<OrderStatus, readonly OrderStatus[]> = {
  PENDING_PAYMENT: ['CONFIRMED', 'CANCELLED'],
  CONFIRMED: ['IN_PROGRESS', 'CANCELLED'],
  IN_PROGRESS: ['COMPLETED', 'CANCELLED'],
  COMPLETED: [],
  CANCELLED: [],
};

export const INITIAL_ORDER_STATUS: OrderStatus = 'PENDING_PAYMENT';

export const SLOT_TRANSITIONS: Record<SlotStatus, readonly SlotStatus[]> = {
  SCHEDULED: ['LOCKED', 'SKIPPED'],
  LOCKED: ['PACKED'],
  PACKED: ['OUT_FOR_DELIVERY'],
  OUT_FOR_DELIVERY: ['DELIVERED', 'FAILED'],
  DELIVERED: [],
  FAILED: [],
  SKIPPED: ['SCHEDULED'],
};

export function canTransition(from: OrderStatus, to: OrderStatus): boolean {
  return ORDER_TRANSITIONS[from].includes(to);
}

export function canSlotTransition(from: SlotStatus, to: SlotStatus): boolean {
  return SLOT_TRANSITIONS[from].includes(to);
}

// Orders that are not in a final state can still have their slots edited.
export const EDITABLE_ORDER_STATUSES = (
  Object.keys(ORDER_TRANSITIONS) as OrderStatus[]
).filter((s) => ORDER_TRANSITIONS[s].length > 0);

// A customer can change, skip or unskip a slot until the kitchen locks it.
export const EDITABLE_SLOT_STATUSES: readonly SlotStatus[] = [
  'SCHEDULED',
  'SKIPPED',
];

// Customers cannot cancel once delivery has started. An admin still can.
export function canCustomerCancel(status: OrderStatus): boolean {
  return status !== 'IN_PROGRESS' && canTransition(status, 'CANCELLED');
}

const isFinalOrderStatus = (s: OrderStatus) =>
  ORDER_TRANSITIONS[s].length === 0;

// The plan ends with its order. An admin override that reopens a final order
// also reopens the plan. Any other change leaves the plan status alone.
export function planStatusAfter(
  from: OrderStatus,
  to: OrderStatus,
): PlanStatus | undefined {
  if (isFinalOrderStatus(to)) return 'ENDED';
  if (isFinalOrderStatus(from)) return 'ACTIVE';
  return undefined;
}
