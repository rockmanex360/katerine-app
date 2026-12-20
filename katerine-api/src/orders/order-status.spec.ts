import { OrderStatus, SlotStatus } from '@prisma/client';
import {
  canCustomerCancel,
  canSlotTransition,
  canTransition,
  EDITABLE_ORDER_STATUSES,
  EDITABLE_SLOT_STATUSES,
  planStatusAfter,
  SLOT_TRANSITIONS,
} from './order-status';

describe('order-status', () => {
  const allowed: [OrderStatus, OrderStatus][] = [
    ['PENDING_PAYMENT', 'CONFIRMED'],
    ['PENDING_PAYMENT', 'CANCELLED'],
    ['CONFIRMED', 'IN_PROGRESS'],
    ['CONFIRMED', 'CANCELLED'],
    ['IN_PROGRESS', 'COMPLETED'],
    ['IN_PROGRESS', 'CANCELLED'],
  ];

  it.each(allowed)('allows %s -> %s', (from, to) => {
    expect(canTransition(from, to)).toBe(true);
  });

  it.each([
    ['COMPLETED', 'CANCELLED'],
    ['CANCELLED', 'CONFIRMED'],
    ['COMPLETED', 'IN_PROGRESS'],
    ['CONFIRMED', 'COMPLETED'],
    ['PENDING_PAYMENT', 'PENDING_PAYMENT'],
    ['CONFIRMED', 'PENDING_PAYMENT'],
  ] as [OrderStatus, OrderStatus][])('rejects %s -> %s', (from, to) => {
    expect(canTransition(from, to)).toBe(false);
  });

  it('lets customers cancel only before delivery starts', () => {
    expect(canCustomerCancel('PENDING_PAYMENT')).toBe(true);
    expect(canCustomerCancel('CONFIRMED')).toBe(true);
    expect(canCustomerCancel('IN_PROGRESS')).toBe(false);
    expect(canCustomerCancel('COMPLETED')).toBe(false);
    expect(canCustomerCancel('CANCELLED')).toBe(false);
  });

  it('treats every non-final status as editable', () => {
    expect(EDITABLE_ORDER_STATUSES).toEqual([
      'PENDING_PAYMENT',
      'CONFIRMED',
      'IN_PROGRESS',
    ]);
  });

  it('ends the plan with the order and reopens it on an override', () => {
    expect(planStatusAfter('CONFIRMED', 'CANCELLED')).toBe('ENDED');
    expect(planStatusAfter('IN_PROGRESS', 'COMPLETED')).toBe('ENDED');
    expect(planStatusAfter('CANCELLED', 'CONFIRMED')).toBe('ACTIVE');
    expect(planStatusAfter('PENDING_PAYMENT', 'CONFIRMED')).toBeUndefined();
  });
});

describe('slot-status', () => {
  const allowed: [SlotStatus, SlotStatus][] = [
    ['SCHEDULED', 'LOCKED'],
    ['SCHEDULED', 'SKIPPED'],
    ['LOCKED', 'PACKED'],
    ['PACKED', 'OUT_FOR_DELIVERY'],
    ['OUT_FOR_DELIVERY', 'DELIVERED'],
    ['OUT_FOR_DELIVERY', 'FAILED'],
    ['SKIPPED', 'SCHEDULED'],
  ];

  it.each(allowed)('allows %s -> %s', (from, to) => {
    expect(canSlotTransition(from, to)).toBe(true);
  });

  it.each([
    ['SCHEDULED', 'PACKED'],
    ['SCHEDULED', 'DELIVERED'],
    ['SCHEDULED', 'SCHEDULED'],
    ['LOCKED', 'SKIPPED'],
    ['LOCKED', 'SCHEDULED'],
    ['PACKED', 'DELIVERED'],
    ['DELIVERED', 'FAILED'],
    ['DELIVERED', 'SCHEDULED'],
    ['FAILED', 'DELIVERED'],
    ['SKIPPED', 'LOCKED'],
    ['SKIPPED', 'SKIPPED'],
  ] as [SlotStatus, SlotStatus][])('rejects %s -> %s', (from, to) => {
    expect(canSlotTransition(from, to)).toBe(false);
  });

  it('has a rule for every status and only known targets', () => {
    const all = Object.keys(SLOT_TRANSITIONS);
    expect(all).toHaveLength(7);
    for (const targets of Object.values(SLOT_TRANSITIONS)) {
      targets.forEach((t) => expect(all).toContain(t));
    }
  });

  it('lets customers edit only slots the kitchen has not locked', () => {
    expect(EDITABLE_SLOT_STATUSES).toEqual(['SCHEDULED', 'SKIPPED']);
  });
});
