import { IsOptional, IsString } from 'class-validator';

export class AddonQueryDto {
  @IsOptional()
  @IsString()
  category?: string;
}
