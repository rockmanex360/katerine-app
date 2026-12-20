import {
  ArrayNotEmpty,
  IsArray,
  IsIn,
  IsInt,
  IsObject,
  IsOptional,
  IsString,
  Matches,
  Min,
  ValidateIf,
} from 'class-validator';
import { Prisma } from '@prisma/client';
import { DAY_NAMES } from '../../scheduling/date.util';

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

  @ValidateIf((_, value) => value !== undefined)
  @IsArray()
  @ArrayNotEmpty()
  @IsIn(DAY_NAMES, { each: true })
  operatingDays?: string[];

  // These columns cannot be null, so null is rejected here, not just undefined.
  @ValidateIf((_, value) => value !== undefined)
  @IsInt()
  @Min(0)
  leadTimeDays?: number;

  // Jakarta time, 24-hour HH:MM.
  @ValidateIf((_, value) => value !== undefined)
  @IsString()
  @Matches(/^([01]\d|2[0-3]):[0-5]\d$/)
  cutoffTime?: string;
}
