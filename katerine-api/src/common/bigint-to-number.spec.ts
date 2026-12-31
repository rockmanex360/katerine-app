import { bigintsToNumbers } from './bigint-to-number';

describe('bigintsToNumbers', () => {
  it('turns nested bigints into numbers and leaves the rest alone', () => {
    const date = new Date('2026-12-31T00:00:00Z');
    const out = bigintsToNumbers({
      totalMinor: 10_000_000_000n,
      items: [{ n: 1n, s: 'x', d: date, z: null }],
    });
    expect(out).toEqual({
      totalMinor: 10_000_000_000,
      items: [{ n: 1, s: 'x', d: date, z: null }],
    });
    expect(() => JSON.stringify(out)).not.toThrow();
  });

  it('refuses a bigint a number cannot hold exactly', () => {
    expect(() => bigintsToNumbers(2n ** 60n)).toThrow(RangeError);
  });
});
