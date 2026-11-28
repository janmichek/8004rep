import { PaginationPages } from './PaginationPages';
import { SelectMenu } from './SelectMenu';

type Props = {
  page: number;
  hasMore: boolean;
  total?: number | undefined;
  pageSize: number;
  loading?: boolean | undefined;
  onPage: (next: number) => void;
  pageSizeOptions?: number[] | undefined;
  onPageSize?: ((size: number) => void) | undefined;
};

function pageCountOf(page: number, hasMore: boolean, total: number | undefined, size: number) {
  if (total !== undefined) return Math.ceil(total / size);

  return hasMore ? page + 2 : page + 1;
}

function rangeLabel(page: number, total: number | undefined, pageSize: number): string {
  if (total === undefined) return `Page ${page + 1}`;

  const from = total === 0 ? 0 : page * pageSize + 1;
  const to = Math.min(total, (page + 1) * pageSize);

  return `${from.toLocaleString()}–${to.toLocaleString()} of ${total.toLocaleString()}`;
}

/**
 * Floating table pagination: first/last, a page window with ellipses, and an
 * optional page-size switch. Sticks to the bottom of the viewport so a long
 * table never strands the reader at the end of a page.
 */
export function Pagination({
  page,
  hasMore,
  total,
  pageSize,
  loading,
  onPage,
  pageSizeOptions,
  onPageSize,
}: Props) {
  const count = pageCountOf(page, hasMore, total, pageSize);

  if (count <= 0) return null;

  return (
    <div className={`pagination-dock${count <= 1 ? ' single' : ''}`}>
      <nav className="pagination" aria-label="Pagination">
        <span className="pagination-range">{rangeLabel(page, total, pageSize)}</span>
        <PaginationPages page={page} count={count} disabled={loading === true} onPage={onPage} />
        {pageSizeOptions && onPageSize ? (
          <div className="pagination-size">
            <span>Rows</span>
            <SelectMenu
              compact
              label="Rows per page"
              value={String(pageSize)}
              options={pageSizeOptions.map((size) => ({
                value: String(size),
                label: String(size),
              }))}
              onChange={(value) => onPageSize(Number(value))}
            />
          </div>
        ) : null}
      </nav>
    </div>
  );
}
