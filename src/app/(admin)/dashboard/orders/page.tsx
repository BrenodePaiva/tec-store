import { Suspense } from 'react';

import type { Metadata } from 'next';

import PageHeader from '@/components/ui/page-header';

import OrdersContent from './components/orders-content';
import OrdersSkeleton from './components/orders-skeleton';

export const metadata: Metadata = {
  title: 'Pedidos',
};

export default function OrdersPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return (
    <>
      <PageHeader title="Pedidos" description="Acompanhe os pedidos realizados na loja." />

      <Suspense fallback={<OrdersSkeleton />}>
        <OrdersContent searchParams={searchParams} />
      </Suspense>
    </>
  );
}
