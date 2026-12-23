import { Module } from '@nestjs/common';
import { OpenMeteoModule } from '../open-meteo/open-meteo.module.js';
import { LocationsResolver } from './locations.resolver.js';
import { LocationsService } from './locations.service.js';

@Module({
  imports: [OpenMeteoModule],
  providers: [LocationsService, LocationsResolver],
  exports: [LocationsService],
})
export class LocationsModule {}
