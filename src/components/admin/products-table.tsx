import Image from 'next/image';

import { PackageIcon } from 'lucide-react';

import { ProductRowActions } from '@/components/admin/product-row-actions';
import { ProductsPagination } from '@/components/admin/products-pagination';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { computeDiscountedPrice, formatPrice } from '@/lib/product';
import { ADMIN_PRODUCTS_PAGE_SIZE, getAdminProducts, type AdminProduct } from '@/lib/products';
import { cn } from '@/lib/utils';

function ProductsTableHead() {
  return (
    <TableHeader>
      <TableRow>
        <TableHead>Produto</TableHead>
        <TableHead className="hidden md:table-cell">Categoria</TableHead>
        <TableHead>Preço</TableHead>
        <TableHead>Estoque</TableHead>
        <TableHead>Status</TableHead>
        <TableHead className="w-10">
          <span className="sr-only">Ações</span>
        </TableHead>
      </TableRow>
    </TableHeader>
  );
}

function ProductsEmptyState() {
  return (
    <Card className="flex flex-1 items-center justify-center border-dashed">
      <CardContent className="flex flex-col items-center gap-2 py-12 text-center">
        <PackageIcon className="text-muted-foreground size-8" />

        <p className="font-medium">Nenhum produto cadastrado</p>
        <p className="text-muted-foreground max-w-sm text-sm">
          Os produtos cadastrados aparecerão aqui.
        </p>
      </CardContent>
    </Card>
  );
}

function ProductRow({ product }: { product: AdminProduct }) {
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
            <span className="font-medium">{formatPrice(finalPrice)}</span>
            {hasDiscount && <Badge variant="secondary">-{product.discountPercentage}%</Badge>}
          </div>

          {hasDiscount && (
            <span className="text-muted-foreground text-xs line-through">
              {formatPrice(product.basePrice)}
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
        <ProductRowActions slug={product.slug} />
      </TableCell>
    </TableRow>
  );
}

function parsePage(value: string | string[] | undefined) {
  const raw = Array.isArray(value) ? value[0] : value;
  const parsed = Number.parseInt(raw ?? '', 10);

  return Number.isFinite(parsed) && parsed > 0 ? parsed : 1;
}

export async function ProductsTable({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const { products, total, page, pageSize, totalPages } = await getAdminProducts({
    page: parsePage(params.page),
  });

  if (total === 0) {
    return <ProductsEmptyState />;
  }

  return (
    <>
      <Card className="py-0">
        <Table>
          <TableCaption className="sr-only">Lista de produtos</TableCaption>
          <ProductsTableHead />

          <TableBody>
            {products.map((product) => (
              <ProductRow key={product.id} product={product} />
            ))}
          </TableBody>
        </Table>
      </Card>

      <ProductsPagination
        page={page}
        pageSize={pageSize}
        total={total}
        totalPages={totalPages}
        searchParams={params}
      />
    </>
  );
}

export function ProductsTableSkeleton() {
  return (
    <>
      <Card className="py-0">
        <Table>
          <TableCaption className="sr-only">Carregando produtos</TableCaption>
          <ProductsTableHead />

          <TableBody>
            {Array.from({ length: ADMIN_PRODUCTS_PAGE_SIZE }).map((_, index) => (
              <TableRow key={index}>
                <TableCell>
                  <div className="flex items-center gap-3">
                    <Skeleton className="size-10 shrink-0 rounded-md" />

                    <div className="flex flex-col gap-1.5">
                      <Skeleton className="h-4 w-32" />
                      <Skeleton className="h-3 w-20" />
                    </div>
                  </div>
                </TableCell>

                <TableCell className="hidden md:table-cell">
                  <Skeleton className="h-4 w-20" />
                </TableCell>

                <TableCell>
                  <Skeleton className="h-4 w-16" />
                </TableCell>

                <TableCell>
                  <Skeleton className="h-4 w-10" />
                </TableCell>

                <TableCell>
                  <Skeleton className="h-5 w-14 rounded-full" />
                </TableCell>

                <TableCell className="w-10">
                  <Skeleton className="size-7 rounded-lg" />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>

      <div className="flex flex-col items-center justify-between gap-3 sm:flex-row">
        <Skeleton className="h-4 w-44" />

        <div className="flex items-center gap-1">
          <Skeleton className="h-7 w-24 rounded-lg" />
          <Skeleton className="size-7 rounded-lg" />
          <Skeleton className="size-7 rounded-lg" />
          <Skeleton className="size-7 rounded-lg" />
          <Skeleton className="h-7 w-24 rounded-lg" />
        </div>
      </div>
    </>
  );
}
