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
import { CutoffService } from '../scheduling/cutoff.service';
import { CurrentUserPayload } from '../auth/decorators/current-user.decorator';

describe('OrdersService status guards', () => {
  let service: OrdersService;
  let prisma: {
    order: {
      findUnique: jest.Mock;
      findMany: jest.Mock;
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
    holiday: { findMany: jest.Mock };
    $transaction: jest.Mock;
  };
  let validation: { validate: jest.Mock };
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

  // Monday 2026-12-21 10:00 in Jakarta, unless a test sets another time.
  const monday = new Date('2026-12-21T03:00:00Z');
  const profile = {
    cutoffTime: '18:00',
    leadTimeDays: 2,
    operatingDays: ['MON', 'TUE', 'WED', 'THU', 'FRI'],
  };

  const order = (
    status: string,
    slotStatus = 'SCHEDULED',
    deliveryDate = '2030-01-01',
    companyId: string | null = null,
  ) => ({
    id: 'o1',
    userId: 'u1',
    companyId,
    mode: 'PERSONAL',
    deliveryAddressId: 'a1',
    status,
    preset: null,
    slots: [
      {
        id: 's1',
        deliveryDate: new Date(deliveryDate),
        status: slotStatus,
        mealSelections: [
          { quantity: 1, menuItemId: 'm1', personLabel: null, addons: [] },
        ],
      },
    ],
  });

  beforeEach(() => {
    jest.useFakeTimers({ doNotFake: ['nextTick', 'setImmediate'] });
    jest.setSystemTime(monday);
    prisma = {
      order: {
        findUnique: jest.fn(),
        findMany: jest.fn(),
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
      companyProfile: { findFirst: jest.fn().mockResolvedValue(profile) },
      holiday: { findMany: jest.fn().mockResolvedValue([]) },
      $transaction: jest.fn(),
    };
    prisma.$transaction.mockImplementation((fn: (tx: unknown) => unknown) =>
      fn(prisma),
    );
    validation = { validate: jest.fn().mockResolvedValue(undefined) };
    weeklyMenu = { findPicks: jest.fn().mockResolvedValue(new Map()) };
    service = new OrdersService(
      prisma as unknown as PrismaService,
      validation as unknown as OrderValidationService,
      new PricingService(),
      new CutoffService(prisma as unknown as PrismaService),
      { getKitchenId: () => Promise.resolve('kit_1') } as KitchenService,
      weeklyMenu as unknown as WeeklyMenuService,
    );
    warn = jest.spyOn(Logger.prototype, 'warn').mockImplementation();
  });

  afterEach(() => {
    warn.mockRestore();
    jest.useRealTimers();
  });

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

  describe('lock rule', () => {
    const at = (jakartaTime: string) =>
      jest.setSystemTime(new Date(`${jakartaTime}+07:00`));
    const edit = (
      deliveryDate: string,
      companyId: string | null = null,
      holidays: string[] = [],
    ) => {
      prisma.order.findUnique.mockResolvedValue(
        order('CONFIRMED', 'SCHEDULED', deliveryDate, companyId),
      );
      prisma.holiday.findMany.mockResolvedValue(
        holidays.map((d) => ({ date: new Date(d) })),
      );
      return service.editSlot(user, 'o1', 's1', { isSkipped: true });
    };

    // Dec 2026: Mon 21, Tue 22, Wed 23, Fri 18, Sun 20.
    it.each([
      ['personal Wednesday', '2026-12-23', null, [], '2026-12-22', '18:00'],
      ['personal Monday', '2026-12-21', null, [], '2026-12-20', '18:00'],
      ['office Monday', '2026-12-21', 'c1', [], '2026-12-18', '18:00'],
      [
        'office Tuesday after a holiday',
        '2026-12-22',
        'c1',
        ['2026-12-21'],
        '2026-12-18',
        '18:00',
      ],
      [
        'personal Friday across the year end',
        '2027-01-01',
        null,
        [],
        '2026-12-31',
        '18:00',
      ],
    ])(
      '%s: accepted a millisecond before the lock, rejected at it',
      async (_n, delivery, companyId, holidays, lockDay, time) => {
        at(`${lockDay}T${time}:00.000`);
        jest.setSystemTime(Date.now() - 1);
        await expect(
          edit(delivery, companyId, holidays),
        ).resolves.toBeDefined();

        at(`${lockDay}T${time}:00.000`);
        await expect(edit(delivery, companyId, holidays)).rejects.toThrow(
          BadRequestException,
        );
      },
    );

    it('names the real lock time in Jakarta time', async () => {
      at('2026-12-22T18:00:00.000');
      await expect(edit('2026-12-23')).rejects.toThrow(
        new BadRequestException('This day locked at 18:00 on Tue 22 Dec'),
      );
      at('2026-12-19T12:00:00.000');
      await expect(edit('2026-12-23')).resolves.toBeDefined();
      at('2026-12-18T18:00:00.000');
      await expect(edit('2026-12-21', 'c1')).rejects.toThrow(
        'This day locked at 18:00 on Fri 18 Dec',
      );
    });

    it('keeps a personal Monday open on Saturday but not an office one', async () => {
      at('2026-12-19T10:00:00.000');
      await expect(edit('2026-12-21')).resolves.toBeDefined();
      await expect(edit('2026-12-21', 'c1')).rejects.toThrow(
        BadRequestException,
      );
    });

    it('follows a changed cutoff time', async () => {
      prisma.companyProfile.findFirst.mockResolvedValue({
        ...profile,
        cutoffTime: '16:30',
      });
      at('2026-12-22T16:29:59.999');
      await expect(edit('2026-12-23')).resolves.toBeDefined();
      at('2026-12-22T16:30:00.000');
      await expect(edit('2026-12-23')).rejects.toThrow(
        'This day locked at 16:30 on Tue 22 Dec',
      );
    });

    it('judges Jakarta time whatever the server clock zone', async () => {
      // 17:00 UTC on Tuesday is already Wednesday 00:00 in Jakarta.
      jest.setSystemTime(new Date('2026-12-22T11:00:00Z'));
      await expect(edit('2026-12-23')).rejects.toThrow(BadRequestException);
      jest.setSystemTime(new Date('2026-12-22T10:59:59.999Z'));
      await expect(edit('2026-12-23')).resolves.toBeDefined();
    });

    it('rejects an edit with no write when locked', async () => {
      at('2026-12-22T18:00:00.000');
      await expect(edit('2026-12-23')).rejects.toThrow(BadRequestException);
      expect(prisma.$transaction).not.toHaveBeenCalled();
    });

    it('reads the settings and holidays once per edit', async () => {
      await edit('2030-01-01');
      expect(prisma.companyProfile.findFirst).toHaveBeenCalledTimes(1);
      expect(prisma.holiday.findMany).toHaveBeenCalledTimes(1);
    });

    it('fails clearly when there is no company profile', async () => {
      prisma.companyProfile.findFirst.mockResolvedValue(null);
      await expect(edit('2030-01-01')).rejects.toThrow(NotFoundException);
    });
  });

  describe('slot state in responses', () => {
    const slotOf = (result: { slots: unknown[] }) =>
      result.slots[0] as { locksAt: string; isEditable: boolean };

    it('adds locksAt and isEditable on create', async () => {
      prisma.order.create.mockResolvedValue(
        order('PENDING_PAYMENT', 'SCHEDULED', '2026-12-23'),
      );
      const result = await service.create(user, {
        mode: 'SUBSCRIPTION',
        deliveryAddressId: 'a1',
        deliveryWindow: { start: '11:00', end: '11:45' },
        deliverySlots: [
          {
            deliveryDate: '2026-12-23',
            mealSelections: [{ quantity: 1, menuItemId: 'm1', addonIds: [] }],
          },
        ],
      });
      expect(slotOf(result)).toMatchObject({
        locksAt: '2026-12-22T11:00:00.000Z',
        isEditable: true,
        isSkipped: false,
      });
    });

    it('validates a new plan against the loaded settings and holidays', async () => {
      prisma.holiday.findMany.mockResolvedValue([
        { date: new Date('2026-12-25') },
      ]);
      await service.create(user, {
        mode: 'SUBSCRIPTION',
        deliveryAddressId: 'a1',
        deliveryWindow: { start: '11:00', end: '11:45' },
        deliverySlots: [
          {
            deliveryDate: '2030-01-01',
            mealSelections: [{ quantity: 1, menuItemId: 'm1', addonIds: [] }],
          },
        ],
      });
      expect(validation.validate).toHaveBeenCalledWith(
        user,
        expect.objectContaining({
          newPlanRules: {
            cutoffTime: '18:00',
            leadTimeDays: 2,
            operatingDays: profile.operatingDays,
            holidays: new Set(['2026-12-25']),
          },
        }),
      );
      expect(prisma.companyProfile.findFirst).toHaveBeenCalledTimes(1);
      expect(prisma.holiday.findMany).toHaveBeenCalledTimes(1);
    });

    it('is editable until the lock and not from it', async () => {
      prisma.order.findUnique.mockResolvedValue(
        order('CONFIRMED', 'SCHEDULED', '2026-12-23'),
      );
      jest.setSystemTime(new Date('2026-12-22T10:59:59.999Z'));
      expect(slotOf(await service.findOne(user, 'o1')).isEditable).toBe(true);
      jest.setSystemTime(new Date('2026-12-22T11:00:00.000Z'));
      expect(slotOf(await service.findOne(user, 'o1')).isEditable).toBe(false);
    });

    it('keeps a skipped slot editable so it can be restored', async () => {
      prisma.order.findUnique.mockResolvedValue(
        order('CONFIRMED', 'SKIPPED', '2026-12-23'),
      );
      expect(slotOf(await service.findOne(user, 'o1'))).toMatchObject({
        isSkipped: true,
        isEditable: true,
      });
    });

    it.each(['LOCKED', 'PACKED', 'OUT_FOR_DELIVERY', 'DELIVERED', 'FAILED'])(
      'is not editable on a %s slot',
      async (status) => {
        prisma.order.findUnique.mockResolvedValue(
          order('IN_PROGRESS', status, '2030-01-01'),
        );
        expect(slotOf(await service.findOne(user, 'o1')).isEditable).toBe(
          false,
        );
      },
    );

    it.each(['CANCELLED', 'COMPLETED'])(
      'is not editable on a %s order',
      async (status) => {
        prisma.order.findUnique.mockResolvedValue(
          order(status, 'SCHEDULED', '2030-01-01'),
        );
        expect(slotOf(await service.findOne(user, 'o1')).isEditable).toBe(
          false,
        );
      },
    );

    it('locks an office order on the previous working day', async () => {
      prisma.order.findUnique.mockResolvedValue(
        order('CONFIRMED', 'SCHEDULED', '2026-12-28', 'c1'),
      );
      expect(slotOf(await service.findOne(user, 'o1')).locksAt).toBe(
        '2026-12-25T11:00:00.000Z',
      );
    });

    it('reads the settings and holidays once for a whole list', async () => {
      const many = (id: string) => ({
        ...order('CONFIRMED', 'SCHEDULED', '2026-12-23'),
        id,
        slots: [
          ...order('CONFIRMED', 'SCHEDULED', '2026-12-23').slots,
          ...order('CONFIRMED', 'SCHEDULED', '2026-12-24').slots,
        ],
      });
      prisma.order.findMany.mockResolvedValue([many('o1'), many('o2')]);
      const result = await service.findMyOrders(user);
      expect(result).toHaveLength(2);
      expect(
        result[1].slots.map((s) => (s as { locksAt: string }).locksAt),
      ).toEqual(['2026-12-22T11:00:00.000Z', '2026-12-23T11:00:00.000Z']);
      expect(prisma.companyProfile.findFirst).toHaveBeenCalledTimes(1);
      expect(prisma.holiday.findMany).toHaveBeenCalledTimes(1);
    });

    it('adds the same fields to the edited slot', async () => {
      prisma.order.findUnique.mockResolvedValue(
        order('CONFIRMED', 'SCHEDULED', '2026-12-23'),
      );
      prisma.order.findUniqueOrThrow.mockResolvedValue(
        order('CONFIRMED', 'SKIPPED', '2026-12-23'),
      );
      const result = await service.editSlot(user, 'o1', 's1', {
        isSkipped: true,
      });
      expect(slotOf(result)).toMatchObject({
        locksAt: '2026-12-22T11:00:00.000Z',
        isEditable: true,
        isSkipped: true,
      });
      expect(prisma.companyProfile.findFirst).toHaveBeenCalledTimes(1);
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

    describe('preset', () => {
      const preset = {
        id: 'preset_5day',
        label: '5-day plan',
        workingDays: 2,
        discountPercent: 10,
        minPacksPerSlot: 1,
      };
      const two = [slot('2030-01-01'), slot('2030-01-02')];

      it('applies the discount when the slots match the preset', async () => {
        prisma.batchPreset.findUnique.mockResolvedValue(preset);
        await service.create(user, dto(two, { presetId: preset.id }));
        expect(created()).toMatchObject({
          presetId: preset.id,
          subtotalMinor: 200,
          discountMinor: 20,
          totalMinor: 180,
        });
      });

      it('rejects a preset whose working days do not match the slot count', async () => {
        prisma.batchPreset.findUnique.mockResolvedValue({
          ...preset,
          workingDays: 20,
        });
        await expect(
          service.create(
            user,
            dto([slot('2030-01-01')], { presetId: preset.id }),
          ),
        ).rejects.toMatchObject({
          response: {
            message: '5-day plan needs exactly 20 delivery days, got 1',
          },
        });
        expect(prisma.order.create).not.toHaveBeenCalled();
      });

      it('rejects an active slot with fewer packs than the preset minimum', async () => {
        prisma.batchPreset.findUnique.mockResolvedValue({
          ...preset,
          minPacksPerSlot: 2,
        });
        const call = service.create(user, dto(two, { presetId: preset.id }));
        await expect(call).rejects.toThrow(BadRequestException);
        await expect(call).rejects.toMatchObject({
          response: {
            message:
              'slots[0]: 5-day plan needs at least 2 packs per delivery day',
          },
        });
        expect(prisma.order.create).not.toHaveBeenCalled();
      });

      it('does not count skipped slots against the pack minimum', async () => {
        prisma.batchPreset.findUnique.mockResolvedValue({
          ...preset,
          minPacksPerSlot: 1,
        });
        const skipped = { ...slot('2030-01-02', true), mealSelections: [] };
        await expect(
          service.create(
            user,
            dto([slot('2030-01-01'), skipped] as never, {
              presetId: preset.id,
            }),
          ),
        ).resolves.toBeDefined();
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
