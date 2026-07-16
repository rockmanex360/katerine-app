import {
  Body,
  Controller,
  Delete,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { AddonsService } from './addons.service';
import { CreateAddonDto } from './dto/create-addon.dto';
import { UpdateAddonDto } from './dto/update-addon.dto';

@ApiTags('admin-addons')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('ADMIN')
@Controller('admin/addons')
export class AdminAddonsController {
  constructor(private readonly service: AddonsService) {}

  @ApiOperation({ summary: 'Create a new addon (admin only)' })
  @Post()
  create(@Body() dto: CreateAddonDto) {
    return this.service.create(dto);
  }

  @ApiOperation({ summary: 'Update an addon by id (admin only)' })
  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: UpdateAddonDto) {
    return this.service.update(id, dto);
  }

  @ApiOperation({ summary: 'Delete an addon by id (admin only)' })
  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.service.remove(id);
  }
}
