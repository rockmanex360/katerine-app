import { NotFoundException } from '@nestjs/common';
import { CutoffRules, CutoffService } from './cutoff.service';
import { PrismaService } from '../prisma/prisma.service';

const weekdays = ['MON', 'TUE', 'WED', 'THU', 'FRI'];
const day = (s: string) => new Date(`${s}T00:00:00Z`);
// Jakarta wall-clock time (UTC+7) as an instant.
const jakarta = (s: string) => new Date(`${s}+07:00`);

const rulesWith = (extra: Partial<CutoffRules> = {}): CutoffRules => ({
  cutoffTime: '18:00',
  leadTimeDays: 2,
  operatingDays: weekdays,
  holidays: new Set<string>(),
  ...extra,
});

// December 2026: Mon 21, Tue 22, Wed 23, Thu 24, Fri 25, Sat 26, Sun 27, Mon 28.
describe('CutoffService', () => {
  const service = new CutoffService({} as PrismaService);

  describe('load', () => {
    const load = (profile: unknown, holidays: { date: Date }[] = []) => {
      const prisma = {
        companyProfile: { findFirst: jest.fn().mockResolvedValue(profile) },
        holiday: { findMany: jest.fn().mockResolvedValue(holidays) },
      };
      return {
        prisma,
        run: () => new CutoffService(prisma as unknown as PrismaService).load(),
      };
    };

    it('reads the settings and holidays once', async () => {
      const { prisma, run } = load(
        { cutoffTime: '16:30', leadTimeDays: 3, operatingDays: weekdays },
        [{ date: day('2026-12-25') }],
      );
      const rules = await run();
      expect(rules).toEqual({
        cutoffTime: '16:30',
        leadTimeDays: 3,
        operatingDays: weekdays,
        holidays: new Set(['2026-12-25']),
      });
      expect(prisma.companyProfile.findFirst).toHaveBeenCalledTimes(1);
      expect(prisma.holiday.findMany).toHaveBeenCalledTimes(1);
    });

    it('fails when there is no company profile', async () => {
      await expect(load(null).run()).rejects.toThrow(
        new NotFoundException('Company profile not found'),
      );
    });
  });

  describe('locksAt', () => {
    it('locks a personal day the evening before', () => {
      expect(service.locksAt(rulesWith(), day('2026-12-23'), false)).toEqual(
        jakarta('2026-12-22T18:00:00'),
      );
    });

    it('locks a personal Monday on Sunday evening', () => {
      expect(service.locksAt(rulesWith(), day('2026-12-21'), false)).toEqual(
        jakarta('2026-12-20T18:00:00'),
      );
    });

    it('ignores operating days and holidays for a personal order', () => {
      const rules = rulesWith({ holidays: new Set(['2026-12-22']) });
      expect(service.locksAt(rules, day('2026-12-23'), false)).toEqual(
        jakarta('2026-12-22T18:00:00'),
      );
    });

    it('locks an office Monday on the previous Friday', () => {
      expect(service.locksAt(rulesWith(), day('2026-12-21'), true)).toEqual(
        jakarta('2026-12-18T18:00:00'),
      );
    });

    it('locks an office Tuesday after a Monday holiday on Friday', () => {
      const rules = rulesWith({ holidays: new Set(['2026-12-21']) });
      expect(service.locksAt(rules, day('2026-12-22'), true)).toEqual(
        jakarta('2026-12-18T18:00:00'),
      );
    });

    it('skips several holidays in a row', () => {
      const rules = rulesWith({
        holidays: new Set(['2026-12-24', '2026-12-25']),
      });
      expect(service.locksAt(rules, day('2026-12-28'), true)).toEqual(
        jakarta('2026-12-23T18:00:00'),
      );
    });

    it('uses the cutoff time from the settings', () => {
      const rules = rulesWith({ cutoffTime: '16:30' });
      expect(service.locksAt(rules, day('2026-12-23'), false)).toEqual(
        jakarta('2026-12-22T16:30:00'),
      );
    });

    it('crosses a month and year boundary', () => {
      expect(service.locksAt(rulesWith(), day('2027-01-01'), false)).toEqual(
        jakarta('2026-12-31T18:00:00'),
      );
      const rules = rulesWith({ holidays: new Set(['2027-01-01']) });
      expect(service.locksAt(rules, day('2027-01-04'), true)).toEqual(
        jakarta('2026-12-31T18:00:00'),
      );
    });

    it('reads a delivery date that carries a time as its calendar day', () => {
      expect(
        service.locksAt(rulesWith(), new Date('2026-12-23T09:30:00Z'), false),
      ).toEqual(jakarta('2026-12-22T18:00:00'));
    });
  });

  describe('newDayProblem', () => {
    const problem = (
      delivery: string,
      now: string,
      office = false,
      extra: Partial<CutoffRules> = {},
    ) =>
      service.newDayProblem(
        rulesWith(extra),
        day(delivery),
        office,
        jakarta(now),
      );

    it('accepts a day right before its lock and rejects it at the lock', () => {
      const open = problem('2026-12-23', '2026-12-22T17:59:59.999', false, {
        leadTimeDays: 0,
      });
      const locked = problem('2026-12-23', '2026-12-22T18:00:00.000', false, {
        leadTimeDays: 0,
      });
      expect(open).toBeNull();
      expect(locked).toBe(
        'deliveryDate 2026-12-23 is locked since 18:00 on Tue 22 Dec',
      );
    });

    it('needs two days of lead time by default', () => {
      // Monday morning in Jakarta.
      expect(problem('2026-12-22', '2026-12-21T10:00:00')).toBe(
        'deliveryDate 2026-12-22 needs at least 2 days of lead time',
      );
      expect(problem('2026-12-23', '2026-12-21T10:00:00')).toBeNull();
    });

    it('says day in the singular for a one day lead time', () => {
      expect(
        problem('2026-12-21', '2026-12-21T10:00:00', false, {
          leadTimeDays: 1,
        }),
      ).toBe('deliveryDate 2026-12-21 needs at least 1 day of lead time');
    });

    it('counts days from the Jakarta date, not the UTC date', () => {
      // 23:59:59 Monday in Jakarta is 16:59:59 UTC, still Monday.
      expect(problem('2026-12-23', '2026-12-21T23:59:59')).toBeNull();
      // One second later it is Tuesday in Jakarta, and 17:00 UTC.
      expect(problem('2026-12-23', '2026-12-22T00:00:00')).toContain(
        'lead time',
      );
      expect(problem('2026-12-24', '2026-12-22T00:00:00')).toBeNull();
    });

    it('uses the lead time from the settings', () => {
      expect(
        problem('2026-12-24', '2026-12-21T10:00:00', false, {
          leadTimeDays: 5,
        }),
      ).toContain('5 days of lead time');
    });

    it('gives a personal Saturday order a Monday', () => {
      expect(problem('2026-12-28', '2026-12-26T10:00:00')).toBeNull();
    });

    it('refuses an office Saturday order for Monday', () => {
      expect(problem('2026-12-28', '2026-12-26T10:00:00', true)).toBe(
        'deliveryDate 2026-12-28 is locked since 18:00 on Fri 25 Dec',
      );
    });

    it('refuses an office order for Monday from Friday 18:00', () => {
      expect(problem('2026-12-28', '2026-12-25T17:59:59.999', true)).toBeNull();
      expect(problem('2026-12-28', '2026-12-25T18:00:00.000', true)).toContain(
        'locked',
      );
    });

    it('reports the lead time before the lock', () => {
      expect(problem('2026-12-22', '2026-12-22T10:00:00')).toContain(
        'lead time',
      );
    });
  });

  describe('earliestStart', () => {
    const earliest = (
      now: string,
      office: boolean,
      extra: Partial<CutoffRules> = {},
    ) =>
      service
        .earliestStart(rulesWith(extra), office, jakarta(now))
        .toISOString()
        .slice(0, 10);

    it('is two days ahead on a working day', () => {
      expect(earliest('2026-12-21T10:00:00', false)).toBe('2026-12-23');
      expect(earliest('2026-12-21T10:00:00', true)).toBe('2026-12-23');
    });

    it('moves a weekend start to Monday', () => {
      expect(earliest('2026-12-24T10:00:00', false)).toBe('2026-12-28');
    });

    it('differs for an office on Saturday, whose Monday is locked', () => {
      expect(earliest('2026-12-26T10:00:00', false)).toBe('2026-12-28');
      expect(earliest('2026-12-26T10:00:00', true)).toBe('2026-12-29');
    });

    it('skips holidays', () => {
      const holidays = new Set(['2026-12-23']);
      expect(earliest('2026-12-21T10:00:00', false, { holidays })).toBe(
        '2026-12-24',
      );
    });

    it('skips a day that is already locked', () => {
      const rules = { leadTimeDays: 0 };
      expect(earliest('2026-12-21T10:00:00', false, rules)).toBe('2026-12-22');
      expect(earliest('2026-12-21T10:00:00', true, rules)).toBe('2026-12-22');
    });

    it('follows the Jakarta date around midnight', () => {
      expect(earliest('2026-12-21T23:59:59', false)).toBe('2026-12-23');
      expect(earliest('2026-12-22T00:00:00', false)).toBe('2026-12-24');
    });

    it('always passes the new plan check', () => {
      const now = jakarta('2026-12-25T18:00:00');
      for (const office of [false, true]) {
        const start = service.earliestStart(rulesWith(), office, now);
        expect(
          service.newDayProblem(rulesWith(), start, office, now),
        ).toBeNull();
      }
    });
  });
});
