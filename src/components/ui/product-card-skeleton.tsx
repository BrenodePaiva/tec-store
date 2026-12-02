import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';

const ProductCardSkeleton = ({ className }: { className?: string }) => {
  return (
    <div
      className={cn(
        'bg-card ring-foreground/10 flex h-full flex-col gap-3 rounded-xl p-3 ring-1',
        className,
      )}
    >
      <div className="relative aspect-square w-full">
        <Skeleton className="absolute inset-0 rounded-xl" />
      </div>
      <div className="flex flex-col gap-1">
        <div className="flex flex-col gap-1">
          <Skeleton className="h-4 w-3/4" />
          <Skeleton className="h-4 w-1/2" />
        </div>
        <Skeleton className="h-5 w-1/3" />
      </div>
    </div>
  );
};

export default ProductCardSkeleton;
