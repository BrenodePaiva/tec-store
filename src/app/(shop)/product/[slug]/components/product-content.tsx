import { Suspense } from 'react';

import Link from 'next/link';
import { notFound } from 'next/navigation';

import { getProductWithImages } from '@/app/_queries/catalog';
import AddToCartButton from '@/app/(shop)/product/[slug]/components/add-to-cart-button';
import { Badge } from '@/components/ui/badge';
import {
  Breadcrumb,
  BreadcrumbList,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbSeparator,
  BreadcrumbPage,
} from '@/components/ui/breadcrumb';
import { StarRating } from '@/components/ui/star-rating';
import { computeDiscountedPrice } from '@/modules/catalog/domain';
import { formatMoney } from '@/shared/domain/money';

import ProductImageGallery from './product-gallery';
import RecommendedProducts from './recommended-products';
import RecommendedProductsSkeleton from './recommended-products-skeleton';
import ReviewsSection from './reviews-section';
import ReviewsSkeleton from './reviews-skeleton';
import ShippingBanner from './shipping-banner';

type ProductContentProps = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

const ProductContent = async ({ params, searchParams }: ProductContentProps) => {
  const { slug } = await params;
  const product = await getProductWithImages(slug);

  if (!product || !product.isActive) {
    notFound();
  }

  const basePrice = product.basePrice;
  const hasDiscount = product.discountPercentage > 0;
  const finalPrice = computeDiscountedPrice(product);
  const isLowStock = product.stock > 0 && product.stock <= 5;
  const isOutOfStock = product.stock === 0;

  return (
    <div className="flex flex-col gap-8 py-8 md:py-12">
      <header className="mx-auto w-full max-w-6xl px-4 sm:px-6">
        <Breadcrumb aria-label="Trilha de navegação" className="mb-2">
          <BreadcrumbList>
            <BreadcrumbItem>
              <BreadcrumbLink render={<Link href="/" />}>Início</BreadcrumbLink>
            </BreadcrumbItem>
            {product.category && (
              <>
                <BreadcrumbSeparator />
                <BreadcrumbItem>
                  <BreadcrumbLink render={<Link href={`/category/${product.category.slug}`} />}>
                    {product.category.name}
                  </BreadcrumbLink>
                </BreadcrumbItem>
                <BreadcrumbSeparator />
              </>
            )}
            <BreadcrumbItem>
              <BreadcrumbPage className="font-medium">{product.name}</BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
          <ProductImageGallery product={product} />

          <div className="flex flex-col gap-4">
            <div className="flex flex-col gap-1">
              {product.category && (
                <span className="text-muted-foreground text-sm font-medium tracking-wider uppercase">
                  {product.category.name}
                </span>
              )}
              <h1 className="text-lg font-medium md:text-xl">{product.name}</h1>
              <Link
                href="#avaliacoes"
                className="focus-visible:ring-ring/50 w-fit rounded-md focus-visible:ring-3 focus-visible:outline-none"
                aria-label="Ver avaliações do produto"
              >
                <StarRating
                  value={product.rating.average}
                  count={product.rating.count}
                  size="sm"
                  showValue
                />
              </Link>
            </div>

            <div className="flex flex-col-reverse gap-1">
              {hasDiscount && (
                <span className="text-muted-foreground text-xs line-through">
                  {formatMoney(basePrice)}
                </span>
              )}
              <div className="flex items-center gap-1.5">
                <span className="text-2xl font-bold">{formatMoney(finalPrice)}</span>
                {hasDiscount && <Badge className="mt-1">-{product.discountPercentage}%</Badge>}
              </div>
            </div>

            {isOutOfStock ? (
              <Badge variant="destructive" className="w-fit">
                Esgotado
              </Badge>
            ) : isLowStock ? (
              <Badge variant="outline" className="w-fit">
                Estoque baixo ({product.stock} un.)
              </Badge>
            ) : null}

            {product.stock > 0 && (
              <p className="text-muted-foreground text-sm">{product.stock} Disponível</p>
            )}

            {product.description && (
              <div className="mt-4">
                <h2 className="text-foreground text-sm font-semibold">Descrição</h2>
                <p className="text-muted-foreground mt-1 text-justify leading-relaxed hyphens-auto">
                  {product.description}
                </p>
              </div>
            )}

            <div className="mt-auto flex flex-col gap-3 border-t pt-4">
              <AddToCartButton
                product={{
                  id: product.id,
                  slug: product.slug,
                  name: product.name,
                  imageUrl:
                    (product.images.find((image) => image.isPrimary) ?? product.images[0])
                      ?.imageUrl ?? null,
                  unitPrice: finalPrice,
                  basePrice: basePrice,
                  stock: product.stock,
                }}
                disabled={isOutOfStock}
              />
              <ShippingBanner />
            </div>
          </div>
        </div>
      </header>

      <Suspense fallback={<ReviewsSkeleton />}>
        <ReviewsSection
          productId={product.id}
          productSlug={product.slug}
          searchParams={searchParams}
        />
      </Suspense>

      {product.category && (
        <Suspense fallback={<RecommendedProductsSkeleton />}>
          <RecommendedProducts category={product.category} excludeSlug={product.slug} />
        </Suspense>
      )}
    </div>
  );
};

export default ProductContent;
