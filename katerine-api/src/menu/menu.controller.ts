import { Controller, Get, Param, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { MenuService } from './menu.service';
import { MenuQueryDto } from './dto/menu-query.dto';

@ApiTags('menu')
@Controller('menu')
export class MenuController {
  constructor(private readonly service: MenuService) {}

  @ApiOperation({
    summary:
      'List available menu items, optionally filtered by category, cuisine and plan goal',
  })
  @Get()
  findAll(@Query() query: MenuQueryDto) {
    return this.service.findAvailable(query);
  }

  @ApiOperation({ summary: 'Get a single available menu item by id' })
  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.service.findAvailableOne(id);
  }
}
