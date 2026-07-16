import { IsBoolean, IsNumber, IsOptional, IsString } from 'class-validator';

export class CreateAddressDto {
  @IsString()
  label!: string;

  @IsString()
  line1!: string;

  @IsString()
  city!: string;

  @IsString()
  postalCode!: string;

  @IsNumber()
  lat!: number;

  @IsNumber()
  lng!: number;

  @IsOptional()
  @IsBoolean()
  isDefault?: boolean;
}
