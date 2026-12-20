import { Module } from '@nestjs/common';
import { WeeklyMenuModule } from '../weekly-menu/weekly-menu.module';
import { WorkingDayGeneratorService } from './working-day-generator.service';
import { LeadTimeValidatorService } from './lead-time-validator.service';
import { SchedulingService } from './scheduling.service';
import { SchedulingController } from './scheduling.controller';

@Module({
  imports: [WeeklyMenuModule],
  controllers: [SchedulingController],
  providers: [
    WorkingDayGeneratorService,
    LeadTimeValidatorService,
    SchedulingService,
  ],
  exports: [WorkingDayGeneratorService, LeadTimeValidatorService],
})
export class SchedulingModule {}
