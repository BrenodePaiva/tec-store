import Image from 'next/image';

import { cn } from 'cn';
import { PackageIcon } from 'lucide-react';

import ProductRowActions from '@/app/(admin)/dashboard/products/components/product-row-actions';
import { Badge } from '@/components/ui/badge';
import { TableRow, TableCell } from '@/components/ui/table';
import { computeDiscountedPrice, type AdminProduct } from '@/modules/catalog/domain';
import { formatMoney } from '@/shared/domain/money';

import type { CategoryOption } from './product-form';

const ProductRow = ({
  product,
  categories,
}: {
  product: AdminProduct;
  categories: CategoryOption[];
}) => {
  const primaryImage = product.images.find((image) => image.isPrimary) ?? product.images[0];
  const hasDiscount = product.discountPercentage > 0;
  const finalPrice = computeDiscountedPrice(product);

  return (
    <TableRow>
      <TableCell>
        <div className="flex items-center gap-3">
          <div className="bg-muted relative flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-md">
            {primaryImage ? (
              <Image
                src={primaryImage.imageUrl}
                alt=""
                fill
                sizes="40px"
                className="object-contain"
              />
            ) : (
              <PackageIcon className="text-muted-foreground size-5" />
            )}
          </div>

          <div className="flex min-w-0 flex-col">
            <span className="max-w-56 truncate font-medium">{product.name}</span>
            <span className="text-muted-foreground max-w-56 truncate text-xs">{product.slug}</span>
          </div>
        </div>
      </TableCell>

      <TableCell className="text-muted-foreground hidden md:table-cell">
        {product.category.name}
      </TableCell>

      <TableCell>
        <div className="flex flex-col">
          <div className="flex items-center gap-1.5">
            <span className="font-medium">{formatMoney(finalPrice)}</span>
            {hasDiscount && <Badge variant="secondary">-{product.discountPercentage}%</Badge>}
          </div>

          {hasDiscount && (
            <span className="text-muted-foreground text-xs line-through">
              {formatMoney(product.basePrice)}
            </span>
          )}
        </div>
      </TableCell>

      <TableCell>
        {product.stock === 0 ? (
          <Badge variant="destructive">Esgotado</Badge>
        ) : (
          <span className="tabular-nums">{product.stock} un.</span>
        )}
      </TableCell>

      <TableCell>
        <Badge
          variant={product.isActive ? 'secondary' : 'outline'}
          className={cn(!product.isActive && 'text-muted-foreground')}
        >
          {product.isActive ? 'Ativo' : 'Inativo'}
        </Badge>
      </TableCell>

      <TableCell className="w-10">
        <ProductRowActions product={product} categories={categories} />
      </TableCell>
    </TableRow>
  );
};

export default ProductRow;
