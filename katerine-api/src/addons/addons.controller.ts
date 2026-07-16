import { Controller, Get, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { AddonsService } from './addons.service';
import { AddonQueryDto } from './dto/addon-query.dto';

@ApiTags('addons')
@Controller('addons')
export class AddonsController {
  constructor(private readonly service: AddonsService) {}

  @ApiOperation({
    summary: 'List available addons, optionally filtered by category',
  })
  @Get()
  findAll(@Query() query: AddonQueryDto) {
    return this.service.findAll(query);
  }
}
