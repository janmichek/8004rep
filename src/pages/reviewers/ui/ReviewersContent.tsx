import type { ReviewerSummary } from '../../../shared/lib/explorer';
import { Pagination } from '../../../shared/ui';
import { ReviewersTable } from './ReviewersTable';

type Props = {
  rows: ReviewerSummary[];
  all: boolean;
  page: number;
  pageSize: number;
  hasMore: boolean;
  total?: number | undefined;
  loading: boolean;
  sortState: (key: string) => 'asc' | 'desc' | null;
  onToggle: (key: string) => void;
  onOpen: (reviewer: ReviewerSummary, event?: { target: EventTarget | null }) => void;
  onPage: (page: number) => void;
};

export function ReviewersContent({
  rows,
  all,
  page,
  pageSize,
  hasMore,
  total,
  loading,
  sortState,
  onToggle,
  onOpen,
  onPage,
}: Props) {
  return (
    <>
      {rows.length === 0 ? (
        <p className="state muted">No reviewers in the loaded feedback.</p>
      ) : (
        <ReviewersTable
          rows={rows}
          all={all}
          sortState={sortState}
          onToggle={onToggle}
          onOpen={onOpen}
        />
      )}

      <Pagination
        page={page}
        pageSize={pageSize}
        hasMore={hasMore}
        total={total}
        loading={loading}
        onPage={onPage}
      />
    </>
  );
}
