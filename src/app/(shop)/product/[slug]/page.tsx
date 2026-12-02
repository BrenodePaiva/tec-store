import { Suspense } from 'react';

import type { Metadata } from 'next';

import { computeDiscountedPrice, formatPrice } from '@/lib/product';
import { getProductWithImages, getProducts } from '@/lib/products';

import ProductContent from './components/product-content';
import ProductSkeleton from './components/product-skeleton';

export async function generateStaticParams() {
  const products = await getProducts();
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
      `Conheça o ${product.name} por ${formatPrice(finalPrice)} na FSW Store.`,
  };
}

export default function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  return (
    <Suspense fallback={<ProductSkeleton />}>
      <ProductContent params={params} />
    </Suspense>
  );
}
