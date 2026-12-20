import { Type } from 'class-transformer';
import {
  IsArray,
  IsBoolean,
  IsEnum,
  IsOptional,
  IsString,
  Matches,
  ValidateNested,
} from 'class-validator';
import { MealPeriod } from '@prisma/client';

const DAY = /^\d{4}-\d{2}-\d{2}$/;

export class WeeklyMenuQueryDto {
  @IsOptional()
  @Matches(DAY, { message: 'date must be YYYY-MM-DD' })
  date?: string;
}

export class WeeklyMenuCellDto {
  @Matches(DAY, { message: 'date must be YYYY-MM-DD' })
  date!: string;

  @IsEnum(MealPeriod)
  mealPeriod!: MealPeriod;

  @IsArray()
  @IsString({ each: true })
  menuItemIds!: string[];

  // Must be one of menuItemIds. A draft can leave it out.
  @IsOptional()
  @IsString()
  pickId?: string;
}

export class ReplaceWeeklyMenuDto {
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => WeeklyMenuCellDto)
  cells!: WeeklyMenuCellDto[];

  // Needed to save a published week when it takes a dish away from upcoming
  // deliveries.
  @IsOptional()
  @IsBoolean()
  confirm?: boolean;
}
