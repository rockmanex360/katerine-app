import { Controller, Get, Param, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { MenuService } from './menu.service';
import { MenuQueryDto } from './dto/menu-query.dto';

@ApiTags('menu')
@Controller('menu')
export class MenuController {
  constructor(private readonly service: MenuService) {}

  @ApiOperation({
    summary: 'List menu items, optionally filtered by category/availability',
  })
  @Get()
  findAll(@Query() query: MenuQueryDto) {
    return this.service.findAll(query);
  }

  @ApiOperation({ summary: 'Get a single menu item by id' })
  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.service.findOne(id);
  }
}
