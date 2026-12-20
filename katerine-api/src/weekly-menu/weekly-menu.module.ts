import { Module } from '@nestjs/common';
import { WeeklyMenuController } from './weekly-menu.controller';
import { AdminWeeklyMenuController } from './admin-weekly-menu.controller';
import { WeeklyMenuService } from './weekly-menu.service';

@Module({
  controllers: [WeeklyMenuController, AdminWeeklyMenuController],
  providers: [WeeklyMenuService],
  exports: [WeeklyMenuService],
})
export class WeeklyMenuModule {}
