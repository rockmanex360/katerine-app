import { Global, Module } from '@nestjs/common';
import { KitchenService } from './kitchen.service';

@Global()
@Module({
  providers: [KitchenService],
  exports: [KitchenService],
})
export class KitchenModule {}
