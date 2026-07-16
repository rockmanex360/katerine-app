import { Module } from '@nestjs/common';
import { WorkingDayGeneratorService } from './working-day-generator.service';
import { LeadTimeValidatorService } from './lead-time-validator.service';
import { SchedulingService } from './scheduling.service';
import { SchedulingController } from './scheduling.controller';

@Module({
  controllers: [SchedulingController],
  providers: [
    WorkingDayGeneratorService,
    LeadTimeValidatorService,
    SchedulingService,
  ],
  exports: [WorkingDayGeneratorService, LeadTimeValidatorService],
})
export class SchedulingModule {}
