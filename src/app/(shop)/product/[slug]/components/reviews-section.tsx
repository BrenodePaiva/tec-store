import Link from 'next/link';

import { getProductReviewSummary, getProductReviews } from '@/app/_queries/reviews';
import { ButtonLink } from '@/components/ui/button-link';
import { Card } from '@/components/ui/card';
import { getSession } from '@/lib/auth-guard';
import { getHelpfulReviewIds, getReviewViewerState, parseReviewFilters } from '@/modules/reviews';

import ReviewComposer from './review-composer';
import ReviewFilters from './review-filters';
import ReviewList from './review-list';
import ReviewPagination from './review-pagination';
import ReviewSummaryPanel from './review-summary';
import { buildReviewHref } from './reviews-utils';

type ReviewsSectionProps = {
  productId: string;
  productSlug: string;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

const ReviewsSection = async ({ productId, productSlug, searchParams }: ReviewsSectionProps) => {
  const [params, session] = await Promise.all([searchParams, getSession()]);
  const filters = parseReviewFilters(params);
  const userId = session?.user.id ?? null;

  const [summary, reviews, viewerState] = await Promise.all([
    getProductReviewSummary(productId),
    getProductReviews(productId, filters),
    userId
      ? getReviewViewerState({ productId, userId })
      : Promise.resolve({ hasPurchased: false, review: null }),
  ]);

  const helpfulReviewIds =
    userId && reviews.items.length > 0
      ? await getHelpfulReviewIds(
          userId,
          reviews.items.map((review) => review.id),
        )
      : [];

  const hasActiveFilters = filters.rating !== undefined || filters.sort !== 'recent';

  return (
    <section
      id="avaliacoes"
      className="mx-auto flex w-full max-w-6xl scroll-mt-24 flex-col gap-4 px-4 sm:px-6"
    >
      <div className="flex flex-col gap-1">
        <h2 className="text-2xl font-bold md:text-3xl">Avaliações</h2>
        <p className="text-muted-foreground text-sm">
          {summary.total === 0
            ? 'Opiniões de clientes que compraram este produto.'
            : `${summary.total} ${summary.total === 1 ? 'cliente avaliou' : 'clientes avaliaram'} este produto.`}
        </p>
      </div>

      <ReviewSummaryPanel slug={productSlug} summary={summary} activeRating={filters.rating} />

      <ReviewComposer
        key={
          viewerState.review
            ? `${viewerState.review.id}:${viewerState.review.updatedAt.getTime()}`
            : 'new-review'
        }
        productId={productId}
        productSlug={productSlug}
        isAuthenticated={Boolean(userId)}
        hasPurchased={viewerState.hasPurchased}
        review={viewerState.review}
      />

      {summary.total > 0 && (
        <>
          <ReviewFilters />

          {reviews.items.length === 0 ? (
            <Card className="flex flex-col items-start gap-2 p-5">
              <p className="text-sm font-medium">Nenhuma avaliação encontrada com esses filtros.</p>
              <p className="text-muted-foreground text-sm">
                Tente outra nota ou volte para ver todas as avaliações.
              </p>
              <ButtonLink
                href={buildReviewHref(productSlug, {})}
                variant="outline"
                size="sm"
                className="mt-1"
              >
                Limpar filtros
              </ButtonLink>
            </Card>
          ) : (
            <>
              <ReviewList
                reviews={reviews.items}
                productSlug={productSlug}
                currentUserId={userId}
                helpfulReviewIds={helpfulReviewIds}
              />

              <ReviewPagination
                slug={productSlug}
                page={reviews.page}
                totalPages={reviews.totalPages}
                sort={filters.sort === 'recent' ? undefined : filters.sort}
                rating={filters.rating ? String(filters.rating) : undefined}
              />
            </>
          )}
        </>
      )}

      {summary.total === 0 && hasActiveFilters && (
        <p className="text-muted-foreground text-sm">
          Nenhuma avaliação encontrada.{' '}
          <Link href={buildReviewHref(productSlug, {})}>Limpar filtros</Link>
        </p>
      )}
    </section>
  );
};

export default ReviewsSection;
