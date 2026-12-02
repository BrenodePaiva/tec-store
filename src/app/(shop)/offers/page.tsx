import { Suspense } from 'react';

import type { Metadata } from 'next';

import OffersContent from './components/offers-content';
import OffersSkeleton from './components/offers-skeleton';

export async function generateMetadata(): Promise<Metadata> {
  return {
    title: 'Ofertas | FSW Store',
  };
}

export default function OffersPage() {
  return (
    <Suspense fallback={<OffersSkeleton />}>
      <OffersContent />
    </Suspense>
  );
}
