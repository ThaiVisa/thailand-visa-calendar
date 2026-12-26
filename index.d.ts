export interface StayCalculation {
  /** Historical days occupied within the 180-day window ending the day before entry. */
  used: number;
  /** Inclusive number of days in the requested stay. */
  days: number;
  /** Peak rolling 180-day occupancy reached during the planned stay. */
  peak: number;
  /** UTC day index on which peak occupancy is first reached. */
  peakDay: number;
  /** Latest compliant departure UTC day index for a stay starting on `start`, or null if entry itself exceeds 90/180. */
  last: number | null;
  /** First UTC day index violating the 30-day or 90/180-day limit, or null if compliant. */
  first: number | null;
  /** Earliest UTC day index (>= `start`) on which a full stay of length `days` is compliant, or null if `days > 30`. */
  next: number | null;
}

export interface SingleStayResult {
  limit: number;
  days: number;
  last: number;
}

export declare const limits: Map<string, number>;
export declare function rolling(code: string): boolean;
export declare function single(code: string, start: number, end: number): SingleStayResult;
export declare function calculate(
  history: ReadonlyArray<readonly [number, number]>,
  start: number,
  end: number,
): StayCalculation;
export declare function isoToDay(iso: string): number;
export declare function dayToIso(day: number): string;
