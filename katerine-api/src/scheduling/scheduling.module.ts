import { Module } from '@nestjs/common';
import { WeeklyMenuModule } from '../weekly-menu/weekly-menu.module';
import { WorkingDayGeneratorService } from './working-day-generator.service';
import { CutoffService } from './cutoff.service';
import { SchedulingService } from './scheduling.service';
import { SchedulingController } from './scheduling.controller';

@Module({
  imports: [WeeklyMenuModule],
  controllers: [SchedulingController],
  providers: [WorkingDayGeneratorService, CutoffService, SchedulingService],
  exports: [WorkingDayGeneratorService, CutoffService],
})
export class SchedulingModule {}
