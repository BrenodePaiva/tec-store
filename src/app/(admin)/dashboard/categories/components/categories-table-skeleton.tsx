import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, TableCaption, TableBody, TableRow, TableCell } from '@/components/ui/table';

import CategoriesTableHead from './categories-table-head';

const CategoriesTableSkeleton = () => {
  return (
    <Card className="mt-4 py-0">
      <Table>
        <TableCaption className="sr-only">Carregando categorias</TableCaption>
        <CategoriesTableHead />

        <TableBody>
          {Array.from({ length: 10 }).map((_, index) => (
            <TableRow key={index}>
              <TableCell>
                <div className="flex items-center gap-3">
                  <Skeleton className="size-10 shrink-0 rounded-md" />

                  <div className="flex min-w-0 flex-col">
                    <Skeleton className="h-4 w-32" />
                    <Skeleton className="h-3 w-20" />
                  </div>
                </div>
              </TableCell>

              <TableCell>
                <Skeleton className="h-4 w-32" />
              </TableCell>

              <TableCell>
                <Skeleton className="h-4 w-10" />
              </TableCell>

              <TableCell className="w-10">
                <Skeleton className="size-7 rounded-lg" />
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </Card>
  );
};

export default CategoriesTableSkeleton;
