import { dangerousWeather } from './conditions.js';
import type { HourForecast } from './forecast.js';
import { FULL_SCORE, type Score, weightedScore, zero } from './score.js';
import type { SurfingBands } from './scoring-config.js';

export interface SurfingContext {
  /** Distance from the place to the sea cell of the marine forecast. Null if unknown. */
  seaDistanceKm: number | null;
  seaDistanceLimitKm: number;
}

/**
 * Scores one daylight hour (docs/ADR.md, "Scoring tables: Surfing"). The checks for 0
 * run in the priority order of the reasons, so the first one that applies is the reason.
 */
export function scoreSurfingHour(
  hour: HourForecast,
  context: SurfingContext,
  bands: SurfingBands,
): Score {
  const danger = dangerousWeather(hour);
  if (danger) return zero(danger);
  if (!hour.marine) return zero('SEA_FORECAST_UNAVAILABLE');

  const {
    waveHeightM,
    swellPeriodS,
    swellDirectionDeg,
    seaSurfaceTemperatureC,
  } = hour.marine;
  if (
    waveHeightM === null ||
    swellPeriodS === null ||
    swellDirectionDeg === null
  ) {
    return zero('NO_SEA');
  }
  if (
    context.seaDistanceKm === null ||
    context.seaDistanceKm > context.seaDistanceLimitKm
  ) {
    return zero('SEA_FORECAST_TOO_FAR');
  }
  if (waveHeightM < bands.waveHeightM.min) return zero('WAVES_TOO_SMALL');
  if (waveHeightM > bands.waveHeightM.max) return zero('WAVES_TOO_BIG');
  if (swellPeriodS < bands.swellPeriodS.min) return zero('SWELL_TOO_SHORT');
  if (hour.windSpeedKmh >= bands.windKmh.tooStrongFrom) {
    return zero('WIND_TOO_STRONG_FOR_SURFING');
  }

  const { reducedScore } = bands;
  return weightedScore(bands.weights, {
    waveHeight:
      waveHeightM >= bands.waveHeightM.fullFrom ? FULL_SCORE : reducedScore,
    swellPeriod:
      swellPeriodS >= bands.swellPeriodS.fullFrom &&
      swellPeriodS <= bands.swellPeriodS.fullTo
        ? FULL_SCORE
        : reducedScore,
    wind: windScore(
      hour.windSpeedKmh,
      angleBetween(hour.windDirectionDeg, swellDirectionDeg),
      bands.windKmh,
    ),
    // A missing water temperature counts as cold: the conservative choice.
    waterTemperature:
      seaSurfaceTemperatureC !== null &&
      seaSurfaceTemperatureC >= bands.waterTemperatureC.fullFrom
        ? FULL_SCORE
        : reducedScore,
  });
}

function windScore(
  speedKmh: number,
  angleToSwellDeg: number,
  bands: SurfingBands['windKmh'],
): number {
  if (speedKmh < bands.calmBelow) return FULL_SCORE;
  return angleToSwellDeg > bands.offshoreAngleAbove
    ? bands.offshoreScore
    : bands.otherScore;
}

/**
 * Smallest angle between two compass directions, from 0 to 180 degrees. Wind and swell
 * directions both say where they come from, so offshore wind, which blows against the
 * swell, is close to 180.
 */
export function angleBetween(a: number, b: number): number {
  const difference = Math.abs(a - b) % 360;
  return difference > 180 ? 360 - difference : difference;
}
