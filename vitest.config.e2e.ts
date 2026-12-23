import { defineConfig } from 'vitest/config';
import { testDatabaseUrl } from './test/support/test-database.js';

// Integration tests: both GraphQL queries against a real Postgres, with Open-Meteo faked.
export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    globals: true,
    root: './',
    include: ['test/**/*.e2e-spec.ts'],
    globalSetup: ['test/support/global-setup.ts'],
    // The test files share one database.
    fileParallelism: false,
    hookTimeout: 30_000,
    env: {
      NODE_ENV: 'test',
      DATABASE_URL: testDatabaseUrl(),
      OPEN_METEO_RETRY_BASE_DELAY_MS: '0',
      RATE_LIMIT_LIMIT: '1000',
    },
  },
});
