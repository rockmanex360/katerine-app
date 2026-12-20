import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { KitchenService } from '../kitchen/kitchen.service';
import { WeeklyMenuService } from './weekly-menu.service';

const day = (s: string) => new Date(`${s}T00:00:00Z`);
const item = (id: string, extra = {}) => ({
  id,
  name: `Dish ${id}`,
  category: 'MAIN',
  isAvailable: true,
  ...extra,
});
const row = (
  date: string,
  mealPeriod: string,
  id: string,
  isPick = false,
  extra = {},
) => ({
  date: day(date),
  mealPeriod,
  isPick,
  menuItem: item(id, extra),
});
// One pick in every cell of the week of 2026-12-21.
const fullWeek = () =>
  ['21', '22', '23', '24', '25'].flatMap((d) =>
    ['LUNCH', 'DINNER'].map((p) => row(`2026-12-${d}`, p, 'a', true)),
  );
const cellsFor = (ids: string[], pickId = ids[0]) =>
  ['21', '22', '23', '24', '25'].flatMap((d) =>
    (['LUNCH', 'DINNER'] as const).map((mealPeriod) => ({
      date: `2026-12-${d}`,
      mealPeriod,
      menuItemIds: ids,
      pickId,
    })),
  );

describe('WeeklyMenuService', () => {
  let service: WeeklyMenuService;
  let prisma: {
    weeklyMenu: { findUnique: jest.Mock; update: jest.Mock; upsert: jest.Mock };
    weeklyMenuDish: {
      findMany: jest.Mock;
      deleteMany: jest.Mock;
      createMany: jest.Mock;
    };
    menuItem: { findMany: jest.Mock };
    mealSelection: { findMany: jest.Mock };
    $transaction: jest.Mock;
  };

  const menu = (status: 'DRAFT' | 'PUBLISHED', dishes = fullWeek()) => ({
    id: 'wm1',
    status,
    publishedAt: null,
    dishes,
  });

  beforeEach(() => {
    jest.useFakeTimers({ doNotFake: ['nextTick', 'setImmediate'] });
    prisma = {
      weeklyMenu: {
        findUnique: jest.fn().mockResolvedValue(null),
        update: jest.fn(),
        upsert: jest.fn().mockResolvedValue({ id: 'wm1' }),
      },
      weeklyMenuDish: {
        findMany: jest.fn().mockResolvedValue([]),
        deleteMany: jest.fn(),
        createMany: jest.fn(),
      },
      menuItem: {
        findMany: jest.fn().mockResolvedValue([item('a'), item('b')]),
      },
      mealSelection: { findMany: jest.fn().mockResolvedValue([]) },
      $transaction: jest.fn(),
    };
    prisma.$transaction.mockImplementation((fn: (tx: unknown) => unknown) =>
      fn(prisma),
    );
    service = new WeeklyMenuService(
      prisma as unknown as PrismaService,
      { getKitchenId: () => Promise.resolve('kit_1') } as KitchenService,
    );
  });

  afterEach(() => jest.useRealTimers());

  const requestedWeek = () =>
    (
      prisma.weeklyMenu.findUnique.mock.calls[0] as [
        { where: { kitchenId_weekStart: { weekStart: Date } } },
      ]
    )[0].where.kitchenId_weekStart.weekStart
      .toISOString()
      .slice(0, 10);

  describe('getPublished', () => {
    it('uses the Jakarta date, not the UTC one', async () => {
      // Monday 01:00 in Jakarta is still Sunday in UTC.
      jest.setSystemTime(new Date('2026-12-20T18:00:00Z'));
      await service.getPublished();
      expect(requestedWeek()).toBe('2026-12-21');
    });

    it.each([
      ['2026-12-19T05:00:00Z', '2026-12-21'], // Saturday
      ['2026-12-20T05:00:00Z', '2026-12-21'], // Sunday
      ['2026-12-21T05:00:00Z', '2026-12-21'], // Monday
      ['2026-12-25T16:59:00Z', '2026-12-21'], // Friday 23:59 in Jakarta
      ['2026-12-25T17:00:00Z', '2026-12-28'], // Saturday 00:00 in Jakarta
    ])('on %s shows the week of %s', async (now, week) => {
      jest.setSystemTime(new Date(now));
      await service.getPublished();
      expect(requestedWeek()).toBe(week);
    });

    it('moves a weekend date to the next week', async () => {
      await service.getPublished('2026-12-26');
      expect(requestedWeek()).toBe('2026-12-28');
    });

    it('rejects a date that is not a real day', async () => {
      await expect(service.getPublished('2026-02-31')).rejects.toThrow(
        BadRequestException,
      );
    });

    it('is null for a draft and for a week with no menu', async () => {
      expect(await service.getPublished('2026-12-21')).toBeNull();
      prisma.weeklyMenu.findUnique.mockResolvedValue(menu('DRAFT'));
      expect(await service.getPublished('2026-12-21')).toBeNull();
    });

    it('returns the days of a published week without hidden dishes', async () => {
      const dishes = [
        row('2026-12-21', 'LUNCH', 'a', true),
        row('2026-12-21', 'LUNCH', 'h', false, { isAvailable: false }),
      ];
      prisma.weeklyMenu.findUnique.mockResolvedValue(menu('PUBLISHED', dishes));
      const result = await service.getPublished('2026-12-22');
      expect(result?.weekStart).toBe('2026-12-21');
      expect(result?.days).toHaveLength(5);
      expect(result?.days[0].lunch.dishes.map((d) => d.id)).toEqual(['a']);
      expect(result?.days[0].lunch.pick?.id).toBe('a');
    });
  });

  describe('replace', () => {
    it('rejects a week that does not start on a Monday', async () => {
      await expect(
        service.replace('2026-12-22', { cells: [] }),
      ).rejects.toThrow('Monday');
    });

    it('rejects an unavailable dish', async () => {
      prisma.menuItem.findMany.mockResolvedValue([
        item('a', { isAvailable: false }),
      ]);
      await expect(
        service.replace('2026-12-21', { cells: cellsFor(['a']) }),
      ).rejects.toMatchObject({
        response: { message: ['menuItemId a: unavailable'] },
      });
      expect(prisma.weeklyMenuDish.createMany).not.toHaveBeenCalled();
    });

    it('rejects a side or drink', async () => {
      prisma.menuItem.findMany.mockResolvedValue([
        item('s', { category: 'SIDE' }),
      ]);
      await expect(
        service.replace('2026-12-21', { cells: cellsFor(['s']) }),
      ).rejects.toMatchObject({
        response: {
          message: ['menuItemId s: only main dishes can be on a weekly menu'],
        },
      });
    });

    it('rejects a day outside the week and a pick that is not in the cell', async () => {
      await expect(
        service.replace('2026-12-21', {
          cells: [
            { date: '2026-12-26', mealPeriod: 'LUNCH', menuItemIds: ['a'] },
            {
              date: '2026-12-21',
              mealPeriod: 'LUNCH',
              menuItemIds: ['a'],
              pickId: 'b',
            },
          ],
        }),
      ).rejects.toMatchObject({
        response: {
          message: [
            '2026-12-26 LUNCH: not a weekday of the week of 2026-12-21',
            '2026-12-21 LUNCH: pickId must be one of menuItemIds',
          ],
        },
      });
    });

    it('saves an incomplete draft', async () => {
      await service.replace('2026-12-21', {
        cells: [
          { date: '2026-12-21', mealPeriod: 'LUNCH', menuItemIds: ['a', 'b'] },
        ],
      });
      expect(prisma.weeklyMenuDish.deleteMany).toHaveBeenCalledWith({
        where: { menuId: 'wm1' },
      });
      expect(prisma.weeklyMenuDish.createMany).toHaveBeenCalledWith({
        data: [
          expect.objectContaining({ menuItemId: 'a', isPick: false }),
          expect.objectContaining({ menuItemId: 'b', isPick: false }),
        ],
      });
    });

    describe('on a published week', () => {
      const selection = {
        menuItemId: 'a',
        slot: {
          deliveryDate: day('2026-12-22'),
          order: {
            id: 'o1',
            mealPeriod: 'LUNCH',
            user: { name: 'Rina Kusuma' },
          },
        },
      };
      // Same week, but Tuesday lunch no longer offers dish a.
      const withoutA = () =>
        cellsFor(['b']).map((c) =>
          c.date === '2026-12-22' && c.mealPeriod === 'LUNCH'
            ? c
            : { ...c, menuItemIds: ['a', 'b'], pickId: 'a' },
        );

      beforeEach(() => {
        jest.setSystemTime(new Date('2026-12-21T05:00:00Z'));
        prisma.weeklyMenu.findUnique.mockResolvedValue(menu('PUBLISHED'));
        prisma.mealSelection.findMany.mockResolvedValue([selection]);
        prisma.menuItem.findMany.mockResolvedValue([item('a'), item('b')]);
      });

      it('refuses with the affected orders unless confirmed', async () => {
        const error = await service
          .replace('2026-12-21', { cells: withoutA() })
          .catch((e: unknown) => e);
        expect(error).toBeInstanceOf(ConflictException);
        expect((error as ConflictException).getResponse()).toMatchObject({
          details: [
            {
              orderId: 'o1',
              customerName: 'Rina Kusuma',
              date: '2026-12-22',
              mealPeriod: 'LUNCH',
              dish: 'Dish a',
            },
          ],
        });
        expect(prisma.weeklyMenuDish.createMany).not.toHaveBeenCalled();
      });

      it('only looks at deliveries that can still change', async () => {
        await service.replace('2026-12-21', {
          cells: withoutA(),
          confirm: true,
        });
        const [query] = prisma.mealSelection.findMany.mock.calls[0] as [object];
        expect(query).toMatchObject({
          where: {
            slot: {
              status: 'SCHEDULED',
              order: {
                status: { in: ['PENDING_PAYMENT', 'CONFIRMED', 'IN_PROGRESS'] },
              },
            },
          },
        });
      });

      it('saves with confirm and returns the same list', async () => {
        const result = await service.replace('2026-12-21', {
          cells: withoutA(),
          confirm: true,
        });
        expect(prisma.weeklyMenuDish.createMany).toHaveBeenCalled();
        expect(result.affectedOrders).toEqual([
          expect.objectContaining({ orderId: 'o1', dish: 'Dish a' }),
        ]);
      });

      it('ignores customers whose delivery is on another day or meal', async () => {
        prisma.mealSelection.findMany.mockResolvedValue([
          {
            ...selection,
            slot: { ...selection.slot, deliveryDate: day('2026-12-23') },
          },
          {
            ...selection,
            slot: {
              ...selection.slot,
              order: { ...selection.slot.order, mealPeriod: 'DINNER' },
            },
          },
        ]);
        const result = await service.replace('2026-12-21', {
          cells: withoutA(),
        });
        expect(result.affectedOrders).toEqual([]);
      });

      it('needs no confirmation when nobody chose the removed dish', async () => {
        prisma.mealSelection.findMany.mockResolvedValue([]);
        await expect(
          service.replace('2026-12-21', { cells: withoutA() }),
        ).resolves.toBeDefined();
      });

      it('keeps a published week complete', async () => {
        await expect(
          service.replace('2026-12-21', { cells: cellsFor(['a']).slice(1) }),
        ).rejects.toMatchObject({
          response: {
            details: [
              { date: '2026-12-21', mealPeriod: 'LUNCH', reason: 'NO_PICK' },
            ],
          },
        });
      });
    });
  });

  describe('publish', () => {
    it('is not found when the week has no menu', async () => {
      await expect(service.publish('2026-12-21')).rejects.toThrow(
        NotFoundException,
      );
    });

    it('rejects an incomplete week with the missing cells', async () => {
      prisma.weeklyMenu.findUnique.mockResolvedValue(
        menu('DRAFT', fullWeek().slice(2)),
      );
      await expect(service.publish('2026-12-21')).rejects.toMatchObject({
        response: {
          details: [
            { date: '2026-12-21', mealPeriod: 'LUNCH', reason: 'NO_PICK' },
            { date: '2026-12-21', mealPeriod: 'DINNER', reason: 'NO_PICK' },
          ],
        },
      });
      expect(prisma.weeklyMenu.update).not.toHaveBeenCalled();
    });

    it('rejects a dish that became hidden', async () => {
      const dishes = fullWeek();
      dishes[3] = row('2026-12-22', 'DINNER', 'a', true, {
        isAvailable: false,
      });
      prisma.weeklyMenu.findUnique.mockResolvedValue(menu('DRAFT', dishes));
      await expect(service.publish('2026-12-21')).rejects.toMatchObject({
        response: {
          details: [
            {
              date: '2026-12-22',
              mealPeriod: 'DINNER',
              reason: 'UNAVAILABLE_DISH',
              dish: 'Dish a',
            },
          ],
        },
      });
    });

    it('publishes a complete draft', async () => {
      prisma.weeklyMenu.findUnique.mockResolvedValue(menu('DRAFT'));
      await service.publish('2026-12-21');
      expect(prisma.weeklyMenu.update).toHaveBeenCalledWith({
        where: { id: 'wm1' },
        data: { status: 'PUBLISHED', publishedAt: expect.any(Date) as Date },
      });
    });
  });

  describe('copyLastWeek', () => {
    it('is not found when last week has no menu', async () => {
      await expect(service.copyLastWeek('2026-12-21')).rejects.toThrow(
        NotFoundException,
      );
    });

    it('refuses to overwrite a published week', async () => {
      prisma.weeklyMenu.findUnique
        .mockResolvedValueOnce(menu('PUBLISHED'))
        .mockResolvedValueOnce(menu('PUBLISHED'));
      await expect(service.copyLastWeek('2026-12-21')).rejects.toThrow(
        ConflictException,
      );
    });

    it('moves the dishes seven days ahead and leaves hidden ones out', async () => {
      prisma.weeklyMenu.findUnique
        .mockResolvedValueOnce(
          menu('PUBLISHED', [
            row('2026-12-14', 'LUNCH', 'a', true),
            row('2026-12-14', 'LUNCH', 'h', false, { isAvailable: false }),
          ]),
        )
        .mockResolvedValue(null);
      const result = await service.copyLastWeek('2026-12-21');
      expect(prisma.weeklyMenuDish.createMany).toHaveBeenCalledWith({
        data: [
          {
            date: day('2026-12-21'),
            mealPeriod: 'LUNCH',
            menuItemId: 'a',
            isPick: true,
            menuId: 'wm1',
          },
        ],
      });
      expect(result.skipped).toEqual([
        { date: '2026-12-21', mealPeriod: 'LUNCH', dish: 'Dish h' },
      ]);
    });
  });

  describe('findPicks', () => {
    it('maps published, available picks by date', async () => {
      prisma.weeklyMenuDish.findMany.mockResolvedValue([
        row('2026-12-21', 'LUNCH', 'a', true),
      ]);
      const picks = await service.findPicks([day('2026-12-21')], 'LUNCH');
      expect(picks.get('2026-12-21')?.id).toBe('a');
      const [query] = prisma.weeklyMenuDish.findMany.mock.calls[0] as [object];
      expect(query).toMatchObject({
        where: {
          isPick: true,
          menu: { kitchenId: 'kit_1', status: 'PUBLISHED' },
          menuItem: { isAvailable: true },
        },
      });
    });
  });
});
