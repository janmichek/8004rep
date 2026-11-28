import { defineConfig, mergeConfig } from 'vitest/config';
import base from './vite.config';

// Lean runner for `bun run test:mutate`: only suites that can kill mutants in the
// Stryker mutate globs. Skips React/UI/scripts tests and the heavy DB integration suite.
export default mergeConfig(
  base,
  defineConfig({
    test: {
      include: [
        'shared/reputation/**/*.test.ts',
        'server/indexer/**/*.test.ts',
        'server/db/**/*.test.ts',
      ],
      exclude: ['**/node_modules/**', 'server/db/integration.test.ts'],
      environment: 'node',
    },
  })
);
