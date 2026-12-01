import { Suspense } from 'react';

import type { Metadata } from 'next';

import { CategoriesTable, CategoriesTableSkeleton } from '@/components/admin/categories-table';
import { CreateCategoryDialog } from '@/components/admin/create-category-dialog';
import { PageHeader } from '@/components/admin/page-header';

export const metadata: Metadata = {
  title: 'Categorias',
};

export default function CategoriesPage() {
  return (
    <>
      <PageHeader title="Categorias" description="Gerencie as categorias de produtos da loja." />

      <div className="mt-4 flex items-center justify-end">
        <CreateCategoryDialog />
      </div>

      <Suspense fallback={<CategoriesTableSkeleton />}>
        <CategoriesTable />
      </Suspense>
    </>
  );
}
