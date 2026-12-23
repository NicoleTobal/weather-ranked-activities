/** A local date at a location, `YYYY-MM-DD`. */
export type LocalDate = string;

/** A local wall-clock time at a location, `YYYY-MM-DDTHH:mm`, as Open-Meteo returns it. */
export type LocalDateTime = string;

// Forecast times are stored exactly as Open-Meteo returns them, in the location's local
// time, in columns without a time zone (see docs/ADR.md, "Local time"). Prisma reads and
// writes those columns as UTC, so a local time travels as a Date whose UTC fields hold the
// wall-clock value. These helpers are the only code that relies on that.

export function localDateTimeToDb(value: LocalDateTime): Date {
  return new Date(`${value}:00Z`);
}

export function localDateTimeFromDb(value: Date): LocalDateTime {
  return value.toISOString().slice(0, 16);
}

export function localDateToDb(value: LocalDate): Date {
  return new Date(`${value}T00:00:00Z`);
}

export function localDateFromDb(value: Date): LocalDate {
  return value.toISOString().slice(0, 10);
}

/** Today's date in an IANA time zone, for example `Europe/Madrid`. */
export function todayIn(timeZone: string, now: Date): LocalDate {
  // The en-CA locale formats dates as YYYY-MM-DD.
  return new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now);
}

export function addDays(date: LocalDate, days: number): LocalDate {
  const result = localDateToDb(date);
  result.setUTCDate(result.getUTCDate() + days);
  return localDateFromDb(result);
}

export function dateOf(time: LocalDateTime): LocalDate {
  return time.slice(0, 10);
}

export function hourOf(time: LocalDateTime): number {
  return Number(time.slice(11, 13));
}
