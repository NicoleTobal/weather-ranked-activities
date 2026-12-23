import { createTestApp, type TestApp } from './support/test-app.js';

const SEARCH = /* GraphQL */ `
  query Search($search: String!) {
    location(search: $search) {
      id
      name
      region
      subregion
      country
      countryCode
      latitude
      longitude
      timezone
      population
    }
  }
`;

describe('location', () => {
  let t: TestApp;

  beforeAll(async () => {
    t = await createTestApp();
  });
  afterAll(() => t.close());
  beforeEach(() => t.reset());

  it('returns the matching cities and towns with their GeoNames ids, without saving them', async () => {
    const response = await t
      .query(SEARCH, { search: "  L'Aquila " })
      .expect(200);

    // Open-Meteo also returned a park and an airport.
    expect(response.body).toEqual({
      data: {
        location: [
          {
            id: '3175121',
            name: 'L’Aquila',
            region: 'Abruzzo',
            subregion: "Province of L'Aquila",
            country: 'Italy',
            countryCode: 'IT',
            latitude: 42.35055,
            longitude: 13.39954,
            timezone: 'Europe/Rome',
            population: 33691,
          },
        ],
      },
    });
    expect(t.openMeteo.callsTo('search')[0]?.searchParams.get('name')).toBe(
      "L'Aquila",
    );
    expect(await t.prisma.location.count()).toBe(0);
  });

  it.each(['', 'a', ' b ', 'x'.repeat(101)])(
    'rejects the search %j without calling Open-Meteo',
    async (search) => {
      const response = await t.query(SEARCH, { search }).expect(200);
      expect(response.body.errors?.[0]?.extensions?.code).toBe(
        'BAD_USER_INPUT',
      );
      expect(t.openMeteo.calls).toHaveLength(0);
    },
  );

  it('fails with UPSTREAM_UNAVAILABLE when Open-Meteo is down, after retrying', async () => {
    t.openMeteo.failing.set('search', 502);
    const response = await t.query(SEARCH, { search: 'Barcelona' }).expect(200);
    expect(response.body.errors?.[0]).toMatchObject({
      message: 'Open-Meteo is not available right now. Please try again later.',
      extensions: { code: 'UPSTREAM_UNAVAILABLE' },
    });
    expect(t.openMeteo.callsTo('search')).toHaveLength(3);
  });
});
