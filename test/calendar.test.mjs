import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { calculate, limits, rolling, single, isoToDay, dayToIso } from '../src/index.mjs';

const day = (iso) => isoToDay(iso);
const MIN = day('2026-09-15');
const MAX = day('2099-12-31');

const fullHistory = () => [
  [MIN, MIN + 29],
  [MIN + 40, MIN + 69],
  [MIN + 80, MIN + 109],
];

test('isoToDay and dayToIso round-trip valid dates and reject invalid dates', () => {
  assert.equal(dayToIso(isoToDay('2028-02-29')), '2028-02-29');
  assert.throws(() => isoToDay('2027-02-29'));
  assert.throws(() => isoToDay('2026-13-01'));
});

test('30 inclusive days are permitted starting on the earliest valid date', () => {
  assert.deepStrictEqual(calculate([], MIN, MIN + 29), {
    used: 0,
    days: 30,
    peak: 30,
    peakDay: MIN + 29,
    last: MIN + 29,
    first: null,
    next: MIN,
  });
});

test('31 inclusive days violate the single-visit limit and cannot be rescheduled', () => {
  assert.deepStrictEqual(calculate([], MIN, MIN + 30), {
    used: 0,
    days: 31,
    peak: 31,
    peakDay: MIN + 30,
    last: MIN + 29,
    first: MIN + 30,
    next: null,
  });
});

test('annual boundary preserves occupancy and last may extend beyond requested end', () => {
  const history = [[day('2026-12-01'), day('2026-12-20')]];
  const start = day('2026-12-28');
  const end = day('2027-01-05');

  assert.deepStrictEqual(calculate(history, start, end), {
    used: 20,
    days: 9,
    peak: 29,
    peakDay: end,
    last: day('2027-01-26'),
    first: null,
    next: start,
  });
});

test('leap day is counted as an ordinary inclusive civil date', () => {
  const history = [[day('2028-02-01'), day('2028-02-20')]];
  const start = day('2028-02-28');
  const end = day('2028-03-01');

  assert.deepStrictEqual(calculate(history, start, end), {
    used: 20,
    days: 3,
    peak: 23,
    peakDay: end,
    last: day('2028-03-28'),
    first: null,
    next: start,
  });
});

test('90 previous dates make day 179 the 91st occupied date; next entry is day 180', () => {
  const start = MIN + 179;
  const end = MIN + 208;

  assert.deepStrictEqual(calculate(fullHistory(), start, end), {
    used: 90,
    days: 30,
    peak: 91,
    peakDay: start,
    last: null,
    first: start,
    next: MIN + 180,
  });
});

test('day 180 expires day zero; simultaneous expirations keep occupancy at exactly 90', () => {
  const start = MIN + 180;
  const end = MIN + 209;

  assert.deepStrictEqual(calculate(fullHistory(), start, end), {
    used: 89,
    days: 30,
    peak: 90,
    peakDay: start,
    last: end,
    first: null,
    next: start,
  });
});

test('next finds the earliest full-duration entry even before historical dates expire', () => {
  const history = [
    [MIN, MIN + 29],
    [MIN + 40, MIN + 69],
    [MIN + 80, MIN + 104],
  ];
  const start = MIN + 150;
  const end = MIN + 159;

  assert.deepStrictEqual(calculate(history, start, end), {
    used: 85,
    days: 10,
    peak: 95,
    peakDay: end,
    last: MIN + 154,
    first: MIN + 155,
    next: MIN + 175,
  });

  assert.deepStrictEqual(calculate(history, MIN + 175, MIN + 184), {
    used: 85,
    days: 10,
    peak: 90,
    peakDay: MIN + 179,
    last: MIN + 204,
    first: null,
    next: MIN + 175,
  });
});

test('shared exit and entry dates count once across history and the planned visit', () => {
  const history = [
    [MIN, MIN + 29],
    [MIN + 29, MIN + 58],
    [MIN + 58, MIN + 87],
  ];
  const start = MIN + 87;
  const end = MIN + 90;

  assert.deepStrictEqual(calculate(history, start, end), {
    used: 87,
    days: 4,
    peak: 91,
    peakDay: end,
    last: MIN + 89,
    first: end,
    next: MIN + 178,
  });
});

test('rejects invalid history including excessive visits, rolling occupancy, and overlaps', () => {
  const start = MIN + 150;
  const end = MIN + 159;

  const invalidHistories = [
    [[MIN, MIN + 30]],
    [...fullHistory(), [MIN + 120, MIN + 120]],
    [[MIN, MIN + 10], [MIN + 9, MIN + 20]],
    [[MIN, MIN + 20], [MIN + 5, MIN + 10]],
    [[MIN + 10, MIN + 9]],
    [[start - 1, start + 1]],
    [[MIN - 1, MIN]],
    [[MIN, MIN + 1.5]],
    [[MIN, NaN]],
    [[MIN, Infinity]],
    [[MIN, Number.MAX_SAFE_INTEGER + 1]],
  ];

  for (const history of invalidHistories) {
    assert.throws(() => calculate(history, start, end));
  }
});

test('enforces civil date bounds, safe integers, and ordered planned endpoints', () => {
  assert.deepStrictEqual(calculate([], MAX - 29, MAX), {
    used: 0,
    days: 30,
    peak: 30,
    peakDay: MAX,
    last: MAX,
    first: null,
    next: MAX - 29,
  });

  const invalidPlans = [
    [MIN - 1, MIN],
    [MIN - 1, MIN - 1],
    [MAX, MAX + 1],
    [MAX + 1, MAX + 1],
    [MIN + 1, MIN],
    [MIN + 0.5, MIN + 1],
    [MIN, MIN + 0.5],
    [NaN, MIN],
    [MIN, NaN],
    [-Infinity, MIN],
    [MIN, Infinity],
    [Number.MIN_SAFE_INTEGER - 1, MIN],
    [MIN, Number.MAX_SAFE_INTEGER + 1],
    [String(MIN), MIN],
    [MIN, String(MIN)],
    [null, MIN],
    [MIN, undefined],
  ];

  for (const [start, end] of invalidPlans) {
    assert.throws(() => calculate([], start, end));
  }
});

test('tourist passports: 78 distinct issuers match data/passports.json', () => {
  assert.equal(limits.size, 78);
  for (const [n, count] of [[14, 2], [15, 2], [30, 69], [90, 5]]) {
    assert.equal([...limits.values()].filter((d) => d === n).length, count);
  }
  for (const code of ['AZ', 'BY', 'RS', '']) assert.throws(() => single(code, 21000, 21001));
  assert.deepEqual([...limits.keys()].filter(rolling), ['CN', 'KZ']);

  const json = JSON.parse(readFileSync(new URL('../data/passports.json', import.meta.url), 'utf8'));
  assert.equal(json.passports.length, 78);
  for (const entry of json.passports) {
    assert.equal(limits.get(entry.code), entry.days);
    assert.equal(rolling(entry.code), entry.rolling90In180);
  }
});

test('inclusive dates and limit day for each passport', () => {
  for (const [c, d] of limits) {
    assert.equal(single(c, 21000, 21000).days, 1);
    const s = single(c, 21000, 21000 + d);
    assert.equal(s.days, d + 1);
    assert.equal(s.last, 21000 + d - 1);
    assert.throws(() => single(c, 21001, 21000));
  }
});
