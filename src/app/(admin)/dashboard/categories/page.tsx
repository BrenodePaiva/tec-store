import { Suspense } from 'react';

import type { Metadata } from 'next';

import { PlusIcon } from 'lucide-react';

import { CategoriesTable, CategoriesTableSkeleton } from '@/components/admin/categories-table';
import { PageHeader } from '@/components/admin/page-header';
import { Button } from '@/components/ui/button';

export const metadata: Metadata = {
  title: 'Categorias',
};

export default function CategoriesPage() {
  return (
    <>
      <PageHeader title="Categorias" description="Gerencie as categorias de produtos da loja." />

      <div className="mt-4 flex items-center justify-end">
        <Button type="button">
          <PlusIcon />
          Adicionar
        </Button>
      </div>

      <Suspense fallback={<CategoriesTableSkeleton />}>
        <CategoriesTable />
      </Suspense>
    </>
  );
}
