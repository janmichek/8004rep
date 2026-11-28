import { defineConfig } from 'vitest/config';
import { alias, root } from './vite.paths';

// Lean runner for `bun run test:mutate`: every server/shared unit+integration
// suite that can kill mutants in the Stryker globs. Still skips React/UI tests
// (those need happy-dom and cannot cover the mutate surface).
// Standalone (not mergeConfig): Vite concatenates `test.include` arrays on merge,
// which would reintroduce UI suites under `environment: 'node'`.
export default defineConfig({
  root,
  resolve: { alias },
  test: {
    include: ['shared/**/*.test.ts', 'server/**/*.test.ts'],
    exclude: ['**/node_modules/**'],
    unstubGlobals: true,
    environment: 'node',
  },
});
