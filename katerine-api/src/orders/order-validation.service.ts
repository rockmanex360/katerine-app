import { BadRequestException, Injectable } from '@nestjs/common';
import { OrderMode } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { LeadTimeValidatorService } from '../scheduling/lead-time-validator.service';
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
  // editSlot() re-validates the *whole* order (pricing/content need every
  // slot), but it already gates the one slot actually being touched against
  // the lead-time cutoff before calling in here. Re-checking lead time on
  // every other untouched slot here would reject edits the instant any
  // already-scheduled slot drifts inside the cutoff window as time passes —
  // that slot isn't being changed, so it shouldn't be re-validated.
  skipLeadTimeCheck?: boolean;
}

@Injectable()
export class OrderValidationService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly leadTimeValidator: LeadTimeValidatorService,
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

    if (!input.skipLeadTimeCheck) {
      const profile = await this.prisma.companyProfile.findFirst();
      const leadTimeHours = profile?.leadTimeHours ?? 0;
      const now = new Date();
      // Only checks lead time, not that deliveryDate actually matches
      // a WorkingDayGeneratorService-generated date. Add that cross-check if
      // clients start sending slot dates that didn't come from /preview-schedule.
      activeSlots.forEach((slot, i) => {
        if (
          !this.leadTimeValidator.validate(
            slot.deliveryDate,
            now,
            leadTimeHours,
          )
        ) {
          errors.push(
            `slots[${i}]: deliveryDate does not meet the ${leadTimeHours}h lead time`,
          );
        }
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
