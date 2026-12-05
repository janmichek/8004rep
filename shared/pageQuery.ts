import { z } from 'zod';

/** The shared list parameters every paginated directory accepts. */
export function pageQueryFields(maxPageSize: number) {
  return {
    env: z.enum(['mainnet', 'testnet']).optional(),
    chain: z.coerce.number().int().positive().optional(),
    /** Zero-based; the client's page cursor. */
    page: z.coerce.number().int().min(0).max(10_000).optional(),
    pageSize: z.coerce.number().int().min(1).max(maxPageSize).optional(),
  };
}
