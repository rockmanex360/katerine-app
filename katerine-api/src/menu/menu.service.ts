import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { KitchenService } from '../kitchen/kitchen.service';
import { MenuQueryDto } from './dto/menu-query.dto';
import { CreateMenuItemDto } from './dto/create-menu-item.dto';
import { UpdateMenuItemDto } from './dto/update-menu-item.dto';

@Injectable()
export class MenuService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly kitchen: KitchenService,
  ) {}

  // Public menu: customers only ever see dishes that can be ordered.
  findAvailable(query: MenuQueryDto) {
    return this.prisma.menuItem.findMany({
      where: { ...this.filters(query), isAvailable: true },
      orderBy: { name: 'asc' },
    });
  }

  async findAvailableOne(id: string) {
    const item = await this.prisma.menuItem.findFirst({
      where: { id, isAvailable: true },
    });
    if (!item) throw new NotFoundException('Menu item not found');
    return item;
  }

  // Admin list: everything, optionally narrowed by availability.
  findAll(query: MenuQueryDto) {
    return this.prisma.menuItem.findMany({
      where: {
        ...this.filters(query),
        ...(query.available !== undefined && { isAvailable: query.available }),
      },
      orderBy: { name: 'asc' },
    });
  }

  async create(dto: CreateMenuItemDto) {
    return this.prisma.menuItem.create({
      data: { ...dto, kitchenId: await this.kitchen.getKitchenId() },
    });
  }

  async update(id: string, dto: UpdateMenuItemDto) {
    await this.findOne(id);
    return this.prisma.menuItem.update({ where: { id }, data: dto });
  }

  async remove(id: string) {
    await this.findOne(id);
    if (await this.prisma.weeklyMenuDish.count({ where: { menuItemId: id } })) {
      throw new ConflictException(
        'Menu item is on a weekly menu. Hide it instead of deleting it',
      );
    }
    await this.prisma.menuItem.delete({ where: { id } });
    return { success: true };
  }

  private async findOne(id: string) {
    const item = await this.prisma.menuItem.findUnique({ where: { id } });
    if (!item) throw new NotFoundException('Menu item not found');
    return item;
  }

  private filters(query: MenuQueryDto) {
    return {
      ...(query.category && { category: query.category }),
      ...(query.cuisine && { cuisine: query.cuisine }),
      ...(query.planGoal && { planGoal: query.planGoal }),
    };
  }
}
