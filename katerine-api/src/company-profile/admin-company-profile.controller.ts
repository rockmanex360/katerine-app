import { Body, Controller, Patch, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { CompanyProfileService } from './company-profile.service';
import { UpdateCompanyProfileDto } from './dto/update-company-profile.dto';

@ApiTags('admin-company-profile')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('ADMIN')
@Controller('admin/company-profile')
export class AdminCompanyProfileController {
  constructor(private readonly service: CompanyProfileService) {}

  @ApiOperation({ summary: 'Update the company profile (admin only)' })
  @Patch()
  update(@Body() dto: UpdateCompanyProfileDto) {
    return this.service.update(dto);
  }
}
