import ProductCardSkeleton from '@/components/ui/product-card-skeleton';
import { Skeleton } from '@/components/ui/skeleton';

const RecommendedProductsSkeleton = () => {
  return (
    <section className="mx-auto w-full max-w-6xl px-4 pb-8 sm:px-6">
      <div className="mb-4 flex items-end justify-between gap-4 md:mb-6">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-4 w-16" />
      </div>

      <div className="-mx-4 flex gap-3 overflow-hidden px-4 pb-2 sm:mx-0 sm:grid sm:grid-cols-2 sm:px-0 lg:grid-cols-3">
        {[...Array(6)].map((_, index) => (
          <div key={index} className="w-48 shrink-0 sm:w-auto">
            <ProductCardSkeleton />
          </div>
        ))}
      </div>
    </section>
  );
};

export default RecommendedProductsSkeleton;
