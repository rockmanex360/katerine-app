import { atJakartaTime, formatJakartaTime, jakartaToday } from './date.util';

describe('date.util', () => {
  it('reads Jakarta time as an instant', () => {
    expect(atJakartaTime(new Date('2026-12-22T00:00:00Z'), '18:00')).toEqual(
      new Date('2026-12-22T11:00:00Z'),
    );
    expect(atJakartaTime(new Date('2026-12-22T00:00:00Z'), '00:30')).toEqual(
      new Date('2026-12-21T17:30:00Z'),
    );
  });

  it('formats an instant in Jakarta time', () => {
    expect(formatJakartaTime(new Date('2026-12-22T11:00:00Z'))).toBe(
      '18:00 on Tue 22 Dec',
    );
    // 17:00 UTC is already the next day in Jakarta.
    expect(formatJakartaTime(new Date('2026-12-31T17:05:00Z'))).toBe(
      '00:05 on Fri 1 Jan',
    );
  });

  it('gives the Jakarta calendar date', () => {
    expect(jakartaToday(new Date('2026-12-21T16:59:59Z'))).toEqual(
      new Date('2026-12-21T00:00:00Z'),
    );
    expect(jakartaToday(new Date('2026-12-21T17:00:00Z'))).toEqual(
      new Date('2026-12-22T00:00:00Z'),
    );
  });
});
