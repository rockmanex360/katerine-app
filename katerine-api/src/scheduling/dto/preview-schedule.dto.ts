import { IsDateString, IsEnum, IsOptional, IsString } from 'class-validator';
import { MealPeriod } from '@prisma/client';

export class PreviewScheduleDto {
  @IsString()
  presetId!: string;

  @IsDateString()
  startDate!: string;

  // Which kitchen pick to return for each date. Defaults to lunch.
  @IsOptional()
  @IsEnum(MealPeriod)
  mealPeriod?: MealPeriod;
}
