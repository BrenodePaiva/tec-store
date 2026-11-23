import Image from 'next/image';
import Link from 'next/link';

import { Badge } from '@/components/ui/badge';
import type { ProductWithImages } from '@/lib/product';
import { computeDiscountedPrice, formatPrice } from '@/lib/product';
import { cn } from '@/lib/utils';

const ProductItem = ({
  product,
  className,
}: {
  product: ProductWithImages;
  className?: string;
}) => {
  const primaryImage = product.images.find((image) => image.isPrimary) ?? product.images[0];
  const basePrice = product.basePrice;
  const hasDiscount = product.discountPercentage > 0;
  const finalPrice = computeDiscountedPrice(product);

  return (
    <Link href={`/product/${product.slug}`} className="block h-full">
      <div
        className={cn(
          'bg-card ring-foreground/10 flex h-full cursor-pointer flex-col gap-3 rounded-xl p-3 ring-1',
          className,
        )}
      >
        <div className="relative aspect-square w-full">
          {primaryImage && (
            <Image
              src={primaryImage.imageUrl}
              alt={primaryImage.alt ?? product.name}
              fill
              sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
              className="object-contain"
            />
          )}
          {hasDiscount && (
            <Badge className="absolute top-2 left-2">-{product.discountPercentage}%</Badge>
          )}
        </div>

        <div className="flex flex-col gap-1">
          <span className="line-clamp-2 text-sm leading-snug font-medium">{product.name}</span>
          <div className="flex flex-col">
            {hasDiscount && (
              <span className="text-muted-foreground text-xs line-through">
                {formatPrice(basePrice)}
              </span>
            )}
            <span className="text-base font-bold">{formatPrice(finalPrice)}</span>
          </div>
        </div>
      </div>
    </Link>
  );
};

export default ProductItem;
