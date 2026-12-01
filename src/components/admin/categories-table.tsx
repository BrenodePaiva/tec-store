import Image from 'next/image';

import { PackageIcon } from 'lucide-react';

import { CategoryRowActions } from '@/components/admin/category-row-actions';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { getAdminCategories, type AdminCategory } from '@/lib/categories';

function CategoriesTableHead() {
  return (
    <TableHeader>
      <TableRow>
        <TableHead>Categoria</TableHead>
        <TableHead>Descrição</TableHead>
        <TableHead>Produtos</TableHead>
        <TableHead className="w-10">
          <span className="sr-only">Ações</span>
        </TableHead>
      </TableRow>
    </TableHeader>
  );
}

function CategoriesEmptyState() {
  return (
    <Card className="mt-4 flex items-center justify-center border-dashed">
      <CardContent className="flex flex-col items-center gap-2 py-12 text-center">
        <PackageIcon className="text-muted-foreground size-8" />

        <p className="font-medium">Nenhuma categoria cadastrada</p>
        <p className="text-muted-foreground max-w-sm text-sm">
          As categorias cadastradas aparecerão aqui.
        </p>
      </CardContent>
    </Card>
  );
}

function CategoryRow({ category }: { category: AdminCategory }) {
  return (
    <TableRow>
      <TableCell>
        <div className="flex items-center gap-3">
          <div className="bg-muted relative flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-md">
            {category.imageUrl ? (
              <Image src={category.imageUrl} alt="" fill sizes="40px" className="object-cover" />
            ) : (
              <PackageIcon className="text-muted-foreground size-5" />
            )}
          </div>

          <div className="flex min-w-0 flex-col">
            <span className="max-w-56 truncate font-medium">{category.name}</span>
            <span className="text-muted-foreground max-w-56 truncate text-xs">{category.slug}</span>
          </div>
        </div>
      </TableCell>

      <TableCell>
        {category.description ? (
          <div className="max-w-48 truncate">{category.description}</div>
        ) : (
          <span className="text-muted-foreground text-xs">—</span>
        )}
      </TableCell>

      <TableCell className="tabular-nums">{category._count.products}</TableCell>

      <TableCell className="w-10">
        <CategoryRowActions category={category} productCount={category._count.products} />
      </TableCell>
    </TableRow>
  );
}

export async function CategoriesTable() {
  const { categories } = await getAdminCategories();

  if (categories.length === 0) {
    return <CategoriesEmptyState />;
  }

  return (
    <Card className="mt-4 py-0">
      <Table>
        <TableCaption className="sr-only">Lista de categorias</TableCaption>
        <CategoriesTableHead />

        <TableBody>
          {categories.map((category) => (
            <CategoryRow key={category.id} category={category} />
          ))}
        </TableBody>
      </Table>
    </Card>
  );
}

export function CategoriesTableSkeleton() {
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
}
