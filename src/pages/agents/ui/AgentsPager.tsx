import { useNavigate } from '@tanstack/react-router';
import { Pagination } from '../../../shared/ui';
import { buildAgentsSearch } from './agentsSearch';

type Props = {
  rated: boolean;
  page: number;
  pageSize: number;
  hasMore: boolean;
  total?: number | undefined;
  sort: 'registered' | 'score' | 'feedback' | null;
  slug: string;
  q: string;
  chain: number | undefined;
  order: 'asc' | 'desc';
};

const PAGE_SIZES = [10, 25, 50, 100];

export function AgentsPager(props: Props) {
  const navigate = useNavigate();

  if (props.rated) return null;

  function go(next: number, pageSize = props.pageSize) {
    void navigate({
      to: '/agents/$slug',
      params: { slug: props.slug },
      search: buildAgentsSearch({
        q: props.q,
        chain: props.chain,
        rated: false,
        page: next,
        pageSize,
        sort: props.sort,
        order: props.order,
      }),
    });
  }

  return (
    <Pagination
      page={props.page}
      pageSize={props.pageSize}
      hasMore={props.hasMore}
      total={props.total}
      onPage={(next) => go(next)}
      pageSizeOptions={PAGE_SIZES}
      onPageSize={(size) => go(0, size)}
    />
  );
}
