import {
  hour,
  type HourOverrides,
} from '../../test/support/forecast-builders.js';
import type { ZeroReason } from './reasons.js';
import { SURFING_BANDS } from './scoring-config.js';
import {
  angleBetween,
  scoreSurfingHour,
  type SurfingContext,
} from './surfing.js';

const bands = SURFING_BANDS.intermediate;
const nearSea: SurfingContext = { seaDistanceKm: 10, seaDistanceLimitKm: 25 };
const score = (overrides: HourOverrides, context = nearSea) =>
  scoreSurfingHour(hour(overrides), context, bands);

describe('scoreSurfingHour', () => {
  it('matches the spike example: 1.2 m, 8 s, offshore 15 km/h and 12 °C score 65', () => {
    // Swell from the west and wind from the east: offshore.
    expect(
      score({
        marine: {
          waveHeightM: 1.2,
          swellPeriodS: 8,
          swellDirectionDeg: 270,
          seaSurfaceTemperatureC: 12,
        },
        windSpeedKmh: 15,
        windDirectionDeg: 90,
      }),
    ).toEqual({ score: 65, reason: null });
  });

  it('scores 100 when every variable is in its full band', () => {
    expect(score({})).toEqual({ score: 100, reason: null });
  });

  it.each<[string, HourOverrides, number]>([
    ['wave height', { marine: { waveHeightM: 0.5 } }, 85],
    ['wave height', { marine: { waveHeightM: 0.89 } }, 85],
    ['wave height', { marine: { waveHeightM: 0.9 } }, 100],
    ['wave height', { marine: { waveHeightM: 1.5 } }, 100],
    ['swell period', { marine: { swellPeriodS: 6 } }, 85],
    ['swell period', { marine: { swellPeriodS: 9.9 } }, 85],
    ['swell period', { marine: { swellPeriodS: 10 } }, 100],
    ['swell period', { marine: { swellPeriodS: 13 } }, 100],
    ['swell period', { marine: { swellPeriodS: 13.1 } }, 85],
    ['water temperature', { marine: { seaSurfaceTemperatureC: 15 } }, 100],
    ['water temperature', { marine: { seaSurfaceTemperatureC: 14.9 } }, 95],
  ])(
    'keeps the ADR band edges for %s (%o scores %s)',
    (_, overrides, expected) => {
      expect(score(overrides).score).toBe(expected);
    },
  );

  it('halves the wind score from 12 km/h offshore, and quarters it cross-shore or onshore', () => {
    const swellFromWest = { marine: { swellDirectionDeg: 270 } };
    expect(score({ ...swellFromWest, windSpeedKmh: 11.9 }).score).toBe(100);
    // Wind from the east blows against the swell (180°): offshore.
    expect(
      score({ ...swellFromWest, windSpeedKmh: 12, windDirectionDeg: 90 }).score,
    ).toBe(85);
    // 121° is still offshore; 120° is cross-shore.
    expect(
      score({ ...swellFromWest, windSpeedKmh: 38, windDirectionDeg: 149 })
        .score,
    ).toBe(85);
    expect(
      score({ ...swellFromWest, windSpeedKmh: 38, windDirectionDeg: 150 })
        .score,
    ).toBe(77.5);
    // Wind from the west blows with the swell (0°): onshore.
    expect(
      score({ ...swellFromWest, windSpeedKmh: 20, windDirectionDeg: 270 })
        .score,
    ).toBe(77.5);
  });

  it('counts a missing water temperature as cold', () => {
    expect(score({ marine: { seaSurfaceTemperatureC: null } }).score).toBe(95);
  });

  it.each<[HourOverrides, ZeroReason]>([
    [{ weatherCode: 95 }, 'THUNDERSTORM'],
    [{ windGustsKmh: 62 }, 'GALE'],
    [{ marine: null }, 'SEA_FORECAST_UNAVAILABLE'],
    [{ marine: { waveHeightM: null } }, 'NO_SEA'],
    [{ marine: { swellPeriodS: null } }, 'NO_SEA'],
    [{ marine: { waveHeightM: 0.49 } }, 'WAVES_TOO_SMALL'],
    [{ marine: { waveHeightM: 1.51 } }, 'WAVES_TOO_BIG'],
    [{ marine: { swellPeriodS: 5.9 } }, 'SWELL_TOO_SHORT'],
    [{ windSpeedKmh: 39 }, 'WIND_TOO_STRONG_FOR_SURFING'],
  ])('scores 0 when %o, because %s', (overrides, reason) => {
    expect(score(overrides)).toEqual({ score: 0, reason });
  });

  it('scores 0 when the sea forecast comes from more than the distance limit', () => {
    expect(score({}, { seaDistanceKm: 25, seaDistanceLimitKm: 25 }).score).toBe(
      100,
    );
    expect(score({}, { seaDistanceKm: 25.1, seaDistanceLimitKm: 25 })).toEqual({
      score: 0,
      reason: 'SEA_FORECAST_TOO_FAR',
    });
  });

  it('gives the reason with the highest priority when several apply', () => {
    expect(
      score({ weatherCode: 96, windGustsKmh: 80, marine: { waveHeightM: 0.1 } })
        .reason,
    ).toBe('THUNDERSTORM');
    // Without a marine forecast, nothing is known about the sea.
    expect(score({ weatherCode: 95, marine: null }).reason).toBe(
      'THUNDERSTORM',
    );
    expect(
      score({ marine: null }, { seaDistanceKm: null, seaDistanceLimitKm: 25 })
        .reason,
    ).toBe('SEA_FORECAST_UNAVAILABLE');
    expect(
      score(
        { marine: { waveHeightM: null } },
        { seaDistanceKm: 40, seaDistanceLimitKm: 25 },
      ).reason,
    ).toBe('NO_SEA');
    expect(
      score({ marine: { waveHeightM: 0.2 }, windSpeedKmh: 45 }).reason,
    ).toBe('WAVES_TOO_SMALL');
  });
});

describe('angleBetween', () => {
  it.each([
    [90, 270, 180],
    [270, 90, 180],
    [10, 350, 20],
    [359, 1, 2],
    [45, 45, 0],
    [0, 360, 0],
  ])('between %d° and %d° is %d°', (a, b, expected) => {
    expect(angleBetween(a, b)).toBe(expected);
  });
});
