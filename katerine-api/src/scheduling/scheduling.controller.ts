import { Body, Controller, Get, Post } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { SchedulingService } from './scheduling.service';
import { PreviewScheduleDto } from './dto/preview-schedule.dto';

@ApiTags('scheduling')
@Controller()
export class SchedulingController {
  constructor(private readonly schedulingService: SchedulingService) {}

  @ApiOperation({
    summary:
      'Preview generated delivery dates for a batch preset before creating an order',
  })
  @Post('orders/preview-schedule')
  preview(@Body() dto: PreviewScheduleDto) {
    return this.schedulingService.previewSchedule(dto);
  }

  @ApiOperation({
    summary:
      'First delivery date a new plan can start on, for personal and office orders',
  })
  @Get('scheduling/earliest-start')
  earliestStart() {
    return this.schedulingService.earliestStarts();
  }
}
