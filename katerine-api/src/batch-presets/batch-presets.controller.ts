import { Controller, Get } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { BatchPresetsService } from './batch-presets.service';

@ApiTags('batch-presets')
@Controller('batch-presets')
export class BatchPresetsController {
  constructor(private readonly service: BatchPresetsService) {}

  @ApiOperation({ summary: 'List available subscription batch presets' })
  @Get()
  findAll() {
    return this.service.findAll();
  }
}
