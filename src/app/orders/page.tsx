import { Suspense } from 'react';

import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';

import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@/components/ui/breadcrumb';
import { getUserOrders } from '@/lib/orders';

import { OrderList } from './components/order-list';
import { OrdersSkeleton } from './components/orders-skeleton';

export async function generateMetadata(): Promise<Metadata> {
  return {
    title: 'Meus pedidos | FSW Store',
  };
}

async function OrdersContent() {
  const orders = await getUserOrders();
  if (orders === null) {
    redirect('/');
  }

  return (
    <div className="flex flex-col gap-8 py-8 md:py-12">
      <header className="mx-auto w-full max-w-6xl px-4 sm:px-6">
        <Breadcrumb aria-label="Trilha de navegação" className="mb-2">
          <BreadcrumbList>
            <BreadcrumbItem>
              <BreadcrumbLink render={<Link href="/" />}>Início</BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbPage className="font-medium">Meus pedidos</BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>

        <h1 className="text-3xl font-bold md:text-4xl">Meus pedidos</h1>
        <p className="text-muted-foreground mt-2 max-w-2xl">
          Acompanhe o status e os detalhes das suas compras.
        </p>
        <p className="text-muted-foreground mt-2 text-sm">
          {orders.length === 1 ? '1 pedido' : `${orders.length} pedidos`}
        </p>
      </header>

      <section className="mx-auto w-full max-w-6xl px-4 sm:px-6">
        <OrderList orders={orders} />
      </section>
    </div>
  );
}

export default function OrdersPage() {
  return (
    <Suspense fallback={<OrdersSkeleton />}>
      <OrdersContent />
    </Suspense>
  );
}
