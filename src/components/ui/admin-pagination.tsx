import { ChevronLeftIcon, ChevronRightIcon } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { ButtonLink } from '@/components/ui/button-link';

type SearchParams = Record<string, string | string[] | undefined>;

type AdminPaginationProps = {
  basePath: string;
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
  searchParams: SearchParams;
  item: { singular: string; plural: string };
};

const ELLIPSIS = 'ellipsis';

function buildPageHref(page: number, basePath: string, searchParams: SearchParams) {
  const params = new URLSearchParams();

  for (const [key, value] of Object.entries(searchParams)) {
    if (key === 'page' || value === undefined) {
      continue;
    }

    if (Array.isArray(value)) {
      value.forEach((item) => params.append(key, item));
    } else {
      params.set(key, value);
    }
  }

  if (page > 1) {
    params.set('page', String(page));
  }

  const query = params.toString();

  return query ? `${basePath}?${query}` : basePath;
}

function getPageItems(page: number, totalPages: number): Array<number | typeof ELLIPSIS> {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, index) => index + 1);
  }

  const items: Array<number | typeof ELLIPSIS> = [1];
  let start = Math.max(2, page - 1);
  let end = Math.min(totalPages - 1, page + 1);

  // Keep a consistent window of numbers near the first and last pages.
  if (page <= 4) {
    start = 2;
    end = Math.min(totalPages - 1, 5);
  }

  if (page >= totalPages - 3) {
    start = Math.max(2, totalPages - 4);
    end = totalPages - 1;
  }

  if (start > 2) {
    items.push(ELLIPSIS);
  }

  for (let current = start; current <= end; current += 1) {
    items.push(current);
  }

  if (end < totalPages - 1) {
    items.push(ELLIPSIS);
  }

  items.push(totalPages);

  return items;
}

const AdminPagination = ({
  basePath,
  page,
  pageSize,
  total,
  totalPages,
  searchParams,
  item,
}: AdminPaginationProps) => {
  const firstItem = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const lastItem = Math.min(page * pageSize, total);
  const hasPrevious = page > 1;
  const hasNext = page < totalPages;

  return (
    <div className="flex flex-col items-center justify-between gap-3 sm:flex-row">
      <p className="text-muted-foreground text-sm">
        Mostrando{' '}
        <span className="text-foreground font-medium tabular-nums">
          {firstItem}–{lastItem}
        </span>{' '}
        de <span className="text-foreground font-medium tabular-nums">{total}</span>{' '}
        {total === 1 ? item.singular : item.plural}
      </p>

      <nav aria-label="Paginação" className="flex items-center gap-1">
        {hasPrevious ? (
          <ButtonLink
            href={buildPageHref(page - 1, basePath, searchParams)}
            variant="ghost"
            size="sm"
            rel="prev"
            aria-label="Página anterior"
          >
            <ChevronLeftIcon />
            <span className="hidden sm:inline">Anterior</span>
          </ButtonLink>
        ) : (
          <Button variant="ghost" size="sm" disabled aria-label="Página anterior">
            <ChevronLeftIcon />
            <span className="hidden sm:inline">Anterior</span>
          </Button>
        )}

        <ul className="hidden items-center gap-1 sm:flex">
          {getPageItems(page, totalPages).map((pageItem, index) =>
            pageItem === ELLIPSIS ? (
              <li
                key={`ellipsis-${index}`}
                aria-hidden
                className="text-muted-foreground flex size-7 items-center justify-center text-sm"
              >
                …
              </li>
            ) : (
              <li key={pageItem}>
                <ButtonLink
                  href={buildPageHref(pageItem, basePath, searchParams)}
                  variant={pageItem === page ? 'default' : 'ghost'}
                  size="icon-sm"
                  aria-label={`Página ${pageItem}`}
                  aria-current={pageItem === page ? 'page' : undefined}
                  className="tabular-nums"
                >
                  {pageItem}
                </ButtonLink>
              </li>
            ),
          )}
        </ul>

        <span className="px-1 text-sm tabular-nums sm:hidden" aria-live="polite">
          Página {page} de {totalPages}
        </span>

        {hasNext ? (
          <ButtonLink
            href={buildPageHref(page + 1, basePath, searchParams)}
            variant="ghost"
            size="sm"
            rel="next"
            aria-label="Próxima página"
          >
            <span className="hidden sm:inline">Próxima</span>
            <ChevronRightIcon />
          </ButtonLink>
        ) : (
          <Button variant="ghost" size="sm" disabled aria-label="Próxima página">
            <span className="hidden sm:inline">Próxima</span>
            <ChevronRightIcon />
          </Button>
        )}
      </nav>
    </div>
  );
};

export default AdminPagination;
