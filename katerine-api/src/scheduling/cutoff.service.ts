import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import {
  DAY_NAMES,
  addUtcDays,
  atJakartaTime,
  dateKey,
  formatJakartaTime,
  jakartaToday,
  toUtcMidnight,
} from './date.util';

export interface CutoffRules {
  cutoffTime: string;
  leadTimeDays: number;
  operatingDays: string[];
  holidays: Set<string>;
}

// The one place that decides when a delivery day locks and which days a new
// plan may start on. Personal orders lock the calendar day before. Office
// orders lock the previous working day. Load the rules once per request.
@Injectable()
export class CutoffService {
  constructor(private readonly prisma: PrismaService) {}

  async load(): Promise<CutoffRules> {
    const profile = await this.prisma.companyProfile.findFirst();
    if (!profile) throw new NotFoundException('Company profile not found');
    const holidays = await this.prisma.holiday.findMany();
    return {
      cutoffTime: profile.cutoffTime,
      leadTimeDays: profile.leadTimeDays,
      operatingDays: profile.operatingDays,
      holidays: new Set(holidays.map((h) => dateKey(h.date))),
    };
  }

  // A change is accepted while now < locksAt.
  locksAt(rules: CutoffRules, deliveryDate: Date, office: boolean): Date {
    let day = addUtcDays(toUtcMidnight(deliveryDate), -1);
    if (office) {
      while (!this.isWorkingDay(rules, day)) day = addUtcDays(day, -1);
    }
    return atJakartaTime(day, rules.cutoffTime);
  }

  // Why a day cannot start a new plan, or null when it can.
  newDayProblem(
    rules: CutoffRules,
    deliveryDate: Date,
    office: boolean,
    now: Date,
  ): string | null {
    const day = toUtcMidnight(deliveryDate);
    const earliest = addUtcDays(jakartaToday(now), rules.leadTimeDays);
    if (day < earliest) {
      const unit = rules.leadTimeDays === 1 ? 'day' : 'days';
      return `deliveryDate ${dateKey(day)} needs at least ${rules.leadTimeDays} ${unit} of lead time`;
    }
    const locksAt = this.locksAt(rules, day, office);
    if (now >= locksAt) {
      return `deliveryDate ${dateKey(day)} is locked since ${formatJakartaTime(locksAt)}`;
    }
    return null;
  }

  // The first working day that can start a new plan.
  earliestStart(rules: CutoffRules, office: boolean, now: Date): Date {
    let day = addUtcDays(jakartaToday(now), rules.leadTimeDays);
    while (
      !this.isWorkingDay(rules, day) ||
      now >= this.locksAt(rules, day, office)
    ) {
      day = addUtcDays(day, 1);
    }
    return day;
  }

  private isWorkingDay(rules: CutoffRules, day: Date): boolean {
    return (
      rules.operatingDays.includes(DAY_NAMES[day.getUTCDay()]) &&
      !rules.holidays.has(dateKey(day))
    );
  }
}
