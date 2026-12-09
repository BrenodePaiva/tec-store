import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { TableCaption, TableBody, TableRow, TableCell, Table } from '@/components/ui/table';
import { ADMIN_PRODUCTS_PAGE_SIZE } from '@/modules/catalog';

import ProductsTableHead from './products-table-head';

const ProductsTableSkeleton = () => {
  return (
    <>
      <div className="flex flex-col gap-3 sm:gap-4">
        {/* Busca + Adicionar (ordem invertida no mobile) */}
        <div className="flex min-w-0 flex-1 flex-col-reverse justify-between gap-2.5 sm:flex-row">
          <div className="sm:max-w-2xs">
            <Skeleton className="h-8 w-full rounded-lg" />
          </div>

          <Skeleton className="h-8 w-full rounded-lg sm:w-24" />
        </div>

        {/* Comboboxes Categoria / Status / Estoque */}
        <div className="flex w-full flex-col items-end justify-center gap-2 sm:w-auto sm:flex-row sm:gap-3">
          <div className="w-full sm:w-56">
            <Skeleton className="h-8 w-full rounded-lg" />
          </div>
          <div className="w-full sm:w-40">
            <Skeleton className="h-8 w-full rounded-lg" />
          </div>
          <div className="w-full sm:w-40">
            <Skeleton className="h-8 w-full rounded-lg" />
          </div>
        </div>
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

                    <div className="flex min-w-0 flex-col gap-1.5">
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

          <ul className="hidden items-center gap-1 sm:flex">
            <li>
              <Skeleton className="size-7 rounded-lg" />
            </li>
            <li>
              <Skeleton className="size-7 rounded-lg" />
            </li>
            <li>
              <Skeleton className="size-7 rounded-lg" />
            </li>
          </ul>

          <Skeleton className="h-7 w-28 rounded-lg sm:hidden" />

          <Skeleton className="h-7 w-24 rounded-lg" />
        </div>
      </div>
    </>
  );
};

export default ProductsTableSkeleton;
