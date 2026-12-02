import { Suspense } from 'react';

import { type Metadata } from 'next';

import UpsertCategoryDialog from '@/app/(admin)/dashboard/categories/components/upsert-category-dialog';
import PageHeader from '@/components/ui/page-header';

import CategoriesTable from './components/categories-table';
import CategoriesTableSkeleton from './components/categories-table-skeleton';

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
