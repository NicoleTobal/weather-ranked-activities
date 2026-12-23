import { mostFrequentReason, type ZeroReason } from './reasons.js';

/** A score from 0 to 100. A 0 for an outdoor activity always carries its reason. */
export interface Score {
  score: number;
  reason: ZeroReason | null;
}

export const FULL_SCORE = 100;

export function zero(reason: ZeroReason): Score {
  return { score: 0, reason };
}

/** Weighted average of the scores of each variable. Weights are percentages that add up to 100. */
export function weightedScore<Variable extends string>(
  weights: Record<Variable, number>,
  scores: Record<Variable, number>,
): Score {
  let total = 0;
  for (const variable of Object.keys(weights) as Variable[]) {
    total += weights[variable] * scores[variable];
  }
  return { score: total / 100, reason: null };
}

/**
 * The day's score for an activity scored per hour: the average of its daylight hours,
 * rounded. It is 0 only when every hour is, with the reason that applied to the most
 * hours (docs/Spike.md, "hourly and daily scores").
 */
export function averageOfHours(hours: readonly Score[]): Score {
  if (hours.some((hour) => hour.score > 0)) {
    const total = hours.reduce((sum, hour) => sum + hour.score, 0);
    return { score: Math.round(total / hours.length), reason: null };
  }
  return {
    score: 0,
    reason: mostFrequentReason(hours.flatMap((hour) => hour.reason ?? [])),
  };
}
