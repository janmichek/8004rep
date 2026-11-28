import { fileURLToPath } from 'node:url';

// Shared by vite.config and vitest.mutate.config. Vite's tsconfigPaths does not
// apply TypeScript 7 path mappings, so these mirror tsconfig.json.
export const root = fileURLToPath(new URL('..', import.meta.url));

export const alias = {
  '@server': fileURLToPath(new URL('../server', import.meta.url)),
  '@shared': fileURLToPath(new URL('../shared', import.meta.url)),
  '@test': fileURLToPath(new URL('../test', import.meta.url)),
};
