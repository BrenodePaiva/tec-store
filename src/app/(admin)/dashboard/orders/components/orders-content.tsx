import AdminPagination from '@/components/ui/admin-pagination';
import { getAdminOrders } from '@/lib/orders';

import OrdersFilters from './orders-filters';
import OrderList from './orders-list';

type RawSearchParams = Record<string, string | string[] | undefined>;

function firstValue(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

function parsePage(value: string | string[] | undefined) {
  const parsed = Number.parseInt(firstValue(value) ?? '', 10);

  return Number.isFinite(parsed) && parsed > 0 ? parsed : 1;
}

const OrdersContent = async ({ searchParams }: { searchParams: Promise<RawSearchParams> }) => {
  const params = await searchParams;

  const email = firstValue(params['email'])?.trim() || undefined;
  const status = firstValue(params['status'])?.trim() || undefined;
  const page = parsePage(params['page']);
  const hasFilters = !!(email || status);

  const {
    orders,
    total,
    page: currentPage,
    pageSize,
    totalPages,
  } = await getAdminOrders({ email, status, page });

  return (
    <div className="flex flex-col gap-8 py-8 md:py-12">
      <section className="mx-auto w-full max-w-127.5 px-4 sm:max-w-133.5 sm:px-6 md:mx-5">
        <OrdersFilters />

        <div className="mt-4">
          <OrderList orders={orders} hasFilters={hasFilters} />
        </div>

        {total > 0 && (
          <div className="mt-4">
            <AdminPagination
              basePath="/dashboard/orders"
              page={currentPage}
              pageSize={pageSize}
              total={total}
              totalPages={totalPages}
              searchParams={params}
              item={{ singular: 'pedido', plural: 'pedidos' }}
            />
          </div>
        )}
      </section>
    </div>
  );
};

export default OrdersContent;
