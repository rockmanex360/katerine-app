import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { UpdateOrderStatusDto } from './update-order-status.dto';

const check = (body: object) =>
  validate(plainToInstance(UpdateOrderStatusDto, body));

describe('UpdateOrderStatusDto', () => {
  it('accepts a plain status change', async () => {
    expect(await check({ status: 'CONFIRMED' })).toHaveLength(0);
  });

  it('requires a reason when forcing', async () => {
    expect(await check({ status: 'CANCELLED', force: true })).toHaveLength(1);
    expect(
      await check({ status: 'CANCELLED', force: true, reason: '   ' }),
    ).toHaveLength(1);
  });

  it('accepts force with a reason', async () => {
    expect(
      await check({ status: 'CANCELLED', force: true, reason: 'refund' }),
    ).toHaveLength(0);
  });
});
