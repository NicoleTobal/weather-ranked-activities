const DEFAULT_TEST_DATABASE_URL =
  'postgresql://weather:weather@localhost:5432/weather_test';

/** TEST_DATABASE_URL from the environment or .env, else the database docker-compose creates. */
export function testDatabaseUrl(): string {
  try {
    process.loadEnvFile();
  } catch {
    // No .env file.
  }
  return process.env.TEST_DATABASE_URL ?? DEFAULT_TEST_DATABASE_URL;
}
