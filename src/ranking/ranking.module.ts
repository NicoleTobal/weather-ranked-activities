import { Module } from '@nestjs/common';
import { ForecastsModule } from '../forecasts/forecasts.module.js';
import { LocationsModule } from '../locations/locations.module.js';
import { RankingResolver } from './ranking.resolver.js';
import { RankingService } from './ranking.service.js';

@Module({
  imports: [LocationsModule, ForecastsModule],
  providers: [RankingService, RankingResolver],
})
export class RankingModule {}
