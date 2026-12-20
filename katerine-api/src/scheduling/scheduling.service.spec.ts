import { CutoffService } from './cutoff.service';
import { SchedulingService } from './scheduling.service';
import { WorkingDayGeneratorService } from './working-day-generator.service';
import { PrismaService } from '../prisma/prisma.service';
import { WeeklyMenuService } from '../weekly-menu/weekly-menu.service';

describe('SchedulingService.previewSchedule', () => {
  const findPicks = jest.fn();
  const prisma = {
    batchPreset: {
      findUnique: jest.fn().mockResolvedValue({ workingDays: 2 }),
    },
    companyProfile: {
      findFirst: jest.fn().mockResolvedValue({
        cutoffTime: '18:00',
        leadTimeDays: 2,
        operatingDays: ['MON', 'TUE', 'WED', 'THU', 'FRI'],
      }),
    },
    holiday: { findMany: jest.fn().mockResolvedValue([]) },
  };
  const service = new SchedulingService(
    prisma as unknown as PrismaService,
    new WorkingDayGeneratorService(),
    new CutoffService(prisma as unknown as PrismaService),
    { findPicks } as unknown as WeeklyMenuService,
  );

  it('returns the pick for each date, null where no menu is published', async () => {
    findPicks.mockResolvedValue(new Map([['2026-12-21', { id: 'm1' }]]));
    const result = await service.previewSchedule({
      presetId: 'p',
      startDate: '2026-12-21',
      mealPeriod: 'DINNER',
    });
    expect(findPicks).toHaveBeenCalledWith(expect.any(Array), 'DINNER');
    expect(result).toEqual({
      deliveryDates: ['2026-12-21', '2026-12-22'],
      picks: [
        { date: '2026-12-21', pick: { id: 'm1' } },
        { date: '2026-12-22', pick: null },
      ],
    });
  });

  it('asks for lunch picks when no meal period is given', async () => {
    findPicks.mockResolvedValue(new Map());
    await service.previewSchedule({ presetId: 'p', startDate: '2026-12-21' });
    expect(findPicks).toHaveBeenLastCalledWith(expect.any(Array), 'LUNCH');
  });

  describe('earliestStarts', () => {
    afterEach(() => jest.useRealTimers());

    it('gives the first open day for personal and office orders', async () => {
      // Saturday 10:00 in Jakarta: an office has missed Monday.
      jest.useFakeTimers({ doNotFake: ['nextTick', 'setImmediate'] });
      jest.setSystemTime(new Date('2026-12-26T03:00:00Z'));
      expect(await service.earliestStarts()).toEqual({
        personal: '2026-12-28',
        office: '2026-12-29',
      });
    });

    it('skips holidays', async () => {
      jest.useFakeTimers({ doNotFake: ['nextTick', 'setImmediate'] });
      jest.setSystemTime(new Date('2026-12-21T03:00:00Z'));
      prisma.holiday.findMany.mockResolvedValueOnce([
        { date: new Date('2026-12-23') },
      ]);
      expect(await service.earliestStarts()).toEqual({
        personal: '2026-12-24',
        office: '2026-12-24',
      });
    });
  });
});
