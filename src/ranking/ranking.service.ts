import { Inject, Injectable } from '@nestjs/common';
import { APP_CONFIG, type AppConfig } from '../core/config.js';
import { ForecastService } from '../forecasts/forecast.service.js';
import { LocationsService } from '../locations/locations.service.js';
import { type DayRanking, rankDay } from '../scoring/rank-day.js';
import { DEFAULT_SKILL_LEVEL } from '../scoring/scoring-config.js';

export interface ActivitiesRanking {
  locationId: string;
  weatherUpdatedAt: Date;
  marineUpdatedAt: Date | null;
  days: DayRanking[];
}

@Injectable()
export class RankingService {
  constructor(
    private readonly locations: LocationsService,
    private readonly forecasts: ForecastService,
    @Inject(APP_CONFIG) private readonly config: AppConfig,
  ) {}

  /** Steps from docs/ADR.md ("API"): find or save the location, refresh its forecast if needed, score. */
  async rank(externalId: number): Promise<ActivitiesRanking> {
    const location = await this.locations.findOrCreate(externalId);
    const forecast = await this.forecasts.getForecast(location);
    // Scores are not stored: they are cheap to compute on every request.
    const options = {
      level: DEFAULT_SKILL_LEVEL,
      seaDistanceKm: forecast.seaDistanceKm,
      ...this.config.ranking,
    };
    return {
      locationId: String(externalId),
      weatherUpdatedAt: forecast.weatherUpdatedAt,
      marineUpdatedAt: forecast.marineUpdatedAt,
      days: forecast.days.map((day) => rankDay(day, options)),
    };
  }
}
