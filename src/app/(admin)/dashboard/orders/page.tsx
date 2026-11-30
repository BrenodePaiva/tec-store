import { Suspense } from 'react';

import type { Metadata } from 'next';

import { ShoppingBagIcon } from 'lucide-react';

import { AdminOrderList } from '@/components/admin/orders-list';
import { PageHeader } from '@/components/admin/page-header';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { getAdminOrders } from '@/lib/orders';

export const metadata: Metadata = {
  title: 'Pedidos',
};

async function OrdersContent() {
  const orders = await getAdminOrders();

  return (
    <div className="flex flex-col gap-8 py-8 md:py-12">
      <section className="mx-auto w-full max-w-127.5 px-4 sm:max-w-133.5 sm:px-6 md:mx-5">
        <AdminOrderList orders={orders} />
      </section>
    </div>
  );
}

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
