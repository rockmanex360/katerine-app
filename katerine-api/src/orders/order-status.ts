import { OrderStatus } from '@prisma/client';

export const ORDER_TRANSITIONS: Record<OrderStatus, readonly OrderStatus[]> = {
  PENDING_PAYMENT: ['CONFIRMED', 'CANCELLED'],
  CONFIRMED: ['IN_PROGRESS', 'CANCELLED'],
  IN_PROGRESS: ['COMPLETED', 'CANCELLED'],
  COMPLETED: [],
  CANCELLED: [],
};

export function canTransition(from: OrderStatus, to: OrderStatus): boolean {
  return ORDER_TRANSITIONS[from].includes(to);
}

// Orders that are not in a final state can still have their slots edited.
export const EDITABLE_ORDER_STATUSES = (
  Object.keys(ORDER_TRANSITIONS) as OrderStatus[]
).filter((s) => ORDER_TRANSITIONS[s].length > 0);

// Customers cannot cancel once delivery has started. An admin still can.
export function canCustomerCancel(status: OrderStatus): boolean {
  return status !== 'IN_PROGRESS' && canTransition(status, 'CANCELLED');
}
