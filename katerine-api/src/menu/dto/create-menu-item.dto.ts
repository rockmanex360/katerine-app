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

export class CreateMenuItemDto {
  @IsString()
  name!: string;

  @IsString()
  description!: string;

  @IsEnum(MenuCategory)
  category!: MenuCategory;

  @IsOptional()
  @IsEnum(Cuisine)
  cuisine?: Cuisine;

  @IsOptional()
  @IsEnum(PlanGoal)
  planGoal?: PlanGoal;

  @IsInt()
  @Min(0)
  priceMinor!: number;

  @IsOptional()
  @IsImagePath()
  imagePath?: string | null;

  @IsArray()
  @IsString({ each: true })
  tags!: string[];

  @IsOptional()
  @IsBoolean()
  isAvailable?: boolean;
}
