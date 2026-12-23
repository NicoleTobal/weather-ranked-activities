import { Module } from '@nestjs/common';
import { ForecastClient } from './forecast.client.js';
import { GeocodingClient } from './geocoding.client.js';
import { FETCH, OpenMeteoHttpClient } from './open-meteo-http.client.js';

@Module({
  providers: [
    { provide: FETCH, useValue: globalThis.fetch },
    OpenMeteoHttpClient,
    GeocodingClient,
    ForecastClient,
  ],
  exports: [GeocodingClient, ForecastClient],
})
export class OpenMeteoModule {}
