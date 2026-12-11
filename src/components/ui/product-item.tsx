import Link from 'next/link';

import { Badge } from '@/components/ui/badge';
import ProductImage from '@/components/ui/product-image';
import { StarRating } from '@/components/ui/star-rating';
import { cn } from '@/lib/utils';
import { computeDiscountedPrice, type Product } from '@/modules/catalog/domain';
import { formatMoney } from '@/shared/domain/money';

const ProductItem = ({ product, className }: { product: Product; className?: string }) => {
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
            <ProductImage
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
          <StarRating
            value={product.rating.average}
            count={product.rating.count}
            showValue
            size="sm"
            compactOnMobile
          />
          <div className="flex flex-col">
            {hasDiscount && (
              <span className="text-muted-foreground text-xs line-through">
                {formatMoney(basePrice)}
              </span>
            )}
            <span className="text-base font-bold">{formatMoney(finalPrice)}</span>
          </div>
        </div>
      </div>
    </Link>
  );
};

export default ProductItem;
