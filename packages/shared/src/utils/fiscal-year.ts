/**
 * Compute the fiscal year an event belongs to, based on the building's
 * fiscalYearStartMonth (1-12). When startMonth is 1 (default) the fiscal year
 * equals the calendar year. Otherwise events occurring before startMonth fall
 * into the previous fiscal year.
 */
export function computeFiscalYear(date: Date, fiscalYearStartMonth: number): number {
  const month = date.getMonth() + 1;
  const year = date.getFullYear();
  if (month >= fiscalYearStartMonth) {
    return year;
  }
  return year - 1;
}

/**
 * Return the [start, end) date range of a given fiscal year for a building.
 * end is the first day of the next fiscal year (exclusive).
 */
export function fiscalYearRange(fiscalYear: number, fiscalYearStartMonth: number): { start: Date; end: Date } {
  const start = new Date(Date.UTC(fiscalYear, fiscalYearStartMonth - 1, 1));
  const end = new Date(Date.UTC(fiscalYear + 1, fiscalYearStartMonth - 1, 1));
  return { start, end };
}
