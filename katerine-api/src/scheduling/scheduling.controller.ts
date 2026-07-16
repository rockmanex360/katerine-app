import { Body, Controller, Post } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { SchedulingService } from './scheduling.service';
import { PreviewScheduleDto } from './dto/preview-schedule.dto';

// Mounted under 'orders' (not 'scheduling') to match BE-404's public contract:
// POST /api/orders/preview-schedule.
@ApiTags('scheduling')
@Controller('orders')
export class SchedulingController {
  constructor(private readonly schedulingService: SchedulingService) {}

  @ApiOperation({
    summary:
      'Preview generated delivery dates for a batch preset before creating an order',
  })
  @Post('preview-schedule')
  preview(@Body() dto: PreviewScheduleDto) {
    return this.schedulingService.previewSchedule(dto);
  }
}
