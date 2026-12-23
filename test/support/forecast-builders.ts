import type { DayForecast, HourForecast } from '../../src/scoring/forecast.js';

/**
 * An hour that scores 100 for surfing and skiing: 1.2 m waves, an 11 s swell from the
 * west, light wind, water at 16 °C, 80 cm of snow and -3 °C. Tests change one thing.
 */
export function hour(overrides: Partial<HourForecast> = {}): HourForecast {
  return {
    time: '2026-12-23T12:00',
    isDay: true,
    weatherCode: 0,
    temperatureC: -3,
    snowDepthM: 0.8,
    windSpeedKmh: 5,
    windDirectionDeg: 90,
    windGustsKmh: 10,
    waveHeightM: 1.2,
    swellPeriodS: 11,
    swellDirectionDeg: 270,
    seaSurfaceTemperatureC: 16,
    ...overrides,
  };
}

/** The 24 hours of a day, with daylight from 09:00 to 17:00 (9 hours) unless changed. */
export function hoursOfDay(
  date = '2026-12-23',
  change: (localHour: number) => Partial<HourForecast> = () => ({}),
): HourForecast[] {
  return Array.from({ length: 24 }, (_, localHour) =>
    hour({
      time: `${date}T${String(localHour).padStart(2, '0')}:00`,
      isDay: localHour >= 9 && localHour <= 17,
      ...change(localHour),
    }),
  );
}

/** A day that scores 100 for outdoor sightseeing: 24 °C, 15 % cloud, no rain, 5 km/h. */
export function day(overrides: Partial<DayForecast> = {}): DayForecast {
  return {
    date: '2026-12-23',
    hours: hoursOfDay(),
    apparentTemperatureMaxC: 24,
    cloudCoverMeanPct: 15,
    precipitationSumMm: 0,
    windSpeedMeanKmh: 5,
    ...overrides,
  };
}
