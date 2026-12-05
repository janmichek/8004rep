import type { OwnerEntry } from '../../../shared/lib/explorer';
import { TableSkeleton } from '../../../shared/ui';
import { OwnersPager } from './OwnersPager';
import { OwnersTable } from './OwnersTable';

type Props = {
  owners: OwnerEntry[] | undefined;
  loading: boolean;
  error: string | undefined;
  headers: string[];
  slug: string;
  showNetworks: boolean;
  indexed: boolean;
  page: number;
  pageSize: number;
  total: number | undefined;
  hasMore: boolean;
  onRetry: () => void;
};

function emptyMessage(indexed: boolean, page: number): string {
  if (!indexed) return 'No owners found in the newest agents.';

  if (page > 0) return 'No owners on this page.';

  return 'No owners found in the indexed agents.';
}

export function OwnersResults({
  owners,
  loading,
  error,
  headers,
  slug,
  showNetworks,
  indexed,
  page,
  pageSize,
  total,
  hasMore,
  onRetry,
}: Props) {
  if (error) {
    return (
      <p className="notice">
        Could not load agents: {error}{' '}
        <button type="button" onClick={onRetry}>
          Retry
        </button>
      </p>
    );
  }

  if (loading || !owners) {
    return (
      <TableSkeleton
        label="Loading owners"
        headers={headers}
        numeric={['Agents', 'Newest agent']}
      />
    );
  }

  const pager =
    indexed && total !== undefined ? (
      <OwnersPager
        slug={slug}
        page={page}
        pageSize={pageSize}
        total={total}
        hasMore={hasMore}
        loading={loading}
      />
    ) : null;

  if (owners.length === 0) {
    return (
      <div className="table-zone">
        <p className="state muted">{emptyMessage(indexed, page)}</p>
        {pager}
      </div>
    );
  }

  return (
    <div className="table-zone">
      <OwnersTable owners={owners} slug={slug} showNetworks={showNetworks} />
      {pager}
    </div>
  );
}
