import { NotFoundException } from '@nestjs/common';
import { MenuService } from './menu.service';
import { PrismaService } from '../prisma/prisma.service';
import { KitchenService } from '../kitchen/kitchen.service';

describe('MenuService', () => {
  let service: MenuService;
  let menuItem: {
    findMany: jest.Mock;
    findFirst: jest.Mock;
    create: jest.Mock;
  };

  beforeEach(() => {
    menuItem = {
      findMany: jest.fn().mockResolvedValue([]),
      findFirst: jest.fn(),
      create: jest.fn(),
    };
    service = new MenuService(
      { menuItem } as unknown as PrismaService,
      { getKitchenId: () => Promise.resolve('kit_1') } as KitchenService,
    );
  });

  it('returns only available dishes on the public menu', async () => {
    await service.findAvailable({});
    expect(menuItem.findMany).toHaveBeenCalledWith({
      where: { isAvailable: true },
      orderBy: { name: 'asc' },
    });
  });

  it('keeps the public menu available-only even when asked otherwise', async () => {
    await service.findAvailable({ available: false });
    expect(menuItem.findMany).toHaveBeenCalledWith({
      where: { isAvailable: true },
      orderBy: { name: 'asc' },
    });
  });

  it('filters by category, cuisine and plan goal', async () => {
    await service.findAvailable({
      category: 'MAIN',
      cuisine: 'JAPANESE',
      planGoal: 'SLIMMING',
    });
    expect(menuItem.findMany).toHaveBeenCalledWith({
      where: {
        category: 'MAIN',
        cuisine: 'JAPANESE',
        planGoal: 'SLIMMING',
        isAvailable: true,
      },
      orderBy: { name: 'asc' },
    });
  });

  it('hides an unavailable dish from the public detail lookup', async () => {
    menuItem.findFirst.mockResolvedValue(null);
    await expect(service.findAvailableOne('m9')).rejects.toThrow(
      NotFoundException,
    );
    expect(menuItem.findFirst).toHaveBeenCalledWith({
      where: { id: 'm9', isAvailable: true },
    });
  });

  it('lets the admin list include unavailable dishes', async () => {
    await service.findAll({});
    expect(menuItem.findMany).toHaveBeenCalledWith({
      where: {},
      orderBy: { name: 'asc' },
    });
    await service.findAll({ available: false });
    expect(menuItem.findMany).toHaveBeenLastCalledWith({
      where: { isAvailable: false },
      orderBy: { name: 'asc' },
    });
  });

  it('creates a dish in the kitchen', async () => {
    await service.create({
      name: 'x',
      description: 'y',
      category: 'MAIN',
      priceMinor: 1,
      tags: [],
    });
    expect(menuItem.create).toHaveBeenCalledWith({
      data: {
        name: 'x',
        description: 'y',
        category: 'MAIN',
        priceMinor: 1,
        tags: [],
        kitchenId: 'kit_1',
      },
    });
  });
});
