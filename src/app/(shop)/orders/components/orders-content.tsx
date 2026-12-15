import Link from 'next/link';
import { redirect } from 'next/navigation';

import {
  Breadcrumb,
  BreadcrumbList,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbSeparator,
  BreadcrumbPage,
} from '@/components/ui/breadcrumb';
import { getSession } from '@/lib/auth-guard';
import { getUserOrders, USER_ORDERS_LIMIT } from '@/modules/orders';

import OrdersList from './orders-list';

const OrdersContent = async () => {
  const session = await getSession();
  if (!session?.user) {
    redirect('/');
  }

  const orders = await getUserOrders(session.user.id);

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
          {orders.length === USER_ORDERS_LIMIT && ' (exibindo os mais recentes)'}
        </p>
      </header>

      <section className="mx-auto w-full max-w-6xl px-4 sm:px-6">
        <OrdersList orders={orders} />
      </section>
    </div>
  );
};

export default OrdersContent;
