import { LeadTimeValidatorService } from './lead-time-validator.service';

describe('LeadTimeValidatorService', () => {
  const service = new LeadTimeValidatorService();
  const weekdays = ['MON', 'TUE', 'WED', 'THU', 'FRI'];

  describe('validate', () => {
    it('rejects a delivery date within the lead time window', () => {
      const now = new Date('2026-06-07T10:00:00Z');
      const deliveryDate = new Date('2026-06-08T00:00:00Z'); // only 14h away
      expect(service.validate(deliveryDate, now, 18)).toBe(false);
    });

    it('accepts a delivery date outside the lead time window', () => {
      const now = new Date('2026-06-07T10:00:00Z');
      const deliveryDate = new Date('2026-06-09T00:00:00Z'); // 38h away
      expect(service.validate(deliveryDate, now, 18)).toBe(true);
    });
  });

  describe('earliestValidDate', () => {
    it('rounds up to the next operating day after the lead-time threshold', () => {
      // Sunday 2026-06-07 10:00 UTC + 18h -> Monday 2026-06-08 04:00 UTC (not midnight,
      // so rounds up to Tue 2026-06-09 00:00 UTC, which is already a weekday)
      const now = new Date('2026-06-07T10:00:00Z');
      const result = service.earliestValidDate(now, 18, weekdays);
      expect(result.toISOString().slice(0, 10)).toBe('2026-06-09');
    });

    it('returns the same day when the threshold lands exactly at midnight', () => {
      const now = new Date('2026-06-01T06:00:00Z'); // Monday
      const result = service.earliestValidDate(now, 18, weekdays); // threshold = Tue 00:00 UTC
      expect(result.toISOString().slice(0, 10)).toBe('2026-06-02');
    });
  });
});
