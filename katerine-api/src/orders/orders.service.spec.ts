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
import { LeadTimeValidatorService } from '../scheduling/lead-time-validator.service';
import { CurrentUserPayload } from '../auth/decorators/current-user.decorator';

describe('OrdersService status guards', () => {
  let service: OrdersService;
  let prisma: {
    order: {
      findUnique: jest.Mock;
      findUniqueOrThrow: jest.Mock;
      updateMany: jest.Mock;
    };
    deliverySlot: { updateMany: jest.Mock; update: jest.Mock };
    selectionAddon: { deleteMany: jest.Mock };
    mealSelection: { deleteMany: jest.Mock };
    menuItem: { findMany: jest.Mock };
    addon: { findMany: jest.Mock };
    companyProfile: { findFirst: jest.Mock };
    $transaction: jest.Mock;
  };
  let validation: { validate: jest.Mock };
  let leadTime: { validate: jest.Mock };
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
        isSkipped: false,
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
        findUniqueOrThrow: jest.fn().mockResolvedValue({ id: 'o1' }),
        updateMany: jest.fn().mockResolvedValue({ count: 1 }),
      },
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
    service = new OrdersService(
      prisma as unknown as PrismaService,
      validation as unknown as OrderValidationService,
      new PricingService(),
      leadTime as unknown as LeadTimeValidatorService,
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
          data: { status: 'CANCELLED' },
        });
      },
    );

    it('rejects cancelling a completed order', async () => {
      prisma.order.findUnique.mockResolvedValue(order('COMPLETED'));
      await expect(service.cancel(user, 'o1')).rejects.toThrow(
        new BadRequestException('Cannot cancel a completed order'),
      );
      expect(prisma.order.updateMany).not.toHaveBeenCalled();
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
        data: { isSkipped: true },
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

    it.each(['OUT_FOR_DELIVERY', 'DELIVERED'])(
      'rejects an edit on a %s slot',
      async (s) => {
        prisma.order.findUnique.mockResolvedValue(order('IN_PROGRESS', s));
        await expect(service.editSlot(user, 'o1', 's1', dto)).rejects.toThrow(
          'Cannot edit a slot that is out for delivery or delivered',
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

    it('aborts when the slot left SCHEDULED after the pre-check', async () => {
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
        data: { status: 'CANCELLED' },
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
    });

    it('throws Conflict when the status changed underneath', async () => {
      prisma.order.findUnique.mockResolvedValue(order('CONFIRMED'));
      prisma.order.updateMany.mockResolvedValue({ count: 0 });
      await expect(
        service.updateStatus(admin, 'o1', { status: 'IN_PROGRESS' }),
      ).rejects.toThrow(ConflictException);
      expect(warn).not.toHaveBeenCalled();
    });

    it('404s for an unknown order', async () => {
      prisma.order.findUnique.mockResolvedValue(null);
      await expect(
        service.updateStatus(admin, 'x', { status: 'CONFIRMED' }),
      ).rejects.toThrow(NotFoundException);
    });
  });
});
