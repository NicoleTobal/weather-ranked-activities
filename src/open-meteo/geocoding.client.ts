import { Injectable } from '@nestjs/common';
import {
  OpenMeteoHttpClient,
  OpenMeteoRequestError,
} from './open-meteo-http.client.js';
import {
  type GeocodingPlace,
  geocodingPlaceSchema,
  geocodingSearchSchema,
} from './open-meteo.schemas.js';

const GEOCODING_URL = 'https://geocoding-api.open-meteo.com/v1';
const SEARCH_RESULTS = 10;
/** Names come back in this language when Open-Meteo has them. Only English for now (docs/ADR.md, "Future improvements"). */
const SEARCH_LANGUAGE = 'en';

/** A city or town from the Geocoding API. */
export interface Place {
  /** GeoNames id. */
  id: number;
  name: string;
  latitude: number;
  longitude: number;
  timezone: string;
  country: string | null;
  countryCode: string | null;
  region: string | null;
  subregion: string | null;
  population: number | null;
}

@Injectable()
export class GeocodingClient {
  constructor(private readonly http: OpenMeteoHttpClient) {}

  /** Cities and towns whose name matches. Other kinds of places, such as airports, are left out. */
  async search(name: string): Promise<Place[]> {
    const url = new URL(`${GEOCODING_URL}/search`);
    // URLSearchParams encodes the text, so any character the user types is safe to send.
    url.search = new URLSearchParams({
      name,
      count: String(SEARCH_RESULTS),
      language: SEARCH_LANGUAGE,
      format: 'json',
    }).toString();
    const { results = [] } = await this.http.getJson(
      url,
      geocodingSearchSchema,
    );
    return results.flatMap((result) => toPlace(result) ?? []);
  }

  /** The city or town with this GeoNames id. Null if the id is unknown or belongs to another kind of place. */
  async findById(id: number): Promise<Place | null> {
    const url = new URL(`${GEOCODING_URL}/get`);
    url.searchParams.set('id', String(id));
    try {
      return toPlace(await this.http.getJson(url, geocodingPlaceSchema));
    } catch (error) {
      // Open-Meteo answers 400 for an id it does not know.
      if (error instanceof OpenMeteoRequestError && error.status === 400) {
        return null;
      }
      throw error;
    }
  }
}

/**
 * Keeps populated places only: GeoNames feature codes starting with PPL (PPL, PPLA,
 * PPLC...). A place without a time zone cannot be ranked, so it is left out too.
 */
function toPlace(result: GeocodingPlace): Place | null {
  if (!result.feature_code?.startsWith('PPL') || !result.timezone) {
    return null;
  }
  return {
    id: result.id,
    name: result.name,
    latitude: result.latitude,
    longitude: result.longitude,
    timezone: result.timezone,
    country: result.country ?? null,
    countryCode: result.country_code ?? null,
    region: result.admin1 ?? null,
    subregion: result.admin2 ?? null,
    population: result.population ?? null,
  };
}
