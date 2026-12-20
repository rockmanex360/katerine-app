import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Put,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { WeeklyMenuService } from './weekly-menu.service';
import {
  ReplaceWeeklyMenuDto,
  WeeklyMenuQueryDto,
} from './dto/weekly-menu.dto';

@ApiTags('admin-weekly-menu')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('ADMIN')
@Controller('admin/weekly-menu')
export class AdminWeeklyMenuController {
  constructor(private readonly service: WeeklyMenuService) {}

  @ApiOperation({
    summary:
      'The weekly menu of the week of a date, draft or published (admin only)',
  })
  @Get()
  find(@Query() query: WeeklyMenuQueryDto) {
    return this.service.getAdmin(query.date);
  }

  @ApiOperation({
    summary:
      'Replace every dish of a week. A published week needs confirm: true when it takes a dish away from upcoming deliveries (admin only)',
  })
  @Put(':weekStart')
  replace(
    @Param('weekStart') weekStart: string,
    @Body() dto: ReplaceWeeklyMenuDto,
  ) {
    return this.service.replace(weekStart, dto);
  }

  @ApiOperation({
    summary: "Fill a draft week with last week's dishes (admin only)",
  })
  @Post(':weekStart/copy-last-week')
  copyLastWeek(@Param('weekStart') weekStart: string) {
    return this.service.copyLastWeek(weekStart);
  }

  @ApiOperation({
    summary:
      'Publish a week once every day and meal has exactly one pick (admin only)',
  })
  @Post(':weekStart/publish')
  publish(@Param('weekStart') weekStart: string) {
    return this.service.publish(weekStart);
  }
}
