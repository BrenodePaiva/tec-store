import { ChevronLeftIcon, ChevronRightIcon } from 'lucide-react';

import { ButtonLink } from '@/components/ui/button-link';

import { buildReviewHref } from './reviews-utils';

type ReviewPaginationProps = {
  slug: string;
  page: number;
  totalPages: number;
  sort?: string;
  rating?: string;
};

const ReviewPagination = ({ slug, page, totalPages, sort, rating }: ReviewPaginationProps) => {
  if (totalPages <= 1) {
    return null;
  }

  return (
    <nav aria-label="Paginação de avaliações" className="flex items-center justify-between gap-3">
      <p className="text-muted-foreground text-sm">
        Página <span className="text-foreground font-medium tabular-nums">{page}</span> de{' '}
        <span className="text-foreground font-medium tabular-nums">{totalPages}</span>
      </p>

      <div className="flex items-center gap-1">
        {page > 1 ? (
          <ButtonLink
            href={buildReviewHref(slug, {
              sort,
              rating,
              page: String(page - 1),
            })}
            variant="outline"
            size="sm"
            rel="prev"
            aria-label="Página anterior"
          >
            <ChevronLeftIcon />
            Anterior
          </ButtonLink>
        ) : (
          <ButtonLink
            href={buildReviewHref(slug, { sort, rating })}
            variant="outline"
            size="sm"
            aria-disabled="true"
            aria-label="Página anterior"
            tabIndex={-1}
            className="pointer-events-none opacity-50"
          >
            <ChevronLeftIcon />
            Anterior
          </ButtonLink>
        )}

        {page < totalPages ? (
          <ButtonLink
            href={buildReviewHref(slug, {
              sort,
              rating,
              page: String(page + 1),
            })}
            variant="outline"
            size="sm"
            rel="next"
            aria-label="Próxima página"
          >
            Próxima
            <ChevronRightIcon />
          </ButtonLink>
        ) : (
          <ButtonLink
            href={buildReviewHref(slug, { sort, rating })}
            variant="outline"
            size="sm"
            aria-disabled="true"
            aria-label="Próxima página"
            tabIndex={-1}
            className="pointer-events-none opacity-50"
          >
            Próxima
            <ChevronRightIcon />
          </ButtonLink>
        )}
      </div>
    </nav>
  );
};

export default ReviewPagination;
