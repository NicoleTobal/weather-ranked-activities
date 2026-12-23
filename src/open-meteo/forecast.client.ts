import { Injectable } from '@nestjs/common';
import { OpenMeteoHttpClient } from './open-meteo-http.client.js';
import {
  dailyWeatherColumns,
  hourlyMarineColumns,
  hourlyWeatherColumns,
  type MarineResponse,
  marineResponseSchema,
  variablesOf,
  type WeatherResponse,
  weatherResponseSchema,
} from './open-meteo.schemas.js';

const FORECAST_URL = 'https://api.open-meteo.com/v1/forecast';
const MARINE_URL = 'https://marine-api.open-meteo.com/v1/marine';

export interface ForecastQuery {
  latitude: number;
  longitude: number;
  /** IANA time zone. Open-Meteo returns times in it, starting at 00:00 today. */
  timezone: string;
  days: number;
}

@Injectable()
export class ForecastClient {
  constructor(private readonly http: OpenMeteoHttpClient) {}

  getWeather(query: ForecastQuery): Promise<WeatherResponse> {
    const url = new URL(FORECAST_URL);
    url.search = new URLSearchParams({
      ...commonParams(query),
      hourly: variablesOf(hourlyWeatherColumns),
      daily: variablesOf(dailyWeatherColumns),
      temperature_unit: 'celsius',
      wind_speed_unit: 'kmh',
      precipitation_unit: 'mm',
    }).toString();
    return this.http.getJson(url, weatherResponseSchema);
  }

  getMarine(query: ForecastQuery): Promise<MarineResponse> {
    const url = new URL(MARINE_URL);
    url.search = new URLSearchParams({
      ...commonParams(query),
      hourly: variablesOf(hourlyMarineColumns),
      // `sea`, the marine default, uses the nearest sea cell however far it is.
      // The caller measures that distance (docs/Spike.md, "Limiting the distance").
      cell_selection: 'sea',
      length_unit: 'metric',
    }).toString();
    return this.http.getJson(url, marineResponseSchema);
  }
}

function commonParams(query: ForecastQuery): Record<string, string> {
  return {
    latitude: String(query.latitude),
    longitude: String(query.longitude),
    timezone: query.timezone,
    forecast_days: String(query.days),
  };
}
