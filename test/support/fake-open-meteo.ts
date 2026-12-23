import { readFileSync } from 'node:fs';
import type { Fetch } from '../../src/open-meteo/open-meteo-http.client.js';

export type Api = 'search' | 'get' | 'forecast' | 'marine';

export const BARCELONA_ID = 3128760;

/** A real Open-Meteo response saved under test/fixtures/open-meteo (captured on 2026-12-23). */
export function fixture(name: string): Record<string, unknown> {
  const path = new URL(`../fixtures/open-meteo/${name}.json`, import.meta.url);
  return JSON.parse(readFileSync(path, 'utf8')) as Record<string, unknown>;
}

/**
 * Stands in for the four Open-Meteo endpoints. By default it answers with the saved
 * Barcelona responses; tests change the answers or make an endpoint fail.
 */
export class FakeOpenMeteo {
  readonly calls: URL[] = [];
  places = new Map<number, unknown>();
  searchResponse: unknown;
  weatherResponse: unknown;
  marineResponse: unknown;
  /** Status code each endpoint answers with instead of its response. */
  failing = new Map<Api, number>();
  /**
   * Holds an endpoint's answers until it has received this many calls, so that
   * concurrent requests are sure to overlap there.
   */
  holdUntilCalls = new Map<Api, number>();
  private held = new Map<Api, Array<() => void>>();

  constructor() {
    this.reset();
  }

  reset(): void {
    this.calls.length = 0;
    this.places = new Map([[BARCELONA_ID, fixture('geocoding-get-barcelona')]]);
    this.searchResponse = fixture('geocoding-search-laquila');
    this.weatherResponse = fixture('forecast-barcelona');
    this.marineResponse = fixture('marine-barcelona');
    this.failing.clear();
    this.holdUntilCalls.clear();
    this.held.clear();
  }

  callsTo(api: Api): URL[] {
    return this.calls.filter((url) => apiOf(url) === api);
  }

  readonly fetch: Fetch = async (input) => {
    const url = new URL(input instanceof Request ? input.url : String(input));
    this.calls.push(url);
    const api = apiOf(url);
    await this.waitForOtherCalls(api);

    const status = this.failing.get(api);
    if (status) {
      return json({ error: true, reason: 'Simulated failure' }, status);
    }
    switch (api) {
      case 'search':
        return json(this.searchResponse);
      case 'get': {
        const place = this.places.get(Number(url.searchParams.get('id')));
        return place
          ? json(place)
          : json({ error: true, reason: 'Location ID not found.' }, 400);
      }
      case 'forecast':
        return json(this.weatherResponse);
      case 'marine':
        return json(this.marineResponse);
    }
  };

  private async waitForOtherCalls(api: Api): Promise<void> {
    const expected = this.holdUntilCalls.get(api);
    if (expected === undefined) return;
    const waiting = this.held.get(api) ?? [];
    this.held.set(api, waiting);
    await new Promise<void>((release) => {
      waiting.push(release);
      if (this.callsTo(api).length >= expected) {
        waiting.splice(0).forEach((releaseOne) => releaseOne());
      }
    });
  }
}

function apiOf(url: URL): Api {
  if (url.hostname === 'geocoding-api.open-meteo.com') {
    return url.pathname.endsWith('/search') ? 'search' : 'get';
  }
  if (url.hostname === 'marine-api.open-meteo.com') return 'marine';
  if (url.hostname === 'api.open-meteo.com') return 'forecast';
  throw new Error(`Unexpected request to ${url.href}`);
}

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  });
}
