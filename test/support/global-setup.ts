import { execFileSync } from 'node:child_process';
import { testDatabaseUrl } from './test-database.js';

/** Brings the test database up to date before any integration test runs. */
export default function setup(): void {
  execFileSync('npx', ['prisma', 'migrate', 'deploy'], {
    stdio: ['ignore', 'ignore', 'inherit'],
    env: {
      ...process.env,
      DATABASE_URL: testDatabaseUrl(),
      PRISMA_HIDE_UPDATE_MESSAGE: '1',
    },
  });
}
