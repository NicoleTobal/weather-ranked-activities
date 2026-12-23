import { Injectable, Logger } from '@nestjs/common';
import {
  LocationNotFoundError,
  UpstreamUnavailableError,
} from '../core/errors.js';
import { PrismaService } from '../core/prisma.service.js';
import type { Location } from '../generated/prisma/client.js';
import { GeocodingClient, type Place } from '../open-meteo/geocoding.client.js';
import { isOpenMeteoError } from '../open-meteo/open-meteo-http.client.js';

@Injectable()
export class LocationsService {
  private readonly logger = new Logger(LocationsService.name);

  constructor(
    private readonly geocoding: GeocodingClient,
    private readonly prisma: PrismaService,
  ) {}

  /** Cities and towns matching the text. Nothing is saved at this point (docs/ADR.md, "API"). */
  async search(text: string): Promise<Place[]> {
    try {
      return await this.geocoding.search(text);
    } catch (error) {
      throw this.upstreamError(error);
    }
  }

  /**
   * The stored location for a GeoNames id. The first time an id is requested, it is
   * fetched from the Geocoding API and saved. The upsert lets two first requests for the
   * same place run at the same time.
   */
  async findOrCreate(externalId: number): Promise<Location> {
    const stored = await this.prisma.location.findUnique({
      where: { externalId },
    });
    if (stored) {
      return stored;
    }

    let place: Place | null;
    try {
      place = await this.geocoding.findById(externalId);
    } catch (error) {
      throw this.upstreamError(error);
    }
    if (!place) {
      throw new LocationNotFoundError();
    }

    const values = {
      latitude: place.latitude,
      longitude: place.longitude,
      timezone: place.timezone,
    };
    return this.prisma.location.upsert({
      where: { externalId },
      create: { externalId, ...values },
      update: values,
    });
  }

  private upstreamError(error: unknown): unknown {
    if (!isOpenMeteoError(error)) {
      return error;
    }
    this.logger.warn(`Geocoding failed: ${(error as Error).message}`);
    return new UpstreamUnavailableError();
  }
}
