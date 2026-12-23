import {
  addDays,
  type LocalDate,
  localDateTimeToDb,
  todayIn,
} from '../core/local-time.js';

export const FORECAST_DAYS = 7;

/** Today and the following days, in the location's time zone. */
export interface ForecastWindow {
  firstDay: LocalDate;
  lastDay: LocalDate;
}

export function forecastWindow(
  timezone: string,
  now: Date,
  days = FORECAST_DAYS,
): ForecastWindow {
  const firstDay = todayIn(timezone, now);
  return { firstDay, lastDay: addDays(firstDay, days - 1) };
}

/** The first and last stored hours of a location, and when they were fetched. Null when nothing is stored. */
export interface StoredRange {
  firstHour: Date | null;
  lastHour: Date | null;
  updatedAt: Date | null;
}

/**
 * Stored data is fetched again when it is older than its limit, or when it does not
 * cover every hour of the window (docs/ADR.md, "Refresh").
 */
export function needsRefresh(
  stored: StoredRange,
  window: ForecastWindow,
  now: Date,
  maxAgeHours: number,
): boolean {
  const { firstHour, lastHour, updatedAt } = stored;
  if (!firstHour || !lastHour || !updatedAt) {
    return true;
  }
  if (now.getTime() - updatedAt.getTime() > maxAgeHours * 3_600_000) {
    return true;
  }
  return (
    firstHour > localDateTimeToDb(`${window.firstDay}T00:00`) ||
    lastHour < localDateTimeToDb(`${window.lastDay}T23:00`)
  );
}
