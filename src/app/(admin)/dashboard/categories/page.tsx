import { Suspense } from 'react';

import type { Metadata } from 'next';

import { CategoriesTable, CategoriesTableSkeleton } from '@/components/admin/categories-table';
import { PageHeader } from '@/components/admin/page-header';
import { UpsertCategoryDialog } from '@/components/admin/upsert-category-dialog';

export const metadata: Metadata = {
  title: 'Categorias',
};

export default function CategoriesPage() {
  return (
    <>
      <PageHeader title="Categorias" description="Gerencie as categorias de produtos da loja." />

      <div className="mt-4 flex items-center justify-end">
        <UpsertCategoryDialog />
      </div>

      <Suspense fallback={<CategoriesTableSkeleton />}>
        <CategoriesTable />
      </Suspense>
    </>
  );
}
