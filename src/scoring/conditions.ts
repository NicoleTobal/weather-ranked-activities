import { hourOf } from '../core/local-time.js';
import type { HourForecast } from './forecast.js';
import { DANGEROUS_WEATHER } from './scoring-config.js';

/** Local hours used as daylight when a day has none. Both ends are included. */
export interface DaylightFallback {
  startHour: number;
  endHour: number;
}

/**
 * Daylight hours are the ones Open-Meteo marks with `is_day`. A day with none, as in
 * the polar night, uses the fallback hours instead (docs/ADR.md, "Daylight hours").
 */
export function daylightHours(
  hours: readonly HourForecast[],
  fallback: DaylightFallback,
): HourForecast[] {
  const daylight = hours.filter((hour) => hour.isDay);
  if (daylight.length > 0) {
    return daylight;
  }
  return hours.filter((hour) => {
    const localHour = hourOf(hour.time);
    return localHour >= fallback.startHour && localHour <= fallback.endHour;
  });
}

/** A thunderstorm, or a gale: wind or gusts of 62 km/h or more. Thunderstorms come first. */
export function dangerousWeather(
  hour: Pick<HourForecast, 'weatherCode' | 'windSpeedKmh' | 'windGustsKmh'>,
): 'THUNDERSTORM' | 'GALE' | null {
  if (hour.weatherCode >= DANGEROUS_WEATHER.thunderstormFromWeatherCode) {
    return 'THUNDERSTORM';
  }
  if (
    Math.max(hour.windSpeedKmh, hour.windGustsKmh) >=
    DANGEROUS_WEATHER.galeFromKmh
  ) {
    return 'GALE';
  }
  return null;
}
