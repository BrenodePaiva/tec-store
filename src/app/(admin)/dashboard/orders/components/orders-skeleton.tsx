import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { ADMIN_ORDERS_PAGE_SIZE } from '@/modules/orders';

const OrdersSkeleton = () => {
  return (
    <div className="flex flex-col gap-8 py-8 md:py-12">
      <section className="mx-auto w-full max-w-127.5 px-4 sm:max-w-133.5 sm:px-6 md:mx-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <Skeleton className="h-9 w-full sm:max-w-xs" />
          <Skeleton className="h-9 w-full sm:w-44" />
        </div>

        <div className="mt-4 flex flex-col gap-3">
          {Array.from({ length: ADMIN_ORDERS_PAGE_SIZE }).map((_, index) => (
            <Card key={index} className="overflow-hidden">
              <div className="flex w-full flex-col items-center justify-between gap-4 px-3 py-3 xl:flex-row">
                <div className="flex w-full flex-col text-left xl:w-auto">
                  <Skeleton className="h-4 w-32" />
                  <Skeleton className="mt-2 h-3 w-40" />
                  <Skeleton className="mt-1 h-3 w-56" />
                </div>
                <div className="flex items-center gap-3">
                  <Skeleton className="h-5 w-20 rounded-full" />
                  <Skeleton className="h-4 w-20" />
                </div>
              </div>
            </Card>
          ))}
        </div>

        <div className="mt-4 flex flex-col items-center justify-between gap-3 sm:flex-row">
          <Skeleton className="h-4 w-40" />
          <Skeleton className="h-8 w-52" />
        </div>
      </section>
    </div>
  );
};

export default OrdersSkeleton;
