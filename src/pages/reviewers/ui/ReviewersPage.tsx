import { useNavigate, useParams, useSearch } from '@tanstack/react-router';
import { MessagesSquare } from 'lucide-react';
import {
  useReviewers,
  useScope,
  useSort,
  type ReviewerSummary,
} from '../../../shared/lib/explorer';
import { PageHeader } from '../../../shared/ui';
import { NetworkPicker } from '../../../features/network-picker';
import { ReviewersContent } from './ReviewersContent';
import { ReviewersStatus } from './ReviewersStatus';
import { openReviewer } from './openReviewer';
import { REVIEWERS_NOTE, REVIEWER_COLUMNS, reviewerFacts } from './reviewerFacts';

const PAGE_SIZE = 25;

export function ReviewersPage() {
  const { slug } = useParams({ from: '/reviewers/$slug' });
  const search = useSearch({ from: '/reviewers/$slug' });
  const page = search.page ?? 0;
  const scope = useScope(slug);
  const directory = useReviewers(scope, page, PAGE_SIZE);
  const navigate = useNavigate();
  const rows = useSort(directory.items, REVIEWER_COLUMNS);

  const facts = directory.loaded
    ? reviewerFacts(directory.items, directory.reviews, directory.total)
    : [];

  const headers = scope.all
    ? ['Reviewer', 'Reviews', 'Agents', 'Networks', 'Avg rating', 'Flags']
    : ['Reviewer', 'Reviews', 'Agents', 'Avg rating', 'Flags'];

  function open(reviewer: ReviewerSummary, event?: { target: EventTarget | null }) {
    openReviewer(navigate, slug, reviewer, event);
  }

  function go(next: number) {
    void navigate({
      to: '/reviewers/$slug',
      params: { slug },
      search: (prev) => ({ ...prev, page: next }),
    });
  }

  return (
    <>
      <PageHeader
        title="Reviewers"
        description="Addresses that rated agents, with the flags the rules raise."
        icon={MessagesSquare}
        facts={facts}
        note={REVIEWERS_NOTE}
        loading={directory.loading && !directory.loaded}
        actions={<NetworkPicker routeName="reviewers" slug={slug} />}
      />

      <ReviewersStatus
        failed={directory.failed}
        loaded={directory.loaded}
        error={directory.error}
        headers={headers}
        onRetry={() => void directory.load()}
      />

      {!directory.error && directory.loaded ? (
        <ReviewersContent
          rows={rows.sorted}
          all={scope.all}
          page={page}
          pageSize={PAGE_SIZE}
          hasMore={directory.hasMore}
          total={directory.total}
          loading={directory.loading}
          sortState={rows.state}
          onToggle={rows.toggle}
          onOpen={open}
          onPage={go}
        />
      ) : null}
    </>
  );
}
