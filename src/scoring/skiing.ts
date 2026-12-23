import { dangerousWeather } from './conditions.js';
import type { HourForecast } from './forecast.js';
import { FULL_SCORE, type Score, weightedScore, zero } from './score.js';
import { FOG_WEATHER_CODES, type SkiingBands } from './scoring-config.js';

/**
 * Scores one daylight hour (docs/ADR.md, "Scoring tables: Skiing"). The checks for 0
 * run in the priority order of the reasons, so the first one that applies is the reason.
 */
export function scoreSkiingHour(hour: HourForecast, bands: SkiingBands): Score {
  const danger = dangerousWeather(hour);
  if (danger) return zero(danger);

  const snowDepthCm = metresToCentimetres(hour.snowDepthM);
  if (snowDepthCm < bands.snowDepthCm.min) return zero('NOT_ENOUGH_SNOW');
  if (hour.windSpeedKmh >= bands.windKmh.tooStrongFrom) {
    return zero('WIND_MAY_CLOSE_LIFTS');
  }
  if (hour.temperatureC < bands.airTemperatureC.min) {
    return zero('TOO_COLD_FOR_LIFTS');
  }

  const { reducedScore } = bands;
  return weightedScore(bands.weights, {
    snowDepth:
      snowDepthCm >= bands.snowDepthCm.fullFrom ? FULL_SCORE : reducedScore,
    wind:
      hour.windSpeedKmh < bands.windKmh.fullBelow ? FULL_SCORE : reducedScore,
    visibility: FOG_WEATHER_CODES.includes(hour.weatherCode)
      ? reducedScore
      : FULL_SCORE,
    airTemperature:
      hour.temperatureC >= bands.airTemperatureC.fullFrom &&
      hour.temperatureC <= bands.airTemperatureC.fullTo
        ? FULL_SCORE
        : reducedScore,
  });
}

/** Open-Meteo returns snow depth in metres. Rounded to 0.1 cm to avoid float noise (0.57 m × 100 = 56.99…). */
function metresToCentimetres(metres: number): number {
  return Math.round(metres * 1000) / 10;
}
