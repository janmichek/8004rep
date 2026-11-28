import { useNavigate } from '@tanstack/react-router';
import { Pagination } from '../../../shared/ui';
import { ownerSearchFor, type OwnerOrder, type OwnerSort } from './ownerSearch';

type Props = {
  slug: string;
  address: string;
  page: number;
  hasMore: boolean;
  total?: number | undefined;
  sort: OwnerSort | null;
  order: OwnerOrder;
};

export function OwnerPager(props: Props) {
  const navigate = useNavigate();

  function go(next: number) {
    void navigate({
      to: '/owners/$slug/$address',
      params: { slug: props.slug, address: props.address },
      search: ownerSearchFor({
        currentSort: props.sort,
        currentOrder: props.order,
        page: next,
      }),
    });
  }

  return (
    <Pagination
      page={props.page}
      pageSize={25}
      hasMore={props.hasMore}
      total={props.total}
      onPage={go}
    />
  );
}
