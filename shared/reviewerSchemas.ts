import { z } from 'zod';

import { pageQueryFields } from './pageQuery';

// Same wire address shape as `schemas.ts`; kept local so the two contract
// modules do not import each other.
const addressSchema = z.string().regex(/^0x[0-9a-fA-F]{40}$/);

const reviewerLabelSchema = z.enum(['rubber-stamp', 'single-agent', 'bulk', 'mass', 'harsh']);

/** One row of the reviewer directory; the detail page derives the full profile. */
const reviewerEntrySchema = z.object({
  address: addressSchema,
  reviews: z.number().int().min(0),
  agents: z.number().int().min(0),
  ratingAverage: z.number().nullable(),
  chainIds: z.array(z.number().int()),
  flags: z.array(reviewerLabelSchema),
});

export const reviewerPageSchema = z.object({
  items: z.array(reviewerEntrySchema),
  /** Reviewers in scope. */
  total: z.number().int().min(0),
  /** Feedback rows in scope. */
  reviews: z.number().int().min(0),
  hasMore: z.boolean(),
});

/** One entry per `/api/reviewers` query parameter. */
export const reviewerQueryFields = pageQueryFields(100);

export const reviewerQuerySchema = z.object(reviewerQueryFields);

export type ReviewerPagePayload = z.infer<typeof reviewerPageSchema>;

export type ReviewerQueryParams = z.infer<typeof reviewerQuerySchema>;
