import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { TableCaption, TableBody, TableRow, TableCell, Table } from '@/components/ui/table';
import { ADMIN_PRODUCTS_PAGE_SIZE } from '@/modules/catalog';

import ProductsTableHead from './products-table-head';

const ProductsTableSkeleton = () => {
  return (
    <>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:gap-4">
        <div className="min-w-0 flex-1">
          <div className="relative">
            <div className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2">
              <Skeleton className="size-4 rounded" />
            </div>
            <Skeleton className="h-8 rounded-lg pr-9 pl-9" />
          </div>
        </div>

        <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:items-end sm:gap-3">
          <Skeleton className="h-8 w-full rounded-lg" />
          <Skeleton className="h-8 w-36 rounded-lg" />
          <Skeleton className="h-8 w-36 rounded-lg" />
        </div>

        <Skeleton className="h-8 w-28 self-end rounded-lg sm:self-auto" />
      </div>

      <Card className="mt-4 py-0">
        <Table>
          <TableCaption className="sr-only">Carregando produtos</TableCaption>
          <ProductsTableHead />

          <TableBody>
            {Array.from({ length: ADMIN_PRODUCTS_PAGE_SIZE }).map((_, index) => (
              <TableRow key={index}>
                <TableCell>
                  <div className="flex items-center gap-3">
                    <Skeleton className="size-10 shrink-0 rounded-md" />

                    <div className="flex flex-col gap-1.5">
                      <Skeleton className="h-4 w-32" />
                      <Skeleton className="h-3 w-20" />
                    </div>
                  </div>
                </TableCell>

                <TableCell className="hidden md:table-cell">
                  <Skeleton className="h-4 w-20" />
                </TableCell>

                <TableCell>
                  <Skeleton className="h-4 w-16" />
                </TableCell>

                <TableCell>
                  <Skeleton className="h-4 w-10" />
                </TableCell>

                <TableCell>
                  <Skeleton className="h-5 w-14 rounded-full" />
                </TableCell>

                <TableCell className="w-10">
                  <Skeleton className="size-7 rounded-lg" />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>

      <div className="flex flex-col items-center justify-between gap-3 sm:flex-row">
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

export default ProductsTableSkeleton;
