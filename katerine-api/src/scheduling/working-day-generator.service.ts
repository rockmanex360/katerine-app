import { Injectable } from '@nestjs/common';
import { DAY_NAMES, addUtcDays, dateKey, toUtcMidnight } from './date.util';

@Injectable()
export class WorkingDayGeneratorService {
  generate(
    startDate: Date,
    workingDays: number,
    operatingDays: string[],
    holidays: Date[],
  ): Date[] {
    const holidayKeys = new Set(holidays.map(dateKey));
    const dates: Date[] = [];
    let cursor = toUtcMidnight(startDate);

    while (dates.length < workingDays) {
      const isOperating = operatingDays.includes(DAY_NAMES[cursor.getUTCDay()]);
      const isHoliday = holidayKeys.has(dateKey(cursor));
      if (isOperating && !isHoliday) dates.push(cursor);
      cursor = addUtcDays(cursor, 1);
    }

    return dates;
  }
}
