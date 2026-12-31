import 'reflect-metadata';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import {
  CreateOrderDto,
  MAX_QUANTITY_PER_SELECTION,
  MAX_SLOTS_PER_ORDER,
} from './create-order.dto';

const slot = (quantity = 1) => ({
  deliveryDate: '2030-01-01',
  mealSelections: [{ quantity, menuItemId: 'm1', addonIds: [] }],
});

const check = (deliverySlots: object[]) =>
  validate(
    plainToInstance(CreateOrderDto, {
      mode: 'SUBSCRIPTION',
      deliveryAddressId: 'a1',
      deliveryWindow: { start: '11:00', end: '11:45' },
      deliverySlots,
    }),
  );

describe('CreateOrderDto size bounds', () => {
  it('accepts an ordinary plan', async () => {
    expect(await check([slot(), slot(2)])).toHaveLength(0);
  });

  it('accepts a quantity at the limit and rejects one above it', async () => {
    expect(await check([slot(MAX_QUANTITY_PER_SELECTION)])).toHaveLength(0);
    expect(await check([slot(MAX_QUANTITY_PER_SELECTION + 1)])).toHaveLength(1);
  });

  it('rejects the quantity that overflowed the total before this fix', async () => {
    expect(await check([slot(2_000_000_000)])).toHaveLength(1);
  });

  it('accepts a 40-slot plan and the limit, rejects one slot more', async () => {
    const slots = (n: number) => Array.from({ length: n }, () => slot());
    expect(await check(slots(40))).toHaveLength(0);
    expect(await check(slots(MAX_SLOTS_PER_ORDER))).toHaveLength(0);
    expect(await check(slots(MAX_SLOTS_PER_ORDER + 1))).toHaveLength(1);
  });
});
