import { Suspense } from 'react';

import type { Metadata } from 'next';

import { PageHeader } from '@/components/admin/page-header';

import ProductsTable from './components/products-table';
import ProductsTableSkeleton from './components/products-table-skeleton';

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
