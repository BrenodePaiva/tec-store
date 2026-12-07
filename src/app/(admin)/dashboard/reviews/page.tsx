import { Suspense } from 'react';

import type { Metadata } from 'next';

import PageHeader from '@/components/ui/page-header';

import ReviewsTable from './components/reviews-table';
import ReviewsTableSkeleton from './components/reviews-table-skeleton';

export const metadata: Metadata = {
  title: 'Avaliações',
};

export default function ReviewsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return (
    <>
      <PageHeader
        title="Avaliações"
        description="Modere as avaliações dos clientes, responda publicamente e gerencie a visibilidade."
      />

      <div className="mt-4">
        <Suspense fallback={<ReviewsTableSkeleton />}>
          <ReviewsTable searchParams={searchParams} />
        </Suspense>
      </div>
    </>
  );
}
