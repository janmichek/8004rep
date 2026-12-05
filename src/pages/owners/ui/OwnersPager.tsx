import { useNavigate } from '@tanstack/react-router';
import { Pagination } from '../../../shared/ui';
import { ownersSearchFor } from './ownersSearch';

const PAGE_SIZES = [10, 25, 50, 100];

type Props = {
  slug: string;
  page: number;
  pageSize: number;
  total: number;
  hasMore: boolean;
  loading: boolean;
};

export function OwnersPager({ slug, page, pageSize, total, hasMore, loading }: Props) {
  const navigate = useNavigate();

  function go(next: number, size = pageSize) {
    void navigate({
      to: '/owners/$slug',
      params: { slug },
      search: ownersSearchFor({ page: next, pageSize: size }),
    });
  }

  return (
    <Pagination
      page={page}
      pageSize={pageSize}
      hasMore={hasMore}
      total={total}
      loading={loading}
      onPage={(next) => go(next)}
      pageSizeOptions={PAGE_SIZES}
      onPageSize={(size) => go(0, size)}
    />
  );
}
