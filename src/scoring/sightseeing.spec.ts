import { day, hour } from '../../test/support/forecast-builders.js';
import {
  scoreIndoorSightseeing,
  scoreOutdoorSightseeing,
} from './sightseeing.js';

const daylight = [hour()];

describe('scoreOutdoorSightseeing', () => {
  it('matches the spike example: Katowice on 2026-12-21 scores 34', () => {
    const katowice = day({
      apparentTemperatureMaxC: 8.2,
      cloudCoverMeanPct: 100,
      precipitationSumMm: 11.6,
      windSpeedMeanKmh: 8.1,
    });
    expect(scoreOutdoorSightseeing(katowice, daylight)).toEqual({
      score: 34,
      reason: null,
    });
  });

  it('scores 100 on an ideal day', () => {
    expect(scoreOutdoorSightseeing(day(), daylight).score).toBe(100);
  });

  // With the other three ratings at 10, the score is 60 + 4T, 80 + 2C, 70 + 3R or 90 + W.
  it.each([
    [-6.4, 1],
    [-5, 2],
    [-0.6, 2],
    [0, 3],
    [6.4, 3],
    [7, 4],
    [19.5, 9],
    [25.4, 10],
    [25.5, 9],
    [38, 2],
    [39, 0],
  ])('rates a feels-like maximum of %s °C as %s', (temperature, rating) => {
    const score = scoreOutdoorSightseeing(
      day({ apparentTemperatureMaxC: temperature }),
      daylight,
    ).score;
    expect(score).toBe(60 + 4 * rating);
  });

  it.each([
    [0, 8],
    [0.6, 9],
    [10, 9],
    [11, 10],
    [99, 2],
    [99.6, 1],
  ])('rates %s % cloud cover as %s', (cloudCover, rating) => {
    const score = scoreOutdoorSightseeing(
      day({ cloudCoverMeanPct: cloudCover }),
      daylight,
    ).score;
    expect(score).toBe(80 + 2 * rating);
  });

  it.each([
    [0.04, 10],
    [0.1, 9],
    [2.94, 9],
    [2.95, 8],
    [6, 5],
    [12, 2],
    [12.1, 0],
    [25, 0],
    [25.1, -1],
  ])('rates %s mm of rain as %s', (rain, rating) => {
    const score = scoreOutdoorSightseeing(
      day({ precipitationSumMm: rain }),
      daylight,
    ).score;
    expect(score).toBe(70 + 3 * rating);
  });

  it.each([
    [0.4, 8],
    [1, 10],
    [19, 9],
    [39, 6],
    [49.4, 3],
    [70, 0],
    [71, -10],
  ])('rates a mean wind of %s km/h as %s', (wind, rating) => {
    const score = scoreOutdoorSightseeing(
      day({ windSpeedMeanKmh: wind }),
      daylight,
    ).score;
    expect(score).toBe(90 + rating);
  });

  it('keeps the score at 0 or more, with a message', () => {
    const awful = day({
      apparentTemperatureMaxC: 40,
      cloudCoverMeanPct: 100,
      precipitationSumMm: 30,
      windSpeedMeanKmh: 75,
    });
    expect(scoreOutdoorSightseeing(awful, daylight)).toEqual({
      score: 0,
      reason: 'POOR_WEATHER_FOR_SIGHTSEEING',
    });
  });

  it('scores the whole day 0 when any daylight hour has dangerous weather', () => {
    expect(
      scoreOutdoorSightseeing(day(), [hour(), hour({ windGustsKmh: 62 })]),
    ).toEqual({ score: 0, reason: 'GALE' });
    expect(
      scoreOutdoorSightseeing(day(), [
        hour({ windGustsKmh: 62 }),
        hour({ weatherCode: 95 }),
      ]),
    ).toEqual({ score: 0, reason: 'THUNDERSTORM' });
  });
});

describe('scoreIndoorSightseeing', () => {
  it('is 100 minus the outdoor score, as in the spike example (Katowice: 66)', () => {
    expect(scoreIndoorSightseeing({ score: 34, reason: null })).toBe(66);
    expect(scoreIndoorSightseeing({ score: 0, reason: 'THUNDERSTORM' })).toBe(
      100,
    );
  });
});
