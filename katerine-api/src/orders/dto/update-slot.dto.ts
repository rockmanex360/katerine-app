import { Type } from 'class-transformer';
import { IsBoolean, IsOptional, ValidateNested } from 'class-validator';
import { CreateSelectionDto } from './create-order.dto';

export class UpdateSlotDto {
  @IsOptional()
  @IsBoolean()
  isSkipped?: boolean;

  @IsOptional()
  @ValidateNested({ each: true })
  @Type(() => CreateSelectionDto)
  mealSelections?: CreateSelectionDto[];
}
