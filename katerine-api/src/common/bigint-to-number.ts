// Prisma returns BigInt columns as bigint, which JSON.stringify cannot handle.
// The API contract is plain numbers, so convert on the way out. Only arrays and
// plain objects are walked (Dates and the like pass through untouched).
export function bigintsToNumbers(value: unknown): unknown {
  if (typeof value === 'bigint') {
    // Beyond 2^53 a number is no longer exact; fail loudly rather than round.
    if (value > Number.MAX_SAFE_INTEGER || value < Number.MIN_SAFE_INTEGER) {
      throw new RangeError(`${value} is not safely representable as a number`);
    }
    return Number(value);
  }
  if (Array.isArray(value)) return value.map(bigintsToNumbers);
  if (value === null || typeof value !== 'object') return value;
  const proto: unknown = Object.getPrototypeOf(value);
  if (proto !== Object.prototype && proto !== null) return value;
  return Object.fromEntries(
    Object.entries(value).map(([k, v]) => [k, bigintsToNumbers(v)]),
  );
}
