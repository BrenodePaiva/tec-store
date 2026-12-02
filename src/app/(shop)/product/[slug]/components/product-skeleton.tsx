import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';

const ProductSkeleton = ({ className }: { className?: string }) => {
  return (
    <div className={cn('flex flex-col gap-8 py-8 md:py-12', className)}>
      <header className="mx-auto w-full max-w-6xl px-4 sm:px-6">
        <nav className="mb-2 flex flex-wrap items-center gap-1.5 text-sm">
          <Skeleton className="h-4 w-20" />
          <Skeleton className="h-4 w-3" />
          <Skeleton className="h-4 w-24" />
        </nav>

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
          <div className="bg-muted relative aspect-square w-full rounded-xl">
            <Skeleton className="absolute inset-0 rounded-xl" />
          </div>

          <div className="flex flex-col gap-4">
            <div className="flex flex-col gap-1">
              <Skeleton className="h-4 w-16" />
              <Skeleton className="h-8 w-3/4" />
            </div>

            <div className="flex flex-col gap-1">
              <Skeleton className="h-4 w-1/3" />
              <Skeleton className="h-6 w-1/4" />
            </div>

            <Skeleton className="h-4 w-1/3" />

            <div className="mt-4">
              <Skeleton className="h-4 w-24" />
              <Skeleton className="mt-1 h-4 w-full" />
              <Skeleton className="mt-2 h-4 w-3/4" />
            </div>

            <div className="mt-auto flex flex-col gap-3 border-t pt-4">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-14.75 w-full rounded-[10px]" />
            </div>
          </div>
        </div>
      </header>
    </div>
  );
};

export default ProductSkeleton;
