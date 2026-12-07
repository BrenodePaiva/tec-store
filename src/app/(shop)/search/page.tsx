import { Suspense } from 'react';

import type { Metadata } from 'next';

import SearchContent from './components/search-content';
import SearchSkeleton from './components/search-skeleton';

export async function generateMetadata(): Promise<Metadata> {
  return {
    title: 'Busca | FSW Store',
  };
}

export default function SearchPage({ searchParams }: PageProps<'/search'>) {
  return (
    <Suspense fallback={<SearchSkeleton />}>
      <SearchContent searchParams={searchParams} />
    </Suspense>
  );
}
