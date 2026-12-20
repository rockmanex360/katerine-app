import { OrderStatus } from '@prisma/client';
import {
  canCustomerCancel,
  canTransition,
  EDITABLE_ORDER_STATUSES,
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
});
