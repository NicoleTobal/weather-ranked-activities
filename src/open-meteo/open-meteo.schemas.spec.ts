import { fixture } from '../../test/support/fake-open-meteo.js';
import {
  marineResponseSchema,
  weatherResponseSchema,
} from './open-meteo.schemas.js';

describe('Open-Meteo response schemas', () => {
  it('turn a real weather response into one row per hour and per day', () => {
    const weather = weatherResponseSchema.parse(fixture('forecast-barcelona'));
    expect(weather.hourly).toHaveLength(168);
    expect(weather.hourly[0]).toEqual({
      time: '2026-12-23T00:00',
      is_day: 0,
      weather_code: 0,
      temperature_2m: 6.8,
      snow_depth: 0,
      wind_speed_10m: 5.6,
      wind_direction_10m: 345,
      wind_gusts_10m: 15.8,
    });
    expect(weather.daily.map((day) => day.time)).toEqual([
      '2026-12-23',
      '2026-12-24',
      '2026-12-25',
      '2026-12-26',
      '2026-12-27',
      '2026-12-28',
      '2026-12-29',
    ]);
  });

  it('accept the empty marine values of an inland place', () => {
    const marine = marineResponseSchema.parse(fixture('marine-madrid'));
    expect(marine.hourly).toHaveLength(168);
    expect(marine.hourly[0]).toEqual({
      time: '2026-12-23T00:00',
      wave_height: null,
      swell_wave_period: null,
      swell_wave_direction: null,
      sea_surface_temperature: null,
    });
  });

  it('reject variables without one value per time step', () => {
    const response = fixture('marine-barcelona') as {
      hourly: Record<string, unknown[]>;
    };
    response.hourly.wave_height = response.hourly.wave_height?.slice(1) ?? [];
    expect(marineResponseSchema.safeParse(response).success).toBe(false);
  });

  it('reject a unit other than the one requested', () => {
    const response = fixture('forecast-barcelona') as {
      hourly_units: Record<string, string>;
    };
    response.hourly_units.snow_depth = 'cm';
    expect(weatherResponseSchema.safeParse(response).success).toBe(false);
  });

  it('reject a missing weather value', () => {
    const response = fixture('forecast-barcelona') as {
      hourly: Record<string, unknown[]>;
    };
    response.hourly.temperature_2m?.splice(5, 1, null);
    expect(weatherResponseSchema.safeParse(response).success).toBe(false);
  });
});
