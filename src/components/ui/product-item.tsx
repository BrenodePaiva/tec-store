import Image from 'next/image';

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
    <div
      className={cn(
        'bg-card ring-foreground/10 flex flex-col gap-3 rounded-xl p-3 ring-1',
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
          <span className="bg-primary text-primary-foreground absolute top-2 left-2 rounded-full px-2 py-0.5 text-xs font-semibold">
            -{product.discountPercentage}%
          </span>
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
  );
};

export default ProductItem;
