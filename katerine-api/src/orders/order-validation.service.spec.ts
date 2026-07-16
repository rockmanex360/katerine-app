import { BadRequestException } from '@nestjs/common';
import { OrderMode } from '@prisma/client';
import {
  OrderValidationService,
  ValidateOrderInput,
} from './order-validation.service';
import { PrismaService } from '../prisma/prisma.service';
import { LeadTimeValidatorService } from '../scheduling/lead-time-validator.service';
import { CurrentUserPayload } from '../auth/decorators/current-user.decorator';

describe('OrderValidationService', () => {
  let service: OrderValidationService;
  let prisma: {
    companyProfile: { findFirst: jest.Mock };
    menuItem: { findMany: jest.Mock };
    addon: { findMany: jest.Mock };
    address: { findUnique: jest.Mock };
  };
  let leadTimeValidator: { validate: jest.Mock };

  const user: CurrentUserPayload = {
    id: 'u1',
    role: 'CUSTOMER',
    companyId: null,
  };
  const baseInput: ValidateOrderInput = {
    mode: OrderMode.CUSTOM,
    deliveryAddressId: 'addr1',
    slots: [
      {
        deliveryDate: new Date('2026-06-08'),
        isSkipped: false,
        mealSelections: [{ quantity: 1, menuItemId: 'menu1', addonIds: [] }],
      },
    ],
  };

  beforeEach(() => {
    prisma = {
      companyProfile: {
        findFirst: jest.fn().mockResolvedValue({ leadTimeHours: 18 }),
      },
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
    leadTimeValidator = { validate: jest.fn().mockReturnValue(true) };
    service = new OrderValidationService(
      prisma as unknown as PrismaService,
      leadTimeValidator as unknown as LeadTimeValidatorService,
    );
  });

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
          deliveryDate: new Date('2026-06-08'),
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
          deliveryDate: new Date('2026-06-08'),
          isSkipped: false,
          mealSelections: [{ quantity: 5, menuItemId: 'menu1', addonIds: [] }],
        },
      ],
    };
    await expect(service.validate(user, input)).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });

  it('rejects a slot that fails the lead-time check', async () => {
    leadTimeValidator.validate.mockReturnValue(false);
    await expect(service.validate(user, baseInput)).rejects.toBeInstanceOf(
      BadRequestException,
    );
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
