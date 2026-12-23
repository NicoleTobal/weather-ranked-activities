/**
 * Why an outdoor activity scored 0, in priority order: when several apply, dangerous
 * weather comes first, then a missing sea forecast, then the order of docs/Spike.md
 * ("reasons shown with a score of 0").
 */
export const ZERO_REASONS = [
  'THUNDERSTORM',
  'GALE',
  'SEA_FORECAST_UNAVAILABLE',
  'NO_SEA',
  'SEA_FORECAST_TOO_FAR',
  'WAVES_TOO_SMALL',
  'WAVES_TOO_BIG',
  'SWELL_TOO_SHORT',
  'WIND_TOO_STRONG_FOR_SURFING',
  'NOT_ENOUGH_SNOW',
  'WIND_MAY_CLOSE_LIFTS',
  'TOO_COLD_FOR_LIFTS',
  'POOR_WEATHER_FOR_SIGHTSEEING',
] as const;

export type ZeroReason = (typeof ZERO_REASONS)[number];

export const ZERO_REASON_MESSAGES: Record<ZeroReason, string> = {
  THUNDERSTORM: 'Thunderstorm forecast.',
  GALE: 'Gale-force wind forecast.',
  // Not in the spike. The Marine API failed and nothing is stored, so only surfing is
  // affected (docs/ADR.md, "Availability").
  SEA_FORECAST_UNAVAILABLE: 'Sea forecast not available right now.',
  NO_SEA: 'No sea near this place.',
  SEA_FORECAST_TOO_FAR: 'No reliable sea forecast near this place.',
  WAVES_TOO_SMALL: 'Waves too small.',
  WAVES_TOO_BIG: 'Waves too big for an intermediate surfer.',
  SWELL_TOO_SHORT: 'Waves too short and choppy.',
  WIND_TOO_STRONG_FOR_SURFING: 'Wind too strong for surfing.',
  NOT_ENOUGH_SNOW: 'Not enough snow.',
  WIND_MAY_CLOSE_LIFTS: 'Wind may close the lifts.',
  TOO_COLD_FOR_LIFTS: 'Too cold: lifts may close.',
  // Not in the spike. The sightseeing index only reaches 0 in extreme combinations
  // (over 39 °C with heavy rain and strong wind), but every 0 needs a message.
  POOR_WEATHER_FOR_SIGHTSEEING: 'Weather too poor for outdoor sightseeing.',
};

/** Shown with indoor sightseeing, which keeps its score, when dangerous weather is forecast. */
export const DANGEROUS_WEATHER_WARNING =
  'Dangerous weather: take care getting there.';

export function isDangerousWeather(reason: ZeroReason | null): boolean {
  return reason === 'THUNDERSTORM' || reason === 'GALE';
}

/**
 * The reason for a day whose hours all scored 0: the one that applied to the most
 * hours. On a tie, the higher priority wins.
 */
export function mostFrequentReason(
  reasons: readonly ZeroReason[],
): ZeroReason | null {
  const counts = new Map<ZeroReason, number>();
  for (const reason of reasons) {
    counts.set(reason, (counts.get(reason) ?? 0) + 1);
  }
  let best: ZeroReason | null = null;
  let bestCount = 0;
  // Walking in priority order with a strict comparison keeps the higher priority on ties.
  for (const reason of ZERO_REASONS) {
    const count = counts.get(reason) ?? 0;
    if (count > bestCount) {
      best = reason;
      bestCount = count;
    }
  }
  return best;
}
