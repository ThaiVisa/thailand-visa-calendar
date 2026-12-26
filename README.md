# thailand-visa-calendar

[![DOI](https://zenodo.org/badge/DOI/10.5281/zenodo.25668445.svg)](https://doi.org/10.5281/zenodo.25668445)

Zero-dependency JavaScript/TypeScript library and structured 78-passport dataset for calculating Thailand tourist visa-free stays—covering both single-visit limits (14 / 15 / 30 / 90 inclusive days) and the rolling 90-days-in-any-180-days rule.

- **Interactive web calculator:** [ThaiVisa.net Visa-Free Stay Calculator](https://thaivisa.net/tools/visa-calculator/)
- **90-day reporting guide & reminder:** [ThaiVisa.net 90-Day Report Reminder](https://thaivisa.net/tools/90-day-report/)

## Features

- **Exact inclusive civil-day arithmetic** (both arrival and departure dates in Thailand count toward the stay; handles leap days and year boundaries cleanly).
- **Constant-time rolling 180-day queries** via prefix sums, detecting peak occupancy, first violation day, latest compliant departure, and earliest valid next entry date.
- **78 ordinary-passport tourist visa-free issuers** exported as both a JavaScript `Map` (`limits`) and standalone JSON (`data/passports.json`).
- **Zero dependencies**, pure ES modules, TypeScript declarations (`index.d.ts`), and full Node test coverage.

## Usage

### Rolling 90-in-180 stay check

```js
import { calculate, isoToDay, dayToIso } from 'thailand-visa-calendar';

const history = [
  [isoToDay('2026-09-15'), isoToDay('2026-10-14')], // 30 days
  [isoToDay('2026-10-25'), isoToDay('2026-11-23')], // 30 days
  [isoToDay('2026-12-04'), isoToDay('2026-12-28')], // 25 days
];

const res = calculate(history, isoToDay('2027-02-12'), isoToDay('2027-02-21'));
console.log({
  usedPriorDays: res.used,           // 85
  requestedDays: res.days,           // 10
  peakIn180Days: res.peak,           // 95
  lastSafeExit: dayToIso(res.last),  // "2027-02-16"
  firstOverstay: dayToIso(res.first),// "2027-02-17"
  nextFullEntry: dayToIso(res.next), // "2027-03-09"
});
```

### Single-visit passport limit check

```js
import { limits, rolling, single, isoToDay, dayToIso } from 'thailand-visa-calendar';

console.log(limits.get('GB')); // 30
console.log(limits.get('KR')); // 90
console.log(rolling('CN'));    // true (30 days per visit + 90 days in any rolling 180 days)

const stay = single('US', isoToDay('2026-11-01'), isoToDay('2026-11-20'));
console.log(stay.days, dayToIso(stay.last)); // 20, "2026-11-30"
```

### Open passport dataset (`data/passports.json`)

The `data/passports.json` file lists all 78 ISO-3166-1 alpha-2 tourist visa-free passport issuers with their `days` allowance and `rolling90In180` flag, suitable for travel apps, CLI tools, or compliance tables.

## Running Tests

```bash
npm test
```

## Disclaimer

Entry rules reflect ordinary tourist passport guidance effective 15 September 2026. Visa extensions, non-tourist visas, and trips spanning regulatory updates require separate verification—final permitted stay is always determined by Thai Immigration.

## License

MIT © [ThaiVisa.net](https://thaivisa.net/)
