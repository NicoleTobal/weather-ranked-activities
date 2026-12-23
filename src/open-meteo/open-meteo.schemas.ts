import { z } from 'zod';

// Shapes of the Open-Meteo responses this service reads (docs/ADR.md, "Security":
// responses should match the types defined in their docs). Units are checked too,
// because a different unit would not fail anywhere else: it would silently skew scores.

const localDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const localDateTime = z.string().regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/);
const values = z.array(z.number());
/** Marine values are null for inland places. */
const nullableValues = z.array(z.number().nullable());

type Columns = { time: readonly unknown[] } & Record<
  string,
  readonly unknown[]
>;
type Rows<T extends Columns> = Array<{ [K in keyof T]: T[K][number] }>;

function hasOneValuePerTimeStep(columns: Columns): boolean {
  return Object.values(columns).every(
    (column) => column.length === columns.time.length,
  );
}

/** Open-Meteo returns one array per variable; this turns them into one object per time step. */
function toRows<T extends Columns>(columns: T): Rows<T> {
  const entries = Object.entries(columns);
  return columns.time.map((_, index) =>
    Object.fromEntries(entries.map(([key, column]) => [key, column[index]])),
  ) as Rows<T>;
}

const sameLengthMessage = {
  message: 'every variable must have one value per time step',
};

// Geocoding API: https://open-meteo.com/en/docs/geocoding-api

export const geocodingPlaceSchema = z.object({
  id: z.number().int(),
  name: z.string(),
  latitude: z.number(),
  longitude: z.number(),
  feature_code: z.string().optional(),
  timezone: z.string().optional(),
  country_code: z.string().optional(),
  country: z.string().optional(),
  admin1: z.string().optional(),
  admin2: z.string().optional(),
  population: z.number().int().optional(),
});
export type GeocodingPlace = z.output<typeof geocodingPlaceSchema>;

/** `results` is left out when nothing matches. */
export const geocodingSearchSchema = z.object({
  results: z.array(geocodingPlaceSchema).optional(),
});

// Weather Forecast API: https://open-meteo.com/en/docs

export const hourlyWeatherColumns = z.object({
  time: z.array(localDateTime),
  is_day: z.array(z.union([z.literal(0), z.literal(1)])),
  weather_code: z.array(z.number().int()),
  temperature_2m: values,
  snow_depth: values,
  wind_speed_10m: values,
  wind_direction_10m: values,
  wind_gusts_10m: values,
});

export const dailyWeatherColumns = z.object({
  time: z.array(localDate),
  apparent_temperature_max: values,
  cloud_cover_mean: values,
  precipitation_sum: values,
  wind_speed_10m_mean: values,
});

export const weatherResponseSchema = z.object({
  hourly_units: z.object({
    temperature_2m: z.literal('°C'),
    snow_depth: z.literal('m'),
    wind_speed_10m: z.literal('km/h'),
    wind_gusts_10m: z.literal('km/h'),
  }),
  hourly: hourlyWeatherColumns
    .refine(hasOneValuePerTimeStep, sameLengthMessage)
    .transform(toRows),
  daily_units: z.object({
    apparent_temperature_max: z.literal('°C'),
    precipitation_sum: z.literal('mm'),
    wind_speed_10m_mean: z.literal('km/h'),
  }),
  daily: dailyWeatherColumns
    .refine(hasOneValuePerTimeStep, sameLengthMessage)
    .transform(toRows),
});
export type WeatherResponse = z.output<typeof weatherResponseSchema>;

// Marine Forecast API: https://open-meteo.com/en/docs/marine-weather-api

export const hourlyMarineColumns = z.object({
  time: z.array(localDateTime),
  wave_height: nullableValues,
  swell_wave_period: nullableValues,
  swell_wave_direction: nullableValues,
  sea_surface_temperature: nullableValues,
});

export const marineResponseSchema = z.object({
  /** Coordinates of the sea cell the forecast comes from, not the ones requested. */
  latitude: z.number(),
  longitude: z.number(),
  hourly_units: z.object({
    wave_height: z.literal('m'),
    swell_wave_period: z.literal('s'),
    sea_surface_temperature: z.literal('°C'),
  }),
  hourly: hourlyMarineColumns
    .refine(hasOneValuePerTimeStep, sameLengthMessage)
    .transform(toRows),
});
export type MarineResponse = z.output<typeof marineResponseSchema>;

/** The variables to request: every column of a schema except `time`. */
export function variablesOf(columns: z.ZodObject): string {
  return Object.keys(columns.shape)
    .filter((key) => key !== 'time')
    .join(',');
}
