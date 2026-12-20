import { BadRequestException, Injectable } from '@nestjs/common';
import { OrderMode } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CutoffRules, CutoffService } from '../scheduling/cutoff.service';
import { CurrentUserPayload } from '../auth/decorators/current-user.decorator';

const MIN_BULK_QUANTITY_PER_SLOT = 20;

export interface ValidateSelectionInput {
  quantity: number;
  menuItemId: string;
  addonIds: string[];
}

export interface ValidateSlotInput {
  deliveryDate: Date;
  isSkipped: boolean;
  mealSelections: ValidateSelectionInput[];
}

export interface ValidateOrderInput {
  mode: OrderMode;
  deliveryAddressId: string;
  slots: ValidateSlotInput[];
  // Set for a new plan: every active day must meet the lead time and not be
  // locked yet. Left out when editing one slot of an existing order, because
  // the other days are not being changed.
  newPlanRules?: CutoffRules;
}

@Injectable()
export class OrderValidationService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly cutoff: CutoffService,
  ) {}

  async validate(
    user: CurrentUserPayload,
    input: ValidateOrderInput,
  ): Promise<void> {
    const errors: string[] = [];
    const activeSlots = input.slots.filter((slot) => !slot.isSkipped);

    activeSlots.forEach((slot, i) => {
      if (slot.mealSelections.length === 0) {
        errors.push(`slots[${i}]: at least one meal selection is required`);
      }
      if (input.mode === OrderMode.BULK) {
        const total = slot.mealSelections.reduce(
          (sum, s) => sum + s.quantity,
          0,
        );
        if (total < MIN_BULK_QUANTITY_PER_SLOT) {
          errors.push(
            `slots[${i}]: bulk orders require at least ${MIN_BULK_QUANTITY_PER_SLOT} items per slot`,
          );
        }
      }
    });

    const rules = input.newPlanRules;
    if (rules) {
      const now = new Date();
      const office = !!user.companyId;
      // Does not check that deliveryDate is a working day. Add that if clients
      // start sending dates that did not come from /preview-schedule.
      activeSlots.forEach((slot, i) => {
        const problem = this.cutoff.newDayProblem(
          rules,
          slot.deliveryDate,
          office,
          now,
        );
        if (problem) errors.push(`slots[${i}]: ${problem}`);
      });
    }

    await this.validateItemsExist(activeSlots, errors);
    await this.validateAddressOwnership(user, input.deliveryAddressId, errors);

    if (errors.length > 0) {
      throw new BadRequestException({ message: errors });
    }
  }

  private async validateItemsExist(
    activeSlots: ValidateSlotInput[],
    errors: string[],
  ): Promise<void> {
    const menuItemIds = new Set<string>();
    const addonIds = new Set<string>();
    for (const slot of activeSlots) {
      for (const sel of slot.mealSelections) {
        menuItemIds.add(sel.menuItemId);
        sel.addonIds.forEach((id) => addonIds.add(id));
      }
    }

    const [menuItems, addons] = await Promise.all([
      this.prisma.menuItem.findMany({
        where: { id: { in: [...menuItemIds] } },
      }),
      this.prisma.addon.findMany({ where: { id: { in: [...addonIds] } } }),
    ]);
    const menuItemMap = new Map(menuItems.map((m) => [m.id, m]));
    const addonMap = new Map(addons.map((a) => [a.id, a]));

    for (const id of menuItemIds) {
      const item = menuItemMap.get(id);
      if (!item || !item.isAvailable) {
        errors.push(`menuItemId ${id}: not found or unavailable`);
      }
    }
    for (const id of addonIds) {
      const addon = addonMap.get(id);
      if (!addon || !addon.isAvailable) {
        errors.push(`addonId ${id}: not found or unavailable`);
      }
    }
  }

  // Same dual-scope rule as AddressesService (BE-305): company users share one
  // address book, individuals own theirs.
  private async validateAddressOwnership(
    user: CurrentUserPayload,
    deliveryAddressId: string,
    errors: string[],
  ): Promise<void> {
    const address = await this.prisma.address.findUnique({
      where: { id: deliveryAddressId },
    });
    const owned = user.companyId
      ? address?.companyId === user.companyId
      : address?.userId === user.id;

    if (!address || !owned) {
      errors.push('deliveryAddressId: address not found');
    }
  }
}
