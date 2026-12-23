import { defineConfig } from 'vitest/config';

// Unit tests, next to the code they test. No database or network.
export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    globals: true,
    root: './',
    include: ['src/**/*.spec.ts'],
  },
});
