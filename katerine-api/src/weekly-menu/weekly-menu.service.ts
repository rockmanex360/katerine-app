import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { MealPeriod, MenuItem } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { KitchenService } from '../kitchen/kitchen.service';
import { EDITABLE_ORDER_STATUSES } from '../orders/order-status';
import { addUtcDays, dateKey, jakartaToday } from '../scheduling/date.util';
import { ReplaceWeeklyMenuDto } from './dto/weekly-menu.dto';
import {
  WeekDish,
  buildDays,
  parseDateKey,
  publishProblems,
  removedDishes,
  weekDays,
  weekStartOf,
} from './weekly-menu.util';

@Injectable()
export class WeeklyMenuService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly kitchen: KitchenService,
  ) {}

  // Public: only a published week, and only dishes that can be ordered.
  // Anything else is null, never a draft and never another week.
  async getPublished(date?: string) {
    const weekStart = this.weekOf(date);
    const menu = await this.load(weekStart);
    if (!menu || menu.status !== 'PUBLISHED') return null;
    return {
      weekStart: dateKey(weekStart),
      days: buildDays(weekStart, menu.dishes, (item) => item.isAvailable),
    };
  }

  getAdmin(date?: string) {
    return this.adminView(this.weekOf(date));
  }

  async replace(weekStartParam: string, dto: ReplaceWeeklyMenuDto) {
    const weekStart = this.mondayOf(weekStartParam);
    const next = await this.resolveDishes(weekStart, dto);
    const current = await this.load(weekStart);

    let affectedOrders: AffectedOrder[] = [];
    if (current?.status === 'PUBLISHED') {
      const problems = publishProblems(weekStart, next);
      if (problems.length > 0) {
        throw new BadRequestException({
          message: 'A published week needs one pick for every day and meal',
          details: problems,
        });
      }
      affectedOrders = await this.affectedOrders(
        removedDishes(current.dishes, next),
      );
      if (affectedOrders.length > 0 && !dto.confirm) {
        throw new ConflictException({
          message:
            'Removing these dishes changes upcoming deliveries. Send confirm: true to save anyway',
          details: affectedOrders,
        });
      }
    }

    await this.saveDishes(
      weekStart,
      next.map((d) => ({
        date: d.date,
        mealPeriod: d.mealPeriod,
        menuItemId: d.menuItem.id,
        isPick: d.isPick,
      })),
    );
    return { ...(await this.adminView(weekStart)), affectedOrders };
  }

  async copyLastWeek(weekStartParam: string) {
    const weekStart = this.mondayOf(weekStartParam);
    const [previous, current] = await Promise.all([
      this.load(addUtcDays(weekStart, -7)),
      this.load(weekStart),
    ]);
    if (!previous) throw new NotFoundException('No menu found for last week');
    if (current?.status === 'PUBLISHED') {
      throw new ConflictException(
        'This week is already published. Edit it instead of copying',
      );
    }

    // Dishes hidden since last week stay behind, and the response says so.
    const skipped = previous.dishes
      .filter((d) => !d.menuItem.isAvailable)
      .map((d) => ({
        date: dateKey(addUtcDays(d.date, 7)),
        mealPeriod: d.mealPeriod,
        dish: d.menuItem.name,
      }));
    await this.saveDishes(
      weekStart,
      previous.dishes
        .filter((d) => d.menuItem.isAvailable)
        .map((d) => ({
          date: addUtcDays(d.date, 7),
          mealPeriod: d.mealPeriod,
          menuItemId: d.menuItem.id,
          isPick: d.isPick,
        })),
    );
    return { ...(await this.adminView(weekStart)), skipped };
  }

  async publish(weekStartParam: string) {
    const weekStart = this.mondayOf(weekStartParam);
    const menu = await this.load(weekStart);
    if (!menu) throw new NotFoundException('No menu found for that week');

    const problems = publishProblems(weekStart, menu.dishes);
    if (problems.length > 0) {
      throw new BadRequestException({
        message: 'The week is not ready to publish',
        details: problems,
      });
    }
    if (menu.status === 'DRAFT') {
      await this.prisma.weeklyMenu.update({
        where: { id: menu.id },
        data: { status: 'PUBLISHED', publishedAt: new Date() },
      });
    }
    return this.adminView(weekStart);
  }

  // The kitchen's pick for each date and meal, from published weeks only.
  async findPicks(dates: Date[], mealPeriod: MealPeriod) {
    const rows = await this.prisma.weeklyMenuDish.findMany({
      where: {
        isPick: true,
        mealPeriod,
        date: { in: dates },
        menu: {
          kitchenId: await this.kitchen.getKitchenId(),
          status: 'PUBLISHED',
        },
        menuItem: { isAvailable: true },
      },
      include: { menuItem: true },
    });
    return new Map(rows.map((r) => [dateKey(r.date), r.menuItem]));
  }

  private async adminView(weekStart: Date) {
    const menu = await this.load(weekStart);
    return {
      weekStart: dateKey(weekStart),
      status: menu?.status ?? null,
      publishedAt: menu?.publishedAt ?? null,
      days: buildDays(weekStart, menu?.dishes ?? []),
    };
  }

  private async load(weekStart: Date) {
    return this.prisma.weeklyMenu.findUnique({
      where: {
        kitchenId_weekStart: {
          kitchenId: await this.kitchen.getKitchenId(),
          weekStart,
        },
      },
      include: { dishes: { include: { menuItem: true } } },
    });
  }

  private async saveDishes(
    weekStart: Date,
    dishes: {
      date: Date;
      mealPeriod: MealPeriod;
      menuItemId: string;
      isPick: boolean;
    }[],
  ) {
    const kitchenId = await this.kitchen.getKitchenId();
    await this.prisma.$transaction(async (tx) => {
      const menu = await tx.weeklyMenu.upsert({
        where: { kitchenId_weekStart: { kitchenId, weekStart } },
        create: { kitchenId, weekStart },
        update: {},
      });
      await tx.weeklyMenuDish.deleteMany({ where: { menuId: menu.id } });
      await tx.weeklyMenuDish.createMany({
        data: dishes.map((d) => ({ ...d, menuId: menu.id })),
      });
    });
  }

  // Checks the request and returns the dishes it describes.
  private async resolveDishes(
    weekStart: Date,
    dto: ReplaceWeeklyMenuDto,
  ): Promise<WeekDish[]> {
    const errors: string[] = [];
    const days = new Set(weekDays(weekStart).map(dateKey));
    const seen = new Set<string>();
    for (const cell of dto.cells) {
      const label = `${cell.date} ${cell.mealPeriod}`;
      if (!days.has(cell.date)) {
        errors.push(
          `${label}: not a weekday of the week of ${dateKey(weekStart)}`,
        );
      }
      if (seen.has(label)) errors.push(`${label}: listed more than once`);
      seen.add(label);
      if (cell.pickId && !cell.menuItemIds.includes(cell.pickId)) {
        errors.push(`${label}: pickId must be one of menuItemIds`);
      }
    }

    const ids = [...new Set(dto.cells.flatMap((c) => c.menuItemIds))];
    const items = new Map<string, MenuItem>(
      (
        await this.prisma.menuItem.findMany({
          where: {
            id: { in: ids },
            kitchenId: await this.kitchen.getKitchenId(),
          },
        })
      ).map((i) => [i.id, i]),
    );
    for (const id of ids) {
      const item = items.get(id);
      if (!item) errors.push(`menuItemId ${id}: not found`);
      else if (item.category !== 'MAIN') {
        errors.push(
          `menuItemId ${id}: only main dishes can be on a weekly menu`,
        );
      } else if (!item.isAvailable) {
        errors.push(`menuItemId ${id}: unavailable`);
      }
    }
    if (errors.length > 0) throw new BadRequestException({ message: errors });

    return dto.cells.flatMap((cell) =>
      [...new Set(cell.menuItemIds)].map((id) => ({
        date: parseDateKey(cell.date)!,
        mealPeriod: cell.mealPeriod,
        isPick: id === cell.pickId,
        menuItem: items.get(id)!,
      })),
    );
  }

  // Customers who chose one of the removed dishes for a delivery that can
  // still change: not skipped, not locked, today or later, order still open.
  private async affectedOrders(removed: WeekDish[]): Promise<AffectedOrder[]> {
    if (removed.length === 0) return [];
    const today = jakartaToday(new Date());
    const dates = removed.map((d) => d.date.getTime());
    const rows = await this.prisma.mealSelection.findMany({
      where: {
        menuItemId: { in: removed.map((d) => d.menuItem.id) },
        slot: {
          status: 'SCHEDULED',
          deliveryDate: {
            gte: new Date(Math.max(today.getTime(), Math.min(...dates))),
            lt: addUtcDays(new Date(Math.max(...dates)), 1),
          },
          order: {
            status: { in: EDITABLE_ORDER_STATUSES },
            mealPeriod: { in: removed.map((d) => d.mealPeriod) },
          },
        },
      },
      include: { slot: { include: { order: { include: { user: true } } } } },
    });

    const removedKeys = new Map(
      removed.map((d) => [
        `${dateKey(d.date)}|${d.mealPeriod}|${d.menuItem.id}`,
        d.menuItem.name,
      ]),
    );
    const affected = new Map<string, AffectedOrder>();
    for (const row of rows) {
      const { order } = row.slot;
      const date = dateKey(row.slot.deliveryDate);
      const dish = removedKeys.get(
        `${date}|${order.mealPeriod}|${row.menuItemId}`,
      );
      if (dish) {
        affected.set(`${order.id}|${date}|${row.menuItemId}`, {
          orderId: order.id,
          customerName: order.user.name,
          date,
          mealPeriod: order.mealPeriod,
          dish,
        });
      }
    }
    return [...affected.values()].sort(
      (a, b) =>
        a.date.localeCompare(b.date) || a.orderId.localeCompare(b.orderId),
    );
  }

  // The week a request is about: the one holding `date`, or today in Jakarta.
  private weekOf(date?: string): Date {
    if (date === undefined) return weekStartOf(jakartaToday(new Date()));
    const day = parseDateKey(date);
    if (!day)
      throw new BadRequestException('date must be a real day, YYYY-MM-DD');
    return weekStartOf(day);
  }

  private mondayOf(weekStart: string): Date {
    const day = parseDateKey(weekStart);
    if (!day || day.getUTCDay() !== 1) {
      throw new BadRequestException('weekStart must be a Monday, YYYY-MM-DD');
    }
    return day;
  }
}

export interface AffectedOrder {
  orderId: string;
  customerName: string;
  date: string;
  mealPeriod: MealPeriod;
  dish: string;
}
