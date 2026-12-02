import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';

const OrdersSkeleton = ({ className }: { className?: string }) => {
  return (
    <div className={cn('flex flex-col gap-8 py-8 md:py-12', className)}>
      <header className="mx-auto w-full max-w-6xl px-4 sm:px-6">
        <nav className="mb-2 flex flex-wrap items-center gap-1.5 text-sm">
          <Skeleton className="h-4 w-20" />
          <Skeleton className="h-4 w-3" />
          <Skeleton className="h-4 w-24" />
        </nav>

        <Skeleton className="mb-2 h-8 w-3/4" />
        <Skeleton className="mt-2 h-5 w-1/2 max-w-2xl" />
        <Skeleton className="mt-2 h-4 w-1/3 text-sm" />
      </header>

      <section className="mx-auto w-full max-w-6xl px-4 sm:px-6">
        <div className="flex flex-col gap-3">
          {[...Array(3)].map((_, index) => (
            <Skeleton key={index} className="h-20 w-full rounded-xl" />
          ))}
        </div>
      </section>
    </div>
  );
};

export default OrdersSkeleton;
