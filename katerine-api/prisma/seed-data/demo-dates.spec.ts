import { dateKey } from '../../src/scheduling/date.util';
import { demoBase, fridayOf, shiftWorkdays, workdayRange } from './demo-dates';

// 2026-12-19 is a Saturday, 2026-12-21 a Monday.
const keys = (days: Date[]) => days.map(dateKey);

describe('demo dates', () => {
  it('anchors a Saturday on the following Monday', () => {
    const saturday = new Date('2026-12-19T05:00:00Z');
    expect(dateKey(demoBase(saturday))).toBe('2026-12-21');
  });

  it('keeps a Monday as it is', () => {
    const monday = new Date('2026-12-21T05:00:00Z');
    expect(dateKey(demoBase(monday))).toBe('2026-12-21');
  });

  it('uses the Jakarta calendar day, not the UTC one', () => {
    // 20:00 UTC on Sunday is already 03:00 on Monday in Jakarta.
    const sundayEvening = new Date('2026-12-20T20:00:00Z');
    expect(dateKey(demoBase(sundayEvening))).toBe('2026-12-21');
    // 18:00 UTC on Friday is 01:00 on Saturday in Jakarta.
    const fridayEvening = new Date('2026-12-18T18:00:00Z');
    expect(dateKey(demoBase(fridayEvening))).toBe('2026-12-21');
  });

  it('shifts by working days in both directions', () => {
    const monday = new Date('2026-12-21T00:00:00Z');
    expect(dateKey(shiftWorkdays(monday, -1))).toBe('2026-12-18');
    expect(dateKey(shiftWorkdays(monday, 4))).toBe('2026-12-25');
    expect(dateKey(shiftWorkdays(monday, 5))).toBe('2026-12-28');
    expect(dateKey(shiftWorkdays(monday, 0))).toBe('2026-12-21');
  });

  it('builds ranges that never land on a weekend', () => {
    const friday = new Date('2026-12-18T00:00:00Z');
    const range = workdayRange(friday, 8);
    expect(keys(range).slice(0, 3)).toEqual([
      '2026-12-18',
      '2026-12-21',
      '2026-12-22',
    ]);
    expect(range.every((d) => d.getUTCDay() >= 1 && d.getUTCDay() <= 5)).toBe(
      true,
    );
  });

  it('finds the Friday of the same week', () => {
    expect(dateKey(fridayOf(new Date('2026-12-21T00:00:00Z')))).toBe(
      '2026-12-25',
    );
    expect(dateKey(fridayOf(new Date('2026-12-25T00:00:00Z')))).toBe(
      '2026-12-25',
    );
  });
});
