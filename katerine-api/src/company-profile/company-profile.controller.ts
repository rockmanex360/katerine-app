import { Controller, Get } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { CompanyProfileService } from './company-profile.service';

@ApiTags('company-profile')
@Controller('company-profile')
export class CompanyProfileController {
  constructor(private readonly service: CompanyProfileService) {}

  @ApiOperation({
    summary:
      'Get the public company profile (benefits, pricing, contact, hours)',
  })
  @Get()
  get() {
    return this.service.getPublic();
  }
}
