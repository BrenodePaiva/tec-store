import Link from 'next/link';

import { StarIcon } from 'lucide-react';

import { cn } from '@/lib/utils';
import { formatRatingAverage, type ReviewSummary } from '@/modules/reviews/domain';

import { buildReviewHref } from './reviews-utils';

type ReviewSummaryPanelProps = {
  slug: string;
  summary: ReviewSummary;
  activeRating?: number;
};

const STARS = [5, 4, 3, 2, 1] as const;

const ReviewSummaryPanel = ({ slug, summary, activeRating }: ReviewSummaryPanelProps) => {
  const hasReviews = summary.total > 0;

  return (
    <div className="bg-card ring-foreground/10 flex flex-col gap-5 rounded-xl p-5 ring-1 sm:flex-row sm:items-center sm:gap-8">
      <div className="flex min-w-36 flex-col items-center justify-center gap-1 text-center">
        <span className="text-5xl font-bold tracking-tight">
          {hasReviews ? formatRatingAverage(summary.average) : '—'}
        </span>
        <span className="text-muted-foreground text-sm">
          {hasReviews
            ? `${summary.total} ${summary.total === 1 ? 'avaliação' : 'avaliações'}`
            : 'Nenhuma avaliação'}
        </span>
        <span className="text-muted-foreground max-w-40 text-xs">
          {hasReviews ? 'Nota média dos clientes' : 'Seja o primeiro a avaliar'}
        </span>
      </div>

      <div className="flex w-full flex-col gap-2">
        {STARS.map((star) => {
          const count = summary.distribution[star];
          const percentage = summary.total === 0 ? 0 : Math.round((count / summary.total) * 100);
          const isActive = activeRating === star;

          return (
            <Link
              key={star}
              href={buildReviewHref(slug, {
                rating: isActive ? undefined : String(star),
              })}
              aria-label={`Filtrar avaliações com ${star} ${star === 1 ? 'estrela' : 'estrelas'}`}
              className={cn(
                'group grid grid-cols-[auto_1fr_2.5rem] items-center gap-2 rounded-md px-1 py-0.5 transition-colors',
                isActive ? 'bg-muted' : 'hover:bg-muted/60',
              )}
            >
              <span className="text-muted-foreground flex items-center gap-1 text-xs tabular-nums">
                {star}
                <StarIcon className="text-rating size-3 fill-current" aria-hidden="true" />
              </span>
              <span className="bg-muted h-2 overflow-hidden rounded-full">
                <span
                  className="bg-rating block h-full rounded-full transition-all"
                  style={{ width: `${percentage}%` }}
                />
              </span>
              <span className="text-muted-foreground text-right text-xs tabular-nums">{count}</span>
            </Link>
          );
        })}
      </div>
    </div>
  );
};

export default ReviewSummaryPanel;
