import { hour } from '../../test/support/forecast-builders.js';
import type { HourForecast } from './forecast.js';
import type { ZeroReason } from './reasons.js';
import { SKIING_BANDS } from './scoring-config.js';
import { scoreSkiingHour } from './skiing.js';

const score = (overrides: Partial<HourForecast>) =>
  scoreSkiingHour(hour(overrides), SKIING_BANDS.intermediate);

describe('scoreSkiingHour', () => {
  it('matches the spike example: 80 cm, 25 km/h, fog and -3 °C score 70', () => {
    expect(
      score({
        snowDepthM: 0.8,
        windSpeedKmh: 25,
        weatherCode: 45,
        temperatureC: -3,
      }),
    ).toEqual({ score: 70, reason: null });
  });

  it('scores 100 when every variable is in its full band', () => {
    expect(score({})).toEqual({ score: 100, reason: null });
  });

  it.each([
    ['snow depth', { snowDepthM: 0.2 }, 85],
    ['snow depth', { snowDepthM: 0.49 }, 85],
    ['snow depth', { snowDepthM: 0.5 }, 100],
    ['wind', { windSpeedKmh: 19.9 }, 100],
    ['wind', { windSpeedKmh: 20 }, 85],
    ['wind', { windSpeedKmh: 53.9 }, 85],
    ['visibility', { weatherCode: 48 }, 85],
    ['air temperature', { temperatureC: -25 }, 95],
    ['air temperature', { temperatureC: -6.1 }, 95],
    ['air temperature', { temperatureC: -6 }, 100],
    ['air temperature', { temperatureC: -1 }, 100],
    ['air temperature', { temperatureC: -0.9 }, 95],
    ['air temperature', { temperatureC: 5 }, 95],
  ])(
    'keeps the ADR band edges for %s (%o scores %s)',
    (_, overrides, expected) => {
      expect(score(overrides).score).toBe(expected);
    },
  );

  it('converts the snow depth from metres without float noise', () => {
    // 0.57 * 100 is 56.99999999999999 in floating point.
    expect(score({ snowDepthM: 0.57 }).score).toBe(100);
    expect(score({ snowDepthM: 0.19 })).toEqual({
      score: 0,
      reason: 'NOT_ENOUGH_SNOW',
    });
  });

  it.each<[Partial<HourForecast>, ZeroReason]>([
    [{ weatherCode: 99 }, 'THUNDERSTORM'],
    [{ windSpeedKmh: 62 }, 'GALE'],
    [{ windGustsKmh: 70 }, 'GALE'],
    [{ snowDepthM: 0 }, 'NOT_ENOUGH_SNOW'],
    [{ windSpeedKmh: 54 }, 'WIND_MAY_CLOSE_LIFTS'],
    [{ temperatureC: -25.1 }, 'TOO_COLD_FOR_LIFTS'],
  ])('scores 0 when %o, because %s', (overrides, reason) => {
    expect(score(overrides)).toEqual({ score: 0, reason });
  });

  it('gives the reason with the highest priority when several apply', () => {
    expect(score({ windSpeedKmh: 65, snowDepthM: 0 }).reason).toBe('GALE');
    expect(score({ snowDepthM: 0.05, temperatureC: -30 }).reason).toBe(
      'NOT_ENOUGH_SNOW',
    );
  });
});
