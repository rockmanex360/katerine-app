import { IsBoolean, IsInt, IsOptional, IsString, Min } from 'class-validator';

export class CreateAddonDto {
  @IsString()
  name!: string;

  @IsInt()
  @Min(0)
  priceMinor!: number;

  @IsString()
  category!: string;

  @IsOptional()
  @IsBoolean()
  isAvailable?: boolean;
}
