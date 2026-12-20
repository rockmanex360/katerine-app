import { Controller, Get, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { WeeklyMenuService } from './weekly-menu.service';
import { WeeklyMenuQueryDto } from './dto/weekly-menu.dto';

@ApiTags('weekly-menu')
@Controller('weekly-menu')
export class WeeklyMenuController {
  constructor(private readonly service: WeeklyMenuService) {}

  @ApiOperation({
    summary:
      "The published weekly menu for the week of a date (default today, Jakarta). Saturday and Sunday show next week's. Null when that week is not published",
  })
  @Get()
  find(@Query() query: WeeklyMenuQueryDto) {
    return this.service.getPublished(query.date);
  }
}
