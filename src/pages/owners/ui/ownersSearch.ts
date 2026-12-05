import { z } from 'zod';

const OWNERS_PAGE_SIZE = 25;

export const ownersSearchSchema = z.object({
  page: z.coerce.number().int().min(1).optional(),
  pageSize: z.coerce.number().int().min(10).max(100).optional(),
});

export type OwnersSearch = z.infer<typeof ownersSearchSchema>;

/** URL pages are one-based; React Query and the API page from zero. */
export function ownersPage(value: number | undefined): number {
  return Math.max(0, Math.trunc(Number(value) || 1) - 1);
}

export function ownersPageSize(value: number | undefined): number {
  return value ?? OWNERS_PAGE_SIZE;
}

/** Query for a page/size change: omits defaults, so URLs stay short. */
export function ownersSearchFor(input: { page: number; pageSize: number }): OwnersSearch {
  const search: OwnersSearch = {};

  if (input.page > 0) search.page = input.page + 1;

  if (input.pageSize !== OWNERS_PAGE_SIZE) search.pageSize = input.pageSize;

  return search;
}
