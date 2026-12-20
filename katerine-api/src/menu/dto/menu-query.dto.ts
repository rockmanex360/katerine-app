import { Transform } from 'class-transformer';
import { IsBoolean, IsEnum, IsOptional } from 'class-validator';
import { Cuisine, MenuCategory, PlanGoal } from '@prisma/client';

export class MenuQueryDto {
  @IsOptional()
  @IsEnum(MenuCategory)
  category?: MenuCategory;

  @IsOptional()
  @IsEnum(Cuisine)
  cuisine?: Cuisine;

  @IsOptional()
  @IsEnum(PlanGoal)
  planGoal?: PlanGoal;

  // Only honoured by the admin list; the public menu is always available-only.
  @IsOptional()
  @IsBoolean()
  @Transform(({ value }) => value === 'true')
  available?: boolean;
}
