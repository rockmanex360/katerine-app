import { Controller, Get } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('health')
@Controller('health')
export class AppController {
  @ApiOperation({ summary: 'Health check' })
  @Get()
  health() {
    return { status: 'ok' };
  }
}
