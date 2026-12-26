import {
  IsArray,
  IsBoolean,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  Min,
} from 'class-validator';
import { Cuisine, MenuCategory, PlanGoal } from '@prisma/client';
import { IsImagePath } from '../../common/images/is-image-path';

export class UpdateMenuItemDto {
  @IsOptional()
  @IsString()
  name?: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsEnum(MenuCategory)
  category?: MenuCategory;

  // null clears the value
  @IsOptional()
  @IsEnum(Cuisine)
  cuisine?: Cuisine | null;

  @IsOptional()
  @IsEnum(PlanGoal)
  planGoal?: PlanGoal | null;

  @IsOptional()
  @IsInt()
  @Min(0)
  priceMinor?: number;

  @IsOptional()
  @IsImagePath()
  imagePath?: string | null;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  tags?: string[];

  @IsOptional()
  @IsBoolean()
  isAvailable?: boolean;
}
