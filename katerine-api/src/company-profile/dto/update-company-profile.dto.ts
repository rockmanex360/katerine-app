import {
  IsArray,
  IsInt,
  IsObject,
  IsOptional,
  IsString,
  Min,
} from 'class-validator';
import { Prisma } from '@prisma/client';

export class UpdateCompanyProfileDto {
  @IsOptional()
  @IsString()
  name?: string;

  @IsOptional()
  @IsString()
  tagline?: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsObject()
  benefits?: Prisma.InputJsonValue;

  @IsOptional()
  @IsObject()
  pricing?: Prisma.InputJsonValue;

  @IsOptional()
  @IsObject()
  address?: Prisma.InputJsonValue;

  @IsOptional()
  @IsObject()
  contact?: Prisma.InputJsonValue;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  operatingDays?: string[];

  @IsOptional()
  @IsInt()
  @Min(0)
  leadTimeHours?: number;
}
