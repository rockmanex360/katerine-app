import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayNotEmpty,
  IsArray,
  IsBoolean,
  IsDateString,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  Max,
  Min,
  ValidateNested,
} from 'class-validator';
import { MealPeriod, OrderMode, PlanGoal } from '@prisma/client';

// Sanity bounds on request size. The real guard on money is PricingService
// (it rejects any total a JSON number cannot hold exactly); these keep absurd
// input out earlier and the error message about the field that is wrong.
// 10,000 packs per selection: about 3x the 3,125-pack bulk order used to verify
// KAT-41, and the minimum bulk size is only 20. Raise it if a real event needs more.
export const MAX_QUANTITY_PER_SELECTION = 10_000;
// 100 slots: a 20-day plan with lunch and dinner is about 40, so 2.5x headroom.
export const MAX_SLOTS_PER_ORDER = 100;

export class DeliveryWindowDto {
  @IsString()
  start!: string;

  @IsString()
  end!: string;
}

export class CreateSelectionDto {
  @IsOptional()
  @IsString()
  personLabel?: string;

  @IsInt()
  @Min(1)
  @Max(MAX_QUANTITY_PER_SELECTION)
  quantity!: number;

  @IsString()
  menuItemId!: string;

  @IsArray()
  @IsString({ each: true })
  addonIds!: string[];
}

export class CreateSlotDto {
  @IsDateString()
  deliveryDate!: string;

  @IsOptional()
  @IsBoolean()
  isSkipped?: boolean;

  // Leave out (or send empty) on an active slot to get the kitchen's pick.
  @IsOptional()
  @ValidateNested({ each: true })
  @Type(() => CreateSelectionDto)
  mealSelections?: CreateSelectionDto[];
}

export class CreateOrderDto {
  @IsEnum(OrderMode)
  mode!: OrderMode;

  @IsOptional()
  @IsString()
  presetId?: string;

  @IsOptional()
  @IsEnum(MealPeriod)
  mealPeriod?: MealPeriod;

  @IsOptional()
  @IsEnum(PlanGoal)
  planGoal?: PlanGoal;

  @IsString()
  deliveryAddressId!: string;

  @ValidateNested()
  @Type(() => DeliveryWindowDto)
  deliveryWindow!: DeliveryWindowDto;

  @ArrayNotEmpty()
  @ArrayMaxSize(MAX_SLOTS_PER_ORDER)
  @ValidateNested({ each: true })
  @Type(() => CreateSlotDto)
  deliverySlots!: CreateSlotDto[];
}
