import { getAdminOrders } from '@/lib/orders';

import OrderList from './orders-list';

const OrdersContent = async () => {
  const orders = await getAdminOrders();

  return (
    <div className="flex flex-col gap-8 py-8 md:py-12">
      <section className="mx-auto w-full max-w-127.5 px-4 sm:max-w-133.5 sm:px-6 md:mx-5">
        <OrderList orders={orders} />
      </section>
    </div>
  );
};

export default OrdersContent;
