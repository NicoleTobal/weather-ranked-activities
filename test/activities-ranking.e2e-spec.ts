import { BARCELONA_ID, fixture } from './support/fake-open-meteo.js';
import { createTestApp, START, type TestApp } from './support/test-app.js';

const RANKING = /* GraphQL */ `
  query Ranking($id: ID!) {
    activitiesRanking(locationId: $id) {
      locationId
      weatherUpdatedAt
      marineUpdatedAt
      days {
        date
        activities {
          activity
          score
          message
        }
      }
    }
  }
`;

interface Ranking {
  locationId: string;
  weatherUpdatedAt: string;
  marineUpdatedAt: string | null;
  days: Array<{
    date: string;
    activities: Array<{
      activity: string;
      score: number;
      message: string | null;
    }>;
  }>;
}

/** One line per day, to compare whole rankings at a glance. */
function summary(ranking: Ranking): string[] {
  return ranking.days.map(
    (day) =>
      `${day.date} ${day.activities
        .map(
          (a) =>
            `${a.activity}=${a.score}${a.message ? ` (${a.message})` : ''}`,
        )
        .join(', ')}`,
  );
}

describe('activitiesRanking', () => {
  let t: TestApp;

  beforeAll(async () => {
    t = await createTestApp();
  });
  afterAll(() => t.close());
  beforeEach(() => t.reset());

  async function rank(id: number | string = BARCELONA_ID): Promise<Ranking> {
    const response = await t.query(RANKING, { id: String(id) }).expect(200);
    expect(response.body.errors).toBeUndefined();
    return response.body.data.activitiesRanking as Ranking;
  }

  async function rankError(id: number | string): Promise<unknown> {
    const response = await t.query(RANKING, { id: String(id) }).expect(200);
    return response.body.errors?.[0]?.extensions?.code;
  }

  it('ranks the four activities for each of the next 7 days, best first', async () => {
    const ranking = await rank();
    // Scores from the Barcelona forecast saved on 2026-12-23 (cross-checked by hand).
    expect(summary(ranking)).toEqual([
      '2026-12-23 OUTDOOR_SIGHTSEEING=78, INDOOR_SIGHTSEEING=22, SURFING=16, SKIING=0 (Not enough snow.)',
      '2026-12-24 OUTDOOR_SIGHTSEEING=82, INDOOR_SIGHTSEEING=18, SKIING=0 (Not enough snow.), SURFING=0 (Waves too small.)',
      '2026-12-25 OUTDOOR_SIGHTSEEING=82, INDOOR_SIGHTSEEING=18, SKIING=0 (Not enough snow.), SURFING=0 (Waves too small.)',
      '2026-12-26 OUTDOOR_SIGHTSEEING=82, INDOOR_SIGHTSEEING=18, SKIING=0 (Not enough snow.), SURFING=0 (Waves too small.)',
      '2026-12-27 OUTDOOR_SIGHTSEEING=69, INDOOR_SIGHTSEEING=31, SKIING=0 (Not enough snow.), SURFING=0 (Waves too short and choppy.)',
      '2026-12-28 OUTDOOR_SIGHTSEEING=78, INDOOR_SIGHTSEEING=22, SKIING=0 (Not enough snow.), SURFING=0 (Waves too short and choppy.)',
      '2026-12-29 OUTDOOR_SIGHTSEEING=80, INDOOR_SIGHTSEEING=20, SKIING=0 (Not enough snow.), SURFING=0 (Waves too short and choppy.)',
    ]);
    expect(ranking).toMatchObject({
      locationId: String(BARCELONA_ID),
      weatherUpdatedAt: START.toISOString(),
      marineUpdatedAt: START.toISOString(),
    });
  });

  it('stores the location and forecast, and answers again from the database', async () => {
    const first = await rank();
    t.clock.advanceHours(1);
    const second = await rank();

    expect(second).toEqual(first);
    expect(t.openMeteo.calls.map((url) => url.hostname)).toEqual(
      expect.arrayContaining([
        'geocoding-api.open-meteo.com',
        'api.open-meteo.com',
        'marine-api.open-meteo.com',
      ]),
    );
    expect(t.openMeteo.calls).toHaveLength(3);

    const location = await t.prisma.location.findUniqueOrThrow({
      where: { externalId: BARCELONA_ID },
    });
    expect(location).toMatchObject({
      latitude: 41.38879,
      longitude: 2.15899,
      timezone: 'Europe/Madrid',
    });
    expect(location.seaDistanceKm).toBeCloseTo(11.56, 2);
    expect(await t.prisma.forecastHourly.count()).toBe(168);
    expect(await t.prisma.forecastDaily.count()).toBe(7);
    expect(await t.prisma.marineHourly.count()).toBe(168);
  });

  it('fetches the weather again after 6 hours and the marine forecast after 12', async () => {
    await rank();

    t.clock.advanceHours(7);
    const afterSeven = await rank();
    expect(t.openMeteo.callsTo('forecast')).toHaveLength(2);
    expect(t.openMeteo.callsTo('marine')).toHaveLength(1);
    expect(afterSeven.weatherUpdatedAt).toBe(t.clock.now().toISOString());
    expect(afterSeven.marineUpdatedAt).toBe(START.toISOString());

    t.clock.advanceHours(6);
    await rank();
    expect(t.openMeteo.callsTo('forecast')).toHaveLength(3);
    expect(t.openMeteo.callsTo('marine')).toHaveLength(2);
    // The location is only looked up the first time.
    expect(t.openMeteo.callsTo('get')).toHaveLength(1);
  });

  it('fetches again when the stored days no longer cover the next 7', async () => {
    // 21:00 in Barcelona, then 00:30 the next day: only 3.5 hours, but a new day.
    t.clock.set(new Date('2026-12-23T20:00:00Z'));
    await rank();
    t.clock.set(new Date('2026-12-23T23:30:00Z'));
    const ranking = await rank();

    expect(t.openMeteo.callsTo('forecast')).toHaveLength(2);
    expect(t.openMeteo.callsTo('marine')).toHaveLength(2);
    // The fake still answers with the forecast from the 23rd, so the 30th is missing.
    expect(ranking.days.map((day) => day.date)).toEqual([
      '2026-12-24',
      '2026-12-25',
      '2026-12-26',
      '2026-12-27',
      '2026-12-28',
      '2026-12-29',
    ]);
  });

  it('answers from the stored forecast when Open-Meteo is down', async () => {
    await rank();
    t.openMeteo.failing.set('forecast', 503);
    t.openMeteo.failing.set('marine', 503);

    // 18:00 in Barcelona: the weather is too old, but the stored days still cover the week.
    t.clock.advanceHours(7);
    const sameDay = await rank();
    expect(sameDay.days).toHaveLength(7);
    expect(sameDay.weatherUpdatedAt).toBe(START.toISOString());
    // The first fetch, then 3 attempts (the first one and 2 retries).
    expect(t.openMeteo.callsTo('forecast')).toHaveLength(4);

    t.clock.set(new Date('2026-12-26T10:00:00Z'));
    const later = await rank();
    expect(later.days.map((day) => day.date)).toEqual([
      '2026-12-26',
      '2026-12-27',
      '2026-12-28',
      '2026-12-29',
    ]);
  });

  it('fails with UPSTREAM_UNAVAILABLE when the weather forecast fails and nothing is stored', async () => {
    t.openMeteo.failing.set('forecast', 500);
    expect(await rankError(BARCELONA_ID)).toBe('UPSTREAM_UNAVAILABLE');
  });

  it('still ranks the other activities when the Marine API fails and nothing is stored', async () => {
    t.openMeteo.failing.set('marine', 503);
    const ranking = await rank();

    expect(ranking.marineUpdatedAt).toBeNull();
    expect(ranking.days).toHaveLength(7);
    expect(summary(ranking)[0]).toBe(
      '2026-12-23 OUTDOOR_SIGHTSEEING=78, INDOOR_SIGHTSEEING=22, SKIING=0 (Not enough snow.), SURFING=0 (Sea forecast not available right now.)',
    );
    for (const day of ranking.days) {
      expect(day.activities).toContainEqual({
        activity: 'SURFING',
        score: 0,
        message: 'Sea forecast not available right now.',
      });
    }

    // Nothing is stored for the sea, so the next request tries again and recovers.
    t.openMeteo.failing.delete('marine');
    const recovered = await rank();
    expect(recovered.marineUpdatedAt).toBe(START.toISOString());
    expect(summary(recovered)[0]).toBe(
      '2026-12-23 OUTDOOR_SIGHTSEEING=78, INDOOR_SIGHTSEEING=22, SURFING=16, SKIING=0 (Not enough snow.)',
    );
    // 3 failed attempts, then 1 that worked; the weather was only fetched once.
    expect(t.openMeteo.callsTo('marine')).toHaveLength(4);
    expect(t.openMeteo.callsTo('forecast')).toHaveLength(1);
  });

  it('reports LOCATION_NOT_FOUND for an id Open-Meteo does not know, without retrying', async () => {
    expect(await rankError(999999999)).toBe('LOCATION_NOT_FOUND');
    expect(t.openMeteo.callsTo('get')).toHaveLength(1);
    expect(await t.prisma.location.count()).toBe(0);
  });

  it('reports LOCATION_NOT_FOUND for a place that is not a city or town', async () => {
    const airportId = 6301730;
    t.openMeteo.places.set(airportId, {
      ...fixture('geocoding-get-barcelona'),
      id: airportId,
      feature_code: 'AIRP',
    });
    expect(await rankError(airportId)).toBe('LOCATION_NOT_FOUND');
    expect(await t.prisma.location.count()).toBe(0);
  });

  it.each(['abc', '12.5', '-3', '0', '99999999999'])(
    'rejects the id %s without calling Open-Meteo',
    async (id) => {
      expect(await rankError(id)).toBe('BAD_USER_INPUT');
      expect(t.openMeteo.calls).toHaveLength(0);
    },
  );

  it('scores surfing 0 inland, and does not call the Marine API again', async () => {
    t.openMeteo.marineResponse = fixture('marine-madrid');
    const ranking = await rank();
    for (const day of ranking.days) {
      expect(day.activities).toContainEqual({
        activity: 'SURFING',
        score: 0,
        message: 'No sea near this place.',
      });
    }
    // The empty marine rows are stored too.
    expect(await t.prisma.marineHourly.count()).toBe(168);
    t.clock.advanceHours(1);
    await rank();
    expect(t.openMeteo.callsTo('marine')).toHaveLength(1);
  });

  it('handles two first requests for the same place at the same time', async () => {
    // Neither request gets an answer until both have asked, so both save the location
    // and both refresh the forecast (docs/ADR.md: upsert, and refreshes that skip rows).
    for (const api of ['get', 'forecast', 'marine'] as const) {
      t.openMeteo.holdUntilCalls.set(api, 2);
    }
    const [first, second] = await Promise.all([rank(), rank()]);

    expect(second.days).toEqual(first.days);
    expect(t.openMeteo.callsTo('get')).toHaveLength(2);
    expect(t.openMeteo.callsTo('forecast')).toHaveLength(2);
    expect(t.openMeteo.callsTo('marine')).toHaveLength(2);
    expect(await t.prisma.location.count()).toBe(1);
    expect(await t.prisma.forecastHourly.count()).toBe(168);
    expect(await t.prisma.marineHourly.count()).toBe(168);
  });
});

describe('rate limit', () => {
  let t: TestApp;

  beforeAll(async () => {
    t = await createTestApp((config) => ({
      ...config,
      rateLimit: { ttlMs: 60_000, limit: 2 },
    }));
  });
  afterAll(() => t.close());
  beforeEach(() => t.reset());

  it('answers TOO_MANY_REQUESTS over the limit', async () => {
    const codes: unknown[] = [];
    for (let i = 0; i < 3; i++) {
      const response = await t.query(RANKING, { id: String(BARCELONA_ID) });
      codes.push(response.body.errors?.[0]?.extensions?.code ?? 'OK');
    }
    expect(codes).toEqual(['OK', 'OK', 'TOO_MANY_REQUESTS']);
  });
});
