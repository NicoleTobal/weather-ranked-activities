import type { LocalDate, LocalDateTime } from '../core/local-time.js';

/** Marine values for one hour. They are null when the forecast has no sea data, as for inland places. */
export interface MarineHour {
  waveHeightM: number | null;
  swellPeriodS: number | null;
  /** Direction the swell comes from, in degrees. */
  swellDirectionDeg: number | null;
  seaSurfaceTemperatureC: number | null;
}

/** One hour of forecast at a location. */
export interface HourForecast {
  time: LocalDateTime;
  isDay: boolean;
  /** WMO weather code. */
  weatherCode: number;
  temperatureC: number;
  snowDepthM: number;
  windSpeedKmh: number;
  /** Direction the wind comes from, in degrees. */
  windDirectionDeg: number;
  windGustsKmh: number;
  /** Null when no marine forecast is stored for the hour, because the Marine API failed. */
  marine: MarineHour | null;
}

/** One local day of forecast: its hours plus the daily values sightseeing uses. */
export interface DayForecast {
  date: LocalDate;
  hours: HourForecast[];
  /** Daily feels-like maximum, our substitute for the index's effective temperature. */
  apparentTemperatureMaxC: number;
  cloudCoverMeanPct: number;
  precipitationSumMm: number;
  windSpeedMeanKmh: number;
}
