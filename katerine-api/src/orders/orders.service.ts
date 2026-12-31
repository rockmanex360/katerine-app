import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { OrderStatus, Prisma, SlotStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { KitchenService } from '../kitchen/kitchen.service';
import { CutoffRules, CutoffService } from '../scheduling/cutoff.service';
import { CurrentUserPayload } from '../auth/decorators/current-user.decorator';
import {
  OrderValidationService,
  ValidateSlotInput,
} from './order-validation.service';
import { PricingService, SlotInput } from './pricing.service';
import { CreateOrderDto } from './dto/create-order.dto';
import { UpdateSlotDto } from './dto/update-slot.dto';
import { UpdateOrderStatusDto } from './dto/update-order-status.dto';
import {
  canCustomerCancel,
  canSlotTransition,
  canTransition,
  EDITABLE_ORDER_STATUSES,
  EDITABLE_SLOT_STATUSES,
  INITIAL_ORDER_STATUS,
  ORDER_TRANSITIONS,
  planStatusAfter,
} from './order-status';
import {
  dateKey,
  formatJakartaTime,
  toUtcMidnight,
} from '../scheduling/date.util';
import { WeeklyMenuService } from '../weekly-menu/weekly-menu.service';

const ORDER_INCLUDE = {
  preset: { select: { id: true, label: true, discountPercent: true } },
  slots: {
    orderBy: { deliveryDate: 'asc' },
    include: { mealSelections: { include: { addons: true } } },
  },
} as const;

type OrderWithSlots = Prisma.OrderGetPayload<{ include: typeof ORDER_INCLUDE }>;

interface SelectionShape {
  personLabel?: string;
  quantity: number;
  menuItemId: string;
  addonIds: string[];
}

@Injectable()
export class OrdersService {
  private readonly logger = new Logger(OrdersService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly validation: OrderValidationService,
    private readonly pricing: PricingService,
    private readonly cutoff: CutoffService,
    private readonly kitchen: KitchenService,
    private readonly weeklyMenu: WeeklyMenuService,
  ) {}

  async create(user: CurrentUserPayload, dto: CreateOrderDto) {
    const preset = dto.presetId
      ? await this.prisma.batchPreset.findUnique({
          where: { id: dto.presetId },
        })
      : null;
    if (dto.presetId && !preset)
      throw new NotFoundException('Batch preset not found');

    // The discount is only earned by the plan it belongs to.
    if (preset && dto.deliverySlots.length !== preset.workingDays)
      throw new BadRequestException(
        `${preset.label} needs exactly ${preset.workingDays} delivery days, got ${dto.deliverySlots.length}`,
      );

    const deliverySlots = await this.fillPicks(dto);
    if (preset) {
      const short = deliverySlots.findIndex(
        (s) =>
          !s.isSkipped &&
          s.mealSelections.reduce((n, sel) => n + sel.quantity, 0) <
            preset.minPacksPerSlot,
      );
      if (short >= 0)
        throw new BadRequestException(
          `slots[${short}]: ${preset.label} needs at least ${preset.minPacksPerSlot} packs per delivery day`,
        );
    }
    const { menuItemMap, addonMap } = await this.loadCatalog(deliverySlots);

    const rules = await this.cutoff.load();
    await this.validation.validate(user, {
      mode: dto.mode,
      deliveryAddressId: dto.deliveryAddressId,
      newPlanRules: rules,
      slots: deliverySlots.map((s) => ({
        deliveryDate: new Date(s.deliveryDate),
        isSkipped: s.isSkipped ?? false,
        mealSelections: s.mealSelections,
      })),
    });

    const { subtotalMinor, discountMinor, totalMinor } = this.pricing.calculate(
      this.toPricingSlots(deliverySlots, menuItemMap, addonMap),
      preset?.discountPercent ?? 0,
    );

    const kitchenId = await this.kitchen.getKitchenId();
    const dated = deliverySlots
      .map((s) => ({ date: new Date(s.deliveryDate), skipped: !!s.isSkipped }))
      .sort((a, b) => a.date.getTime() - b.date.getTime());
    const startDate = toUtcMidnight(
      (dated.find((s) => !s.skipped) ?? dated[0]).date,
    );

    const order = await this.prisma.order.create({
      data: {
        kitchenId,
        userId: user.id,
        companyId: user.companyId,
        mode: dto.mode,
        mealPeriod: dto.mealPeriod ?? 'LUNCH',
        planGoal: dto.planGoal,
        startDate,
        status: INITIAL_ORDER_STATUS,
        presetId: dto.presetId,
        deliveryAddressId: dto.deliveryAddressId,
        deliveryStart: dto.deliveryWindow.start,
        deliveryEnd: dto.deliveryWindow.end,
        subtotalMinor,
        discountMinor,
        totalMinor,
        slots: {
          create: deliverySlots.map((s) => ({
            deliveryDate: new Date(s.deliveryDate),
            status: s.isSkipped ? 'SKIPPED' : 'SCHEDULED',
            mealSelections: {
              create: s.mealSelections.map((sel) => ({
                personLabel: sel.personLabel,
                quantity: sel.quantity,
                menuItemId: sel.menuItemId,
                menuItemPriceMinor: menuItemMap.get(sel.menuItemId)!.priceMinor,
                addons: {
                  create: sel.addonIds.map((id) => ({
                    addonId: id,
                    priceMinor: addonMap.get(id)!.priceMinor,
                  })),
                },
              })),
            },
          })),
        },
        // Nested, so the event is written in the same transaction as the order.
        statusEvents: {
          create: {
            actorId: user.id,
            actorRole: user.role,
            fromStatus: null,
            toStatus: INITIAL_ORDER_STATUS,
          },
        },
      },
      include: ORDER_INCLUDE,
    });
    return this.withSlotState(order, rules, new Date());
  }

  async findMyOrders(user: CurrentUserPayload) {
    const orders = await this.prisma.order.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: 'desc' },
      include: ORDER_INCLUDE,
    });
    const rules = await this.cutoff.load();
    const now = new Date();
    return orders.map((o) => this.withSlotState(o, rules, now));
  }

  async findOne(user: CurrentUserPayload, id: string) {
    const order = await this.prisma.order.findUnique({
      where: { id },
      include: ORDER_INCLUDE,
    });
    if (!order || !this.isOwner(user, order)) {
      throw new NotFoundException('Order not found');
    }
    return this.withSlotState(order, await this.cutoff.load(), new Date());
  }

  async editSlot(
    user: CurrentUserPayload,
    orderId: string,
    slotId: string,
    dto: UpdateSlotDto,
  ) {
    const order = await this.prisma.order.findUnique({
      where: { id: orderId },
      include: ORDER_INCLUDE,
    });
    if (!order || !this.isOwner(user, order)) {
      throw new NotFoundException('Order not found');
    }

    if (!EDITABLE_ORDER_STATUSES.includes(order.status)) {
      throw new BadRequestException(
        `Cannot edit a slot on a ${this.statusLabel(order.status)} order`,
      );
    }

    const targetSlot = order.slots.find((s) => s.id === slotId);
    if (!targetSlot) throw new NotFoundException('Slot not found');
    if (!EDITABLE_SLOT_STATUSES.includes(targetSlot.status)) {
      throw new BadRequestException(
        'Cannot edit a slot once it is locked for preparation or delivered',
      );
    }

    const rules = await this.cutoff.load();
    const now = new Date();
    const locksAt = this.cutoff.locksAt(
      rules,
      targetSlot.deliveryDate,
      !!order.companyId,
    );
    if (now >= locksAt) {
      throw new BadRequestException(
        `This day locked at ${formatJakartaTime(locksAt)}`,
      );
    }

    const nextStatus: SlotStatus =
      dto.isSkipped === undefined
        ? targetSlot.status
        : dto.isSkipped
          ? 'SKIPPED'
          : 'SCHEDULED';
    if (
      nextStatus !== targetSlot.status &&
      !canSlotTransition(targetSlot.status, nextStatus)
    ) {
      throw new BadRequestException(
        `Cannot change a slot from ${targetSlot.status} to ${nextStatus}`,
      );
    }
    const isSkipped = nextStatus === 'SKIPPED';
    const mealSelections: SelectionShape[] =
      dto.mealSelections ??
      targetSlot.mealSelections.map((m) => ({
        personLabel: m.personLabel ?? undefined,
        quantity: m.quantity,
        menuItemId: m.menuItemId,
        addonIds: m.addons.map((a) => a.addonId),
      }));

    const mergedSlots: (ValidateSlotInput & {
      id: string;
      mealSelections: SelectionShape[];
    })[] = order.slots.map((s) =>
      s.id === slotId
        ? { id: s.id, deliveryDate: s.deliveryDate, isSkipped, mealSelections }
        : {
            id: s.id,
            deliveryDate: s.deliveryDate,
            isSkipped: s.status === 'SKIPPED',
            mealSelections: s.mealSelections.map((m) => ({
              personLabel: m.personLabel ?? undefined,
              quantity: m.quantity,
              menuItemId: m.menuItemId,
              addonIds: m.addons.map((a) => a.addonId),
            })),
          },
    );

    await this.validation.validate(user, {
      mode: order.mode,
      deliveryAddressId: order.deliveryAddressId,
      slots: mergedSlots,
    });

    const { menuItemMap, addonMap } = await this.loadCatalog(mergedSlots);
    const { subtotalMinor, discountMinor, totalMinor } = this.pricing.calculate(
      this.toPricingSlots(mergedSlots, menuItemMap, addonMap),
      order.preset?.discountPercent ?? 0,
    );

    return this.prisma.$transaction(async (tx) => {
      // Updating the order row first locks it, so a concurrent cancel cannot
      // slip in between the status check and the slot rewrite.
      const orderUpdate = await tx.order.updateMany({
        where: { id: orderId, status: { in: EDITABLE_ORDER_STATUSES } },
        data: { subtotalMinor, discountMinor, totalMinor },
      });
      if (orderUpdate.count === 0) {
        throw new ConflictException('Order status changed, please retry');
      }
      const slotUpdate = await tx.deliverySlot.updateMany({
        where: { id: slotId, status: targetSlot.status },
        data: { status: nextStatus },
      });
      if (slotUpdate.count === 0) {
        throw new ConflictException('Slot status changed, please retry');
      }
      if (nextStatus !== targetSlot.status) {
        await tx.statusEvent.create({
          data: {
            orderId,
            slotId,
            actorId: user.id,
            actorRole: user.role,
            fromStatus: targetSlot.status,
            toStatus: nextStatus,
          },
        });
      }
      // SelectionAddon -> MealSelection FK is ON DELETE RESTRICT, so addons must
      // go first.
      await tx.selectionAddon.deleteMany({
        where: { mealSelection: { slotId } },
      });
      await tx.mealSelection.deleteMany({ where: { slotId } });
      await tx.deliverySlot.update({
        where: { id: slotId },
        data: {
          mealSelections: {
            create: mealSelections.map((sel) => ({
              personLabel: sel.personLabel,
              quantity: sel.quantity,
              menuItemId: sel.menuItemId,
              menuItemPriceMinor: menuItemMap.get(sel.menuItemId)!.priceMinor,
              addons: {
                create: sel.addonIds.map((id) => ({
                  addonId: id,
                  priceMinor: addonMap.get(id)!.priceMinor,
                })),
              },
            })),
          },
        },
      });
      const updated = await tx.order.findUniqueOrThrow({
        where: { id: orderId },
        include: ORDER_INCLUDE,
      });
      return this.withSlotState(updated, rules, now);
    });
  }

  async cancel(user: CurrentUserPayload, id: string) {
    const order = await this.prisma.order.findUnique({ where: { id } });
    if (!order || !this.isOwner(user, order)) {
      throw new NotFoundException('Order not found');
    }
    if (!canCustomerCancel(order.status)) {
      throw new BadRequestException(
        order.status === 'IN_PROGRESS'
          ? 'Order is already being delivered and can no longer be cancelled'
          : `Cannot cancel a ${this.statusLabel(order.status)} order`,
      );
    }
    await this.changeStatus(user, id, order.status, 'CANCELLED');
    return this.prisma.order.findUniqueOrThrow({ where: { id } });
  }

  async pay(user: CurrentUserPayload, id: string) {
    const order = await this.prisma.order.findUnique({ where: { id } });
    if (!order || !this.isOwner(user, order)) {
      throw new NotFoundException('Order not found');
    }
    if (!canTransition(order.status, 'CONFIRMED')) {
      throw new BadRequestException('Order is not pending payment');
    }
    // TODO: replace with Midtrans/Stripe webhook
    await this.changeStatus(user, id, order.status, 'CONFIRMED');
    return this.prisma.order.findUniqueOrThrow({ where: { id } });
  }

  findAllAdmin() {
    return this.prisma.order.findMany({
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        mode: true,
        status: true,
        currency: true,
        totalMinor: true,
        createdAt: true,
        user: { select: { id: true, name: true, email: true } },
      },
    });
  }

  async updateStatus(
    admin: CurrentUserPayload,
    id: string,
    dto: UpdateOrderStatusDto,
  ) {
    const order = await this.prisma.order.findUnique({ where: { id } });
    if (!order) throw new NotFoundException('Order not found');

    const allowed = canTransition(order.status, dto.status);
    if (!allowed && !dto.force) {
      const next = ORDER_TRANSITIONS[order.status];
      throw new BadRequestException(
        `Cannot change order from ${order.status} to ${dto.status}. Allowed: ${
          next.length ? next.join(', ') : 'none'
        }. Use force with a reason to override`,
      );
    }
    if (!allowed && !dto.reason?.trim()) {
      throw new BadRequestException('A reason is required to force a change');
    }

    await this.changeStatus(
      admin,
      id,
      order.status,
      dto.status,
      dto.reason?.trim() || undefined,
    );
    if (!allowed) {
      this.logger.warn(
        `Order status override: order=${id} from=${order.status} to=${dto.status} admin=${admin.id} reason=${dto.reason}`,
      );
    }
    return this.prisma.order.findUniqueOrThrow({ where: { id } });
  }

  // Compare-and-set on the status the caller just read, so two concurrent
  // requests cannot both apply a change decided from the same state. The
  // change and its event are written in one transaction.
  private async changeStatus(
    actor: CurrentUserPayload,
    id: string,
    from: OrderStatus,
    to: OrderStatus,
    reason?: string,
  ) {
    await this.prisma.$transaction(async (tx) => {
      const { count } = await tx.order.updateMany({
        where: { id, status: from },
        data: { status: to, planStatus: planStatusAfter(from, to) },
      });
      if (count === 0) {
        throw new ConflictException('Order status changed, please retry');
      }
      await tx.statusEvent.create({
        data: {
          orderId: id,
          actorId: actor.id,
          actorRole: actor.role,
          fromStatus: from,
          toStatus: to,
          reason,
        },
      });
    });
  }

  // An active slot sent without selections gets one portion of the kitchen's
  // pick for its date. No published pick is a client error, not a silent gap.
  private async fillPicks(dto: CreateOrderDto) {
    const needsPick = (s: CreateOrderDto['deliverySlots'][number]) =>
      !s.isSkipped && !s.mealSelections?.length;
    const period = dto.mealPeriod ?? 'LUNCH';
    const picks = dto.deliverySlots.some(needsPick)
      ? await this.weeklyMenu.findPicks(
          dto.deliverySlots
            .filter(needsPick)
            .map((s) => new Date(s.deliveryDate)),
          period,
        )
      : new Map<string, { id: string }>();

    const errors: string[] = [];
    const slots = dto.deliverySlots.map((s, i) => {
      if (!needsPick(s))
        return { ...s, mealSelections: s.mealSelections ?? [] };
      const day = dateKey(new Date(s.deliveryDate));
      const pick = picks.get(day);
      if (!pick) {
        errors.push(
          `slots[${i}]: no published ${period.toLowerCase()} pick for ${day}, choose a meal`,
        );
        return { ...s, mealSelections: [] };
      }
      return {
        ...s,
        mealSelections: [{ quantity: 1, menuItemId: pick.id, addonIds: [] }],
      };
    });
    if (errors.length > 0) throw new BadRequestException({ message: errors });
    return slots;
  }

  // isSkipped is derived from the slot status, the only stored truth.
  // isEditable is the server's decision, so clients never compute locks.
  private withSlotState(order: OrderWithSlots, rules: CutoffRules, now: Date) {
    const orderEditable = EDITABLE_ORDER_STATUSES.includes(order.status);
    return {
      ...order,
      slots: order.slots.map((s) => {
        const locksAt = this.cutoff.locksAt(
          rules,
          s.deliveryDate,
          !!order.companyId,
        );
        return {
          ...s,
          isSkipped: s.status === 'SKIPPED',
          locksAt: locksAt.toISOString(),
          isEditable:
            orderEditable &&
            EDITABLE_SLOT_STATUSES.includes(s.status) &&
            now < locksAt,
        };
      }),
    };
  }

  private statusLabel(status: OrderStatus): string {
    return status.toLowerCase().replace(/_/g, ' ');
  }

  private isOwner(
    user: CurrentUserPayload,
    order: { userId: string },
  ): boolean {
    return order.userId === user.id || user.role === 'ADMIN';
  }

  private async loadCatalog(slots: { mealSelections: SelectionShape[] }[]) {
    const menuItemIds = [
      ...new Set(
        slots.flatMap((s) => s.mealSelections.map((m) => m.menuItemId)),
      ),
    ];
    const addonIds = [
      ...new Set(
        slots.flatMap((s) => s.mealSelections.flatMap((m) => m.addonIds)),
      ),
    ];
    const [menuItems, addons] = await Promise.all([
      this.prisma.menuItem.findMany({ where: { id: { in: menuItemIds } } }),
      this.prisma.addon.findMany({ where: { id: { in: addonIds } } }),
    ]);
    return {
      menuItemMap: new Map(menuItems.map((m) => [m.id, m])),
      addonMap: new Map(addons.map((a) => [a.id, a])),
    };
  }

  private toPricingSlots(
    slots: { isSkipped?: boolean; mealSelections: SelectionShape[] }[],
    menuItemMap: Map<string, { priceMinor: number }>,
    addonMap: Map<string, { priceMinor: number }>,
  ): SlotInput[] {
    return slots.map((s) => ({
      isSkipped: s.isSkipped ?? false,
      mealSelections: s.mealSelections.map((sel) => ({
        menuItemPriceMinor: menuItemMap.get(sel.menuItemId)!.priceMinor,
        quantity: sel.quantity,
        addons: sel.addonIds.map((id) => ({
          priceMinor: addonMap.get(id)!.priceMinor,
        })),
      })),
    }));
  }
}
