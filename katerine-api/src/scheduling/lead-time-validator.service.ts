import { Injectable } from '@nestjs/common';
import { DAY_NAMES, addUtcDays, toUtcMidnight } from './date.util';

const HOUR_MS = 60 * 60 * 1000;

@Injectable()
export class LeadTimeValidatorService {
  validate(deliveryDate: Date, now: Date, leadTimeHours: number): boolean {
    return deliveryDate.getTime() >= now.getTime() + leadTimeHours * HOUR_MS;
  }

  earliestValidDate(
    now: Date,
    leadTimeHours: number,
    operatingDays: string[],
  ): Date {
    const threshold = new Date(now.getTime() + leadTimeHours * HOUR_MS);
    const thresholdMidnight = toUtcMidnight(threshold);
    let candidate =
      thresholdMidnight.getTime() >= threshold.getTime()
        ? thresholdMidnight
        : addUtcDays(thresholdMidnight, 1);

    while (!operatingDays.includes(DAY_NAMES[candidate.getUTCDay()])) {
      candidate = addUtcDays(candidate, 1);
    }

    return candidate;
  }
}
