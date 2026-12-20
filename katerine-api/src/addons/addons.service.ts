import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { KitchenService } from '../kitchen/kitchen.service';
import { AddonQueryDto } from './dto/addon-query.dto';
import { CreateAddonDto } from './dto/create-addon.dto';
import { UpdateAddonDto } from './dto/update-addon.dto';

@Injectable()
export class AddonsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly kitchen: KitchenService,
  ) {}

  findAll(query: AddonQueryDto) {
    return this.prisma.addon.findMany({
      where: {
        ...(query.category && { category: query.category }),
      },
    });
  }

  async create(dto: CreateAddonDto) {
    return this.prisma.addon.create({
      data: { ...dto, kitchenId: await this.kitchen.getKitchenId() },
    });
  }

  async update(id: string, dto: UpdateAddonDto) {
    await this.ensureExists(id);
    return this.prisma.addon.update({ where: { id }, data: dto });
  }

  async remove(id: string) {
    await this.ensureExists(id);
    await this.prisma.addon.delete({ where: { id } });
    return { success: true };
  }

  private async ensureExists(id: string) {
    const addon = await this.prisma.addon.findUnique({ where: { id } });
    if (!addon) throw new NotFoundException('Addon not found');
    return addon;
  }
}
