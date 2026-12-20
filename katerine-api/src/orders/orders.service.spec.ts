import {
  BadRequestException,
  ConflictException,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { OrdersService } from './orders.service';
import { PrismaService } from '../prisma/prisma.service';
import { OrderValidationService } from './order-validation.service';
import { PricingService } from './pricing.service';
import { KitchenService } from '../kitchen/kitchen.service';
import { WeeklyMenuService } from '../weekly-menu/weekly-menu.service';
import { LeadTimeValidatorService } from '../scheduling/lead-time-validator.service';
import { CurrentUserPayload } from '../auth/decorators/current-user.decorator';

describe('OrdersService status guards', () => {
  let service: OrdersService;
  let prisma: {
    order: {
      findUnique: jest.Mock;
      findUniqueOrThrow: jest.Mock;
      updateMany: jest.Mock;
      create: jest.Mock;
    };
    deliverySlot: { updateMany: jest.Mock; update: jest.Mock };
    statusEvent: { create: jest.Mock };
    batchPreset: { findUnique: jest.Mock };
    selectionAddon: { deleteMany: jest.Mock };
    mealSelection: { deleteMany: jest.Mock };
    menuItem: { findMany: jest.Mock };
    addon: { findMany: jest.Mock };
    companyProfile: { findFirst: jest.Mock };
    $transaction: jest.Mock;
  };
  let validation: { validate: jest.Mock };
  let leadTime: { validate: jest.Mock };
  let weeklyMenu: { findPicks: jest.Mock };
  let warn: jest.SpyInstance;

  const user: CurrentUserPayload = {
    id: 'u1',
    role: 'CUSTOMER',
    companyId: null,
  };
  const admin: CurrentUserPayload = {
    id: 'admin1',
    role: 'ADMIN',
    companyId: null,
  };

  const eventData = () =>
    (
      prisma.statusEvent.create.mock.calls[0] as [
        { data: Record<string, unknown> },
      ]
    )[0].data;

  const order = (status: string, slotStatus = 'SCHEDULED') => ({
    id: 'o1',
    userId: 'u1',
    mode: 'PERSONAL',
    deliveryAddressId: 'a1',
    status,
    preset: null,
    slots: [
      {
        id: 's1',
        deliveryDate: new Date('2030-01-01'),
        status: slotStatus,
        mealSelections: [
          { quantity: 1, menuItemId: 'm1', personLabel: null, addons: [] },
        ],
      },
    ],
  });

  beforeEach(() => {
    prisma = {
      order: {
        findUnique: jest.fn(),
        findUniqueOrThrow: jest.fn().mockResolvedValue({ id: 'o1', slots: [] }),
        updateMany: jest.fn().mockResolvedValue({ count: 1 }),
        create: jest.fn().mockResolvedValue(order('PENDING_PAYMENT')),
      },
      statusEvent: { create: jest.fn() },
      batchPreset: { findUnique: jest.fn() },
      deliverySlot: {
        updateMany: jest.fn().mockResolvedValue({ count: 1 }),
        update: jest.fn(),
      },
      selectionAddon: { deleteMany: jest.fn() },
      mealSelection: { deleteMany: jest.fn() },
      menuItem: {
        findMany: jest.fn().mockResolvedValue([{ id: 'm1', priceMinor: 100 }]),
      },
      addon: { findMany: jest.fn().mockResolvedValue([]) },
      companyProfile: { findFirst: jest.fn().mockResolvedValue(null) },
      $transaction: jest.fn(),
    };
    prisma.$transaction.mockImplementation((fn: (tx: unknown) => unknown) =>
      fn(prisma),
    );
    validation = { validate: jest.fn().mockResolvedValue(undefined) };
    leadTime = { validate: jest.fn().mockReturnValue(true) };
    weeklyMenu = { findPicks: jest.fn().mockResolvedValue(new Map()) };
    service = new OrdersService(
      prisma as unknown as PrismaService,
      validation as unknown as OrderValidationService,
      new PricingService(),
      leadTime as unknown as LeadTimeValidatorService,
      { getKitchenId: () => Promise.resolve('kit_1') } as KitchenService,
      weeklyMenu as unknown as WeeklyMenuService,
    );
    warn = jest.spyOn(Logger.prototype, 'warn').mockImplementation();
  });

  afterEach(() => warn.mockRestore());

  describe('cancel', () => {
    it.each(['PENDING_PAYMENT', 'CONFIRMED'])(
      'cancels a %s order',
      async (s) => {
        prisma.order.findUnique.mockResolvedValue(order(s));
        await service.cancel(user, 'o1');
        expect(prisma.order.updateMany).toHaveBeenCalledWith({
          where: { id: 'o1', status: s },
          data: { status: 'CANCELLED', planStatus: 'ENDED' },
        });
        expect(prisma.statusEvent.create).toHaveBeenCalledWith({
          data: {
            orderId: 'o1',
            actorId: 'u1',
            actorRole: 'CUSTOMER',
            fromStatus: s,
            toStatus: 'CANCELLED',
            reason: undefined,
          },
        });
      },
    );

    it('rejects cancelling a completed order', async () => {
      prisma.order.findUnique.mockResolvedValue(order('COMPLETED'));
      await expect(service.cancel(user, 'o1')).rejects.toThrow(
        new BadRequestException('Cannot cancel a completed order'),
      );
      expect(prisma.order.updateMany).not.toHaveBeenCalled();
      expect(prisma.statusEvent.create).not.toHaveBeenCalled();
    });

    it('rejects cancelling an already cancelled order', async () => {
      prisma.order.findUnique.mockResolvedValue(order('CANCELLED'));
      await expect(service.cancel(user, 'o1')).rejects.toThrow(
        new BadRequestException('Cannot cancel a cancelled order'),
      );
    });

    it('rejects a customer cancelling once delivery has started', async () => {
      prisma.order.findUnique.mockResolvedValue(order('IN_PROGRESS'));
      await expect(service.cancel(user, 'o1')).rejects.toThrow(
        BadRequestException,
      );
      expect(prisma.order.updateMany).not.toHaveBeenCalled();
    });

    it('throws Conflict when the status changed underneath', async () => {
      prisma.order.findUnique.mockResolvedValue(order('CONFIRMED'));
      prisma.order.updateMany.mockResolvedValue({ count: 0 });
      await expect(service.cancel(user, 'o1')).rejects.toThrow(
        ConflictException,
      );
      expect(prisma.statusEvent.create).not.toHaveBeenCalled();
    });

    it('hides orders of other users', async () => {
      prisma.order.findUnique.mockResolvedValue({
        ...order('CONFIRMED'),
        userId: 'other',
      });
      await expect(service.cancel(user, 'o1')).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('pay', () => {
    it('confirms with a conditional update on PENDING_PAYMENT', async () => {
      prisma.order.findUnique.mockResolvedValue(order('PENDING_PAYMENT'));
      await service.pay(user, 'o1');
      expect(prisma.order.updateMany).toHaveBeenCalledWith({
        where: { id: 'o1', status: 'PENDING_PAYMENT' },
        data: { status: 'CONFIRMED' },
      });
      expect(eventData()).toMatchObject({
        orderId: 'o1',
        actorId: 'u1',
        actorRole: 'CUSTOMER',
        fromStatus: 'PENDING_PAYMENT',
        toStatus: 'CONFIRMED',
      });
    });

    it('rejects an order that is not pending payment', async () => {
      prisma.order.findUnique.mockResolvedValue(order('CONFIRMED'));
      await expect(service.pay(user, 'o1')).rejects.toThrow(
        BadRequestException,
      );
    });

    it('confirms only once when two payments race', async () => {
      prisma.order.findUnique.mockResolvedValue(order('PENDING_PAYMENT'));
      prisma.order.updateMany
        .mockResolvedValueOnce({ count: 1 })
        .mockResolvedValueOnce({ count: 0 });
      const results = await Promise.allSettled([
        service.pay(user, 'o1'),
        service.pay(user, 'o1'),
      ]);
      expect(results.map((r) => r.status)).toEqual(['fulfilled', 'rejected']);
      expect((results[1] as PromiseRejectedResult).reason).toBeInstanceOf(
        ConflictException,
      );
    });
  });

  describe('editSlot', () => {
    const dto = { isSkipped: true };

    it('edits a slot on a confirmed order, guarding status in the transaction', async () => {
      prisma.order.findUnique.mockResolvedValue(order('CONFIRMED'));
      await service.editSlot(user, 'o1', 's1', dto);
      expect(prisma.order.updateMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: {
            id: 'o1',
            status: { in: ['PENDING_PAYMENT', 'CONFIRMED', 'IN_PROGRESS'] },
          },
        }),
      );
      expect(prisma.deliverySlot.updateMany).toHaveBeenCalledWith({
        where: { id: 's1', status: 'SCHEDULED' },
        data: { status: 'SKIPPED' },
      });
      expect(prisma.statusEvent.create).toHaveBeenCalledWith({
        data: {
          orderId: 'o1',
          slotId: 's1',
          actorId: 'u1',
          actorRole: 'CUSTOMER',
          fromStatus: 'SCHEDULED',
          toStatus: 'SKIPPED',
        },
      });
    });

    it('unskips a skipped slot and records it', async () => {
      prisma.order.findUnique.mockResolvedValue(order('CONFIRMED', 'SKIPPED'));
      await service.editSlot(user, 'o1', 's1', { isSkipped: false });
      expect(prisma.deliverySlot.updateMany).toHaveBeenCalledWith({
        where: { id: 's1', status: 'SKIPPED' },
        data: { status: 'SCHEDULED' },
      });
      expect(eventData()).toMatchObject({
        slotId: 's1',
        fromStatus: 'SKIPPED',
        toStatus: 'SCHEDULED',
      });
    });

    it('records nothing when the slot status does not change', async () => {
      prisma.order.findUnique.mockResolvedValue(order('CONFIRMED'));
      await service.editSlot(user, 'o1', 's1', { isSkipped: false });
      expect(prisma.statusEvent.create).not.toHaveBeenCalled();
    });

    it('returns isSkipped derived from the slot status', async () => {
      prisma.order.findUnique.mockResolvedValue(order('CONFIRMED'));
      prisma.order.findUniqueOrThrow.mockResolvedValue(
        order('CONFIRMED', 'SKIPPED'),
      );
      const result = await service.editSlot(user, 'o1', 's1', dto);
      expect(result.slots[0]).toMatchObject({
        status: 'SKIPPED',
        isSkipped: true,
      });
    });

    it.each(['CANCELLED', 'COMPLETED'])(
      'rejects an edit on a %s order',
      async (s) => {
        prisma.order.findUnique.mockResolvedValue(order(s));
        await expect(service.editSlot(user, 'o1', 's1', dto)).rejects.toThrow(
          BadRequestException,
        );
        expect(prisma.$transaction).not.toHaveBeenCalled();
      },
    );

    it.each(['LOCKED', 'PACKED', 'OUT_FOR_DELIVERY', 'DELIVERED', 'FAILED'])(
      'rejects an edit on a %s slot',
      async (s) => {
        prisma.order.findUnique.mockResolvedValue(order('IN_PROGRESS', s));
        await expect(service.editSlot(user, 'o1', 's1', dto)).rejects.toThrow(
          'Cannot edit a slot once it is locked for preparation or delivered',
        );
        expect(prisma.$transaction).not.toHaveBeenCalled();
      },
    );

    it('aborts when the order was cancelled after the pre-check', async () => {
      prisma.order.findUnique.mockResolvedValue(order('CONFIRMED'));
      prisma.order.updateMany.mockResolvedValue({ count: 0 });
      await expect(service.editSlot(user, 'o1', 's1', dto)).rejects.toThrow(
        ConflictException,
      );
      expect(prisma.mealSelection.deleteMany).not.toHaveBeenCalled();
    });

    it('aborts when the slot status changed after the pre-check', async () => {
      prisma.order.findUnique.mockResolvedValue(order('CONFIRMED'));
      prisma.deliverySlot.updateMany.mockResolvedValue({ count: 0 });
      await expect(service.editSlot(user, 'o1', 's1', dto)).rejects.toThrow(
        ConflictException,
      );
      expect(prisma.mealSelection.deleteMany).not.toHaveBeenCalled();
    });
  });

  describe('updateStatus', () => {
    it('applies an allowed change without logging', async () => {
      prisma.order.findUnique.mockResolvedValue(order('CONFIRMED'));
      await service.updateStatus(admin, 'o1', { status: 'IN_PROGRESS' });
      expect(prisma.order.updateMany).toHaveBeenCalledWith({
        where: { id: 'o1', status: 'CONFIRMED' },
        data: { status: 'IN_PROGRESS' },
      });
      expect(eventData()).toMatchObject({
        actorId: 'admin1',
        actorRole: 'ADMIN',
        fromStatus: 'CONFIRMED',
        toStatus: 'IN_PROGRESS',
        reason: undefined,
      });
      expect(warn).not.toHaveBeenCalled();
    });

    it('rejects a disallowed change without force', async () => {
      prisma.order.findUnique.mockResolvedValue(order('COMPLETED'));
      await expect(
        service.updateStatus(admin, 'o1', { status: 'CANCELLED' }),
      ).rejects.toThrow(BadRequestException);
      expect(prisma.order.updateMany).not.toHaveBeenCalled();
    });

    it('applies a forced change and logs the override', async () => {
      prisma.order.findUnique.mockResolvedValue(order('COMPLETED'));
      await service.updateStatus(admin, 'o1', {
        status: 'CANCELLED',
        force: true,
        reason: 'refund approved',
      });
      expect(prisma.order.updateMany).toHaveBeenCalledWith({
        where: { id: 'o1', status: 'COMPLETED' },
        data: { status: 'CANCELLED', planStatus: 'ENDED' },
      });
      expect(eventData()).toMatchObject({
        actorId: 'admin1',
        actorRole: 'ADMIN',
        fromStatus: 'COMPLETED',
        toStatus: 'CANCELLED',
        reason: 'refund approved',
      });
      const [message] = warn.mock.calls[0] as [string];
      expect(message).toContain('order=o1');
      expect(message).toContain('from=COMPLETED');
      expect(message).toContain('to=CANCELLED');
      expect(message).toContain('admin=admin1');
      expect(message).toContain('reason=refund approved');
    });

    it('rejects force without a reason', async () => {
      prisma.order.findUnique.mockResolvedValue(order('COMPLETED'));
      await expect(
        service.updateStatus(admin, 'o1', { status: 'CANCELLED', force: true }),
      ).rejects.toThrow(BadRequestException);
      expect(prisma.order.updateMany).not.toHaveBeenCalled();
      expect(prisma.statusEvent.create).not.toHaveBeenCalled();
    });

    it('reopens the plan when an override revives an ended order', async () => {
      prisma.order.findUnique.mockResolvedValue(order('CANCELLED'));
      await service.updateStatus(admin, 'o1', {
        status: 'CONFIRMED',
        force: true,
        reason: 'paid late',
      });
      expect(prisma.order.updateMany).toHaveBeenCalledWith({
        where: { id: 'o1', status: 'CANCELLED' },
        data: { status: 'CONFIRMED', planStatus: 'ACTIVE' },
      });
    });

    it('writes the change and its event in the same transaction', async () => {
      const tx = {
        order: { updateMany: jest.fn().mockResolvedValue({ count: 1 }) },
        statusEvent: { create: jest.fn() },
      };
      prisma.$transaction.mockImplementation((fn: (t: unknown) => unknown) =>
        fn(tx),
      );
      prisma.order.findUnique.mockResolvedValue(order('CONFIRMED'));
      await service.updateStatus(admin, 'o1', { status: 'IN_PROGRESS' });
      expect(tx.order.updateMany).toHaveBeenCalled();
      expect(tx.statusEvent.create).toHaveBeenCalled();
      expect(prisma.order.updateMany).not.toHaveBeenCalled();
      expect(prisma.statusEvent.create).not.toHaveBeenCalled();
    });

    it('does not record an event when the change fails', async () => {
      prisma.order.findUnique.mockResolvedValue(order('CONFIRMED'));
      prisma.order.updateMany.mockResolvedValue({ count: 0 });
      await expect(
        service.updateStatus(admin, 'o1', { status: 'IN_PROGRESS' }),
      ).rejects.toThrow(ConflictException);
      expect(prisma.statusEvent.create).not.toHaveBeenCalled();
      expect(warn).not.toHaveBeenCalled();
    });

    it('404s for an unknown order', async () => {
      prisma.order.findUnique.mockResolvedValue(null);
      await expect(
        service.updateStatus(admin, 'x', { status: 'CONFIRMED' }),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('create', () => {
    const slot = (deliveryDate: string, isSkipped = false) => ({
      deliveryDate,
      isSkipped,
      mealSelections: [{ quantity: 1, menuItemId: 'm1', addonIds: [] }],
    });
    const dto = (slots: ReturnType<typeof slot>[], extra = {}) => ({
      mode: 'SUBSCRIPTION' as const,
      deliveryAddressId: 'a1',
      deliveryWindow: { start: '11:00', end: '11:45' },
      deliverySlots: slots,
      ...extra,
    });
    const created = () =>
      (
        prisma.order.create.mock.calls[0] as [{ data: Record<string, unknown> }]
      )[0].data;

    it('defaults to lunch, starts on the first active slot and logs creation', async () => {
      await service.create(
        user,
        dto([slot('2030-01-03'), slot('2030-01-01', true), slot('2030-01-02')]),
      );
      const data = created() as {
        slots: { create: { status: string }[] };
        statusEvents: unknown;
      };
      expect(data).toMatchObject({
        kitchenId: 'kit_1',
        mealPeriod: 'LUNCH',
        status: 'PENDING_PAYMENT',
        startDate: new Date('2030-01-02T00:00:00.000Z'),
      });
      expect(data.slots.create.map((s) => s.status)).toEqual([
        'SCHEDULED',
        'SKIPPED',
        'SCHEDULED',
      ]);
      expect(data.statusEvents).toEqual({
        create: {
          actorId: 'u1',
          actorRole: 'CUSTOMER',
          fromStatus: null,
          toStatus: 'PENDING_PAYMENT',
        },
      });
    });

    it('stores the chosen meal period and plan goal', async () => {
      await service.create(
        user,
        dto([slot('2030-01-01')], {
          mealPeriod: 'DINNER',
          planGoal: 'SLIMMING',
        }),
      );
      expect(created()).toMatchObject({
        mealPeriod: 'DINNER',
        planGoal: 'SLIMMING',
      });
    });

    it('falls back to the earliest slot when every slot is skipped', async () => {
      await service.create(
        user,
        dto([slot('2030-01-02', true), slot('2030-01-01', true)]),
      );
      expect(created()).toMatchObject({
        startDate: new Date('2030-01-01T00:00:00.000Z'),
      });
    });

    describe('kitchen pick', () => {
      const bare = (deliveryDate: string, extra = {}) => ({
        deliveryDate,
        ...extra,
      });
      const create = (slots: object[], extra = {}) =>
        service.create(user, {
          ...dto([]),
          deliverySlots: slots,
          ...extra,
        } as never);
      const selections = () =>
        (
          created() as { slots: { create: { mealSelections: unknown }[] } }
        ).slots.create.map((s) => s.mealSelections);

      it('fills an active slot sent without selections with one portion of the pick', async () => {
        weeklyMenu.findPicks.mockResolvedValue(
          new Map([['2030-01-01', { id: 'm1', priceMinor: 100 }]]),
        );
        await create(
          [
            bare('2030-01-01'),
            bare('2030-01-02', { mealSelections: [], isSkipped: true }),
          ],
          {
            mealPeriod: 'DINNER',
          },
        );
        expect(weeklyMenu.findPicks).toHaveBeenCalledWith(
          [new Date('2030-01-01')],
          'DINNER',
        );
        const [filled, skipped] = selections() as { create: unknown[] }[];
        expect(filled.create).toEqual([
          expect.objectContaining({
            quantity: 1,
            menuItemId: 'm1',
            menuItemPriceMinor: 100,
          }),
        ]);
        expect(skipped.create).toEqual([]);
      });

      it('rejects with a clear message when no pick is published', async () => {
        await expect(create([bare('2030-01-01')])).rejects.toThrow(
          BadRequestException,
        );
        await expect(create([bare('2030-01-01')])).rejects.toMatchObject({
          response: {
            message: [
              'slots[0]: no published lunch pick for 2030-01-01, choose a meal',
            ],
          },
        });
        expect(prisma.order.create).not.toHaveBeenCalled();
      });

      it('leaves clients that send selections alone', async () => {
        await service.create(user, dto([slot('2030-01-01')]));
        expect(weeklyMenu.findPicks).not.toHaveBeenCalled();
      });
    });

    it('returns isSkipped on every slot', async () => {
      prisma.order.create.mockResolvedValue(
        order('PENDING_PAYMENT', 'SKIPPED'),
      );
      const result = await service.create(user, dto([slot('2030-01-01')]));
      expect(result.slots[0]).toMatchObject({ isSkipped: true });
    });
  });
});
