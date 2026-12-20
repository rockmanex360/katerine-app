import { BadRequestException } from '@nestjs/common';
import { OrderMode } from '@prisma/client';
import {
  OrderValidationService,
  ValidateOrderInput,
} from './order-validation.service';
import { PrismaService } from '../prisma/prisma.service';
import { CutoffRules, CutoffService } from '../scheduling/cutoff.service';
import { CurrentUserPayload } from '../auth/decorators/current-user.decorator';

describe('OrderValidationService', () => {
  let service: OrderValidationService;
  let prisma: {
    menuItem: { findMany: jest.Mock };
    addon: { findMany: jest.Mock };
    address: { findUnique: jest.Mock };
  };

  const user: CurrentUserPayload = {
    id: 'u1',
    role: 'CUSTOMER',
    companyId: null,
  };
  // Monday 2026-12-21 10:00 in Jakarta. Wednesday 23 is the first open day.
  const now = new Date('2026-12-21T03:00:00Z');
  const rules: CutoffRules = {
    cutoffTime: '18:00',
    leadTimeDays: 2,
    operatingDays: ['MON', 'TUE', 'WED', 'THU', 'FRI'],
    holidays: new Set<string>(),
  };
  const baseInput: ValidateOrderInput = {
    mode: OrderMode.CUSTOM,
    deliveryAddressId: 'addr1',
    newPlanRules: rules,
    slots: [
      {
        deliveryDate: new Date('2026-12-23'),
        isSkipped: false,
        mealSelections: [{ quantity: 1, menuItemId: 'menu1', addonIds: [] }],
      },
    ],
  };

  beforeEach(() => {
    prisma = {
      menuItem: {
        findMany: jest
          .fn()
          .mockResolvedValue([{ id: 'menu1', isAvailable: true }]),
      },
      addon: { findMany: jest.fn().mockResolvedValue([]) },
      address: {
        findUnique: jest
          .fn()
          .mockResolvedValue({ id: 'addr1', userId: 'u1', companyId: null }),
      },
    };
    jest.useFakeTimers({ doNotFake: ['nextTick', 'setImmediate'] });
    jest.setSystemTime(now);
    service = new OrderValidationService(
      prisma as unknown as PrismaService,
      new CutoffService(prisma as unknown as PrismaService),
    );
  });

  afterEach(() => jest.useRealTimers());

  it('passes when every rule is satisfied', async () => {
    await expect(service.validate(user, baseInput)).resolves.toBeUndefined();
  });

  it('ignores skipped slots for every rule', async () => {
    const input: ValidateOrderInput = {
      ...baseInput,
      slots: [
        {
          deliveryDate: new Date('2026-01-01'),
          isSkipped: true,
          mealSelections: [],
        },
      ],
    };
    await expect(service.validate(user, input)).resolves.toBeUndefined();
  });

  it('rejects a non-skipped slot with no meal selections', async () => {
    const input: ValidateOrderInput = {
      ...baseInput,
      slots: [
        {
          deliveryDate: new Date('2026-12-23'),
          isSkipped: false,
          mealSelections: [],
        },
      ],
    };
    await expect(service.validate(user, input)).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });

  it('rejects a bulk slot under the minimum quantity', async () => {
    const input: ValidateOrderInput = {
      mode: OrderMode.BULK,
      deliveryAddressId: 'addr1',
      slots: [
        {
          deliveryDate: new Date('2026-12-23'),
          isSkipped: false,
          mealSelections: [{ quantity: 5, menuItemId: 'menu1', addonIds: [] }],
        },
      ],
    };
    await expect(service.validate(user, input)).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });

  const messages = async (input: ValidateOrderInput, who = user) => {
    const error = await service.validate(who, input).then(
      () => null,
      (e: BadRequestException) => e,
    );
    return (error?.getResponse() as { message: string[] }).message;
  };

  it('rejects a slot inside the lead time and says why', async () => {
    const input = {
      ...baseInput,
      slots: [{ ...baseInput.slots[0], deliveryDate: new Date('2026-12-22') }],
    };
    expect(await messages(input)).toEqual([
      'slots[0]: deliveryDate 2026-12-22 needs at least 2 days of lead time',
    ]);
  });

  it('rejects a slot that is already locked and says why', async () => {
    // Saturday 10:00 in Jakarta: an office cannot get Monday any more.
    jest.setSystemTime(new Date('2026-12-26T03:00:00Z'));
    const input = {
      ...baseInput,
      slots: [{ ...baseInput.slots[0], deliveryDate: new Date('2026-12-28') }],
    };
    const officeUser = { ...user, companyId: 'c1' };
    prisma.address.findUnique.mockResolvedValue({
      id: 'addr1',
      userId: null,
      companyId: 'c1',
    });
    expect(await messages(input, officeUser)).toEqual([
      'slots[0]: deliveryDate 2026-12-28 is locked since 18:00 on Fri 25 Dec',
    ]);
    // The same order from a personal account is still open.
    prisma.address.findUnique.mockResolvedValue({
      id: 'addr1',
      userId: 'u1',
      companyId: null,
    });
    await expect(service.validate(user, input)).resolves.toBeUndefined();
  });

  it('skips the lead time and lock checks when no new plan rules are given', async () => {
    const input = {
      ...baseInput,
      newPlanRules: undefined,
      slots: [{ ...baseInput.slots[0], deliveryDate: new Date('2026-12-20') }],
    };
    await expect(service.validate(user, input)).resolves.toBeUndefined();
  });

  it('rejects an unavailable or unknown menu item', async () => {
    prisma.menuItem.findMany.mockResolvedValue([
      { id: 'menu1', isAvailable: false },
    ]);
    await expect(service.validate(user, baseInput)).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });

  it("rejects an address that doesn't belong to the requester", async () => {
    prisma.address.findUnique.mockResolvedValue({
      id: 'addr1',
      userId: 'someone-else',
      companyId: null,
    });
    await expect(service.validate(user, baseInput)).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });

  it('scopes address ownership to companyId for a company user', async () => {
    const companyUser: CurrentUserPayload = {
      id: 'u2',
      role: 'CUSTOMER',
      companyId: 'c1',
    };
    prisma.address.findUnique.mockResolvedValue({
      id: 'addr1',
      userId: null,
      companyId: 'c1',
    });
    await expect(
      service.validate(companyUser, baseInput),
    ).resolves.toBeUndefined();
  });
});
