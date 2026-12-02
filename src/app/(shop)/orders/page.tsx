import { Suspense } from 'react';

import type { Metadata } from 'next';

import OrdersContent from './components/orders-content';
import OrdersSkeleton from './components/orders-skeleton';

export async function generateMetadata(): Promise<Metadata> {
  return {
    title: 'Meus pedidos | FSW Store',
  };
}

export default function OrdersPage() {
  return (
    <Suspense fallback={<OrdersSkeleton />}>
      <OrdersContent />
    </Suspense>
  );
}
