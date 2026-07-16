import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { WorkingDayGeneratorService } from './working-day-generator.service';
import { PreviewScheduleDto } from './dto/preview-schedule.dto';
import { dateKey } from './date.util';

@Injectable()
export class SchedulingService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly generator: WorkingDayGeneratorService,
  ) {}

  async previewSchedule(dto: PreviewScheduleDto) {
    const preset = await this.prisma.batchPreset.findUnique({
      where: { id: dto.presetId },
    });
    if (!preset) throw new NotFoundException('Batch preset not found');

    const profile = await this.prisma.companyProfile.findFirst();
    if (!profile) throw new NotFoundException('Company profile not found');

    const holidays = await this.prisma.holiday.findMany();

    const dates = this.generator.generate(
      new Date(dto.startDate),
      preset.workingDays,
      profile.operatingDays,
      holidays.map((h) => h.date),
    );

    return { deliveryDates: dates.map(dateKey) };
  }
}
