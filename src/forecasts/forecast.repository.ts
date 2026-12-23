import { Injectable } from '@nestjs/common';
import {
  addDays,
  type LocalDate,
  localDateFromDb,
  localDateTimeFromDb,
  localDateToDb,
} from '../core/local-time.js';
import { PrismaService } from '../core/prisma.service.js';
import type {
  ForecastDaily,
  ForecastHourly,
  MarineHourly,
  Prisma,
} from '../generated/prisma/client.js';
import type { DayForecast, HourForecast } from '../scoring/forecast.js';
import type { ForecastWindow, StoredRange } from './freshness.js';

export type HourlyWeatherRow = Omit<
  Prisma.ForecastHourlyCreateManyInput,
  'locationId' | 'updatedAt'
>;
export type DailyWeatherRow = Omit<
  Prisma.ForecastDailyCreateManyInput,
  'locationId' | 'updatedAt'
>;
export type MarineRow = Omit<
  Prisma.MarineHourlyCreateManyInput,
  'locationId' | 'updatedAt'
>;

export interface StoredForecast {
  seaDistanceKm: number | null;
  /** Null when no weather rows are stored for the window. */
  weatherUpdatedAt: Date | null;
  /** Null when no marine rows are stored for the window. */
  marineUpdatedAt: Date | null;
  /** The days with a stored weather forecast. Hours without a stored marine forecast have `marine: null`. */
  days: DayForecast[];
}

@Injectable()
export class ForecastRepository {
  constructor(private readonly prisma: PrismaService) {}

  async storedRanges(
    locationId: number,
  ): Promise<{ weather: StoredRange; marine: StoredRange }> {
    const query = {
      where: { locationId },
      _min: { time: true, updatedAt: true },
      _max: { time: true },
    } as const;
    // forecast_daily is written in the same transaction as forecast_hourly, so the
    // hourly table tells for both.
    const [weather, marine] = await Promise.all([
      this.prisma.forecastHourly.aggregate(query),
      this.prisma.marineHourly.aggregate(query),
    ]);
    return { weather: toRange(weather), marine: toRange(marine) };
  }

  /**
   * Replaces the weather rows of a location in one transaction, so a failure keeps the
   * last state. If another refresh saved the same rows meanwhile, they are skipped
   * (docs/ADR.md, "Replacing rows").
   */
  async replaceWeather(
    locationId: number,
    rows: { hourly: HourlyWeatherRow[]; daily: DailyWeatherRow[] },
    updatedAt: Date,
  ): Promise<void> {
    await this.prisma.$transaction([
      this.prisma.forecastHourly.deleteMany({ where: { locationId } }),
      this.prisma.forecastHourly.createMany({
        data: rows.hourly.map((row) => ({ ...row, locationId, updatedAt })),
        skipDuplicates: true,
      }),
      this.prisma.forecastDaily.deleteMany({ where: { locationId } }),
      this.prisma.forecastDaily.createMany({
        data: rows.daily.map((row) => ({ ...row, locationId, updatedAt })),
        skipDuplicates: true,
      }),
    ]);
  }

  /** Same as replaceWeather, for the marine rows and the distance to their sea cell. */
  async replaceMarine(
    locationId: number,
    rows: MarineRow[],
    seaDistanceKm: number,
    updatedAt: Date,
  ): Promise<void> {
    await this.prisma.$transaction([
      this.prisma.marineHourly.deleteMany({ where: { locationId } }),
      this.prisma.marineHourly.createMany({
        data: rows.map((row) => ({ ...row, locationId, updatedAt })),
        skipDuplicates: true,
      }),
      this.prisma.location.update({
        where: { id: locationId },
        data: { seaDistanceKm },
      }),
    ]);
  }

  async load(
    locationId: number,
    window: ForecastWindow,
  ): Promise<StoredForecast> {
    const where = {
      locationId,
      time: {
        gte: localDateToDb(window.firstDay),
        lt: localDateToDb(addDays(window.lastDay, 1)),
      },
    };
    const orderBy = { time: 'asc' } as const;
    const [location, hourly, daily, marine] = await Promise.all([
      this.prisma.location.findUniqueOrThrow({
        where: { id: locationId },
        select: { seaDistanceKm: true },
      }),
      this.prisma.forecastHourly.findMany({ where, orderBy }),
      this.prisma.forecastDaily.findMany({ where, orderBy }),
      this.prisma.marineHourly.findMany({ where, orderBy }),
    ]);
    return {
      seaDistanceKm: location.seaDistanceKm,
      weatherUpdatedAt: oldestUpdate(hourly),
      marineUpdatedAt: oldestUpdate(marine),
      days: toDays(hourly, daily, marine),
    };
  }
}

function toRange(aggregate: {
  _min: { time: Date | null; updatedAt: Date | null };
  _max: { time: Date | null };
}): StoredRange {
  return {
    firstHour: aggregate._min.time,
    lastHour: aggregate._max.time,
    updatedAt: aggregate._min.updatedAt,
  };
}

function oldestUpdate(rows: ReadonlyArray<{ updatedAt: Date }>): Date | null {
  return rows.reduce<Date | null>(
    (oldest, row) =>
      oldest && oldest <= row.updatedAt ? oldest : row.updatedAt,
    null,
  );
}

/**
 * Groups the rows by local day. Every day with a weather forecast is kept: the marine
 * forecast only matters for surfing, so a missing one leaves the hour's `marine` null.
 */
function toDays(
  hourly: ForecastHourly[],
  daily: ForecastDaily[],
  marine: MarineHourly[],
): DayForecast[] {
  const marineByTime = new Map(marine.map((row) => [row.time.getTime(), row]));
  const hoursByDay = new Map<LocalDate, HourForecast[]>();
  for (const row of hourly) {
    const day = localDateFromDb(row.time);
    const hours = hoursByDay.get(day) ?? [];
    hours.push(toHour(row, marineByTime.get(row.time.getTime())));
    hoursByDay.set(day, hours);
  }
  return daily.flatMap((row) => {
    const date = localDateFromDb(row.time);
    const hours = hoursByDay.get(date);
    if (!hours) {
      return [];
    }
    return [
      {
        date,
        hours,
        apparentTemperatureMaxC: row.apparentTemperatureMax,
        cloudCoverMeanPct: row.cloudCoverMean,
        precipitationSumMm: row.precipitationSum,
        windSpeedMeanKmh: row.windSpeed10mMean,
      },
    ];
  });
}

function toHour(
  weather: ForecastHourly,
  marine: MarineHourly | undefined,
): HourForecast {
  return {
    time: localDateTimeFromDb(weather.time),
    isDay: weather.isDay,
    weatherCode: weather.weatherCode,
    temperatureC: weather.temperature2m,
    snowDepthM: weather.snowDepth,
    windSpeedKmh: weather.windSpeed10m,
    windDirectionDeg: weather.windDirection10m,
    windGustsKmh: weather.windGusts10m,
    marine: marine
      ? {
          waveHeightM: marine.waveHeight,
          swellPeriodS: marine.swellWavePeriod,
          swellDirectionDeg: marine.swellWaveDirection,
          seaSurfaceTemperatureC: marine.seaSurfaceTemperature,
        }
      : null,
  };
}
