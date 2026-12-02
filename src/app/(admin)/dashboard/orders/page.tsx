import { Suspense } from 'react';

import type { Metadata } from 'next';

import { ShoppingBagIcon } from 'lucide-react';

import { Card, CardContent } from '@/components/ui/card';
import PageHeader from '@/components/ui/page-header';
import { Skeleton } from '@/components/ui/skeleton';

import OrdersContent from './components/orders-content';

export const metadata: Metadata = {
  title: 'Pedidos',
};

export default function OrdersPage() {
  return (
    <>
      <PageHeader title="Pedidos" description="Acompanhe os pedidos realizados na loja." />

      <Suspense
        fallback={
          <Card className="flex flex-1 items-center justify-center border-dashed">
            <CardContent className="flex flex-col items-center gap-2 py-12 text-center">
              <ShoppingBagIcon className="text-muted-foreground size-8" />
              <Skeleton className="h-4 w-1/3" />
            </CardContent>
          </Card>
        }
      >
        <OrdersContent />
      </Suspense>
    </>
  );
}
