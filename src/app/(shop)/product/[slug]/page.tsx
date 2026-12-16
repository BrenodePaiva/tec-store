import { Suspense } from 'react';

import type { Metadata } from 'next';

import { getProductWithImages, getProducts } from '@/app/_queries/catalog';
import { STATIC_PRODUCT_PARAMS_LIMIT, computeDiscountedPrice } from '@/modules/catalog/domain';
import { formatMoney } from '@/shared/domain/money';

import ProductContent from './components/product-content';
import ProductSkeleton from './components/product-skeleton';

// Pre-render only the newest N products at build time; remaining slugs are
// rendered dynamically on first request (dynamicParams defaults to true).
export async function generateStaticParams() {
  const products = await getProducts({ limit: STATIC_PRODUCT_PARAMS_LIMIT });

  // Cache Components requires at least one param to validate the route shell at
  // build time. On an empty catalog (e.g. CI database), prerender a placeholder
  // that resolves to notFound until real products exist.
  if (products.length === 0) {
    return [{ slug: '__placeholder__' }];
  }

  return products.map((product) => ({ slug: product.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProductWithImages(slug);

  if (!product) {
    return { title: 'Produto não encontrado | FSW Store' };
  }

  const finalPrice = computeDiscountedPrice(product);

  return {
    title: `${product.name} | FSW Store`,
    description:
      product.description ??
      `Conheça o ${product.name} por ${formatMoney(finalPrice)} na FSW Store.`,
  };
}

export default function ProductPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return (
    <Suspense fallback={<ProductSkeleton />}>
      <ProductContent params={params} searchParams={searchParams} />
    </Suspense>
  );
}
