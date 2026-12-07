import ReviewsTableHead from '@/app/(admin)/dashboard/reviews/components/reviews-table-head';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, TableBody, TableCaption, TableCell, TableRow } from '@/components/ui/table';
import { ADMIN_REVIEWS_PAGE_SIZE } from '@/modules/reviews';

const ReviewsTableSkeleton = () => {
  return (
    <>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <Skeleton className="h-8 w-full flex-1 rounded-lg" />
        <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:items-center sm:gap-3">
          <Skeleton className="h-8 w-full rounded-lg sm:w-44" />
          <Skeleton className="h-8 w-full rounded-lg sm:w-40" />
        </div>
      </div>

      <Card className="mt-4 py-0">
        <Table>
          <TableCaption className="sr-only">Carregando avaliações</TableCaption>
          <ReviewsTableHead />

          <TableBody>
            {Array.from({ length: ADMIN_REVIEWS_PAGE_SIZE }).map((_, index) => (
              <TableRow key={index}>
                <TableCell className="max-w-md">
                  <div className="flex flex-col gap-2">
                    <Skeleton className="h-4 w-28" />
                    <Skeleton className="h-3 w-full max-w-72" />
                    <Skeleton className="h-3 w-40" />
                  </div>
                </TableCell>

                <TableCell className="hidden md:table-cell">
                  <div className="flex flex-col gap-2">
                    <Skeleton className="h-4 w-28" />
                    <Skeleton className="h-3 w-36" />
                  </div>
                </TableCell>

                <TableCell className="hidden sm:table-cell">
                  <Skeleton className="h-3 w-16" />
                </TableCell>

                <TableCell>
                  <Skeleton className="h-5 w-16 rounded-full" />
                </TableCell>

                <TableCell className="w-10">
                  <Skeleton className="size-7 rounded-lg" />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>

      <div className="mt-4 flex flex-col items-center justify-between gap-3 sm:flex-row">
        <Skeleton className="h-4 w-44" />

        <div className="flex items-center gap-1">
          <Skeleton className="h-7 w-24 rounded-lg" />
          <Skeleton className="size-7 rounded-lg" />
          <Skeleton className="size-7 rounded-lg" />
          <Skeleton className="size-7 rounded-lg" />
          <Skeleton className="h-7 w-24 rounded-lg" />
        </div>
      </div>
    </>
  );
};

export default ReviewsTableSkeleton;
