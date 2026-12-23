import { day, hoursOfDay } from '../../test/support/forecast-builders.js';
import { Activity } from './activity.js';
import { type RankingOptions, rankDay } from './rank-day.js';

const options: RankingOptions = {
  level: 'intermediate',
  seaDistanceKm: 10,
  seaDistanceLimitKm: 25,
  daylightFallback: { startHour: 9, endHour: 16 },
};

const scoreOf = (ranking: ReturnType<typeof rankDay>, activity: Activity) =>
  ranking.activities.find((score) => score.activity === activity);

describe('rankDay', () => {
  it('orders the activities best first, with ties in alphabetical order', () => {
    // Surfing, skiing and outdoor sightseeing all score 100, indoor 0.
    expect(rankDay(day(), options)).toEqual({
      date: '2026-12-23',
      activities: [
        { activity: Activity.OUTDOOR_SIGHTSEEING, score: 100, message: null },
        { activity: Activity.SKIING, score: 100, message: null },
        { activity: Activity.SURFING, score: 100, message: null },
        { activity: Activity.INDOOR_SIGHTSEEING, score: 0, message: null },
      ],
    });
  });

  it('averages surfing and skiing over the daylight hours only', () => {
    // A storm at night is not counted; 3 of the 9 daylight hours are too windy to surf.
    const hours = hoursOfDay('2026-12-23', (localHour) => {
      if (localHour === 2) return { weatherCode: 95 };
      if (localHour >= 15 && localHour <= 17) return { windSpeedKmh: 45 };
      return {};
    });
    const ranking = rankDay(day({ hours }), options);
    expect(scoreOf(ranking, Activity.SURFING)).toEqual({
      activity: Activity.SURFING,
      score: 67,
      message: null,
    });
    // For skiing, 45 km/h is only reduced: (6 × 100 + 3 × 85) / 9 = 95.
    expect(scoreOf(ranking, Activity.SKIING)?.score).toBe(95);
    expect(scoreOf(ranking, Activity.OUTDOOR_SIGHTSEEING)?.score).toBe(100);
  });

  it('uses the fallback hours when no hour has daylight (polar night)', () => {
    const hours = hoursOfDay('2026-12-23', (localHour) => ({
      isDay: false,
      // Outside 09:00 to 16:00 every hour has a thunderstorm.
      weatherCode: localHour >= 9 && localHour <= 16 ? 0 : 95,
    }));
    const ranking = rankDay(day({ hours }), options);
    expect(scoreOf(ranking, Activity.SURFING)?.score).toBe(100);
    expect(scoreOf(ranking, Activity.OUTDOOR_SIGHTSEEING)?.score).toBe(100);
  });

  it('gives a day where every hour scored 0 the reason that applied to the most hours', () => {
    const hours = hoursOfDay('2026-12-23', (localHour) =>
      localHour <= 11 ? { weatherCode: 95 } : { marine: { waveHeightM: 0.3 } },
    );
    // 09:00 to 11:00 thunderstorm (3 hours), 12:00 to 17:00 small waves (6 hours).
    expect(scoreOf(rankDay(day({ hours }), options), Activity.SURFING)).toEqual(
      {
        activity: Activity.SURFING,
        score: 0,
        message: 'Waves too small.',
      },
    );
  });

  it('prefers the most hours over priority, and uses priority only on a tie', () => {
    // Even hours have a gale, odd hours have no snow.
    const alternating = (lastDaylightHour: number) =>
      hoursOfDay('2026-12-23', (localHour) => ({
        isDay: localHour >= 9 && localHour <= lastDaylightHour,
        ...(localHour % 2 === 0 ? { windGustsKmh: 70 } : { snowDepthM: 0 }),
      }));
    const skiingMessage = (lastDaylightHour: number) =>
      scoreOf(
        rankDay(day({ hours: alternating(lastDaylightHour) }), options),
        Activity.SKIING,
      )?.message;

    // 09:00 to 17:00: 5 hours without snow, 4 with a gale.
    expect(skiingMessage(17)).toBe('Not enough snow.');
    // 09:00 to 16:00: 4 and 4, so the gale wins because dangerous weather comes first.
    expect(skiingMessage(16)).toBe('Gale-force wind forecast.');
  });

  it('scores outdoor 0 and warns indoor sightseeing when dangerous weather is forecast', () => {
    const hours = hoursOfDay('2026-12-23', (localHour) =>
      localHour === 14 ? { weatherCode: 95 } : {},
    );
    const ranking = rankDay(day({ hours }), options);
    expect(ranking.activities).toEqual([
      {
        activity: Activity.INDOOR_SIGHTSEEING,
        score: 100,
        message: 'Dangerous weather: take care getting there.',
      },
      // One stormy hour out of nine: (8 × 100) / 9 = 89.
      { activity: Activity.SKIING, score: 89, message: null },
      { activity: Activity.SURFING, score: 89, message: null },
      {
        activity: Activity.OUTDOOR_SIGHTSEEING,
        score: 0,
        message: 'Thunderstorm forecast.',
      },
    ]);
  });

  it('scores surfing 0 for an inland place', () => {
    const hours = hoursOfDay('2026-12-23', () => ({
      marine: {
        waveHeightM: null,
        swellPeriodS: null,
        swellDirectionDeg: null,
        seaSurfaceTemperatureC: null,
      },
    }));
    expect(scoreOf(rankDay(day({ hours }), options), Activity.SURFING)).toEqual(
      {
        activity: Activity.SURFING,
        score: 0,
        message: 'No sea near this place.',
      },
    );
  });

  it('still ranks the other activities when there is no marine forecast', () => {
    const hours = hoursOfDay('2026-12-23', () => ({ marine: null }));
    expect(rankDay(day({ hours }), options).activities).toEqual([
      { activity: Activity.OUTDOOR_SIGHTSEEING, score: 100, message: null },
      { activity: Activity.SKIING, score: 100, message: null },
      { activity: Activity.INDOOR_SIGHTSEEING, score: 0, message: null },
      {
        activity: Activity.SURFING,
        score: 0,
        message: 'Sea forecast not available right now.',
      },
    ]);
  });
});
