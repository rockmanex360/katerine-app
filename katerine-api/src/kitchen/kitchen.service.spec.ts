import { KitchenService } from './kitchen.service';
import { PrismaService } from '../prisma/prisma.service';

describe('KitchenService', () => {
  it('finds the kitchen once and reuses it', async () => {
    const findFirstOrThrow = jest.fn().mockResolvedValue({ id: 'kit_1' });
    const service = new KitchenService({
      kitchen: { findFirstOrThrow },
    } as unknown as PrismaService);

    expect(await service.getKitchenId()).toBe('kit_1');
    expect(await service.getKitchenId()).toBe('kit_1');
    expect(findFirstOrThrow).toHaveBeenCalledTimes(1);
  });
});
