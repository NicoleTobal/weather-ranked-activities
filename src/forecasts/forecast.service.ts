import { Inject, Injectable, Logger } from '@nestjs/common';
import { Clock } from '../core/clock.js';
import { APP_CONFIG, type AppConfig } from '../core/config.js';
import { UpstreamUnavailableError } from '../core/errors.js';
import { localDateTimeToDb, localDateToDb } from '../core/local-time.js';
import type { Location } from '../generated/prisma/client.js';
import {
  type ForecastQuery,
  ForecastClient,
} from '../open-meteo/forecast.client.js';
import { isOpenMeteoError } from '../open-meteo/open-meteo-http.client.js';
import type { DayForecast } from '../scoring/forecast.js';
import { ForecastRepository } from './forecast.repository.js';
import { FORECAST_DAYS, forecastWindow, needsRefresh } from './freshness.js';
import { distanceKm } from './sea-distance.js';

export interface Forecast {
  seaDistanceKm: number | null;
  weatherUpdatedAt: Date;
  /** Null when no marine forecast could be fetched yet. Surfing then scores 0 with a message. */
  marineUpdatedAt: Date | null;
  days: DayForecast[];
}

@Injectable()
export class ForecastService {
  private readonly logger = new Logger(ForecastService.name);

  constructor(
    private readonly repository: ForecastRepository,
    private readonly client: ForecastClient,
    private readonly clock: Clock,
    @Inject(APP_CONFIG) private readonly config: AppConfig,
  ) {}

  /**
   * The forecast for today and the next 6 days at the location. The weather and marine
   * data are each fetched again first if they are too old or do not cover those days.
   * When Open-Meteo fails, the stored data is used for the days it still covers. Only a
   * missing weather forecast fails the call, since every activity needs it: without a
   * marine forecast, only surfing is affected (docs/ADR.md, "Availability").
   */
  async getForecast(location: Location): Promise<Forecast> {
    const now = this.clock.now();
    const window = forecastWindow(location.timezone, now);
    const stored = await this.repository.storedRanges(location.id);
    const { weatherMaxAgeHours, marineMaxAgeHours } = this.config.refresh;

    const refreshes: Array<Promise<void>> = [];
    if (needsRefresh(stored.weather, window, now, weatherMaxAgeHours)) {
      refreshes.push(
        this.tryRefresh('weather', () => this.refreshWeather(location)),
      );
    }
    if (needsRefresh(stored.marine, window, now, marineMaxAgeHours)) {
      refreshes.push(
        this.tryRefresh('marine', () => this.refreshMarine(location)),
      );
    }
    await Promise.all(refreshes);

    const { days, seaDistanceKm, weatherUpdatedAt, marineUpdatedAt } =
      await this.repository.load(location.id, window);
    if (days.length === 0 || !weatherUpdatedAt) {
      throw new UpstreamUnavailableError();
    }
    return { days, seaDistanceKm, weatherUpdatedAt, marineUpdatedAt };
  }

  private async refreshWeather(location: Location): Promise<void> {
    const { hourly, daily } = await this.client.getWeather(queryFor(location));
    await this.repository.replaceWeather(
      location.id,
      {
        hourly: hourly.map((hour) => ({
          time: localDateTimeToDb(hour.time),
          isDay: hour.is_day === 1,
          weatherCode: hour.weather_code,
          temperature2m: hour.temperature_2m,
          snowDepth: hour.snow_depth,
          windSpeed10m: hour.wind_speed_10m,
          windDirection10m: hour.wind_direction_10m,
          windGusts10m: hour.wind_gusts_10m,
        })),
        daily: daily.map((day) => ({
          time: localDateToDb(day.time),
          apparentTemperatureMax: day.apparent_temperature_max,
          cloudCoverMean: day.cloud_cover_mean,
          precipitationSum: day.precipitation_sum,
          windSpeed10mMean: day.wind_speed_10m_mean,
        })),
      },
      this.clock.now(),
    );
  }

  private async refreshMarine(location: Location): Promise<void> {
    const response = await this.client.getMarine(queryFor(location));
    await this.repository.replaceMarine(
      location.id,
      response.hourly.map((hour) => ({
        time: localDateTimeToDb(hour.time),
        waveHeight: hour.wave_height,
        swellWavePeriod: hour.swell_wave_period,
        swellWaveDirection: hour.swell_wave_direction,
        seaSurfaceTemperature: hour.sea_surface_temperature,
      })),
      // The response coordinates are those of the sea cell Open-Meteo picked.
      distanceKm(location, response),
      this.clock.now(),
    );
  }

  /** A failed refresh keeps the stored data; `load` then decides whether it still covers any day. */
  private async tryRefresh(
    kind: 'weather' | 'marine',
    refresh: () => Promise<void>,
  ): Promise<void> {
    try {
      await refresh();
    } catch (error) {
      const message = `Could not refresh the ${kind} forecast, using stored data if any`;
      if (isOpenMeteoError(error)) {
        this.logger.warn(`${message}: ${(error as Error).message}`);
      } else {
        this.logger.error(
          message,
          error instanceof Error ? error.stack : error,
        );
      }
    }
  }
}

function queryFor(location: Location): ForecastQuery {
  // The stored time zone is passed instead of `auto`, so Open-Meteo's days are the
  // same days the freshness check computes.
  return {
    latitude: location.latitude,
    longitude: location.longitude,
    timezone: location.timezone,
    days: FORECAST_DAYS,
  };
}
