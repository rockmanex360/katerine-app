import { WorkingDayGeneratorService } from './working-day-generator.service';

describe('WorkingDayGeneratorService', () => {
  const service = new WorkingDayGeneratorService();
  const weekdays = ['MON', 'TUE', 'WED', 'THU', 'FRI'];

  it('rolls across a weekend', () => {
    // Thursday 2026-06-04
    const dates = service.generate(new Date('2026-06-04'), 5, weekdays, []);
    expect(dates.map((d) => d.toISOString().slice(0, 10))).toEqual([
      '2026-06-04', // Thu
      '2026-06-05', // Fri
      '2026-06-08', // Mon (skips Sat/Sun)
      '2026-06-09', // Tue
      '2026-06-10', // Wed
    ]);
  });

  it('rolls across a month boundary', () => {
    // Thursday 2026-04-30
    const dates = service.generate(new Date('2026-04-30'), 3, weekdays, []);
    expect(dates.map((d) => d.toISOString().slice(0, 10))).toEqual([
      '2026-04-30',
      '2026-05-01',
      '2026-05-04', // skips weekend
    ]);
  });

  it('skips dates in the holidays list', () => {
    const dates = service.generate(
      new Date('2026-06-01'), // Monday
      3,
      weekdays,
      [new Date('2026-06-02')], // Tuesday holiday
    );
    expect(dates.map((d) => d.toISOString().slice(0, 10))).toEqual([
      '2026-06-01',
      '2026-06-03', // Tue skipped
      '2026-06-04',
    ]);
  });

  it('skips the startDate itself when it is a holiday', () => {
    const dates = service.generate(new Date('2026-06-01'), 1, weekdays, [
      new Date('2026-06-01'),
    ]);
    expect(dates.map((d) => d.toISOString().slice(0, 10))).toEqual([
      '2026-06-02',
    ]);
  });
});
