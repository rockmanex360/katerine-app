import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { WeeklyMenuService } from '../weekly-menu/weekly-menu.service';
import { CutoffService } from './cutoff.service';
import { WorkingDayGeneratorService } from './working-day-generator.service';
import { PreviewScheduleDto } from './dto/preview-schedule.dto';
import { dateKey } from './date.util';

@Injectable()
export class SchedulingService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly generator: WorkingDayGeneratorService,
    private readonly cutoff: CutoffService,
    private readonly weeklyMenu: WeeklyMenuService,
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

    // The kitchen's published pick per date, null where no menu covers it.
    const picks = await this.weeklyMenu.findPicks(
      dates,
      dto.mealPeriod ?? 'LUNCH',
    );
    return {
      deliveryDates: dates.map(dateKey),
      picks: dates.map((d) => ({
        date: dateKey(d),
        pick: picks.get(dateKey(d)) ?? null,
      })),
    };
  }

  async earliestStarts() {
    const rules = await this.cutoff.load();
    const now = new Date();
    return {
      personal: dateKey(this.cutoff.earliestStart(rules, false, now)),
      office: dateKey(this.cutoff.earliestStart(rules, true, now)),
    };
  }
}
