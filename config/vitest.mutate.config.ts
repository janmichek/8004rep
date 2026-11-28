import { defineConfig } from 'vitest/config';
import { alias, root } from './vite.paths';

// Lean runner for `bun run test:mutate`: only suites that can kill mutants in the
// Stryker mutate globs. Skips React/UI/scripts tests and the heavy DB integration suite.
// Standalone (not mergeConfig): Vite concatenates `test.include` arrays on merge,
// which would reintroduce happy-dom UI suites under `environment: 'node'`.
export default defineConfig({
  root,
  resolve: { alias },
  test: {
    include: [
      'shared/reputation/**/*.test.ts',
      'server/indexer/**/*.test.ts',
      'server/db/**/*.test.ts',
    ],
    exclude: ['**/node_modules/**', 'server/db/integration.test.ts'],
    unstubGlobals: true,
    environment: 'node',
  },
});
