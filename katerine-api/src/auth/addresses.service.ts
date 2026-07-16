import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CurrentUserPayload } from './decorators/current-user.decorator';
import { CreateAddressDto } from './dto/create-address-dto';
import { UpdateAddressDto } from './dto/update-address-dto';

@Injectable()
export class AddressesService {
  constructor(private readonly prisma: PrismaService) {}

  async list(user: CurrentUserPayload) {
    return this.prisma.address.findMany({ where: this.scope(user) });
  }

  async create(user: CurrentUserPayload, dto: CreateAddressDto) {
    return this.prisma.address.create({
      data: { ...dto, ...this.scope(user) },
    });
  }

  async update(user: CurrentUserPayload, id: string, dto: UpdateAddressDto) {
    await this.findOwned(user, id);
    return this.prisma.address.update({ where: { id }, data: dto });
  }

  async remove(user: CurrentUserPayload, id: string) {
    await this.findOwned(user, id);
    await this.prisma.address.delete({ where: { id } });
    return { success: true };
  }

  // Company users share one address book (companyId); individuals get their own (userId).
  private scope(
    user: CurrentUserPayload,
  ): { companyId: string } | { userId: string } {
    return user.companyId ? { companyId: user.companyId } : { userId: user.id };
  }

  private async findOwned(user: CurrentUserPayload, id: string) {
    const address = await this.prisma.address.findUnique({ where: { id } });
    const scope = this.scope(user);
    const owned =
      'companyId' in scope
        ? address?.companyId === scope.companyId
        : address?.userId === scope.userId;

    if (!address || !owned) throw new NotFoundException('Address not found');
    return address;
  }
}
