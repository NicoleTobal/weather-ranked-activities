import { z } from 'zod';

export const APP_CONFIG = Symbol('APP_CONFIG');

export interface AppConfig {
  nodeEnv: 'development' | 'production' | 'test';
  port: number;
  databaseUrl: string;
  ranking: {
    /** Surfing scores 0 when the marine forecast comes from a point farther than this. */
    seaDistanceLimitKm: number;
    /** Hours used as daylight when Open-Meteo marks none (polar night). Both ends included. */
    daylightFallback: { startHour: number; endHour: number };
  };
  refresh: {
    weatherMaxAgeHours: number;
    marineMaxAgeHours: number;
  };
  openMeteo: {
    timeoutMs: number;
    maxRetries: number;
    retryBaseDelayMs: number;
  };
  rateLimit: {
    ttlMs: number;
    limit: number;
  };
}

const hour = z.coerce.number().int().min(0).max(23);

const envSchema = z
  .object({
    NODE_ENV: z
      .enum(['development', 'production', 'test'])
      .default('development'),
    PORT: z.coerce.number().int().positive().default(3000),
    DATABASE_URL: z.string().min(1),
    SEA_DISTANCE_LIMIT_KM: z.coerce.number().positive().default(25),
    DAYLIGHT_FALLBACK_START_HOUR: hour.default(9),
    DAYLIGHT_FALLBACK_END_HOUR: hour.default(16),
    WEATHER_MAX_AGE_HOURS: z.coerce.number().positive().default(6),
    MARINE_MAX_AGE_HOURS: z.coerce.number().positive().default(12),
    OPEN_METEO_TIMEOUT_MS: z.coerce.number().int().positive().default(5000),
    OPEN_METEO_MAX_RETRIES: z.coerce.number().int().min(0).default(2),
    OPEN_METEO_RETRY_BASE_DELAY_MS: z.coerce.number().int().min(0).default(300),
    RATE_LIMIT_TTL_MS: z.coerce.number().int().positive().default(60_000),
    RATE_LIMIT_LIMIT: z.coerce.number().int().positive().default(60),
  })
  .refine(
    (env) => env.DAYLIGHT_FALLBACK_START_HOUR <= env.DAYLIGHT_FALLBACK_END_HOUR,
    {
      message: 'must not be after DAYLIGHT_FALLBACK_END_HOUR',
      path: ['DAYLIGHT_FALLBACK_START_HOUR'],
    },
  );

/** Reads and validates the configuration once, at startup, so a bad value fails fast. */
export function loadConfig(env: NodeJS.ProcessEnv = process.env): AppConfig {
  const parsed = envSchema.safeParse(env);
  if (!parsed.success) {
    throw new Error(
      `Invalid environment configuration:\n${z.prettifyError(parsed.error)}`,
    );
  }
  const e = parsed.data;
  return {
    nodeEnv: e.NODE_ENV,
    port: e.PORT,
    databaseUrl: e.DATABASE_URL,
    ranking: {
      seaDistanceLimitKm: e.SEA_DISTANCE_LIMIT_KM,
      daylightFallback: {
        startHour: e.DAYLIGHT_FALLBACK_START_HOUR,
        endHour: e.DAYLIGHT_FALLBACK_END_HOUR,
      },
    },
    refresh: {
      weatherMaxAgeHours: e.WEATHER_MAX_AGE_HOURS,
      marineMaxAgeHours: e.MARINE_MAX_AGE_HOURS,
    },
    openMeteo: {
      timeoutMs: e.OPEN_METEO_TIMEOUT_MS,
      maxRetries: e.OPEN_METEO_MAX_RETRIES,
      retryBaseDelayMs: e.OPEN_METEO_RETRY_BASE_DELAY_MS,
    },
    rateLimit: { ttlMs: e.RATE_LIMIT_TTL_MS, limit: e.RATE_LIMIT_LIMIT },
  };
}
