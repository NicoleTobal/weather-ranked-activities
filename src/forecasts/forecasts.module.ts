import { Module } from '@nestjs/common';
import { OpenMeteoModule } from '../open-meteo/open-meteo.module.js';
import { ForecastRepository } from './forecast.repository.js';
import { ForecastService } from './forecast.service.js';

@Module({
  imports: [OpenMeteoModule],
  providers: [ForecastRepository, ForecastService],
  exports: [ForecastService],
})
export class ForecastsModule {}
