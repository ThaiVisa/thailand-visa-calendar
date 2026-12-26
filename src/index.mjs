// @ts-self-types="../index.d.ts"
export { calculate } from './calendar.mjs';
export { limits, rolling, single } from './passports.mjs';

const MS_PER_DAY = 86_400_000;

/** Convert an ISO calendar date string ("YYYY-MM-DD") to an integer UTC day index. */
export function isoToDay(iso) {
  if (typeof iso !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) {
    throw new RangeError(`Invalid ISO date: ${iso}`);
  }
  const [y, m, d] = iso.split('-').map(Number);
  const ms = Date.UTC(y, m - 1, d);
  const check = new Date(ms);
  if (check.getUTCFullYear() !== y || check.getUTCMonth() !== m - 1 || check.getUTCDate() !== d) {
    throw new RangeError(`Non-existent calendar date: ${iso}`);
  }
  return ms / MS_PER_DAY;
}

/** Convert an integer UTC day index back to an ISO calendar date string ("YYYY-MM-DD"). */
export function dayToIso(day) {
  if (!Number.isSafeInteger(day)) throw new RangeError(`Invalid day index: ${day}`);
  return new Date(day * MS_PER_DAY).toISOString().slice(0, 10);
}
