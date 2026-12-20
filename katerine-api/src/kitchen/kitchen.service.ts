import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class KitchenService {
  private kitchenId?: string;

  constructor(private readonly prisma: PrismaService) {}

  // There is one kitchen for now. Anything that creates kitchen-owned rows
  // asks here, so a second kitchen only has to change this method.
  async getKitchenId(): Promise<string> {
    if (!this.kitchenId) {
      const kitchen = await this.prisma.kitchen.findFirstOrThrow({
        orderBy: { createdAt: 'asc' },
      });
      this.kitchenId = kitchen.id;
    }
    return this.kitchenId;
  }
}
