import { Module } from '@nestjs/common';
import { SchedulingModule } from '../scheduling/scheduling.module';
import { OrdersController } from './orders.controller';
import { AdminOrdersController } from './admin-orders.controller';
import { OrdersService } from './orders.service';
import { OrderValidationService } from './order-validation.service';
import { PricingService } from './pricing.service';

@Module({
  imports: [SchedulingModule],
  controllers: [OrdersController, AdminOrdersController],
  providers: [OrdersService, OrderValidationService, PricingService],
})
export class OrdersModule {}
