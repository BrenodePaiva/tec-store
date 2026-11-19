import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';

export function CategorySkeleton({ className }: { className?: string }) {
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
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4">
          {[...Array(8)].map((_, index) => (
            <ProductCardSkeleton key={index} />
          ))}
        </div>
      </section>
    </div>
  );
}

function ProductCardSkeleton() {
  return (
    <div className="bg-card ring-foreground/10 flex flex-col gap-3 rounded-xl p-3 ring-1">
      <div className="relative aspect-square w-full">
        <Skeleton className="absolute inset-0 rounded-xl" />
      </div>
      <div className="flex flex-col gap-1">
        <Skeleton className="h-4 w-3/4" />
        <Skeleton className="h-4 w-1/2" />
        <Skeleton className="h-5 w-1/3" />
      </div>
    </div>
  );
}
