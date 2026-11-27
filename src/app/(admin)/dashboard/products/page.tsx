import { Suspense } from 'react';

import type { Metadata } from 'next';

import { PageHeader } from '@/components/admin/page-header';
import { ProductsTable, ProductsTableSkeleton } from '@/components/admin/products-table';

export const metadata: Metadata = {
  title: 'Produtos',
};

export default function ProductsPage({ searchParams }: PageProps<'/dashboard/products'>) {
  return (
    <>
      <PageHeader title="Produtos" description="Gerencie o catálogo de produtos da loja." />

      <Suspense fallback={<ProductsTableSkeleton />}>
        <ProductsTable searchParams={searchParams} />
      </Suspense>
    </>
  );
}
