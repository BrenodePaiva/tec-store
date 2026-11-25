import { Suspense } from 'react';

import type { Metadata } from 'next';
import Link from 'next/link';

import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@/components/ui/breadcrumb';
import ProductItem from '@/components/ui/product-item';
import { getDiscountedProducts } from '@/lib/products';

import { OffersSkeleton } from './components/offers-skeleton';

export async function generateMetadata(): Promise<Metadata> {
  return {
    title: 'Ofertas | FSW Store',
  };
}

async function OffersContent() {
  const products = await getDiscountedProducts();

  return (
    <div className="flex flex-col gap-8 py-8 md:py-12">
      <header className="mx-auto w-full max-w-6xl px-4 sm:px-6">
        <Breadcrumb aria-label="Trilha de navegação" className="mb-2">
          <BreadcrumbList>
            <BreadcrumbItem>
              <BreadcrumbLink render={<Link href="/" />}>Início</BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbPage className="font-medium">Ofertas</BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>

        <h1 className="text-3xl font-bold md:text-4xl">
          Ofertas <span className="text-primary">especiais </span>
        </h1>
        <p className="text-muted-foreground mt-2 max-w-2xl">
          Aproveite os melhores descontos em periféricos e eletrônicos.
        </p>
        <p className="text-muted-foreground mt-2 text-sm">
          {products.length === 1 ? '1 produto' : `${products.length} produtos`}
        </p>
      </header>

      <section className="mx-auto w-full max-w-6xl px-4 sm:px-6">
        {products.length === 0 ? (
          <p className="text-muted-foreground">Nenhum produto em oferta no momento.</p>
        ) : (
          <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4">
            {products.map((product) => (
              <ProductItem key={product.id} product={product} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

export default function OffersPage() {
  return (
    <Suspense fallback={<OffersSkeleton />}>
      <OffersContent />
    </Suspense>
  );
}
