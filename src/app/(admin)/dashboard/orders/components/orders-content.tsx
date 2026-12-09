import { getAdminOrders } from '@/lib/orders';

import OrdersFilters from './orders-filters';
import OrderList from './orders-list';

type RawSearchParams = Record<string, string | string[] | undefined>;

function firstValue(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

const OrdersContent = async ({ searchParams }: { searchParams: Promise<RawSearchParams> }) => {
  const params = await searchParams;

  const email = firstValue(params['email'])?.trim() || undefined;
  const status = firstValue(params['status'])?.trim() || undefined;
  const hasFilters = !!(email || status);

  const orders = await getAdminOrders({ email, status });

  return (
    <div className="flex flex-col gap-8 py-8 md:py-12">
      <section className="mx-auto w-full max-w-127.5 px-4 sm:max-w-133.5 sm:px-6 md:mx-5">
        <OrdersFilters />

        <div className="mt-4">
          <OrderList orders={orders} hasFilters={hasFilters} />
        </div>
      </section>
    </div>
  );
};

export default OrdersContent;
