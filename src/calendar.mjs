const MIN_DAY = Date.UTC(2026, 8, 15) / 86400000;
const MAX_DAY = Date.UTC(2099, 11, 31) / 86400000;
const WINDOW = 180;
const MAX_ROLLING = 90;
const MAX_STAY = 30;

function validateDay(day) {
  if (day == null) throw Error('15');
  if (!Number.isSafeInteger(day) || day < MIN_DAY || day > MAX_DAY) {
    throw Error('28');
  }
}

/**
 * Evaluate a planned Thailand visa-free stay against both the 30-day per-visit limit
 * and the rolling 90-days-in-any-180-days limit (inclusive civil UTC day numbers).
 *
 * @param {Array<[number, number]>} history - Prior [entryDay, exitDay] stays (inclusive UTC day indices).
 * @param {number} start - Planned entry day (UTC day index = Date.UTC(y, m - 1, d) / 86400000).
 * @param {number} end - Planned departure day (inclusive UTC day index).
 */
export function calculate(history, start, end) {
  if (!Array.isArray(history)) throw Error('15');

  validateDay(start);
  validateDay(end);
  if (start > end) throw Error('16');

  const visits = Array.from(history, visit => {
    if (!Array.isArray(visit) || visit.length < 2) throw Error('15');

    const [entry, exit] = visit;
    validateDay(entry);
    validateDay(exit);

    if (entry > exit) throw Error('16');

    return [entry, exit];
  });

  visits.sort((a, b) => a[0] - b[0] || a[1] - b[1]);

  let previousExit = null;

  for (const [entry, exit] of visits) {
    if (exit > start || (previousExit !== null && entry < previousExit)) {
      throw Error('17');
    }
    previousExit = exit;
  }

  // Build the union of historical visits, counting shared dates once.
  const occupied = new Uint8Array(start - MIN_DAY + 1);

  for (const [entry, exit] of visits) {
    if (exit - entry + 1 > MAX_STAY) throw Error('29');
    occupied.fill(1, entry - MIN_DAY, exit - MIN_DAY + 1);
  }

  // Prefix sums provide constant-time historical occupancy queries.
  const prefix = new Uint32Array(occupied.length + 1);

  for (let i = 0; i < occupied.length; i++) {
    prefix[i + 1] = prefix[i] + occupied[i];

    if (prefix[i + 1] - prefix[Math.max(0, i + 1 - WINDOW)] > MAX_ROLLING) {
      throw Error('29');
    }
  }

  function historicalCount(from, to) {
    const left = Math.max(from, MIN_DAY);
    const right = Math.min(to, start);

    if (left > right) return 0;

    return prefix[right - MIN_DAY + 1] - prefix[left - MIN_DAY];
  }

  // Exclude history on the entry date to avoid double-counting reentry.
  function rollingCount(entry, day) {
    const windowStart = day - WINDOW + 1;
    const prior = historicalCount(windowStart, entry - 1);
    const planned = Math.min(day - entry + 1, WINDOW);

    return prior + planned;
  }

  const used = historicalCount(start - WINDOW + 1, start - 1);
  const days = end - start + 1;

  let peak = 0;
  let peakDay = start;
  let first = null;

  for (let day = start; day <= end; day++) {
    const count = rollingCount(start, day);

    if (count > peak) {
      peak = count;
      peakDay = day;
    }

    if (
      first === null &&
      (count > MAX_ROLLING || day - start + 1 > MAX_STAY)
    ) {
      first = day;
    }
  }

  // Determine the maximum continuous stay independently of the requested end.
  let last = null;
  const latestDeparture = Math.min(start + MAX_STAY - 1, MAX_DAY);

  for (let day = start; day <= latestDeparture; day++) {
    if (rollingCount(start, day) > MAX_ROLLING) break;
    last = day;
  }

  // During a continuous stay, rolling occupancy cannot decrease.
  // Testing the final day therefore validates the entire candidate stay.
  let next = null;

  if (days <= MAX_STAY) {
    const latestEntry = MAX_DAY - days + 1;

    for (let entry = start; entry <= latestEntry; entry++) {
      if (rollingCount(entry, entry + days - 1) <= MAX_ROLLING) {
        next = entry;
        break;
      }
    }
  }

  return { used, days, peak, peakDay, last, first, next };
}
