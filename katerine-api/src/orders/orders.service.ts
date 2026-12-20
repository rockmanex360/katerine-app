import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { LeadTimeValidatorService } from '../scheduling/lead-time-validator.service';
import { CurrentUserPayload } from '../auth/decorators/current-user.decorator';
import {
  OrderValidationService,
  ValidateSlotInput,
} from './order-validation.service';
import { PricingService, SlotInput } from './pricing.service';
import { CreateOrderDto } from './dto/create-order.dto';
import { UpdateSlotDto } from './dto/update-slot.dto';
import { UpdateOrderStatusDto } from './dto/update-order-status.dto';

const ORDER_INCLUDE = {
  preset: { select: { id: true, label: true, discountPercent: true } },
  slots: {
    orderBy: { deliveryDate: 'asc' },
    include: { mealSelections: { include: { addons: true } } },
  },
} as const;

interface SelectionShape {
  personLabel?: string;
  quantity: number;
  menuItemId: string;
  addonIds: string[];
}

@Injectable()
export class OrdersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly validation: OrderValidationService,
    private readonly pricing: PricingService,
    private readonly leadTimeValidator: LeadTimeValidatorService,
  ) {}

  async create(user: CurrentUserPayload, dto: CreateOrderDto) {
    const preset = dto.presetId
      ? await this.prisma.batchPreset.findUnique({
          where: { id: dto.presetId },
        })
      : null;
    if (dto.presetId && !preset)
      throw new NotFoundException('Batch preset not found');

    const { menuItemMap, addonMap } = await this.loadCatalog(dto.deliverySlots);

    await this.validation.validate(user, {
      mode: dto.mode,
      deliveryAddressId: dto.deliveryAddressId,
      slots: dto.deliverySlots.map((s) => ({
        deliveryDate: new Date(s.deliveryDate),
        isSkipped: s.isSkipped ?? false,
        mealSelections: s.mealSelections,
      })),
    });

    const { subtotalMinor, discountMinor, totalMinor } = this.pricing.calculate(
      this.toPricingSlots(dto.deliverySlots, menuItemMap, addonMap),
      preset?.discountPercent ?? 0,
    );

    return this.prisma.order.create({
      data: {
        userId: user.id,
        companyId: user.companyId,
        mode: dto.mode,
        presetId: dto.presetId,
        deliveryAddressId: dto.deliveryAddressId,
        deliveryStart: dto.deliveryWindow.start,
        deliveryEnd: dto.deliveryWindow.end,
        subtotalMinor,
        discountMinor,
        totalMinor,
        slots: {
          create: dto.deliverySlots.map((s) => ({
            deliveryDate: new Date(s.deliveryDate),
            isSkipped: s.isSkipped ?? false,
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
      },
      include: ORDER_INCLUDE,
    });
  }

  findMyOrders(user: CurrentUserPayload) {
    // Full ORDER_INCLUDE (same shape as findOne) so the FE can derive
    // packs/day, active-day counts, and next-delivery date client-side
    // without an N+1 call per list row.
    return this.prisma.order.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: 'desc' },
      include: ORDER_INCLUDE,
    });
  }

  async findOne(user: CurrentUserPayload, id: string) {
    const order = await this.prisma.order.findUnique({
      where: { id },
      include: ORDER_INCLUDE,
    });
    if (!order || !this.isOwner(user, order)) {
      throw new NotFoundException('Order not found');
    }
    return order;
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

    const targetSlot = order.slots.find((s) => s.id === slotId);
    if (!targetSlot) throw new NotFoundException('Slot not found');

    const leadTimeHours =
      (await this.prisma.companyProfile.findFirst())?.leadTimeHours ?? 0;
    if (
      !this.leadTimeValidator.validate(
        targetSlot.deliveryDate,
        new Date(),
        leadTimeHours,
      )
    ) {
      throw new BadRequestException('Cannot edit a slot past its cutoff');
    }

    const isSkipped = dto.isSkipped ?? targetSlot.isSkipped;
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
            isSkipped: s.isSkipped,
            mealSelections: s.mealSelections.map((m) => ({
              personLabel: m.personLabel ?? undefined,
              quantity: m.quantity,
              menuItemId: m.menuItemId,
              addonIds: m.addons.map((a) => a.addonId),
            })),
          },
    );

    // The target slot's own lead-time cutoff was already enforced above;
    // re-checking every untouched slot here would reject the edit the
    // instant any of them drifts inside the cutoff window with the passage
    // of time, even though this request isn't changing them.
    await this.validation.validate(user, {
      mode: order.mode,
      deliveryAddressId: order.deliveryAddressId,
      slots: mergedSlots,
      skipLeadTimeCheck: true,
    });

    const { menuItemMap, addonMap } = await this.loadCatalog(mergedSlots);
    const { subtotalMinor, discountMinor, totalMinor } = this.pricing.calculate(
      this.toPricingSlots(mergedSlots, menuItemMap, addonMap),
      order.preset?.discountPercent ?? 0,
    );

    return this.prisma.$transaction(async (tx) => {
      // SelectionAddon -> MealSelection FK is ON DELETE RESTRICT, so addons must
      // go first.
      await tx.selectionAddon.deleteMany({
        where: { mealSelection: { slotId } },
      });
      await tx.mealSelection.deleteMany({ where: { slotId } });
      await tx.deliverySlot.update({
        where: { id: slotId },
        data: {
          isSkipped,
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
      return tx.order.update({
        where: { id: orderId },
        data: { subtotalMinor, discountMinor, totalMinor },
        include: ORDER_INCLUDE,
      });
    });
  }

  async cancel(user: CurrentUserPayload, id: string) {
    const order = await this.prisma.order.findUnique({ where: { id } });
    if (!order || !this.isOwner(user, order)) {
      throw new NotFoundException('Order not found');
    }
    return this.prisma.order.update({
      where: { id },
      data: { status: 'CANCELLED' },
    });
  }

  async pay(user: CurrentUserPayload, id: string) {
    const order = await this.prisma.order.findUnique({ where: { id } });
    if (!order || !this.isOwner(user, order)) {
      throw new NotFoundException('Order not found');
    }
    if (order.status !== 'PENDING_PAYMENT') {
      throw new BadRequestException('Order is not pending payment');
    }
    // TODO: replace with Midtrans/Stripe webhook
    return this.prisma.order.update({
      where: { id },
      data: { status: 'CONFIRMED' },
    });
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

  async updateStatus(id: string, dto: UpdateOrderStatusDto) {
    const order = await this.prisma.order.findUnique({ where: { id } });
    if (!order) throw new NotFoundException('Order not found');
    return this.prisma.order.update({
      where: { id },
      data: { status: dto.status },
    });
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
