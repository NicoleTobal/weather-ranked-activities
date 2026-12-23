// Scoring bands from docs/ADR.md ("Scoring tables"). They are kept apart from the
// scoring code and keyed by skill level, so other levels can be added as data
// (docs/Spike.md: "the bands should be stored per level as configuration").

/** Only intermediate exists for now (docs/ADR.md, "Level"). */
export type SkillLevel = 'intermediate';

export const DEFAULT_SKILL_LEVEL: SkillLevel = 'intermediate';

export interface SurfingBands {
  /** Percentages that add up to 100. */
  weights: {
    waveHeight: number;
    swellPeriod: number;
    wind: number;
    waterTemperature: number;
  };
  /** Metres. Below `min` or above `max` scores 0; from `fullFrom` to `max`, full; in between, reduced. */
  waveHeightM: { min: number; fullFrom: number; max: number };
  /** Seconds. Below `min` scores 0; from `fullFrom` to `fullTo`, full; otherwise reduced. */
  swellPeriodS: { min: number; fullFrom: number; fullTo: number };
  /**
   * km/h. Under `calmBelow` scores full from any direction; from `tooStrongFrom`, 0. In
   * between, offshore wind (angle to the swell above `offshoreAngleAbove`) scores
   * `offshoreScore` and cross-shore or onshore wind scores `otherScore`.
   */
  windKmh: {
    calmBelow: number;
    tooStrongFrom: number;
    offshoreAngleAbove: number;
    offshoreScore: number;
    otherScore: number;
  };
  /** °C. From `fullFrom`, full; below, reduced. Never 0. */
  waterTemperatureC: { fullFrom: number };
  reducedScore: number;
}

export interface SkiingBands {
  /** Percentages that add up to 100. */
  weights: {
    snowDepth: number;
    wind: number;
    visibility: number;
    airTemperature: number;
  };
  /** Centimetres. Below `min` scores 0; from `fullFrom`, full; in between, reduced. */
  snowDepthCm: { min: number; fullFrom: number };
  /** km/h. Under `fullBelow`, full; from `tooStrongFrom`, 0; in between, reduced. */
  windKmh: { fullBelow: number; tooStrongFrom: number };
  /** °C. Below `min` scores 0; from `fullFrom` to `fullTo`, full; otherwise reduced. */
  airTemperatureC: { min: number; fullFrom: number; fullTo: number };
  reducedScore: number;
}

export const SURFING_BANDS: Record<SkillLevel, SurfingBands> = {
  intermediate: {
    weights: {
      waveHeight: 30,
      swellPeriod: 30,
      wind: 30,
      waterTemperature: 10,
    },
    waveHeightM: { min: 0.5, fullFrom: 0.9, max: 1.5 },
    swellPeriodS: { min: 6, fullFrom: 10, fullTo: 13 },
    windKmh: {
      calmBelow: 12,
      tooStrongFrom: 39,
      offshoreAngleAbove: 120,
      offshoreScore: 50,
      otherScore: 25,
    },
    waterTemperatureC: { fullFrom: 15 },
    reducedScore: 50,
  },
};

export const SKIING_BANDS: Record<SkillLevel, SkiingBands> = {
  intermediate: {
    weights: { snowDepth: 30, wind: 30, visibility: 30, airTemperature: 10 },
    snowDepthCm: { min: 20, fullFrom: 50 },
    windKmh: { fullBelow: 20, tooStrongFrom: 54 },
    airTemperatureC: { min: -25, fullFrom: -6, fullTo: -1 },
    reducedScore: 50,
  },
};

/** Zeroes every outdoor activity (docs/ADR.md, "Dangerous weather"). */
export const DANGEROUS_WEATHER = {
  /** WMO codes 95 to 99 are thunderstorms; Open-Meteo returns 95, 96 and 99. */
  thunderstormFromWeatherCode: 95,
  /** Beaufort force 8, checked against both sustained wind and gusts. */
  galeFromKmh: 62,
};

/** WMO codes for fog and depositing rime fog. */
export const FOG_WEATHER_CODES: readonly number[] = [45, 48];
