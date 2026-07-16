import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import type { CurrentUserPayload } from '../auth/decorators/current-user.decorator';
import { OrdersService } from './orders.service';
import { CreateOrderDto } from './dto/create-order.dto';
import { UpdateSlotDto } from './dto/update-slot.dto';

@ApiTags('orders')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('orders')
export class OrdersController {
  constructor(private readonly ordersService: OrdersService) {}

  @ApiOperation({
    summary:
      'Create a new order (validates slots, recomputes pricing server-side)',
  })
  @Post()
  create(@CurrentUser() user: CurrentUserPayload, @Body() dto: CreateOrderDto) {
    return this.ordersService.create(user, dto);
  }

  @ApiOperation({ summary: "List the caller's own orders" })
  @Get()
  findMine(@CurrentUser() user: CurrentUserPayload) {
    return this.ordersService.findMyOrders(user);
  }

  @ApiOperation({ summary: 'Get one order by id (owner or admin only)' })
  @Get(':id')
  findOne(@CurrentUser() user: CurrentUserPayload, @Param('id') id: string) {
    return this.ordersService.findOne(user, id);
  }

  @ApiOperation({
    summary:
      "Edit or skip one of an order's delivery slots, rejected past its lead-time cutoff",
  })
  @Patch(':id/slots/:slotId')
  editSlot(
    @CurrentUser() user: CurrentUserPayload,
    @Param('id') id: string,
    @Param('slotId') slotId: string,
    @Body() dto: UpdateSlotDto,
  ) {
    return this.ordersService.editSlot(user, id, slotId, dto);
  }

  @ApiOperation({ summary: 'Cancel an order (soft cancel, never deleted)' })
  @Patch(':id/cancel')
  cancel(@CurrentUser() user: CurrentUserPayload, @Param('id') id: string) {
    return this.ordersService.cancel(user, id);
  }

  @ApiOperation({
    summary: 'Pay for a pending order (stub — flips status to CONFIRMED)',
  })
  @Post(':id/pay')
  pay(@CurrentUser() user: CurrentUserPayload, @Param('id') id: string) {
    return this.ordersService.pay(user, id);
  }
}
