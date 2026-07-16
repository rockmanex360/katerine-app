import { Module } from '@nestjs/common';
import { AddonsController } from './addons.controller';
import { AdminAddonsController } from './admin-addons.controller';
import { AddonsService } from './addons.service';

@Module({
  controllers: [AddonsController, AdminAddonsController],
  providers: [AddonsService],
})
export class AddonsModule {}
