import { IsDateString, IsString } from 'class-validator';

export class PreviewScheduleDto {
  @IsString()
  presetId!: string;

  @IsDateString()
  startDate!: string;
}
