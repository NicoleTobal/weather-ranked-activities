import { fixture } from '../../test/support/fake-open-meteo.js';
import type { AppConfig } from '../core/config.js';
import { GeocodingClient } from './geocoding.client.js';
import {
  type Fetch,
  OpenMeteoHttpClient,
  OpenMeteoUnavailableError,
} from './open-meteo-http.client.js';

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status });

function clientWith(fetchFn: Fetch) {
  const config = {
    openMeteo: { timeoutMs: 1000, maxRetries: 0, retryBaseDelayMs: 0 },
  } as AppConfig;
  return new GeocodingClient(new OpenMeteoHttpClient(fetchFn, config));
}

describe('GeocodingClient', () => {
  describe('search', () => {
    it('keeps only cities and towns', async () => {
      // The real answer for "L'Aquila" also has a park (PRK) and an airport (AIRP).
      const fetchFn = vi
        .fn<Fetch>()
        .mockResolvedValue(json(fixture('geocoding-search-laquila')));
      await expect(clientWith(fetchFn).search("L'Aquila")).resolves.toEqual([
        {
          id: 3175121,
          name: 'L’Aquila',
          latitude: 42.35055,
          longitude: 13.39954,
          timezone: 'Europe/Rome',
          country: 'Italy',
          countryCode: 'IT',
          region: 'Abruzzo',
          subregion: "Province of L'Aquila",
          population: 33691,
        },
      ]);
    });

    it('sends the search text encoded', async () => {
      const fetchFn = vi.fn<Fetch>().mockResolvedValue(json({}));
      await clientWith(fetchFn).search('Westward Ho! & co');
      const requested = fetchFn.mock.calls[0]?.[0] as URL;
      expect(requested.search).toContain('name=Westward+Ho%21+%26+co');
      expect(requested.searchParams.get('name')).toBe('Westward Ho! & co');
    });

    it('returns no places when nothing matches', async () => {
      // Open-Meteo leaves `results` out in that case.
      const fetchFn = vi
        .fn<Fetch>()
        .mockResolvedValue(json({ generationtime_ms: 0.1 }));
      await expect(clientWith(fetchFn).search('zzqxqzz')).resolves.toEqual([]);
    });
  });

  describe('findById', () => {
    it('returns the city or town', async () => {
      const fetchFn = vi
        .fn<Fetch>()
        .mockResolvedValue(json(fixture('geocoding-get-barcelona')));
      await expect(
        clientWith(fetchFn).findById(3128760),
      ).resolves.toMatchObject({
        id: 3128760,
        name: 'Barcelona',
        timezone: 'Europe/Madrid',
      });
    });

    it('returns null for an id Open-Meteo does not know (a 400)', async () => {
      const fetchFn = vi
        .fn<Fetch>()
        .mockResolvedValue(
          json({ error: true, reason: 'Location ID not found.' }, 400),
        );
      await expect(clientWith(fetchFn).findById(999999999)).resolves.toBeNull();
    });

    it('returns null for a place that is not a city or town', async () => {
      const airport = {
        ...fixture('geocoding-get-barcelona'),
        feature_code: 'AIRP',
      };
      const fetchFn = vi.fn<Fetch>().mockResolvedValue(json(airport));
      await expect(clientWith(fetchFn).findById(3128760)).resolves.toBeNull();
    });

    it('lets other failures through', async () => {
      const fetchFn = vi.fn<Fetch>().mockResolvedValue(json({}, 503));
      await expect(clientWith(fetchFn).findById(3128760)).rejects.toThrow(
        OpenMeteoUnavailableError,
      );
    });
  });
});
