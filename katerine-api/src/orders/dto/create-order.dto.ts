import { Type } from 'class-transformer';
import {
  ArrayNotEmpty,
  IsArray,
  IsBoolean,
  IsDateString,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  Min,
  ValidateNested,
} from 'class-validator';
import { MealPeriod, OrderMode, PlanGoal } from '@prisma/client';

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

  @ValidateNested({ each: true })
  @Type(() => CreateSelectionDto)
  mealSelections!: CreateSelectionDto[];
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
  @ValidateNested({ each: true })
  @Type(() => CreateSlotDto)
  deliverySlots!: CreateSlotDto[];
}
