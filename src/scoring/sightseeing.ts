import { dangerousWeather } from './conditions.js';
import type { DayForecast, HourForecast } from './forecast.js';
import { FULL_SCORE, type Score, zero } from './score.js';

// Outdoor sightseeing uses the Holiday Climate Index: Urban (Scott, Rutty, Amelung and
// Tang, 2016), with the rating table from docs/Spike.md ("Outdoor sightseeing").

/** A rating for the values from `from` to `to`, both included. A missing end is open. */
interface Band {
  from?: number;
  to?: number;
  rating: number;
}

/** Effective temperature (°C), rounded to a whole number. */
const TEMPERATURE_RATINGS: readonly Band[] = [
  { to: -6, rating: 1 },
  { from: -5, to: -1, rating: 2 },
  { from: 0, to: 6, rating: 3 },
  { from: 7, to: 10, rating: 4 },
  { from: 11, to: 14, rating: 5 },
  { from: 15, to: 17, rating: 6 },
  { from: 18, to: 19, rating: 7 },
  { from: 20, to: 22, rating: 9 },
  { from: 23, to: 25, rating: 10 },
  { from: 26, to: 26, rating: 9 },
  { from: 27, to: 28, rating: 8 },
  { from: 29, to: 30, rating: 7 },
  { from: 31, to: 32, rating: 6 },
  { from: 33, to: 34, rating: 5 },
  { from: 35, to: 36, rating: 4 },
  { from: 37, to: 38, rating: 2 },
  { from: 39, rating: 0 },
];

/** Cloud cover (%), rounded to a whole number. */
const CLOUD_COVER_RATINGS: readonly Band[] = [
  { to: 0, rating: 8 },
  { from: 1, to: 10, rating: 9 },
  { from: 11, to: 20, rating: 10 },
  { from: 21, to: 30, rating: 9 },
  { from: 31, to: 40, rating: 8 },
  { from: 41, to: 50, rating: 7 },
  { from: 51, to: 60, rating: 6 },
  { from: 61, to: 70, rating: 5 },
  { from: 71, to: 80, rating: 4 },
  { from: 81, to: 90, rating: 3 },
  { from: 91, to: 99, rating: 2 },
  { from: 100, rating: 1 },
];

/** Daily rain (mm), rounded to one decimal. */
const RAIN_RATINGS: readonly Band[] = [
  { to: 0, rating: 10 },
  { from: 0.1, to: 2.9, rating: 9 },
  { from: 3, to: 5.9, rating: 8 },
  { from: 6, to: 8.9, rating: 5 },
  { from: 9, to: 12, rating: 2 },
  { from: 12.1, to: 25, rating: 0 },
  { from: 25.1, rating: -1 },
];

/** Wind (km/h), rounded to a whole number. */
const WIND_RATINGS: readonly Band[] = [
  { to: 0, rating: 8 },
  { from: 1, to: 9, rating: 10 },
  { from: 10, to: 19, rating: 9 },
  { from: 20, to: 29, rating: 8 },
  { from: 30, to: 39, rating: 6 },
  { from: 40, to: 49, rating: 3 },
  { from: 50, to: 70, rating: 0 },
  { from: 71, rating: -10 },
];

/**
 * Score = 4T + 2C + 3R + W, kept between 0 and 100. The whole day scores 0 when
 * dangerous weather is forecast in any of its daylight hours.
 */
export function scoreOutdoorSightseeing(
  day: DayForecast,
  daylight: readonly HourForecast[],
): Score {
  const danger = worstDanger(daylight);
  if (danger) return zero(danger);

  const temperature = rating(
    TEMPERATURE_RATINGS,
    Math.round(day.apparentTemperatureMaxC),
  );
  const cloudCover = rating(
    CLOUD_COVER_RATINGS,
    Math.round(day.cloudCoverMeanPct),
  );
  const rain = rating(
    RAIN_RATINGS,
    Math.round(day.precipitationSumMm * 10) / 10,
  );
  const wind = rating(WIND_RATINGS, Math.round(day.windSpeedMeanKmh));

  const score = clamp(4 * temperature + 2 * cloudCover + 3 * rain + wind);
  return score === 0
    ? zero('POOR_WEATHER_FOR_SIGHTSEEING')
    : { score, reason: null };
}

/** 100 minus the outdoor score (docs/ADR.md, "Indoor sightseeing"). */
export function scoreIndoorSightseeing(outdoor: Score): number {
  return FULL_SCORE - outdoor.score;
}

/** A thunderstorm in any hour wins over a gale, following the reasons' priority. */
function worstDanger(
  hours: readonly HourForecast[],
): 'THUNDERSTORM' | 'GALE' | null {
  const dangers = new Set(hours.map(dangerousWeather));
  if (dangers.has('THUNDERSTORM')) return 'THUNDERSTORM';
  if (dangers.has('GALE')) return 'GALE';
  return null;
}

function rating(bands: readonly Band[], value: number): number {
  const band = bands.find(
    ({ from, to }) =>
      (from === undefined || value >= from) &&
      (to === undefined || value <= to),
  );
  if (!band) {
    throw new Error(`No sightseeing rating covers ${value}`);
  }
  return band.rating;
}

function clamp(score: number): number {
  return Math.min(FULL_SCORE, Math.max(0, score));
}
