import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { MenuModule } from './menu/menu.module';
import { AddonsModule } from './addons/addons.module';
import { AuthModule } from './auth/auth.module';
import { OrdersModule } from './orders/orders.module';
import { SchedulingModule } from './scheduling/scheduling.module';
import { AdminModule } from './admin/admin.module';
import { CompanyProfileModule } from './company-profile/company-profile.module';
import { TestimonialsModule } from './testimonials/testimonials.module';
import { BatchPresetsModule } from './batch-presets/batch-presets.module';
import { PrismaModule } from './prisma/prisma.module';
import { KitchenModule } from './kitchen/kitchen.module';
import { WeeklyMenuModule } from './weekly-menu/weekly-menu.module';

@Module({
  imports: [
    MenuModule,
    AddonsModule,
    AuthModule,
    OrdersModule,
    SchedulingModule,
    AdminModule,
    CompanyProfileModule,
    TestimonialsModule,
    BatchPresetsModule,
    PrismaModule,
    KitchenModule,
    WeeklyMenuModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
