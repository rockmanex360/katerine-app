import { NotFoundException } from '@nestjs/common';
import { AddressesService } from './addresses.service';
import { PrismaService } from '../prisma/prisma.service';
import { CurrentUserPayload } from './decorators/current-user.decorator';

describe('AddressesService', () => {
  let service: AddressesService;
  let prisma: {
    address: {
      findMany: jest.Mock;
      findUnique: jest.Mock;
      create: jest.Mock;
      update: jest.Mock;
      delete: jest.Mock;
    };
  };

  const individualUser: CurrentUserPayload = {
    id: 'u1',
    role: 'CUSTOMER',
    companyId: null,
  };
  const companyUser: CurrentUserPayload = {
    id: 'u2',
    role: 'CUSTOMER',
    companyId: 'c1',
  };

  beforeEach(() => {
    prisma = {
      address: {
        findMany: jest.fn(),
        findUnique: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
        delete: jest.fn(),
      },
    };
    service = new AddressesService(prisma as unknown as PrismaService);
  });

  it('lists by companyId for a company user', async () => {
    await service.list(companyUser);
    expect(prisma.address.findMany).toHaveBeenCalledWith({
      where: { companyId: 'c1' },
    });
  });

  it('lists by userId for an individual with no company', async () => {
    await service.list(individualUser);
    expect(prisma.address.findMany).toHaveBeenCalledWith({
      where: { userId: 'u1' },
    });
  });

  it('creates an address scoped to the company when the user has one', async () => {
    await service.create(companyUser, {
      label: 'HQ',
      line1: 'Jl. A',
      city: 'Jakarta',
      postalCode: '12345',
      lat: 0,
      lng: 0,
    });
    expect(prisma.address.create).toHaveBeenCalledWith({
      // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment -- expect.objectContaining() is typed `any` in @types/jest
      data: expect.objectContaining({ companyId: 'c1' }),
    });
  });

  it('creates an address scoped to the individual user when there is no company', async () => {
    await service.create(individualUser, {
      label: 'Home',
      line1: 'Jl. B',
      city: 'Jakarta',
      postalCode: '12345',
      lat: 0,
      lng: 0,
    });
    expect(prisma.address.create).toHaveBeenCalledWith({
      // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment -- expect.objectContaining() is typed `any` in @types/jest
      data: expect.objectContaining({ userId: 'u1' }),
    });
  });

  it('rejects updating an address owned by another company', async () => {
    prisma.address.findUnique.mockResolvedValue({
      id: 'a1',
      companyId: 'someone-elses-company',
      userId: null,
    });

    await expect(
      service.update(companyUser, 'a1', { label: 'New label' }),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it("rejects an individual touching another individual's address", async () => {
    prisma.address.findUnique.mockResolvedValue({
      id: 'a1',
      companyId: null,
      userId: 'someone-else',
    });

    await expect(
      service.update(individualUser, 'a1', { label: 'New label' }),
    ).rejects.toBeInstanceOf(NotFoundException);
  });
});
