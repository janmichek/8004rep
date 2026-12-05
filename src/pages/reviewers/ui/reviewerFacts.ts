import type { ReviewerSummary, SortColumn } from '../../../shared/lib/explorer';
import { PageHeader } from '../../../shared/ui';

type PageFact = NonNullable<Parameters<typeof PageHeader>[0]['facts']>[number];

export const REVIEWERS_NOTE =
  'Flags use the same rules as Network health; a flag is a prompt to look closer, not a verdict.';

export const REVIEWER_COLUMNS: SortColumn<ReviewerSummary>[] = [
  { key: 'reviewer', value: (reviewer) => reviewer.address.toLowerCase() },
  { key: 'reviews', value: (reviewer) => reviewer.rows, numeric: true },
  { key: 'agents', value: (reviewer) => reviewer.agents, numeric: true },
  { key: 'average', value: (reviewer) => reviewer.ratingAverage, numeric: true },
  { key: 'flags', value: (reviewer) => reviewer.labels.length, numeric: true },
];

export function reviewerFacts(
  reviewers: ReviewerSummary[],
  rowCount: number,
  total: number | undefined
): PageFact[] {
  const flagged = reviewers.filter((reviewer) => reviewer.labels.length).length;

  const facts: PageFact[] = [
    { value: (total ?? reviewers.length).toLocaleString(), label: 'reviewers' },
    { value: rowCount.toLocaleString(), label: 'feedback rows' },
  ];

  if (flagged)
    facts.push({ value: flagged.toLocaleString(), label: 'flagged in view', tone: 'warn' });

  return facts;
}
