import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';

const ReviewsSkeleton = () => {
  return (
    <section className="mx-auto flex w-full max-w-6xl flex-col gap-4 px-4 sm:px-6">
      <div className="flex flex-col gap-2">
        <Skeleton className="h-7 w-40" />
        <Skeleton className="h-4 w-64" />
      </div>

      <Skeleton className="h-44 w-full rounded-xl" />

      {[0, 1, 2].map((item) => (
        <Card key={item} className="flex flex-col gap-4 p-5">
          <div className="flex items-center gap-3">
            <Skeleton className="size-8 rounded-full" />
            <div className="flex flex-col gap-2">
              <Skeleton className="h-4 w-32" />
              <Skeleton className="h-3 w-24" />
            </div>
          </div>
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-4/5" />
        </Card>
      ))}
    </section>
  );
};

export default ReviewsSkeleton;
