import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from 'lucide-react';

type Props = {
  page: number;
  count: number;
  disabled: boolean;
  onPage: (next: number) => void;
};

type PageItem = { kind: 'page'; page: number } | { kind: 'gap'; key: string };

function pageItems(current: number, count: number): PageItem[] {
  if (count <= 7) {
    return Array.from({ length: count }, (_, index) => ({ kind: 'page', page: index }));
  }

  const window = new Set([0, count - 1, current - 1, current, current + 1]);

  const pages = [...window]
    .filter((page) => page >= 0 && page < count)
    .toSorted((left, right) => left - right);

  const items: PageItem[] = [];

  pages.forEach((page, index) => {
    const previous = pages[index - 1];

    if (previous !== undefined && page - previous > 1) {
      items.push({ kind: 'gap', key: `gap-${previous}-${page}` });
    }

    items.push({ kind: 'page', page });
  });

  return items;
}

export function PaginationPages({ page, count, disabled, onPage }: Props) {
  const last = count - 1;

  return (
    <div className="pagination-pages">
      <button
        type="button"
        className="pagination-step"
        aria-label="First page"
        disabled={disabled || page === 0}
        onClick={() => onPage(0)}
      >
        <ChevronsLeft size={15} aria-hidden="true" />
      </button>
      <button
        type="button"
        className="pagination-step"
        aria-label="Previous page"
        disabled={disabled || page === 0}
        onClick={() => onPage(page - 1)}
      >
        <ChevronLeft size={15} aria-hidden="true" />
      </button>
      {pageItems(page, count).map((item) =>
        item.kind === 'gap' ? (
          <span className="pagination-gap" key={item.key} aria-hidden="true">
            …
          </span>
        ) : (
          <button
            type="button"
            key={item.page}
            className={`pagination-page${item.page === page ? ' current' : ''}`}
            aria-current={item.page === page ? 'page' : undefined}
            disabled={disabled}
            onClick={() => onPage(item.page)}
          >
            {item.page + 1}
          </button>
        )
      )}
      <button
        type="button"
        className="pagination-step"
        aria-label="Next page"
        disabled={disabled || page >= last}
        onClick={() => onPage(page + 1)}
      >
        <ChevronRight size={15} aria-hidden="true" />
      </button>
      <button
        type="button"
        className="pagination-step"
        aria-label="Last page"
        disabled={disabled || page >= last}
        onClick={() => onPage(last)}
      >
        <ChevronsRight size={15} aria-hidden="true" />
      </button>
    </div>
  );
}
