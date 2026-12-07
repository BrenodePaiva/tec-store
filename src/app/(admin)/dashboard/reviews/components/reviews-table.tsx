import ReviewRow from '@/app/(admin)/dashboard/reviews/components/review-row';
import ReviewsEmptyState from '@/app/(admin)/dashboard/reviews/components/reviews-empty-state';
import ReviewsFilters from '@/app/(admin)/dashboard/reviews/components/reviews-filters';
import ReviewsPagination from '@/app/(admin)/dashboard/reviews/components/reviews-pagination';
import ReviewsTableHead from '@/app/(admin)/dashboard/reviews/components/reviews-table-head';
import { Card } from '@/components/ui/card';
import { Table, TableBody, TableCaption } from '@/components/ui/table';
import { getAdminReviews, parseAdminReviewFilters } from '@/modules/reviews';

const ReviewsTable = async ({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) => {
  const params = await searchParams;
  const filters = parseAdminReviewFilters(params);

  const reviewsPage = await getAdminReviews(filters);

  const { items, total, page, pageSize, totalPages } = reviewsPage;
  const hasFilters = !!(params['q'] || params['status'] || params['rating']);

  return (
    <>
      <ReviewsFilters />

      <Card className="mt-4 py-0">
        <Table>
          <TableCaption className="sr-only">Lista de avaliações</TableCaption>
          <ReviewsTableHead />

          <TableBody>
            {items.map((review) => (
              <ReviewRow key={review.id} review={review} />
            ))}
          </TableBody>
        </Table>
      </Card>

      {total === 0 ? (
        <div className="mt-4">
          <ReviewsEmptyState hasFilters={hasFilters} />
        </div>
      ) : (
        <div className="mt-4">
          <ReviewsPagination
            page={page}
            pageSize={pageSize}
            total={total}
            totalPages={totalPages}
            searchParams={params}
          />
        </div>
      )}
    </>
  );
};

export default ReviewsTable;
