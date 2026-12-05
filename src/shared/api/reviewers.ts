import { getAddress } from 'viem';
import type { ReviewerSummary } from '@shared/reviewers';
import { reviewerPageSchema } from '@shared/schemas';
import { client, requestFailed } from './client';
import type { operations } from './schema';

export type ReviewerListQuery = NonNullable<operations['listReviewers']['parameters']['query']>;

export type ReviewerDirectoryPage = {
  items: ReviewerSummary[];
  total: number;
  reviews: number;
  hasMore: boolean;
};

export async function fetchReviewers(
  query: ReviewerListQuery = {}
): Promise<ReviewerDirectoryPage> {
  const { data, response } = await client.GET('/api/reviewers', { params: { query } });

  if (!response.ok) throw requestFailed(response);

  const directory = reviewerPageSchema.parse(data);

  return {
    items: directory.items.map((row) => ({
      address: getAddress(row.address),
      rows: row.reviews,
      agents: row.agents,
      ratingAverage: row.ratingAverage,
      labels: row.flags,
      chainIds: row.chainIds,
    })),
    total: directory.total,
    reviews: directory.reviews,
    hasMore: directory.hasMore,
  };
}
