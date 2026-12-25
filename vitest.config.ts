import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    // the randomized specs take several times longer when every core is busy
    testTimeout: 30_000,
    include: ['packages/**/*.spec.ts'],
    exclude: ['node_modules', 'build', 'dist'],
  },
});
