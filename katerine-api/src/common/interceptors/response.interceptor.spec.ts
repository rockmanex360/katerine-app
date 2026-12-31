import { ExecutionContext } from '@nestjs/common';
import { firstValueFrom, of } from 'rxjs';
import { ResponseInterceptor } from './response.interceptor';

describe('ResponseInterceptor money columns', () => {
  it('returns BigInt order totals above 2^31 as plain JSON numbers', async () => {
    // What Prisma hands back for an Order whose columns are BIGINT.
    const order = {
      id: 'o1',
      subtotalMinor: 10_000_000_000n,
      discountMinor: 0n,
      totalMinor: 10_000_000_000n,
      slots: [],
    };
    const res = await firstValueFrom(
      new ResponseInterceptor().intercept({} as ExecutionContext, {
        handle: () => of(order),
      }),
    );
    const json = JSON.parse(JSON.stringify(res)) as {
      data: Record<string, unknown>;
    };
    expect(json.data).toMatchObject({
      subtotalMinor: 10_000_000_000,
      discountMinor: 0,
      totalMinor: 10_000_000_000,
    });
    expect(typeof json.data.totalMinor).toBe('number');
  });
});
